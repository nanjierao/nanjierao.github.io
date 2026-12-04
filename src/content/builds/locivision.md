---
title: LociVision
when: '2026'
order: 2
summary: LociVision is a home memory for where things are. Pins on a floor plan keep dated photo layers; Claude reads each photo and proposes what is there, and nothing is saved until the owner confirms.
datasheet:
  - { label: Built with, value: 'Claude Code' }
  - { label: Stack, value: 'FastAPI and React. In the public demo, the FastAPI and SQLite backend runs in your browser via Pyodide, and photo readings and spatial readings go through a Cloudflare Worker' }
  - { label: Model, value: 'claude-sonnet-5-5, for photo readings and spatial readings: live in the demo, and the sample readings made in advance' }
  - { label: Status, value: 'System built; evaluation not started' }
  - { label: Demo, value: 'Four real photos of everyday spaces that I took and share for the demo, with demo records and readings in Chinese and English that the model made from them in advance. The spatial reading pairs classical Chinese texts on the home (feng shui) with environmental psychology and HCI research. Photo readings and spatial readings together are limited to 10 per hour per IP address; past the limit, or if you choose "Not now" when the demo first asks to send a photo, it shows a sample result instead. The demo follows your browser''s language: Chinese, or else English' }
  - { label: Privacy, value: 'The demo sends a photo only when you choose to: through the Cloudflare Worker, over encrypted connections, to Claude''s API. The Worker passes requests on as they stream and keeps no photos and no readings; its store (Cloudflare KV) holds only a hashed count per IP address for the hourly limit, which expires after an hour. Anthropic then handles the photos under its API data terms: it does not train its models on them, and by default it deletes them within 30 days' }
tags: [vision LLM, home inventory, Pyodide, web]
# The marks (D61, D93, Jimmy's choice): AI (Claude reads each photo), web, and sensing and
# tracking (pins on the floor plan, Set-of-Mark grid localization, and what is stacked on what).
areas: [ai, sensing, web]
# D101 (Jimmy, Dec 4, 2026; facts.md §7): one entry, the public demo he runs on a Cloudflare
# Worker (D93). The static build this site served (D92) is retired; /demos/locivision/ only
# redirects here. The words follow his two messages of Dec 4: the demo's four sample photos are
# his own, of real everyday spaces, so the page does not call the demo "a made-up home".
live:
  href: https://locivision-demo.raon-3fc.workers.dev
  note: 'Opens the public demo: a demo workspace preloaded with four real photos of everyday spaces that I took, demo records, and readings Claude made from the photos in advance, ready to browse. Send a photo of your own and Claude reads it, or gives a controlled spatial reading, through a Cloudflare Worker: up to 10 per hour per IP address. In English and Chinese.'
# D100 (Jimmy, Dec 3, 2026; facts.md §7): his public repository of the AWS backend, linked beside
# the demo, with one sentence from his words. The app's main source stays private and is never
# linked or named here.
code:
  href: https://github.com/JimmyRaoUF/locivision-aws-bedrock
  label: 'AWS Enterprise Backend (Code & Kiro Specs)'
  note: Beside the browser and edge demos, LociVision has an enterprise backend built with Python FastAPI, Amazon Bedrock (Claude Sonnet 4.6), Bedrock Guardrails for personal data (PII), CloudWatch observability and Qdrant vector search, on synthetic demo data only.
facts: ['7']
# D92: Jimmy's LociVision handoff of Nov 29, 2026 (facts.md §7). The year: Jimmy, Dec 1, 2026.
# What the Worker keeps: Jimmy, Dec 1 and Dec 4, 2026 (facts.md §7), with Anthropic's default
# retention from its own pages.
---
