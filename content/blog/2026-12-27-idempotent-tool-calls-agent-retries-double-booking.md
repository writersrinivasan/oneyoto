---
title: "Idempotent Tool Calls: One Agent Decision, Two Bookings"
description: "A logistics agent's booking call times out after success, three layers retry, and one decision becomes two bookings. Why write tools need idempotency keys."
date: 2026-12-27
time: "09:00"
tags: [agentic ai, tool calling, idempotency, ai evals, build in public]
course: forward-deployed-engineer-30hr
---

The tenth Industry Playbook went out on LinkedIn this morning, and it is the one failure I would put in front of every team before they let an agent touch a real system: the call that succeeded, timed out anyway, and got retried.

As always, this is an industry scenario, a composite, not a client story. A freight forwarder pilots an agent for missed vessel cut-offs. A container misses its sailing; the agent finds the next one, re-books with the carrier and updates the customer. On a peak night the carrier's booking API accepts the request, then the response times out. The SDK retries. So does the framework. One re-booking decision becomes two containers on two vessels, and two invoices.

## What broke: the trace said everything was fine

The nasty part is how clean it looks. The trace shows one decision and two successful tool calls. Nothing errored. Duplicates cluster on slow carrier APIs and peak nights, and ops finds them days later, in the carrier invoices.

The first proposed fix is usually "retry less". That trades one bug for another: now the real timeouts, the ones where the booking never landed, go unhandled.

Four gaps sit underneath:

- **No idempotency key.** `book_freight()` received the same inputs twice and created two bookings. Nothing in the call named the intent.
- **Three layers retrying.** The SDK, the framework and the planner each retried on timeout. Nobody owned retries.
- **Checkpoint before the write.** On resume, the graph replayed from a state saved before the side effect happened.
- **Happy-path evals.** No test case ever replayed a timeout-after-success.

The model was not the problem. The tool contract was. Nobody had asked the basic question: which of these tools change something in the real world?

## The fix: the model decides, the tool does it exactly once

The playbook's architecture comes down to one line: the model decides, deterministic tools with contracts do the work, exactly once.

- **Tag every tool read or write.** Reads can be retried freely. Writes get a contract.
- **An idempotency key on every write.** Key it on run, step and intent. A repeat call with the same key returns the first result instead of creating a second booking.
- **One retry owner.** Pick a single layer. Turn retries off everywhere else.
- **Verify before any retry.** On a timeout, ask the carrier whether the booking exists before trying again.
- **Checkpoint after the write,** so a resumed graph sees that the side effect already happened.
- **Human approval on spend** above a cost threshold.

In code, the shape is small:

```python
key = f"{run_id}:{step_id}:{intent.id}"
if (prior := store.get(key)):
    return prior                       # repeat call: return the first result
try:
    result = carrier.book(intent, idempotency_key=key)
except Timeout:
    result = carrier.find_booking(ref=intent.id)   # verify, don't retry blind
    if result is None:
        raise                          # the one retry owner decides
store.put(key, result)
```

The rest of the AI SDLC follows. Evals replay timeout-after-success and assert one booking per intent. Traces count retries per layer and flag any key seen twice. Fault-injection evals block the merge in CI. A daily job reconciles agent actions against carrier invoices, and every unwind becomes a new eval case.

The timing is not an accident either. The AWS Well-Architected Agentic AI Lens lists idempotent task execution as a reliability best practice. It is now on the checklist, not just in distributed-systems folklore.

## Why it matters: agents make old bugs cheap to trigger

None of this is new to anyone who has built payment systems. What is new is how many people now wire write tools into agents without that background, and how easily an agent stack ends up with several layers that each retry on their own.

The pattern I see most in the training room: teams harden the prompt and leave the write tools naked. The person who closes that gap is usually the one sitting with the ops desk, reading invoices next to traces. That is the job the [Forward Deployed Engineer programme](/courses/forward-deployed-engineer-30hr) trains for.

The lesson to carry away: retries are safe only for calls that are safe to repeat. Make every write tool one of them before your agent goes live.

## Try it yourself

Take any agent or workflow you have that calls an external API. In under an hour:

1. List every tool and mark it read or write. Be honest about the writes (emails, tickets, payments, bookings).
2. For each write, find every layer that retries on timeout: HTTP client, SDK, framework, your own loop.
3. Write a mock that performs the side effect and then raises a timeout. Run one agent turn against it and count the side effects.
4. Add an idempotency key and a verify-before-retry check to that one tool, and run the mock again.

If step 3 counts more than one, your agent already has this bug. It just has not met a slow API yet.
