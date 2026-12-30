---
title: "Provenance Tracing: Right Packet, Wrong Patient's Report"
description: "A prior-auth agent attaches another patient's report and logs only 'submitted'. Why agents need identity in state and one trace span per input they use."
date: 2026-12-30
time: "08:13"
tags: [agentic ai, observability, tracing, llmops, build in public]
course: llmops-mlops-engineer-40hr
---

The twelfth Industry Playbook went out on LinkedIn yesterday morning, and a few hours later I closed the final day of our three-day AI DLC programme at Hexaware. The playbook was about an agent nobody could audit. The last stretch of the programme was about observability and evals, and the advice I left the room with was to trace one request from start to finish.

As always, the playbook is an industry scenario, a composite, not a client story. A hospital revenue-cycle team uses an agent to assemble prior-authorization packets: the order, the notes, the imaging report, the payer form. One packet reached the payer with another patient's imaging report attached. The agent's log said one thing: `packet submitted`.

## What broke: identity was read once, then dropped

Walk the steps and the cause is ordinary. The agent read the patient ID at the start of the run. Downstream, the document tool took a free-text query, so the agent searched for the report by name and date of birth. Two patients matched. It took the first.

The first proposed fix is always "add a sentence to the prompt". It changes nothing. The model was not the problem. Four engineering gaps were:

- **Identity not in state.** The patient ID existed at step one and nowhere after it.
- **Tools accepted loose keys.** The document tool never required a patient or encounter ID.
- **No look-alike evals.** The test set had no two patients sharing a name and date of birth, so the bug could never show up in testing.
- **No per-attachment trace.** One log line per packet. Nothing recorded which document, from which patient, went into it.

Most packets were fine, so the failure looked random. It was not random. It was invisible.

## The fix: carry the ID, check the ID, trace the ID

The playbook's architecture comes down to one rule: identity is carried, checked and traced at every step, and a deterministic check, not the model, decides whether a packet can be sent.

- **Data pipeline:** key every document by patient ID and encounter ID, never by name.
- **Agent build:** patient and encounter ID live in typed graph state and are required arguments on every tool call.
- **Evals:** add look-alike patients to the golden set, and score identity per attachment, not per packet.
- **Tracing:** one span per attachment, logging document ID and patient ID, no names. Store the trace ID with the submitted packet.
- **CI/CD:** any identity mismatch in evals blocks the merge.
- **Monitoring:** a mismatch blocks submit, alerts, and becomes a new eval case. Staff sign off before anything goes out.

The check before submit is small:

```python
for doc in packet.attachments:
    span.log(doc_id=doc.id, patient_id=doc.patient_id)
    if doc.patient_id != state.patient_id:
        block_submit(packet, reason="identity mismatch")
```

The timing matters too. From 1 January 2027, CMS requires impacted US payers to run a FHIR Prior Authorization API. More packets will move machine to machine, with fewer people looking at each one. Every attachment needs a trace.

## Why it matters: you cannot fix what you cannot name

On the last day at Hexaware, the questions covered embeddings, RAG, tool routing, tokens, observability and evals. They sound like six topics. They are six views of one agent request. And the honest test of whether you understand that request is simple: when the answer is wrong, can you say which step failed and which input caused it?

Showing the final output is easy. Showing every input behind it is the hard part, and that gap is what the [MLOps & LLMOps Engineer programme](/courses/llmops-mlops-engineer-40hr) is built around: tracing, eval gates and monitoring as part of the build, not added after an incident.

The lesson to carry away: for any agent output, be able to name every input that went into it. If your trace cannot do that, your log is a receipt, not an audit trail.

## Try it yourself

Take any agent you have built that pulls documents or records before it answers. In under an hour:

1. Pick one real run and try to list every document or record that went into the final output, by ID. Note where you had to guess.
2. Find each tool that looks something up by a loose key (name, title, free text) and make the entity ID a required argument.
3. Add one span per retrieved item that logs its ID and the entity it belongs to.
4. Write two look-alike test cases (same name, different ID) and add a check that fails the run if any retrieved item belongs to the wrong entity.

If step 1 took guesswork, that is the step to fix first.
