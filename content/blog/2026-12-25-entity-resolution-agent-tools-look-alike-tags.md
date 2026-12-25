---
title: "Entity Resolution for Agents: Right Tag, Wrong Substation"
description: "Two substations share a tag called Feeder 3 CB, and a field-ops agent reads the wrong one. Why agents must resolve the exact asset before any tool read."
date: 2026-12-25
time: "08:35"
tags: [agentic ai, data pipelines, entity resolution, forward deployed engineer, build in public]
course: forward-deployed-engineer-30hr
---

The seventh Industry Playbook went out on LinkedIn this morning. It is about a failure that looks like a model problem and is really a data problem: two things with the same name, and an agent that cannot tell them apart.

Like the earlier playbooks, this is an industry scenario, not a client story. A utility pilots a field-ops agent. It reads SCADA alarms, the historian and switching procedures, then drafts next steps for the crew. The demo is sharp. In week two, a dispatcher catches it quoting a breaker state from the wrong substation.

Both substations label it `Feeder 3 CB`. Same name, different asset.

## What broke: tags indexed as text

The symptoms are the dangerous kind. The answer is fluent. It cites a real tag. It looks right. Errors cluster at sites with look-alike naming, and nobody can say which tag the agent actually read, because the traces logged the prompt, not the tag.

The first fix proposed is "a better prompt". It changes nothing, because the information the model needs was never in its context.

Four gaps sit underneath:

- **Tags indexed as text.** The tag list was exported and embedded without substation, bay or asset ID in the metadata. Similarity search cannot separate two identical strings.
- **No entity resolution.** The agent searched by label. Nothing pinned the crew's site and asset before the read.
- **Evals from one site.** The pilot set came from a single substation, so cross-site ambiguity was never tested.
- **No tag-level tracing.** Spans showed what was asked, not what was read.

This is not an exotic edge case. In IEC 61850-style tag paths, the logical-node part is standardised: `XCBR` is a circuit breaker at every site. Only the equipment prefix tells substations apart. Drop that prefix on the way into the index and every site looks the same.

## The fix: resolve the entity before any read

The playbook's answer starts at the first stage of the AI SDLC, the data pipeline, and works forward.

- **Data pipeline.** One canonical tag registry keyed to site + bay + asset ID, under a data contract with the SCADA team covering renames and new bays.
- **Agent build.** A resolver tool (exposed over MCP) takes the work order and crew location and returns the exact site and asset. Every historian and alarm read is hard-filtered to that asset's qualified tags. If the site is ambiguous, the agent asks instead of guessing. Any switching or isolation step needs explicit dispatcher sign-off.
- **Evals.** A golden set built from look-alike tags across sites. Score asset correctness, not fluency, and include cases where the right answer is a clarifying question.
- **Tracing.** Every answer logs the fully qualified tag it read. No qualified tag in the trace, no answer shown.
- **CI/CD and monitoring.** Registry changes pass the eval gate first. Alert when a cited tag is not at the crew's site.

The core rule fits in a few lines:

```python
asset = resolve_asset(work_order, crew_location)   # site + bay + asset ID
if asset is None or asset.ambiguous:
    return ask_dispatcher("Which site and bay?")
reading = historian.read(tags=registry.tags_for(asset.id))  # hard filter, not similarity
```

The order matters. Resolve, then read, then generate. Retrieval by similarity is fine for procedures. It is the wrong tool for picking a physical asset.

## Why this is the Forward Deployed Engineer's job

No framework ships with your utility's naming quirks. Someone has to sit with the control room until "Feeder 3" means exactly one thing, and then turn every quirk into a registry rule and an eval case. That is the work I mean when I talk about forward deployed engineering, and it is the spine of the [Forward Deployed Engineer programme](/courses/forward-deployed-engineer-30hr).

In the training room, the question "two sites, one tag name: which one does your agent read?" goes quiet fast. Most teams have never checked.

The lesson to carry away: if two things can share a name, your agent needs an ID, not a better prompt.

## Try it yourself

Take any agent or RAG workflow that looks things up by name: customers, products, servers, files. In under an hour:

1. Search your source data for duplicate names across different owners, sites or accounts. Count them.
2. Check what metadata reaches the retriever. Is the unique ID there, or only the label?
3. Write three eval cases where two entities share a name, and one where the right answer is "which one do you mean?"
4. Log the resolved ID with every tool call, then run the cases.

If step 1 finds duplicates and step 2 finds only labels, you have this bug already.
