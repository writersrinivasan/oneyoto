---
title: "Per-Slice Evals: Green on Average, Red on the Slice"
description: "A claims-triage agent aces its demo set, then misroutes flood claims in peak season. Why one average eval score hides failure, and how to gate per slice."
date: 2026-12-21
time: "09:38"
tags: [agentic ai, ai evals, llmops, forward deployed engineer, build in public]
course: forward-deployed-engineer-30hr
---

This morning the third Industry Playbook went out on LinkedIn. It is about the most comfortable number in any agent project: the average eval score.

Like the last two, the playbook is built around an industry scenario, not a client story. A mid-size insurer ships a claims-triage agent. It reads first notice of loss (FNOL) notes, photos and the policy record, then routes each claim to a queue. The pilot score looks excellent. Then the monsoon arrives, flood claims surge, and many of them land in the wrong queue. The dashboard average stays green while adjusters drown.

The model didn't change. The eval set never matched reality.

## What broke: a tidy golden set and one global metric

The demo cases were hand-picked: clean, English, motor claims. No seasonal peak, no long-tail perils, no messy OCR, no multi-party claims, no vernacular notes. Every one of those showed up in production at once.

Then a single accuracy number did the rest of the damage. If flood claims are a small share of the eval set, the agent can fail most of them and the average barely moves. The metric was telling the truth about the wrong population.

Two smaller gaps made it invisible for longer. The LLM judge scoring the outputs had never been checked against adjuster decisions, so its scores ran optimistic. And production traces carried no peril or channel tag, so nobody could see where the errors clustered.

The fix that lands on the table first is "try a newer model". It cannot work, because nothing about the model is wrong. That is the point I keep making in this series: the failure sits in an AI SDLC stage, not in the LLM.

## The fix: slice tags, per-slice golden sets, worst-slice gates

The playbook's answer runs end to end, but the core is three moves.

**Tag every claim at intake.** Peril, season, channel, language, region. These tags are the dimensions you will slice on later, so they have to exist from the data pipeline onwards, and they travel on every trace.

**Build a golden set per slice.** Sample from closed claims with known outcomes, mask PII first, and refresh the sets before each peak season, not after it. Adjuster overrides in production become new golden cases, tagged by slice, before the next release.

**Gate on the worst slice, not the average.** The CI check on every pull request runs the per-slice suite, and the release fails if any slice drops below its threshold:

```python
scores = run_evals(golden_sets)          # {"motor/en": 0.95, "flood/ta": 0.61, ...}
worst = min(scores, key=scores.get)
assert scores[worst] >= THRESHOLD[worst], f"Blocked by slice {worst}"
```

Then calibrate the judge. Score a sample with the LLM judge and with adjusters, compare, and only trust the judge on slices where it agrees with them. A judge nobody has checked is just a second optimistic dashboard.

Before live routing, the agent runs in shadow mode against real claims, and monitoring alerts when the input mix shifts, because a change in the mix is often the first sign a slice is about to matter.

## Why this is forward deployed work

None of this needs a better model. It needs someone who sits with adjusters, learns which claims are hard and why, and turns that judgement into slices and test cases. That is the job of a forward deployed engineer, and it is what we train for in the [Forward Deployed Engineer programme](/courses/forward-deployed-engineer-30hr).

It is also why, when a team shows me an agent, the first thing I ask to see is the eval set, not the prompt. The prompt tells me what they hoped for. The eval set tells me what they checked.

One more thing I took from this morning: I read the analytics for the first two playbooks. The one that drew the most comments closed with a concrete diagnostic question rather than an open one. So today's closes with one too: which slice would break your agent first, season, language or channel?

The lesson to carry away: an average score answers "is it good?", and production asks "is it good for this case?".

## Try it yourself

Take any agent or LLM feature with an eval set. In under an hour:

1. Pick two or three dimensions your real inputs vary on (language, channel, input length, category).
2. Tag each case in your eval set with those dimensions. Note which slices have fewer than ten cases.
3. Rerun your evals and report the score per slice, not just the overall number.
4. Change your pass rule to fail if the worst slice is below threshold.

If a slice you care about has almost no cases, you have found the gap before your users do.
