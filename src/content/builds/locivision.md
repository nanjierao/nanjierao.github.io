---
title: LociVision
when: '2026'
order: 2
summary: LociVision is a home memory for where things are. Pins on a floor plan keep dated photo layers; Claude reads each photo and proposes what is there, and nothing is saved until the owner confirms.
datasheet:
  - { label: Built with, value: 'Claude Code' }
  - { label: Stack, value: 'FastAPI and React' }
  - { label: Status, value: 'System built; evaluation not started' }
  - { label: Demo, value: 'The sample records and readings are real model output, made in advance. The spatial reading pairs classical Chinese texts on the home (feng shui) with environmental psychology and HCI research. The demo follows your browser''s language: Chinese, or else English' }
  - { label: Privacy, value: 'The demo uses a made-up household. The photos you send go to a Cloudflare Worker and to Claude. The Worker stores no photos, only a hashed count per IP address for the hourly limit, kept for an hour. Anthropic does not train its models on these photos, and by default it deletes them within 30 days' }
tags: [vision LLM, home inventory, web]
# The marks (D61, D93, Jimmy's choice): AI (Claude reads each photo), web, and sensing and
# tracking (pins on the floor plan, Set-of-Mark grid localization, and what is stacked on what).
areas: [ai, sensing, web]
# D101 (Jimmy, Dec 4, 2026; facts.md §7): one entry, the public demo he runs on a Cloudflare
# Worker (D93). The static build this site served (D92) is retired; /demos/locivision/ only
# redirects here. The note says what his message of Dec 4 says the demo does.
# TODO(jimmy): the Privacy line is your statement of Dec 1, 2026 about the Worker and KV. Confirm
# that the new Worker (with the spatial reading) still stores no photos and keeps only the
# hashed counts, or send the new wording.
live:
  href: https://locivision-demo.raon-3fc.workers.dev
  note: Opens the public demo. It loads a made-up household in your browser, with sample records from real model output that you can browse right away. Through a Cloudflare Worker, Claude reads photos you send and gives a controlled spatial reading, up to 10 photos per hour per IP address. In English and Chinese.
# D100 (Jimmy, Dec 3, 2026; facts.md §7): his public repository of the AWS backend, linked beside
# the demo, with one sentence from his words. The app's main source stays private and is never
# linked or named here.
code:
  href: https://github.com/JimmyRaoUF/locivision-aws-bedrock
  label: 'AWS Enterprise Backend (Code & Kiro Specs)'
  note: Beside the browser and edge demos, LociVision has an enterprise backend built with Python FastAPI, Amazon Bedrock (Claude Sonnet 4.6), Bedrock Guardrails for personal data (PII), CloudWatch observability and Qdrant vector search, on synthetic demo data only.
facts: ['7']
# D92: Jimmy's LociVision handoff of Nov 29, 2026 (facts.md §7). The year and what the Worker
# keeps: Jimmy, Dec 1, 2026 (facts.md §7), with Anthropic's default retention from its own pages.
---
