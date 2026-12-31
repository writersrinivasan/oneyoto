---
title: "Agent Decision Records: An Explanation Is Not Evidence"
description: "An examiner asks why a claims agent recommended a denial. The logs hold a prompt and an answer. Why agents need a decision record written at decision time."
date: 2026-12-31
time: "09:50"
tags: [agentic ai, observability, audit trail, tracing, build in public]
course: forward-deployed-engineer-30hr
---

The fourteenth Industry Playbook went out this morning, our first for a US insurer. Yesterday's journal was about tracing which input went into an agent's output. This one is the question that comes after: months later, someone with authority asks you to prove why the agent recommended what it did. Most teams can tell the story. Very few can show the evidence.

As always, the playbook is a composite scenario, not a client story. A mid-size US insurer runs a claims-triage agent. It reads the claim file, pulls the policy wording and recommends pay, reduce or deny. An adjuster makes the call. Months later a market conduct examiner picks one denied claim and asks three things: which wording, which facts, which version of the agent?

## What broke: chat logs, not decision records

The team had logs. They held the prompt and the answer. They did not hold what was retrieved, which policy edition the agent read, or what the coverage and fraud-score lookups returned. The prompt and the model had each changed since, and nothing was version-stamped. Traces expired after 30 days, the vendor default. Claims get examined years later.

Four gaps, none of them about the model:

- **Logging for debugging, not for defence.** Nothing tied a recommendation to its claim, its evidence and its adjuster.
- **Unversioned policy retrieval.** Forms and endorsements were indexed without edition dates, so the wording in force on the date of loss could not be shown.
- **Tool results not captured.** The lookups ran, but their outputs lived only in memory for that run.
- **Retention set by the vendor.** The records policy of an insurer and the default of a tracing tool are not the same thing.

## The tempting fix: ask the model to explain

The first suggestion in the room is always the same: re-run the claim and ask the model why. It feels like an answer. It is not one.

An explanation generated today is written by today's prompt, today's model and today's index, about a decision made by different versions of all three. At best it is a plausible reconstruction. At worst it is a confident story about evidence the original run never saw. In an audit, only what was written at decision time counts.

## The fix: one decision record per recommendation

The playbook's architecture comes down to one artefact. Every recommendation produces a decision record, written by the pipeline, not by the model, at the moment the recommendation is made:

```json
{
  "claim_id": "...",
  "recommendation": "deny",
  "reasons": [{ "text": "...", "evidence_id": "policy:form-x:ed-2025-04:sec-3.2" }],
  "tool_results": { "coverage_lookup": {}, "fraud_score": {} },
  "versions": { "prompt": "...", "model": "...", "guidelines": "..." },
  "adjuster": { "decision": "...", "override_reason": "..." }
}
```

Three rules hold it together. Policy retrieval is filtered by the date of loss, so the evidence ID points at the edition actually in force. Every reason must carry an evidence ID, and a reason without one is dropped, not shown. The record goes into append-only storage on the insurer's retention schedule.

The rest of the SDLC protects that record. CI blocks a release if any required field is missing. Evals check that evidence IDs resolve to the right edition, sliced by line and state. Monitoring tracks the share of records you can replay, and runs a quarterly mock exam on random claims. Every adjuster override becomes an eval case.

## Why it matters

Regulators are already asking. NAIC's adoption map shows 30 US jurisdictions have adopted its model bulletin on insurers' use of AI. But the lesson is not about insurance. Any agent that recommends something a human acts on, a refund, a credit limit, a hiring shortlist, will one day be asked to show its work.

The test I give every Forward Deployed Engineer: can you replay any agent decision in five minutes? It is part of the production module in our [Forward Deployed Engineer programme](/courses/forward-deployed-engineer-30hr).

## Try it yourself

Pick one agent you run that recommends or decides something. In under an hour:

1. Choose one decision it made last week.
2. Try to reconstruct, without re-running the agent: the exact inputs retrieved, every tool result, and the prompt and model versions.
3. Write down each field you could not recover. That list is your decision-record schema.
4. Add a check that fails the run if any of those fields is empty, and set the store's retention to your records policy, not the vendor default.

An explanation is what the agent says now. A record is what it did then.
