---
title: "AI Engineering Roadmap: 6 Free YouTube Videos"
excerpt: "A free, ordered 6-video YouTube roadmap to learn AI Engineering — Python, FastAPI, LLMs, RAG, agents and LLMOps — plus a mini-project to tie it together."
date: "2026-12-06"
readTime: "6 min read"
tags: ["AI Engineering", "LLMs", "RAG", "AI Agents", "Python", "Learning"]
---

![A dotted road connecting six play-button stations in order — 1 Python, 2 FastAPI, 3 LLMs, 4 RAG, 5 Agents, 6 LLMOps — under a terminal command reading "roadmap --topic ai-engineering --cost 0"](/blog/ai-engineering-roadmap/cover.svg)

"Which videos should I watch to learn AI Engineering?" Shirin Khosravi Jam of [Jam With AI](https://www.youtube.com/@jamwithai) gets that question all the time, and she answered it in her short [Practical AI Engineering Roadmap](https://www.youtube.com/shorts/5_74qwBOlRQ). Her video gave me the idea for this post, so credit goes to her. Go follow her channel.

This is the path I'd take if I were starting over today. Six videos or playlists, all free on YouTube, in an order where each one sets up the next. No bootcamp, no paid course.

One honest note on time: the four single videos add up to roughly five hours. The Python and FastAPI courses are longer, so if you're new to both, plan on a couple of weeks of evenings. If you already write Python every day, skim step 1 and you can get through the rest in about a week.

## The roadmap at a glance

| # | Topic | Creator | Why it's here |
| --- | --- | --- | --- |
| 1 | Python for AI | Dave Ebbelaar | The Python you actually use in AI projects |
| 2 | FastAPI | Corey Schafer | Every AI feature ends up behind an API |
| 3 | Intro to LLMs | Andrej Karpathy | A mental model of what you're building on |
| 4 | RAG | Krish Naik | Make the model answer from your own data |
| 5 | AI Agents | Marina Wyss | LLMs that plan, call tools and loop |
| 6 | LLMOps | Josh Tobin (Full Stack Deep Learning) | Testing, evaluating and running it in production |

## 1. Python for AI — Dave Ebbelaar

**Watch:** *Python for AI – Full Beginner Course* — https://www.youtube.com/watch?v=ygXn5nV5qFc

Dave is the founder of Datalumina, and this course is aimed squarely at people who want Python for AI work rather than Python in general. It comes with an online handbook holding the links and code snippets, so you're not pausing the video to copy code.

**What to take away:** environments, packages, working in VS Code and notebooks, and the core language features you'll lean on in every later step.

**Skip it if:** you already write Python professionally. Jump to step 2.

## 2. FastAPI — Corey Schafer

**Watch:** *Python FastAPI Tutorial* series (Corey Schafer's channel, 2026)

An LLM feature isn't a product until something can call it. FastAPI is the default way to put a Python model or pipeline behind an HTTP endpoint, and Corey is one of the clearest teachers on YouTube. The series builds a full app step by step: routes, automatic docs at `/docs`, CRUD, auth, async and deployment. It installs with `uv` as well as `pip`.

**What to take away:** Pydantic models for request and response validation, async endpoints, and project structure with `APIRouter`. You'll reuse all three in steps 4–6.

## 3. Intro to Large Language Models — Andrej Karpathy

**Watch:** *Intro to Large Language Models* (1 hour) — https://www.youtube.com/watch?v=zjkBMFhNj_g

This is the one-hour version of a talk Karpathy gave on LLMs. It covers what a model actually is (a parameters file plus code to run it), how pretraining and fine-tuning differ, scaling laws, the "LLM as an operating system" idea, and a solid section on security: jailbreaks, prompt injection and data poisoning.

**What to take away:** why models hallucinate, why context matters so much, and why prompt injection is a real threat once you connect tools in step 5.

**Going deeper:** Karpathy's later *Deep Dive into LLMs like ChatGPT* is the longer, more complete version.

## 4. RAG Crash Course — Krish Naik

**Watch:** *Complete RAG Crash Course With LangChain in 2 Hours* — code at https://github.com/krishnaik06/RAG-Tutorials

Retrieval-Augmented Generation (RAG) is the most common pattern in production AI apps today: before the model answers, you fetch the relevant chunks from your own documents. You get domain-specific answers without retraining anything. Krish builds the whole pipeline in LangChain, and the repo lets you run each step yourself.

**What to take away:** loading and chunking documents, embeddings, a vector store, a retriever, and the prompt that ties them together.

## 5. AI Agents — Marina Wyss

**Watch:** *AI Agents in 38 Minutes – Complete Course from Beginner to Pro* — on her channel, https://www.youtube.com/@MarinaWyssAI

Marina covers a lot in a short time: what an agent is, when you actually need one, design patterns such as reflection and tool use, multi-agent systems, memory, guardrails and evaluation. There's also a written version on Medium (*AI Agents: Complete Course*) if you'd rather read.

**What to take away:** most problems need a workflow, not an autonomous agent. Start simple, and add agency only where the task really needs it.

**Next:** her *Context Engineering* course video is a strong follow-up.

## 6. LLMOps — Josh Tobin (Full Stack Deep Learning)

**Watch:** *LLMOps* lecture from the Full Stack LLM Bootcamp (~49 min) — slides and notes at https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/llmops/

This is where hobby projects become production systems. Josh, a former OpenAI research scientist, covers choosing a base model (proprietary or open source), managing prompts as you iterate, why testing LLMs is hard and what works anyway, evaluation metrics, deployment and monitoring, and test-driven development for LLM apps.

**A caveat:** the lecture is from 2023, so some of the tools mentioned have changed. The principles haven't, and they're the part that's worth your time.

**Going deeper:** Evidently AI's free *LLM evaluation for AI builders* playlist (about 3 hours, with code tutorials) is the hands-on follow-up for evals.

## Tie it together: one small project

Watching isn't learning. After step 4, build this and keep extending it through steps 5 and 6:

```python
# main.py — a minimal RAG endpoint; run with: uv run fastapi dev main.py
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="docs-qa")


class Question(BaseModel):
    text: str
    top_k: int = 4


class Answer(BaseModel):
    answer: str
    sources: list[str]


@app.post("/ask", response_model=Answer)
async def ask(q: Question) -> Answer:
    chunks = retriever.search(q.text, k=q.top_k)       # step 4: your vector store
    context = "\n\n".join(c.text for c in chunks)
    reply = await llm.generate(                         # step 3: know what this does
        system="Answer only from the context. Say 'I don't know' otherwise.",
        user=f"Context:\n{context}\n\nQuestion: {q.text}",
    )
    return Answer(answer=reply, sources=[c.source for c in chunks])
```

Then grow it:

- **Step 5:** give the endpoint a tool, such as a search over a second data source, and let the model decide when to use it.
- **Step 6:** write 20 question/expected-answer pairs and run them on every change. That's your first eval suite.

Put it on GitHub with a README covering what broke and how you fixed it. It's worth more in an interview than any certificate.

## Start tonight

Pick one video and watch it.

---

*Which one are you starting with? Let me know on [LinkedIn](https://www.linkedin.com/in/eduardolucas40/) or on [Instagram](https://www.instagram.com/eduardolucas.dev/).*
