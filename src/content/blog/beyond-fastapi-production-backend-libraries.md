---
title: "Beyond FastAPI: 10 Libraries That Turn an API into a Production Backend"
excerpt: "FastAPI is only the start. Pydantic, SQLAlchemy, Alembic, HTTPX, Pytest, Ruff, Loguru and more — the toolbox that turns an API into a production backend, shown through one billing API."
date: "2026-11-29"
readTime: "11 min read"
tags: ["Python", "FastAPI", "Backend", "APIs", "Developer Tools"]
---

![A dark terminal window listing ten Python libraries — pydantic, sqlalchemy, alembic, httpx, pytest, ruff, loguru, collections, polars and jinja2 — each with a one-word role, followed by a passing test run](/blog/beyond-fastapi/cover.svg)

I started writing code in COBOL in 1985. Since then the tools have changed many times, but one thing hasn't: **the framework is never the whole system.**

FastAPI is a great place to start. You get routing, dependency injection and automatic OpenAPI docs in a few lines. Then the real work starts. Your API has to store data, check what users send, talk to payment providers, survive a schema change at 2 a.m., and tell you *why* it failed when it does.

This is the toolbox I keep coming back to. I've grouped it by the job each library does, and all the examples share one small domain — **a billing API that issues invoices** — so you can see how the pieces fit together.

> All install commands use [`uv`](https://docs.astral.sh/uv/). If you're still on `pip` + `venv`, give it a try. It's much faster, and `uv run` removes the "did I activate the venv?" question.

---

## Part 1 — Getting the data right

### 1. Pydantic: your first line of defense

Every bug that starts with "but the client sent a string" is a bug Pydantic could have stopped at the door. It turns raw input into typed Python objects and rejects anything that doesn't fit. FastAPI uses it for request bodies and responses, so learning it well pays off right away.

The basics are easy. The real value is in **custom validators**, where business rules live:

```bash
uv add "pydantic[email]"
```

```python
from decimal import Decimal

from pydantic import BaseModel, EmailStr, Field, field_validator


class InvoiceIn(BaseModel):
    customer_email: EmailStr
    amount: Decimal = Field(gt=0, decimal_places=2)
    tax_id: str

    @field_validator("tax_id")
    @classmethod
    def normalize_tax_id(cls, value: str) -> str:
        digits = "".join(ch for ch in value if ch.isdigit())
        if len(digits) != 14:
            raise ValueError("tax_id must contain exactly 14 digits")
        return digits


invoice = InvoiceIn(
    customer_email="ana@example.com",
    amount="150.00",
    tax_id="12.345.678/0001-90",
)
print(invoice.model_dump())
# {'customer_email': 'ana@example.com', 'amount': Decimal('150.00'), 'tax_id': '12345678000190'}
```

Notice two things: the amount arrives as a string and comes out as a `Decimal` (never use `float` for money), and the formatted tax ID is cleaned up before your code ever sees it.

**Bonus:** `pydantic-settings` uses the same approach to load and validate environment variables. If a config value is missing, you find out at startup, not in production.

---

## Part 2 — Persisting it

### 2. SQLAlchemy: talk to your database in Python

Almost every backend needs to store data somewhere. SQLAlchemy gives you two layers: a SQL toolkit (Core) and an ORM that maps tables to classes. Version 2.0 brought fully typed models and one consistent `select()` style, and it's a pleasure to use.

```bash
uv add sqlalchemy
```

```python
from decimal import Decimal

from sqlalchemy import Numeric, String, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column


class Base(DeclarativeBase):
    pass


class Invoice(Base):
    __tablename__ = "invoices"

    id: Mapped[int] = mapped_column(primary_key=True)
    customer_email: Mapped[str] = mapped_column(String(255), index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))


engine = create_engine("sqlite:///billing.db")
Base.metadata.create_all(engine)  # fine for a demo — use Alembic in real projects

with Session(engine) as session:
    session.add(Invoice(customer_email="ana@example.com", amount=Decimal("150.00")))
    session.commit()

    large = session.scalars(select(Invoice).where(Invoice.amount > 100)).all()
    print([(inv.id, inv.amount) for inv in large])
```

The ORM doesn't replace knowing SQL. Turn on `echo=True` now and then and read the queries it produces. That habit catches N+1 problems before your users do.

### 3. Alembic: change the schema without fear

`create_all()` creates tables. It does **not** change them. When your billing API is live and you need a `due_date` column, you need migrations, and Alembic is the standard partner for SQLAlchemy.

```bash
uv add alembic
uv run alembic init migrations
```

In `migrations/env.py`, point Alembic at your models so it can compare them with the database:

```python
from app.models import Base

target_metadata = Base.metadata
```

Then add the column to your model and let Alembic write the migration:

```bash
uv run alembic revision --autogenerate -m "add due_date to invoices"
uv run alembic upgrade head
```

The generated file looks something like this:

```python
def upgrade() -> None:
    op.add_column("invoices", sa.Column("due_date", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("invoices", "due_date")
```

**Rule I never break:** read every autogenerated migration before running it. Autogenerate can't spot renames (it sees a drop plus an add, and your data goes with the drop), and it can miss some type and constraint changes.

---

## Part 3 — Talking to the outside world

### 4. HTTPX: HTTP calls, sync or async

Payment gateways, tax authority web services, identity providers: sooner or later your backend calls someone else's API. HTTPX has the familiar `requests`-style interface, plus native `async` support, HTTP/2 and sensible timeouts.

```bash
uv add httpx
```

```python
import asyncio

import httpx


async def fetch_charge(client: httpx.AsyncClient, charge_id: str) -> dict:
    response = await client.get(f"/charges/{charge_id}")
    response.raise_for_status()
    return response.json()


async def main() -> None:
    async with httpx.AsyncClient(
        base_url="https://api.payments.example",
        timeout=httpx.Timeout(10.0),
    ) as client:
        print(await fetch_charge(client, "ch_42"))


asyncio.run(main())
```

Two habits worth building: **reuse one client** (it keeps a connection pool) instead of opening one per request, and **always set a timeout**. A slow third party with no timeout will eventually use up all your workers.

The feature I like most is `MockTransport`. You can test integration code without touching the network:

```python
def fake_gateway(request: httpx.Request) -> httpx.Response:
    return httpx.Response(200, json={"id": "ch_42", "status": "paid"})


client = httpx.Client(
    base_url="https://api.payments.example",
    transport=httpx.MockTransport(fake_gateway),
)
assert client.get("/charges/ch_42").json()["status"] == "paid"
```

---

## Part 4 — Keeping the code honest

### 5. Pytest: proof that it works

Writing code is half the job. The other half is knowing it still works after the next change. Pytest keeps tests as plain functions with plain `assert`s, and its fixtures and parametrization scale well as a project grows.

```bash
uv add --dev pytest
```

```python
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient


def tax_for(amount: Decimal, rate: Decimal) -> Decimal:
    return (amount * rate).quantize(Decimal("0.01"))


app = FastAPI()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


@pytest.mark.parametrize(
    ("amount", "rate", "expected"),
    [
        (Decimal("100.00"), Decimal("0.05"), Decimal("5.00")),
        (Decimal("19.99"), Decimal("0.15"), Decimal("3.00")),
        (Decimal("0.00"), Decimal("0.15"), Decimal("0.00")),
    ],
)
def test_tax_for(amount: Decimal, rate: Decimal, expected: Decimal) -> None:
    assert tax_for(amount, rate) == expected


def test_health(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

```bash
uv run pytest -q
```

One parametrized test covers three cases, including the rounding edge case that would otherwise show up in a customer complaint.

### 6. Ruff: one tool for linting and formatting

I used to set up flake8, isort, pyupgrade and black on every project. Ruff replaces all of them with one very fast binary and a single config block.

```bash
uv add --dev ruff
```

```toml
# pyproject.toml
[tool.ruff]
line-length = 100
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "UP", "B", "SIM"]
```

```bash
uv run ruff check . --fix   # find (and auto-fix) issues
uv run ruff format .        # format the code
```

Add it to a pre-commit hook or your CI and you'll stop arguing about style in code reviews.

---

## Part 5 — Seeing what happens in production

### 7. Loguru: logging you'll actually set up

The standard `logging` module is powerful, but its setup is verbose enough that many projects end up with `print()`. Loguru works with one import and still gives you file rotation, retention, structured JSON output and full tracebacks.

```bash
uv add loguru
```

```python
import sys

from loguru import logger

logger.remove()
logger.add(sys.stderr, level="INFO")
logger.add(
    "logs/billing.jsonl",
    rotation="10 MB",
    retention="14 days",
    serialize=True,  # one JSON object per line — ready for your log platform
)

log = logger.bind(service="billing")
log.info("Invoice {invoice_id} issued for {email}", invoice_id=42, email="ana@example.com")


@logger.catch(reraise=True)
def charge(invoice_id: int) -> None:
    raise TimeoutError("payment gateway did not respond")
```

`bind()` attaches context (service, request ID, tenant) to every log line, and that is what makes logs searchable later. If you want structured logging that sits closer to the standard library, **structlog** is an excellent alternative.

---

## Part 6 — Underrated helpers

### 8. `collections`: already installed, often ignored

Before you add a dependency, check the standard library. `collections` has several data structures that remove a lot of boilerplate:

```python
from collections import Counter, defaultdict, deque

status_codes = [200, 201, 200, 404, 500, 200, 404]
print(Counter(status_codes).most_common(2))
# [(200, 3), (404, 2)]

invoices = [("ana@example.com", 150), ("bob@example.com", 80), ("ana@example.com", 40)]
by_customer: defaultdict[str, list[int]] = defaultdict(list)
for email, amount in invoices:
    by_customer[email].append(amount)
print(dict(by_customer))
# {'ana@example.com': [150, 40], 'bob@example.com': [80]}

recent_latencies = deque(maxlen=3)  # sliding window, old values drop off automatically
for ms in (120, 95, 300, 110):
    recent_latencies.append(ms)
print(list(recent_latencies))
# [95, 300, 110]
```

`Counter` for metrics, `defaultdict` for grouping, `deque(maxlen=...)` for sliding windows and simple rate limiters. No `pip install` needed.

### 9. Polars: when the data gets big

Sometimes a backend has to do more than CRUD: monthly reports, reconciliation, exports with millions of rows. Polars is a DataFrame library written in Rust. It's multi-threaded and has a **lazy API** that optimizes the whole query before running it. For new data work, it's where I start.

```bash
uv add polars
```

```python
import polars as pl

summary = (
    pl.scan_csv("invoices.csv")  # lazy: nothing is read yet
    .filter(pl.col("amount") > 0)
    .group_by("customer_email")
    .agg(
        pl.col("amount").sum().alias("total"),
        pl.len().alias("invoices"),
    )
    .sort("total", descending=True)
    .collect()  # now the optimized plan runs
)
print(summary.head())
```

Because the plan is lazy, Polars reads only the columns it needs and applies the filter while scanning. On large files you'll notice the difference in both memory and speed.

### 10. Jinja2: HTML, e-mails and documents from templates

Not every response is JSON. Receipts, notification e-mails, PDF-ready reports and server-rendered admin pages all need templates. Jinja2 is the standard here (Flask and Ansible use it too, and FastAPI has built-in support).

```bash
uv add jinja2
```

```python
from jinja2 import DictLoader, Environment, select_autoescape

env = Environment(
    loader=DictLoader({
        "receipt.html": (
            "<h1>Receipt #{{ invoice.id }}</h1>"
            "<p>Hello {{ name }}, we received {{ '%.2f' | format(invoice.amount) }}.</p>"
            "{% if invoice.overdue %}<p><strong>This invoice was paid late.</strong></p>{% endif %}"
        )
    }),
    autoescape=select_autoescape(),
)

html = env.get_template("receipt.html").render(
    name="<Ana>",
    invoice={"id": 42, "amount": 150, "overdue": False},
)
print(html)
# <h1>Receipt #42</h1><p>Hello &lt;Ana&gt;, we received 150.00.</p>
```

Use an `Environment` with **autoescaping enabled** rather than bare `Template(...)`. See how `<Ana>` was escaped? That's the default that keeps user input from turning into an XSS hole. In a real project, swap `DictLoader` for `FileSystemLoader("templates")`.

---

## Where should you start?

Don't try to learn all ten in one weekend. Here's the order I'd suggest to someone moving from "I know FastAPI" to "I can run a backend in production":

| Step | Library | Why at this point |
|---|---|---|
| 1 | **Pydantic** | You're already using it in FastAPI, so go deeper with validators and settings |
| 2 | **SQLAlchemy** | Real apps need real persistence |
| 3 | **Alembic** | The moment you deploy, your schema stops being disposable |
| 4 | **Pytest** | Add it before the codebase gets too big to test comfortably |
| 5 | **Ruff** | Ten minutes of setup, years of consistent code |
| 6 | **HTTPX** | When your first third-party integration shows up |
| 7 | **Loguru / structlog** | Before your first production incident, not after |
| 8 | **Jinja2** | When you need e-mails, receipts or server-rendered pages |
| — | **collections, Polars, Boto3…** | Pick them up when a problem calls for them |

Here's the whole stack in one go:

```bash
uv init billing-api && cd billing-api
uv add fastapi "pydantic[email]" pydantic-settings sqlalchemy alembic httpx loguru jinja2
uv add --dev pytest ruff
```

## Final thoughts

After a lot of years in this field, my takeaway is that strong backend engineers aren't defined by how many libraries they know. They're defined by recognizing the **recurring problems**: bad input, schema changes, flaky integrations, regressions, and production errors with no clue attached. They have a dependable tool ready for each one.

So pick a small project, like a billing API, a to-do service or a webhook receiver, and add these libraries one at a time, each when you actually need it. That's how you learn not just *how* each tool works, but *when* it earns its place.

---

*What would you add to this list? Let me know on [LinkedIn](https://www.linkedin.com/in/eduardolucas40/) or on [Instagram](https://www.instagram.com/eduardolucas.dev/).*
