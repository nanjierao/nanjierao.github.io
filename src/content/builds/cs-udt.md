---
title: CS-UDT flood digital twin
when: '2026'
order: 1
summary: A crowd-sourced urban digital twin for hurricane flooding in Jacksonville, with a zero-install citizen client and a planner dashboard. The demo runs on simulated data.
datasheet:
  - { label: Client, value: 'Zero-install browser client' }
  - { label: Pipeline, value: 'In the design, an LLM parses citizen reports and social posts into hazard events; the demo substitutes keyword rules for the LLM' }
  - { label: Verification, value: 'Three-channel convergence rule: a sensor anomaly, a citizen report and a social post in the same ~2.8 km grid cell, within ±4 h of one of them, whatever their content' }
  - { label: Engagement, value: 'When only two channels are present, nearby residents get a one-tap verification quest; in the demo, the quests are set in advance' }
  - { label: Replay, value: 'Simulated 30-hour replay modeled on Hurricane Irma (Sep 10–12, 2017): with simulated phone barometers in 14 neighborhoods, the first three-channel confirmation came 10.8 hours in, and by hour 19 there were four confirmed cells and three open quests; official stations alone, as in a zero-install deployment, gave one. With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance' }
  - { label: Data, value: 'Simulated replay and synthetic community content' }
  - { label: Paper, value: 'Extended abstract with Jatin Verma and Ava Prator, DTRUE 2026 (oral presentation, Nov 20, 2026; Best Paper Mention)' }
tags: [digital twin, crowdsensing, web]
# No AI mark (D61, D86): the LLM step is the design's; the demo uses keyword rules (facts.md §5.3).
areas: [web]
links:
  - { label: Open the demo, href: /demos/csudt/ }
themes: [civic-digital-twins]
facts: ['5.3', '7']
# Coauthored (D46): authors as the DTRUE 2026 certificate gives them (facts.md §6 [10]).
# TODO(jimmy): screenshots of the demo (facts.md §7 media); S4 adds the explainer and preview image.
---
