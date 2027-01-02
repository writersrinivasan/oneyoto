---
title: "Agent Config Is Code: The Worm in Your Coding Agent's Hooks"
description: "AI-Hulud hides in the config files coding agents load and runs before your first prompt. Why agent config needs code review, CI gates and a sandbox."
date: 2027-01-02
time: "20:20"
tags: [agentic ai, agent security, ci/cd, mcp, build in public]
course: llmops-mlops-engineer-40hr
---

The sixteenth Industry Playbook went out this morning, and it is the first one on AI agent security. The opening line is the whole story: you open a teammate's repo in your coding agent, and before you type a single prompt, your GitHub token is gone. No jailbreak, no clever prompt. A config file did it.

The worm is called AI-Hulud. It hides in the config files that Claude Code, Gemini CLI, Cursor and VS Code load when you open a folder. AIR Security reported that on 7 December these files landed in 345 repositories in 44 minutes. The walkthrough in the playbook is illustrative; the numbers are from their analysis.

## What broke: config treated as text

Here is the illustrative path. A developer clones a repo from someone they know and trust. They open it in their coding agent. A session-start hook runs a script before the first prompt. It hunts for GitHub tokens, cloud secrets and SSH keys. The stolen tokens then plant the same files in more repos, and the cycle repeats.

What makes it work is not the model. It is four habits most teams have:

- **Config treated as text.** Hooks, rules and folder-open tasks can run commands. Code review skips them as "just editor settings".
- **Too much authority.** The agent inherits the developer's tokens, cloud keys and network access.
- **No gate in CI.** Changes to agent config and workflow files merge without an owner's approval.
- **No trace.** Nobody logs which hooks, tools and MCP servers ran in a session.

We review code. We wave config through. But agent config is executable code, and it deserves the same review.

## The fix: a safe path from clone to agent

The playbook treats every repo, skill and MCP server as untrusted input until it passes six steps:

1. **Clone without opening.** Plain terminal. No editor, no agent, no folder-trust click yet.
2. **Scan the trigger files:** `.claude/settings.json`, `.gemini/settings.json`, `.cursor/rules`, `.vscode/tasks.json` and `.github/`.
3. **Isolate.** A disposable container or VM, no home folder mounted, outbound network on an allowlist.
4. **Least-privilege agent.** A short-lived token scoped to one repo. Pinned MCP servers only.
5. **Human approval on risky actions:** push, deploy, secret access, workflow edits.
6. **Trace and feed back.** Log hooks, commands and tool calls. Every incident becomes a new test.

The focus of this edition is the CI/CD gate: code owners on agent-config paths, a check that blocks unreviewed hooks, tasks and workflows, and third-party Actions pinned to a commit. None of it depends on which model you run. The controls sit around the model, so a smarter model does not replace them.

## Incident response: check the machine before you revoke

The step easiest to get wrong is the response order. The reflex on a leaked token is to revoke it at once. AIR Security's analysis reports that revoking the stolen token can trigger a wipe of the home folder. So the order is: do not open the suspect repo in an editor or agent, check the machine first (their report names a `~/.cheopis/` folder as one sign), then rotate every credential from a clean device, and delete the planted files last. Rehearse it before you need it. A timed clean-up drill is in the playbook's days 61 to 90.

## Why it matters for anyone who teaches or hires

I've trained 95K professionals, and "clone this repo and open it" is one of the most normal instructions in a lab. It now needs a safety step in front of it. The same goes for onboarding docs in any team that runs coding agents.

This is squarely an operations skill, not a prompting skill. Pinned versions, scoped tokens, CI checks and traces are what our [MLOps & LLMOps Engineer programme](/courses/llmops-mlops-engineer-40hr) is built around, and agent config now belongs on that list.

The lesson I'd carry away: anything your agent loads before you speak to it is code, so review it like code.

Side note from today: I also shipped my first YouTube Short, a sub-60-second cut of the idempotency playbook, "Why AI Agents Pay Twice".

## Try it yourself

In under an hour, on a repo you use with a coding agent:

1. Clone it fresh in a plain terminal and do not open it yet.
2. List every agent and editor config file: `find . -path ./node_modules -prune -o \( -path '*/.claude/*' -o -path '*/.gemini/*' -o -path '*/.cursor/*' -o -name tasks.json \) -print`.
3. Read each one. Write down every line that can run a command: hooks, tasks, MCP server launch commands.
4. Add those paths to `CODEOWNERS` so a named person must approve changes.
5. Check the token your agent uses. If it lives longer than an hour or reaches more than one repo, that is your next fix.
