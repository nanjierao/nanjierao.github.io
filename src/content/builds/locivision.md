---
title: LociVision
when: '2026'
order: 2
summary: LociVision is a home memory for where things are. Pins on a floor plan keep dated photo layers; Claude reads each photo and proposes what is there, and nothing is saved until the owner confirms.
datasheet:
  - { label: Built with, value: 'Claude Code' }
  - { label: Stack, value: 'FastAPI and React (in the demo on this site, the backend runs in your browser via Pyodide)' }
  - { label: Status, value: 'System built; evaluation not started' }
  - { label: Demo, value: 'In the demo on this site, the photo answers are fixed samples for placeholder photos, and Claude is not called' }
  - { label: Privacy, value: 'Both demos use a made-up home. In the demo on this site, anything you change stays in your browser, and nothing is sent to a server. The live version sends the photos you analyze to a Cloudflare Worker and to Claude. The Worker stores no photos, only a hashed count per IP address for the hourly limit, kept for an hour. Anthropic does not train its models on these photos, and by default it deletes them within 30 days' }
tags: [vision LLM, home inventory, Pyodide, web]
# The marks (D61, D93, Jimmy's choice): AI (Claude reads each photo), web, and sensing and
# tracking (pins on the floor plan, Set-of-Mark grid localization, and what is stacked on what).
areas: [ai, sensing, web]
demo:
  href: /demos/locivision/
  note: Opens a made-up home. The first visit downloads about 20 MB; it runs entirely in your browser.
# D93: the live version Jimmy runs on a Cloudflare Worker, in his words (facts.md §7).
live:
  href: https://locivision-demo.raon-3fc.workers.dev
  note: The live version calls claude-sonnet-5-5 through a Cloudflare Worker to extract the items in each photo of the made-up home, with Set-of-Mark coordinates and stacking relations. It allows 10 photo analyses per hour per IP address, then falls back to mock drafts on its own.
# D100 (Jimmy, Dec 3, 2026; facts.md §7): his public repository of the AWS backend, linked beside
# the live version, with one sentence from his words. The app's main source stays private and is
# never linked or named here.
code:
  href: https://github.com/JimmyRaoUF/locivision-aws-bedrock
  label: 'AWS Enterprise Backend (Code & Kiro Specs)'
  note: Beside the browser and edge demos, LociVision has an enterprise backend built with Python FastAPI, Amazon Bedrock (Claude Sonnet 4.6), Bedrock Guardrails for personal data (PII), CloudWatch observability and Qdrant vector search, on synthetic demo data only.
facts: ['7']
# D92: Jimmy's LociVision handoff of Nov 29, 2026 (facts.md §7). The demo files in
# public/demos/locivision/ are served as they were built, unedited, and pinned by
# tests/unit/locivision-demo.test.ts. The year and what the live version keeps: Jimmy, Dec 1, 2026
# (facts.md §7), with Anthropic's default retention from its own pages.
---
