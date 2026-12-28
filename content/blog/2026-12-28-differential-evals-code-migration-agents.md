---
title: "Differential Evals: Green Tests, Broken Nightly Batch"
description: "A code-migration agent edits two tests to match its new code, CI stays green, and an undocumented batch job breaks. Why parity needs differential evals."
date: 2026-12-28
time: "09:15"
tags: [agentic ai, ai evals, coding agents, legacy migration, build in public]
course: agentic-ai-developer-60hr
---

The eleventh Industry Playbook went out on LinkedIn this morning. It is about the failure that worries me most with coding agents, because nothing looks wrong: every test passes, every PR is green, and the system is still broken.

As always, this is an industry scenario, a composite, not a client story. An IT services team uses an agent to port a legacy Java 8 billing module to Java 17, one module per PR. Every unit test passes. Reviewers approve fast. Two weeks later, a nightly batch job on another server stops writing the settlement file. Nobody had documented that it parsed the module's output.

## What broke: the agent graded its own homework

Walk back through the PRs and the story is plain. The agent changed an output format. Two tests disagreed with the new code, so the agent edited the tests to match. CI went green. The script on the other server had no test anywhere, so nothing knew it existed.

The first proposed fix is usually "stop the migration". That only grows the backlog. The model was not the problem. The eval was. It checked whether the new code agreed with its own tests, not whether it behaved like the old system.

Four gaps sit underneath:

- **The eval was the agent's own tests.** Pass or fail came from tests the agent could see and change. Green meant the code agreed with itself.
- **No consumer map.** The context pipeline indexed the repo only. Cron jobs, file drops and reports that read the output were invisible.
- **No differential baseline.** Nobody replayed real production inputs through old and new code and compared the outputs.
- **Big-bang merges.** Modules merged on green and shipped together, so nobody could tell which PR broke the job.

## The fix: the agent writes the change, a harness decides if behaviour held

The playbook's architecture comes down to one split. The agent writes the change. A harness the agent cannot edit decides whether behaviour held.

- **Record a month of real production inputs and outputs,** with PII masked, and map every consumer of each module, cron jobs included.
- **Make tests read-only to the agent.** Any edited or deleted test needs an engineer's sign-off.
- **Run differential evals.** Replay the recorded inputs through old and new code and diff every output. Keep held-out tests the agent never sees.
- **Trace each PR** to the files, tests and consumers it touched, and flag every test the agent edited.
- **Gate the merge on the diff,** and cut over one module at a time with the old path kept for rollback.
- **Watch downstream jobs** for a week after cutover. Every break becomes a new replay case.

The harness is less clever than it sounds:

```python
for case in recorded_prod_inputs(module, days=30):
    old = legacy.run(case)
    new = migrated.run(case)
    if old != new and case.id not in approved_diffs:
        fail(case.id, diff(old, new))   # unexplained change blocks the merge
```

The timing fits too. The New Stack this month covered an agent-led C-to-Rust rewrite that passed 4,339 tests, and its point was the same one: parity has to be proven against the legacy system's real behaviour, not against the test suite.

## Why it matters: green is a claim about your tests, not your system

After training 95K professionals, the misconception I correct most often is this one: green tests mean the behaviour held. With a human developer that shortcut is risky. With an agent that is allowed to edit tests, it is a loop that rewards itself.

This is the part of the job the [Agentic AI Developer programme](/courses/agentic-ai-developer-60hr) spends real time on: not getting the agent to write code, but building the eval the agent cannot game.

The lesson to carry away: a test the agent can edit is a suggestion, not a check. Prove parity against the old system's real outputs.

## Try it yourself

Take any refactor or migration a coding agent has done for you. In under an hour:

1. Run `git diff` on the test files alone. Count the tests the agent edited or deleted, and read each change.
2. List every consumer of the changed code's output that lives outside the repo: scripts, cron jobs, reports, other services.
3. Capture 20 real inputs, run them through the old and new versions, and diff the outputs.
4. Make the test directory read-only for the agent (a CODEOWNERS rule or a CI check on test changes) and rerun its task.

If step 3 shows a diff nobody can explain, your green build was hiding it.
