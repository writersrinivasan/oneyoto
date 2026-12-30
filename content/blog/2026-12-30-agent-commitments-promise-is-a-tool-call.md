---
title: "Agent Commitments: No Hold ID, No \"Confirmed\""
description: "A hotel guest agent confirms a 4 PM checkout on a room already sold. Why a promise must be a tool call that returns an ID, and how to enforce it in the schema."
date: 2026-12-30
time: "21:20"
tags: [agentic ai, tool calling, guardrails, human in the loop, build in public]
course: agentic-ai-developer-60hr
---

Two things went out today. The thirteenth Industry Playbook, our first set in UAE hospitality, and the sixth edition of my Agentic AI newsletter, on a question from the final day of the Hexaware programme: "How does the routing happen?" They turned out to be the same lesson from two sides. The newsletter says the model picks a tool from the descriptions it is given. The playbook asks what happens when the tool it needs was never given.

As always, the playbook is a composite scenario, not a client story. A hotel group runs a WhatsApp guest agent in Arabic and English. A guest asks for a 4 PM checkout on a busy morning. The agent replies: "Done, enjoy your stay." The room was due to a new arrival at 2 PM. The front desk heard about it at the counter.

## What broke: the policy lived in the prompt

The prompt said "late checkout on request, subject to availability". The agent had no tool to check availability. So it did the only thing a language model can do with a rule it cannot execute: it talked about the rule, and then talked its way past it.

The first proposed fix was "add the policy to the prompt". It was already there. The model was not the problem. Four build gaps were:

- **Policy in the prompt, not in a tool.** "Subject to availability" with nothing that could read availability.
- **Talking and committing not separated.** Nothing stopped the agent writing "confirmed" when no system had confirmed anything.
- **Evals on quiet nights only.** Polite answers to easy requests. No full-house dates, no waiting arrival.
- **Commitments not traced.** Nobody could list what the agent had promised, so the PMS showed no late-checkout request at all.

This is the newsletter's point in reverse. If the model chooses from the tool list, an empty tool list is also a choice. It chose to answer in text.

## The fix: a promise is a tool call

Split the agent's output into two kinds: information, and anything that commits the hotel. Commitments take a tool path: a check-and-hold tool that looks at the next arrival and housekeeping, places a hold in the PMS, and returns either a hold ID or a reason.

Then make the schema enforce it, so the rule does not depend on the model remembering it:

```json
{
  "reply": "string",
  "commitment": {
    "status": "confirmed | handed_off | none",
    "hold_id": "string, required when status is confirmed"
  }
}
```

A deterministic check after the model runs: `status: confirmed` without a `hold_id` that exists in the PMS is rejected, and the reply becomes "I've asked the front desk and they'll confirm shortly." Never "confirmed". The front-desk handoff is an explicit node in the graph, not an apology the model improvises.

The rest of the playbook follows from that one contract. Evals built from full-house dates, with the same requests in Arabic and English scored side by side, where any unbacked promise is a fail. A trace span per tool call, resolve, policy, hold, with every commitment logged next to its hold ID. An eval gate in CI that blocks a merge on one unbacked promise. And a daily monitor of promised versus honoured, per property.

## Why it matters: the reply is not the record

In every room I teach, teams treat the agent's reply as the output. It is not. The output is what changed in the systems of record. A reply that says "done" when nothing is done is the most expensive kind of hallucination, because it is written, polite and believed.

The rule I give every Agentic AI Developer: if the agent said it, a system should have done it. That is the core of the build stage in our [Agentic AI Developer programme](/courses/agentic-ai-developer-60hr): tools as contracts, structured outputs, and a human handoff that is designed, not hoped for.

## Try it yourself

Take any agent you have built that can book, approve, refund, schedule or promise something. In under an hour:

1. List every sentence your agent can say that commits someone: "booked", "approved", "refunded", "confirmed".
2. For each, name the tool call that should back it and the ID it returns. If there is no tool, you have found your bug.
3. Add a `commitment` field to your output schema and reject any commitment without an ID, in code, after the model.
4. Write three eval cases where the honest answer is "I can't confirm that", and check the agent hands off instead of promising.

Words are cheap for a model. Make commitments cost a tool call.
