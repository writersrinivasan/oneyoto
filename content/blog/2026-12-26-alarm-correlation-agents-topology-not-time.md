---
title: "Alarm Correlation Agents: Close in Time, Not in Topology"
description: "A NOC agent merges a fibre cut and a power failure into one incident and sends the wrong crew. Why alarm correlation needs topology, not timestamps."
date: 2026-12-26
time: "07:45"
tags: [agentic ai, mcp, data pipelines, ai evals, telecom, build in public]
course: agentic-ai-developer-60hr
---

The ninth Industry Playbook went out on LinkedIn this morning. It is another failure that gets blamed on the model and lives somewhere else: two faults that happen at the same time, and an agent that has no way to know they are unrelated.

As with every playbook, this is an industry scenario, a composite, not a client story. A telecom operator pilots an agent in its network operations centre. It groups incoming alarms, proposes a root cause and drafts the dispatch. On night three, a fibre cut and a power failure hit neighbouring sites within minutes of each other. The agent builds one cluster. The power fix it proposes is right. It is attached to the fibre incident, and the wrong crew goes out.

## What broke: grouping by time and wording

The symptoms are the quiet kind. The clusters look plausible: same time window, similar alarm text. Errors spike during alarm storms, which is exactly when the NOC needs the agent most. Engineers start splitting the agent's clusters by hand and nobody files it as a bug. And when someone asks why two alarms were grouped, there is no answer, because the traces logged the prompt, not the evidence.

The first instinct is to tune the prompt. It does nothing, because the fact the agent needs, that these two sites share no link, was never in its context.

Four gaps sit underneath:

- **Alarms without topology.** The feed carried timestamp, text and device. No site, no ring, no parent link.
- **Grouping by similarity.** With no graph to query, the agent did the only thing it could: clustered by time and wording.
- **Single-fault evals.** The pilot set had one root cause per storm. Two overlapping faults were never tested.
- **No cluster-level trace.** Nothing recorded which alarms and links justified each grouping.

The timing of this topic is not an accident. TM Forum's 2026 Agentic NOC Catalyst made cross-domain fault correlation its first use case. It is the obvious first job for an agent in network operations, and the obvious first place to get burned.

## The fix: make grouping a graph query

The playbook starts at the data layer and works forward through the AI SDLC.

- **Data pipeline.** Every alarm is enriched from live inventory with site, ring and parent link before the agent sees it. Orphan alarms that cannot be joined get flagged, not passed through.
- **Agent build.** A topology tool exposed over MCP returns the upstream path and shared dependencies for any set of alarms. The agent outputs a cluster plus the shared link behind it. Two roots? It says two. Dispatch stays with the NOC engineer.
- **Evals.** Replayed storms where two faults overlap in time but not in topology. Score cluster purity, not how convincing the root-cause text reads.
- **Tracing.** Every cluster is traced to the alarms and topology path behind it.
- **CI/CD and monitoring.** Inventory or enrichment rule changes re-run the storm evals. Alert when engineers start splitting or merging the agent's clusters, and turn every correction into an eval case.

The rule at the centre is simple enough to write down:

```python
path = topology.shared_dependencies(alarms)   # MCP tool, graph query
if not path:
    return separate_clusters(alarms)          # close in time is not evidence
cluster = Cluster(alarms, root_link=path.root)
```

Time proximity can suggest a candidate group. Only a shared link or node can confirm it.

## Why it matters: the agent was missing a map

This is the pattern I see most in the training room: teams tune the prompt when the agent is missing a map. The model reasoned correctly over what it was given. What it was given was a list of events with clocks on them, and from a list like that, "these happened together" is the most reasonable guess.

Owning that gap, the enrichment, the tool contract, the eval set that includes the hard overlapping case, is core work for an Agentic AI Developer, and it is what the [Agentic AI Developer programme](/courses/agentic-ai-developer-60hr) builds toward: agents whose reliability comes from their data and tools, not from a lucky prompt.

The lesson to carry away: correlation in time is a hint; correlation in structure is evidence. Give your agent the structure.

## Try it yourself

Pick any agent or pipeline that groups events: alerts, support tickets, log errors, transactions. In under an hour:

1. Write down what fields actually reach the grouping step. Is there any structural link (service, host, account, dependency), or only time and text?
2. Build two test cases where unrelated events land inside the same time window with similar wording.
3. Run them. Count how often they get merged.
4. Add one structural check before merging, even a hard-coded dependency map, and run the cases again.

If step 1 shows only timestamps and text, your agent is guessing during every storm.
