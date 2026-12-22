---
title: "Agent Cost Tracing: Give Your LLM Bill Line Items"
description: "A telecom support agent's cost per ticket triples overnight and nobody can say which step burns it. Why agents need per-span cost tracing and token budgets."
date: 2026-12-22
time: "10:30"
tags: [agentic ai, observability, llmops, opentelemetry, build in public]
course: agentic-ai-developer-60hr
---

The fourth Industry Playbook went out on LinkedIn this morning. It is about a question most agent teams cannot answer: which step of your agent spent the money yesterday?

As with the earlier playbooks, this is an industry scenario, not a client story. A telecom operator runs a support agent for billing disputes and plan changes. It classifies the ticket, looks up the account, checks the outage map and drafts the reply. One morning, cost per ticket has tripled. Replies still look fine. Resolution quality looks normal. The only signal is the LLM invoice.

## What broke: a partial page and a polite loop

A billing API change made the account lookup return partial pages. The agent did what a reasonable agent does with incomplete data: it called the tool again. And again. Each time it re-read the whole conversation, so every retry cost more than the last.

Nothing errored. No test failed. The agent wasn't wrong, it was expensive, and nobody could see where.

Four gaps let that happen:

- **No span-level tracing.** Logs existed per service, not one trace per ticket. Nobody could see plan, then tool, then retry, then reply as one story.
- **No cost attribution.** Tokens were counted per API key, not per node, tool or intent. The spend had no line items.
- **No loop or budget guard.** The graph had no max-iteration cap and no per-ticket token budget.
- **No tool contract tests.** The billing API changed shape and nothing in CI checked the tool's output schema.

The first fix on the table was "switch to a cheaper model". It would have lowered the bill a little and left the loop exactly where it was. Same pattern as the earlier playbooks: the failure sits in an SDLC stage, not in the LLM.

## The fix: one trace per ticket, cost on every span

The core move is to treat every ticket as one trace. Intake opens the root span with the ticket ID and intent. Every plan step, tool call, retrieval and reply becomes a child span carrying tokens, cost, latency and retry count. The OpenTelemetry GenAI conventions give you standard `gen_ai.*` attribute names for model and tool calls, so the data lands the same way whichever tracing backend you use.

Once cost lives on spans, "cost per ticket" stops being one number. You can group it by intent and by node, and the looping billing lookup shows up as the tallest bar the same morning.

Then stop the loop from running away in the first place:

```python
if state.steps >= MAX_STEPS or state.tokens_used >= TICKET_BUDGET:
    return escalate(state, reason="budget", trace_id=state.trace_id)
```

Two more changes close the gap. The tool owns pagination, so the agent never sees a half page and never has to decide whether to ask again. And the billing tool gets a contract test that runs on every API change, so a shape change fails in CI instead of on the invoice.

## Why cost belongs in your evals

The part I find most teams skip: evals that assert cost and step count per test case, not just answer quality. An agent that gives the right reply in eleven tool calls should fail the same way an agent that gives the wrong reply does. Put the threshold in the test, block the merge if cost per case regresses, and replay last week's most expensive traces as regression cases.

That is why I frame this as developer work rather than an ops add-on. Budgets, spans and contract tests are part of the agent's design, the same way error handling is. It is a big part of what we build in the [Agentic AI Developer programme](/courses/agentic-ai-developer-60hr). When an agent misbehaves, the first thing I ask for is one trace. If there isn't one, that is the first fix.

The lesson to carry away: a total tells you that you have a problem, a span tells you where.

## Try it yourself

Take any agent you have running, even a toy one. In under an hour:

1. Wrap each LLM call and each tool call in its own span (OpenTelemetry, Langfuse or LangSmith all work), with one root span per request.
2. Record input tokens, output tokens and a computed cost on every span.
3. Run ten requests and rank the spans by cost. Note which node tops the list.
4. Add a max-step cap and a per-request token budget, then write one test that fails if a known request exceeds either.

If you can't answer step 3 today, you have found the gap before your invoice does.
