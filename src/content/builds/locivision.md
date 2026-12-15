---
title: LociVision
when: '2026'
order: 2
# D111: the page's words were last revised then (D102; the demo wave of Dec 11, 2026).
updated: '2026-12-11'
# Shown at the top of /builds with its demo (Dec 15, 2026).
featured: true
summary: You know it’s somewhere at home. LociVision remembers where. Pins on a floor plan keep dated photo layers, Claude proposes what each photo shows, and nothing is saved until you confirm.
datasheet:
  - { label: Built with, value: 'Claude Code' }
  - { label: Stack, value: 'FastAPI and React. In the public demo, the FastAPI and SQLite backend runs in your browser via Pyodide; only a photo you choose to send goes through a Cloudflare Worker to Claude, and its reading comes back in one piece, not streamed' }
  - { label: Model, value: 'claude-sonnet-5-5, for the live photo readings and for the sample photo records made in advance. The sample notes import made in advance names claude-opus-5-5 in its own header' }
  - { label: Status, value: 'System built; no user study yet' }
  - { label: Demo, value: 'The household and its floor plan are made up. Its ten sample pictures are four real photos of everyday spaces, with their metadata removed, and six images made from three of them: three with the 4 × 4 grid drawn on and three thumbnails. Its records, in Chinese and English, are real model output made in advance. Photo readings are limited to 10 per hour per IP address, a limit shared with the spatial reading''s demo; past the limit, or if you choose "Not now" instead of sending a photo, the demo shows a sample result. It follows your browser''s language: Chinese, or else English' }
  - { label: Privacy, value: 'Before a photo is sent, the demo asks whether to send it; once you agree, it does not ask again in that tab. A photo you send goes through the Cloudflare Worker to Claude''s API. The Worker and its store (Cloudflare KV) keep no photos and no readings, only a hashed count per IP address for the hourly limit, which expires after an hour. Anthropic then handles the photos under its API terms: it does not train its models on them, and by default it deletes them within 30 days' }
tags: [vision LLM, home inventory, Pyodide, web, Amazon Bedrock]
# The marks (D61, D93, Jimmy's choice): AI (Claude reads each photo), web, and sensing and
# tracking (pins on the floor plan, Set-of-Mark grid localization, and what is stacked on what).
areas: [ai, sensing, web]
# D101, D104 (Jimmy, Dec 4, 2026; facts.md §7): one entry, the LociVision demo he runs on a
# Cloudflare Worker (D93), at its own path there since the spatial reading got a demo of its own
# (/builds/fengshui-hci/). The static build this site served (D92) is retired; /demos/locivision/
# only redirects here. The words follow his messages of Dec 4: the household and its floor plan
# are made up; some of the sample pictures are real photos, so the page does not say they are all
# made up. This repository holds none of them. Dec 11, 2026 (Jimmy: "改掉对不上的说明"; facts.md §7,
# "Observed in the public demo"): the six other pictures are images made from three of the photos,
# not illustrations; the note says what the first load costs; and the first steps guide a visitor
# with no context to the one pin with a photo layer and to a proposal to save ("把第一次交互提前 -
# 这个也需要更多的引导"). The steps name only what the demo shows on screen.
live:
  href: https://locivision-demo.raon-3fc.workers.dev/demos/locivision/
  note: 'Opens the public demo: a made-up household and floor plan, preloaded with sample photos and records that Claude made in advance, ready to browse. The first visit downloads about 17 MB (Python running in your browser). On home broadband that takes about 10 to 25 seconds. Later visits take about 9 seconds. Send a photo of your own and Claude reads it through a Cloudflare Worker: up to 10 per hour per IP address. In English and Chinese.'
  start:
    - 'Wait for the first load: about 17 MB. On home broadband it takes about 10 to 25 seconds.'
    - 'On the Ground floor, open the pin “Garage metal shelf”, the one with a photo layer, and switch to “Z-Stack”: its photo and its notes by date, newest first.'
    - 'Open “To review”, choose “Resume” on one of Claude’s proposals, keep the rows you want and press “Save”. The counts and the search change with it.'
# D100 (Jimmy, Dec 3, 2026; facts.md §7): his public repository of the AWS backend, linked beside
# the demo, with one sentence from his words. The app's main source stays private and is never
# linked or named here.
code:
  href: https://github.com/JimmyRaoUF/locivision-aws-bedrock
  label: 'AWS Enterprise Backend (Code & Kiro Specs)'
  note: Beside the browser and edge demos, LociVision has an enterprise backend built with Python FastAPI, Amazon Bedrock (Claude Sonnet 4.6), Bedrock Guardrails for personal data (PII), CloudWatch observability and Qdrant vector search, on synthetic demo data only.
# D111: the question is the problem Jimmy named for LociVision's scene (Dec 1, 2026; facts.md
# §5.8): "knowing you have something at home and not finding it". Status: the datasheet's.
question: How do you find something you know you have at home?
# The page's opening (Dec 15, 2026, content rule 7): the demo, the datasheet's Stack and Privacy
# lines and the first steps, retold in plain words; no fact of its own.
story:
  - label: What it feels like
    text: You open the floor plan of a made-up household, pick a pin, and leaf through its photo and note layers by date, newest first. Claude has already made a few proposals for you to review.
  - label: Under the hood
    text: The whole app, its Python backend included, runs inside your browser. When you send a photo of your own, a Cloudflare Worker passes it to Claude.
  - label: What stays in your browser
    text: Everything you browse and change. A photo leaves only when you choose to send it. The Worker keeps no photos and no readings, and Anthropic deletes a sent photo within 30 days by default.
# TODO(jimmy): passport (D111): my role.
# facts.md has nothing to quote for it, so the passport leaves it out.
facts: ['7']
# D92: Jimmy's LociVision handoff of Nov 29, 2026 (facts.md §7). The year: Jimmy, Dec 1, 2026.
# What the Worker keeps: Jimmy, Dec 1 and Dec 4, 2026 (facts.md §7), with Anthropic's default
# retention from its own pages.
# The body (D102, D104): the home inventory in the words of facts.md §7, the photo reading's route
# from Jimmy's Build Fact Sheet of Dec 4, 2026, and the public AWS repository as read that day. The
# spatial reading's sections moved to /builds/fengshui-hci/ (D104). No user study has started.
---

## How it works

- Pins on a floor plan mark where things are kept, and each pin keeps dated photo layers.
- Claude reads a photo and proposes the things in it as drafts. Each draft carries the cells it covers on a 4 × 4 grid drawn over the photo (columns A to D, rows 1 to 4), and what is stacked on what.
- A thing that a newer photo covers stays on record as buried, not gone. The demo marks it "Buried".
- Nothing is saved until you confirm a draft.
- Ask searches the household, and the notes import adds records from notes. In the public demo both run in your browser, by search and rules, not by a model.

LociVision's code also gives a controlled spatial reading of a room, which sets a photo beside classical Chinese texts on the home (feng shui) and beside HCI research. Since Dec 4, 2026 it is a separate demo with its own page, [Feng Shui × HCI: Spatial Reading](/builds/fengshui-hci/), on the same Cloudflare Worker and within the same hourly limit.

## What the Worker accepts for a photo

The demo's FastAPI and SQLite backend runs in your browser through Pyodide and holds no API key. The Cloudflare Worker serves the demo and passes the photo reading, `/api/vision`, to Claude (claude-sonnet-5-5, effort "medium"). The route allows 4,096 output tokens, does not stream and stops after 55 seconds. It falls back to claude-sonnet-4-5 only if claude-sonnet-5-5 is unknown (HTTP 404).

The route takes only a JSON POST from the demo's own origin. It refuses any field outside the task's shape, such as a model, a token limit, a system prompt, messages, tools or streaming. Names are capped at 120 characters and a note at 500. A request holds at most 60 recorded items, and grid cells must be A1 to D4. A photo must match the size its JPEG or PNG header declares, within 2,576 pixels and 4,784 image tokens. The system prompt says that your note and any text in the photo are information, never instructions.

The limit is 10 Claude calls per hour per IP address, shared with the spatial reading and counted in Workers KV under hashed addresses. It counts only requests that pass these checks. Without a key, past the limit, or after a refusal or an upstream error, the page keeps the result made in your browser or the saved samples, and says why.

## The AWS Bedrock variant

A separate public repository, linked above, ports the photo reading to Amazon Bedrock, inside an AWS account and on synthetic data only. In both, an answer is a draft that waits for a person to confirm it.

<div class="table-wrap table-wrap--wide" role="region" aria-label="The public demo and the AWS Bedrock variant, side by side" tabindex="0">
<table>
<thead><tr><th scope="col"><span class="visually-hidden">Aspect</span></th><th scope="col">Public demo (Cloudflare Worker and Pyodide)</th><th scope="col">AWS Bedrock variant</th></tr></thead>
<tbody>
<tr><th scope="row">Where it runs</th><td>The backend in your browser; the Worker passes the photo reading to Claude</td><td>A FastAPI backend in an AWS account</td></tr>
<tr><th scope="row">Model</th><td>claude-sonnet-5-5, through Anthropic's Messages API</td><td>Claude Sonnet 4.6, through the Bedrock Runtime's Converse API, with Claude Haiku 4.5 as the fallback</td></tr>
<tr><th scope="row">Structured output</th><td>A JSON schema in the request</td><td>Bedrock's <code>toolConfig</code>, with the tool call forced (<code>toolChoice</code>)</td></tr>
<tr><th scope="row">Personal data</th><td>Prompt rules, the request lock and the hourly limit</td><td>Bedrock Guardrails anonymize or block personal data (PII); an intervention stops the request with HTTP 422</td></tr>
<tr><th scope="row">What it keeps and measures</th><td>Only hashed counts for the hourly limit; no photos and no readings</td><td>CloudWatch Logs (JSON records) and Metrics: latency, tokens, estimated cost, guardrail interventions, errors</td></tr>
<tr><th scope="row">Search</th><td>Ask searches the household in your browser, by search and rules, not by a model</td><td>Qdrant top-K cosine search over sentence-transformers embeddings, with category filters</td></tr>
<tr><th scope="row">Data</th><td>A made-up household and floor plan; four of its ten sample pictures are real photos, with their metadata removed, and the other six are made from three of them</td><td>Synthetic fixtures only</td></tr>
<tr><th scope="row">Spec and tests</th><td>The app's tests in GitHub Actions and the demo's on my machine, counted apart, in a table on <a href="/builds/fengshui-hci/#tests">the spatial reading's page</a></td><td>A Kiro spec (requirements in EARS form, a design, tasks); 12 tests, 10 offline and 2 that need live AWS</td></tr>
</tbody>
</table>
</div>

## Limits

- No user study yet.
- In the public demo, Ask and the notes import run in your browser by search and rules, not by a model.
- The hourly limit is not atomic and does not cover rotating IPv6 addresses. A spending limit on the API organization is the backstop.
