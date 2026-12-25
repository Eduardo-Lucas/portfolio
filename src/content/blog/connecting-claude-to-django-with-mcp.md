---
title: "Connecting Claude to a Django Back-Office System with MCP"
excerpt: "How I gave Claude a safe way into a real Django system: one view, 13 narrow tools, guarded writes, and the design decisions behind them."
date: "2026-12-25"
readTime: "7 min read"
tags: ["AI", "Claude", "MCP", "Django", "Python"]
---

![A chat asking "Any time-tracking issues yesterday?" next to a Django MCP terminal: a tool call goes out to list_day_issues and text comes back reporting one open entry](/blog/connecting-claude-to-django-with-mcp/cover.png)

Business systems hold a lot of answers behind a lot of screens. Who still has an open time entry today? Which contracts take more hours than they pay for? The data is there, but getting to it means opening the right page, setting the filters and sometimes exporting a spreadsheet.

I just released a second way in to a system I maintain: a Django application that an accounting firm uses for time tracking, vacations, clients and billing. Claude can now query it, and perform a couple of carefully limited actions, from a normal conversation, including on a phone.

This isn't a demo or a tutorial project. The features are new, the system is real, and this post is the result of that journey: how it was built, what the tools look like, how they are used and the decisions behind them. Tool names are translated into English, code is condensed, and all sample data is made up.

## MCP in one minute

The Model Context Protocol (MCP) is an open standard for connecting AI assistants to external systems. A server publishes a list of **tools**, each with a name, a description and a JSON Schema for its inputs. The model decides which tool to call and with what arguments. The server validates the call, runs it and returns the result.

```
User → Claude → HTTPS POST (bearer token) → Django view → tool → PostgreSQL
```

Claude never sees the database. It sees only the tools and the text they return.

## The server is one Django view

I didn't add a separate service or an MCP library. The server is a small app inside the existing project, so the tools reuse its models, query logic and business rules, and ship with its normal deploy.

It uses MCP's Streamable HTTP transport in its simplest form: stateless, with each POST carrying one JSON-RPC message and getting a JSON response. There are no sessions and no event streams. For a server that only offers tools, four methods were enough:

| Method | Purpose |
|---|---|
| `initialize` | Agree on a protocol version and describe the server |
| `ping` | Health check |
| `tools/list` | Return the available tools |
| `tools/call` | Run one tool |

A note on versions: this is the handshake-based generation of MCP, meaning revision 2025-11-25 and earlier. The [2026-07-28 revision](https://modelcontextprotocol.io/specification/2026-07-28/changelog) removes `initialize` and `ping` and makes the protocol itself stateless. If you are starting today, read that changelog first. A server can support both generations, and a stateless design like this one is a good starting point.

Condensed, the view looks like this:

```python
@csrf_exempt
def mcp(request):
    if not settings.CONNECTOR_TOKEN:
        raise Http404                      # no token configured: feature is off
    if not valid_token(request):
        return JsonResponse({"error": "Invalid token."}, status=401)
    if request.method != "POST":
        return HttpResponse(status=405, headers={"Allow": "POST"})

    message = json.loads(request.body)     # error handling omitted
    id_, method = message.get("id"), message.get("method")
    params = message.get("params") or {}

    if id_ is None:                        # notifications expect no reply
        return HttpResponse(status=202)
    if method == "initialize":
        return result(id_, server_info(params))
    if method == "ping":
        return result(id_, {})
    if method == "tools/list":
        return result(id_, {"tools": [t["definition"] for t in TOOLS.values()]})
    if method == "tools/call":
        return result(id_, call_tool(params))
    return error(id_, -32601, "Method not found")
```

The token is compared with `hmac.compare_digest`, and it only opens this endpoint, not the rest of the application.

## A tool is a function plus a description

Each tool is a Python function that returns text, registered next to its definition:

```python
TOOLS = {
    "list_day_issues": {
        "function": list_day_issues,
        "definition": {
            "name": "list_day_issues",
            "description": (
                "Lists time-tracking issues for one day: open entries, "
                "adjustments awaiting approval and overlapping entries. "
                "Includes each entry's record number."
            ),
            "inputSchema": {
                "type": "object",
                "properties": {
                    "date": {
                        "type": "string",
                        "description": "YYYY-MM-DD. Defaults to today.",
                    },
                },
                "additionalProperties": False,
            },
            "annotations": {"readOnlyHint": True},
        },
    },
}
```

Adding a tool means writing a function, a registry entry and tests. The protocol code doesn't change.

The description matters as much as the code, because it is what the model relies on to choose a tool. It should also state what the data does *not* contain. The vacation tool, for example, says that the system doesn't record sick leave, so an empty result isn't mistaken for "everyone is working".

## The tools, and how to use them

There are 13 tools today, 11 of them read-only. Nobody needs to know their names: users ask in plain language and Claude picks.

### Daily checks

> **User:** Any time-tracking issues yesterday?

Claude calls `list_day_issues` with yesterday's date and gets something like:

```
Issues for 2026-03-10:

Open entries: 1
  - Employee A: record 1001: 13:02:10 to open | Client X

Adjustments awaiting approval: 0

Overlapping entries: 0
```

Related tools list workdays over 10 hours, short lunch breaks and who is on vacation.

### A guarded write

> **User:** Employee A forgot to clock out. Close that entry at 17:30.

Claude first confirms the change with the user, then calls:

```json
{
  "name": "adjust_clock_out",
  "arguments": {
    "record": 1001,
    "current_value": "open",
    "new_value": "17:30",
    "reason": "Forgot to clock out"
  }
}
```

A companion tool, `record_history`, shows what changed, when, by whom and why.

### Analysis

> **User:** Which ten contracts had the lowest revenue per hour over the last 12 months?

`contract_profitability` divides revenue by hours worked and returns a ranking. Other tools break hours down by month, client, employee or activity, so follow-ups such as "what is driving the hours on the first one?" work naturally.

### What-if simulations

> **User:** What if we raised that contract by 10% and replaced the unusual hours in March with the average? Would it reach 100 per hour?

```json
{
  "name": "simulate_profitability",
  "arguments": {
    "target_hourly_rate": 100,
    "adjustments": [
      {"type": "fee_increase", "contract": "Client X", "percent": 10},
      {"type": "replace_month", "contract": "Client X", "month": "2026-03", "hours": "average"}
    ]
  }
}
```

The tool loads the real figures, applies the adjustments to an in-memory copy and returns original versus simulated results, plus the increase each contract would need to reach the target. Nothing is saved. The model turns the question into parameters, and Python does the arithmetic.

## Safety decisions

**No free-form queries.** There is no "run SQL" tool. If no tool offers something, Claude can't do it.

**Allowlisted fields.** The client lookup returns a fixed list of fields. A new model field stays hidden until someone adds it, and stored passwords are never returned.

**Tool results leave the server.** Claude can't browse the database, but whatever a tool returns is sent to Anthropic for processing. With client and employee data, that is a privacy decision as well as a technical one, and in Brazil it falls under the LGPD (the data protection law). Return only what the question needs, and review your plan's data terms before connecting real data.

**Writes must prove they are current.** To change a clock-out time, the caller must supply the value it believes is stored. If that doesn't match the database, nothing is written. The row is locked during the check, and the tool also rejects future times, times before the clock-in and overlaps.

**Rules live on the server.** Asking the model to confirm first is useful, but it is an instruction, not a guarantee. The guarantees are in the Python code.

**Everything is traceable.** Each tool call is logged with its arguments, outcome and duration, but never the token. Adjustments also store the old value, new value, author and reason.

There is a trade-off: a single static token means every write is attributed to one configured user. That suits a connector with one user. With several, I would want per-user authentication, such as OAuth.

## Errors are part of the interface

When a call breaks a business rule, the tool returns a readable message flagged with `isError`:

```
The current clock-out for record 1001 is 17:45:00, not 'open'. Nothing was changed.
```

Claude can explain that to the user or correct its next call. Unexpected exceptions are logged in full on the server, and the model receives only a generic message.

## Connecting it

In Claude, you add a custom connector with the server's URL and put the token under **Request headers**, as `Authorization: Bearer <token>`. At the time of writing, that option is in beta and [not available to every organization](https://claude.com/docs/connectors/custom/add-unlisted). If you don't see it, OAuth is the alternative.

During development, Claude Code can connect to a local server:

```bash
claude mcp add --transport http my-system http://localhost:8000/my-connector/mcp \
  --header "Authorization: Bearer <token>"
```

Because the server is an ordinary Django view, it can be tested with the ordinary Django test client. About a hundred automated tests cover access, protocol behavior and the tools' rules.

## Takeaways

- **You may not need new infrastructure.** For a tools-only server, one view in your existing app can be enough.
- **Design tools around questions people ask**, not around database tables.
- **Start read-only**, and make each write narrow, verified and audited.
- **Let code calculate and the model converse.** Totals, rankings and rules belong in tested code.

The screens haven't gone away. But for quick checks and exploratory questions, asking is now an option too.
