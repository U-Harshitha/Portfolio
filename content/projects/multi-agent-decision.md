---
title: Multi-agent courtroom
stack: [Python, FastAPI, React, Groq, Claude]
summary: Give it a case and a courtroom of AI agents tries it. Judge, both lawyers, witnesses and jury each run as their own agent, on their own model.
links:
  Open it: /courtroom
  Code: https://github.com/U-Harshitha/Multi-Agent-System
order: 4
---
Each role only knows what it would know in a real trial. Each lawyer has their own side's strategy, each witness has only their own memory, and the jury hears only what was said on the record. The trial runs from openings through cross-examination to a verdict, and every finished trial is saved.

The next step is to stop prompting one base model into different roles and train separate models instead: one adapter per role, then self-play where each side learns from the trials it won. The question underneath it is still the one I care about: when does structured disagreement beat a single confident answer?
