---
title: "Day 1: Rebuilding One Yoto and Cutting AI Tokens by 95%"
description: "What I built today: a LangGraph AI mentor on Groq, a Graphify knowledge graph that cut prompt tokens 20x, and a lead funnel that hit two problems before it worked."
date: 2026-12-19
tags: [agentic ai, langgraph, graphify, token optimisation, build in public]
course: agentic-ai-developer-60hr
oneyoto_in: false
---

I teach Agentic AI by taking working systems apart. Today I did the same thing to my own website, and this journal is where I'll write down what I build, what breaks and what I learn, one day at a time.

## What I built

The new One Yoto site has three parts that matter for anyone learning AI engineering:

- **An AI mentor** that answers questions about AI careers and courses. It runs on a small [LangGraph](https://langchain-ai.github.io/langgraph/) state machine: classify the question, retrieve context, generate the answer, then suggest a next step. It uses Groq with a bring-your-own-key model, so the visitor's key stays in their browser.
- **A Token Lab** that runs the same question two ways and shows the token count for each.
- **Detailed course outlines** for the [Agentic AI Developer (60 hours)](/courses/agentic-ai-developer-60hr), [AI/ML/DL Mastery (40 hours)](/courses/ai-ml-dl-mastery-40hr) and [Forward Deployed Engineer (30 hours)](/courses/forward-deployed-engineer-30hr) programmes, each one downloadable as a PDF.

## The token experiment

The easy way to build a chatbot over a website is to paste the whole site into every prompt. For my content that is about 21,600 tokens per question, before the model writes a single word.

Instead I ran the content through [Graphify](https://github.com/Graphify-Labs/graphify), which turns Markdown headings and links into a knowledge graph without calling an LLM. At question time the mentor picks the few sections that match, follows their links one step, and sends only those.

Across 12 test questions:

| | Tokens per question | Facts answered |
|---|---|---|
| Whole site in the prompt | 21,648 | 12 of 12 |
| Graphify retrieval | 1,051 | 12 of 12 |

That is 20.6 times fewer tokens, or 95% less, with the same answers. On a paid model, that difference is most of the bill.

## What broke, and what it taught me

Reverse engineering is about failures as much as wins, so here are two from today.

**The Google Sheet that said "Access denied".** I first stored leads in a Google Sheet through an Apps Script web app. Every call from the website came back 403, because the script had not been authorised or opened to outside callers. The lesson for students: a webhook that "works on my machine" means nothing until you call it from outside, the way production will.

**Two apps, one database, one key name.** I moved the leads to Upstash Redis and reused a database that another of my apps already uses. Before going live I scanned it and found the other app already had a key called `oy:leads`, holding a different data type. My code would have failed on every write. The fix was a separate prefix, `oyweb:`. The lesson: when you share infrastructure, look before you write.

## Try it yourself

Open the [Token Lab](/token-lab) and ask it something about AI careers. Then count how much of the full context the answer really needed. That one exercise explains retrieval better than an hour of slides.
