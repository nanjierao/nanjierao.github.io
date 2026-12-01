---
title: LociVision
order: 2
summary: LociVision is a home memory for where things are. Pins on a floor plan keep dated photo layers; Claude reads each photo and proposes what is there, and nothing is saved until the owner confirms.
datasheet:
  - { label: Built with, value: 'Claude Code' }
  - { label: Stack, value: 'FastAPI and React (in the demo, the backend runs in your browser via Pyodide)' }
  - { label: Status, value: 'System built; evaluation not started' }
  - { label: Demo, value: 'In the demo, the photo answers are fixed samples for placeholder photos, and Claude is not called' }
  - { label: Privacy, value: 'The demo uses a made-up home. Anything you change stays in your browser, and nothing is sent to a server' }
tags: [vision LLM, home inventory, Pyodide, web]
# The AI mark (D61): the app has Claude read each photo. The demo on this site calls no model, as
# its Demo line says, like CS-UDT's copy (D87).
areas: [ai, web]
demo:
  href: /demos/locivision/
  note: Opens a made-up home. The first visit downloads about 20 MB; it runs entirely in your browser.
facts: ['7']
# D92: Jimmy's LociVision handoff of Nov 29, 2026 (facts.md §7). The demo files in
# public/demos/locivision/ are served as they were built, unedited, and pinned by
# tests/unit/locivision-demo.test.ts. No year here: facts.md gives none (TODO(jimmy) in §7).
---
