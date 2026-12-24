---
title: "Online Evals: Your Agent Passed Launch. Is It Still Right?"
description: "A retail product-Q&A agent stays green on a frozen eval set while the catalogue moves on. Why agents need online evals, freshness alerts and a feedback loop."
date: 2026-12-24
time: "13:12"
tags: [agentic ai, ai evals, llmops, observability, build in public]
course: agentic-ai-developer-60hr
---

The sixth Industry Playbook went out on LinkedIn this morning. It is about the part of the agent lifecycle that starts after the launch party: knowing whether the agent is still right, not just whether it is still up.

As with the earlier playbooks, this is an industry scenario, not a client story. An e-commerce team ships a product-Q&A agent. It answers specs, compatibility and return windows straight from the catalogue. Launch week, it is accurate and the eval suite is green.

Three months later the catalogue has turned over. New SKUs, revised specs, festive bundles. The agent is confidently answering about products that have changed. And every eval still passes.

## What broke: everything was frozen except the catalogue

The symptoms look harmless one at a time. Answers quote specs that were revised weeks ago. New SKUs get "I couldn't find that product". The latency and error dashboards are all healthy. The offline evals pass, because they never changed either.

Four gaps sit underneath:

- **A silent index failure.** The re-index job skipped deltas. There was no freshness metric, so nothing looked wrong.
- **An eval set frozen at launch.** It was built on the launch catalogue and launch-week questions, so by design it could not see drift.
- **No online evals.** Monitoring tracked uptime, not answer quality on live traffic.
- **Feedback that went nowhere.** Thumbs-downs and human handoffs were logged and never turned into test cases.

The model was not the problem. Nobody was watching production. An offline eval tells you the agent was ready to ship. It cannot tell you it is still right.

I wrote about keeping a RAG index fresh on my own site a few days ago. This is the other half of that problem: even with a fresh index, you need a signal that tells you when answers go wrong, and a test suite that moves with the world.

## The fix: treat quality as a live signal

The playbook's answer is to make freshness and quality things you measure every day, not boxes you tick at launch.

- **Data pipeline.** Catalogue change events trigger an incremental re-index, with a freshness SLA per category. An empty delta fails loudly instead of passing quietly.
- **Agent build.** Price, stock and returns come from live tools, never from the index. Every answer cites the SKU and catalogue version it used. If the source is stale, the agent checks live or hands off to a human.
- **Tracing.** Every answer is traced to the index snapshot it read, with source age on the span.
- **Online evals.** Cheap code checks run on all traffic. An LLM judge scores a sample. Arize's docs suggest 5 to 10 percent of production traffic as a starting point for judge-based online evals.
- **The loop.** Every thumbs-down and every fallback becomes a candidate eval case next week. The golden set is rebuilt monthly from real customer questions.

The code check is the cheapest win. If an answer cites a catalogue version older than the current one for that SKU, flag it:

```python
if answer.cited_version < catalogue.current_version(answer.sku):
    alert("stale_citation", sku=answer.sku, trace_id=trace.id)
```

No LLM needed. It runs on every answer and costs almost nothing.

## Why this is the developer's job after launch day

In the playbooks so far, the failure keeps landing in an SDLC stage, not in the model. This one lands in the last stage, monitoring and improvement, which is also the one most teams leave to "ops later".

In the training room, the pattern I see most is that teams watch latency and errors closely, but not whether the answers are still correct. That is a gap in ownership, not tooling. The Agentic AI Developer owns the loop, not just the graph: traces, online evals, alerts and the feedback path back into the test set. That loop is a core thread of the [Agentic AI Developer programme](/courses/agentic-ai-developer-60hr).

The lesson to carry away: an eval set that never changes measures your launch, not your agent.

## Try it yourself

Take any RAG or agent workflow you run, even a personal one. In under an hour:

1. Add a `source_version` or `last_updated` field to what your retriever returns, and log it with every answer.
2. Write a plain-code check that flags answers built on a source older than your freshness limit.
3. Pull the last twenty real questions from your logs and compare them with your eval set. How many look like nothing in it?
4. Turn the three worst real questions into eval cases and run the suite again.

If step 3 surprises you, your eval set is measuring last quarter.
