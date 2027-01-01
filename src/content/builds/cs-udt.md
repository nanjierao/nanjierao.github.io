---
title: CS-UDT flood digital twin
when: '2026'
order: 1
summary: Which flood reports should a city believe? This crowd-sourced digital twin for Jacksonville confirms an event only when a sensor, a resident and a social post line up in the same map cell. The demo is simulated.
datasheet:
  - { label: Role, value: 'Led the work on the design framework, the three-channel rule and the browser simulation' }
  - { label: Client, value: 'Zero-install browser client' }
  - { label: Pipeline, value: 'For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only' }
  - { label: Hosting, value: 'Jatin Verma built and deployed the live demo’s server, which runs on Cloudflare Workers with a D1 database. It stores no exact coordinates, strips photo metadata before storing a photo, and keeps device ids only as hashes' }
  - { label: Verification, value: 'Three-channel convergence rule: a sensor anomaly, a citizen report and a social post in the same ~2.8 km grid cell, within ±4 h of one of them, whatever their content' }
  - { label: Engagement, value: 'When only two channels line up, nearby residents get a one-tap verification quest; in the demo, the quests are set in advance' }
  - { label: Replay, value: 'Simulated 30-hour replay modeled on Hurricane Irma (Sep 10–12, 2017): with simulated phone barometers in 14 neighborhoods, the first three-channel confirmation came 10.8 hours in, and by hour 19 there were four confirmed cells and three open quests; official stations alone, as in a zero-install deployment, gave one. With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance' }
  - { label: Data, value: 'Simulated replay and synthetic community content' }
  - { label: Paper, value: 'Extended abstract with Jatin Verma and Ava Prator, DTRUE 2026 (oral presentation, Nov 20, 2026; Best Paper Mention)' }
tags: [digital twin, crowdsensing, web]
# The AI mark (D61, D87), which says what a project involved: the live demo at DTRUE 2026 parsed
# each report and post with Claude on a server (Jimmy, Nov 29, 2026; facts.md §5.3), which Jatin
# Verma built and ran (Jimmy, Jan 1, 2027; D123). The copy on this site has no server and uses
# keyword rules only, as the Pipeline line says. No "LLM pipeline" tag: that parser is not
# Jimmy's (D123).
areas: [ai, web]
# The demo on this site (Dec 11, 2026): the explainer, with its three steps and the two demo pages,
# as the page's "Try it", like the other builds' demos.
live:
  href: /demos/csudt/
  note: 'Opens the demo on this site: a planner dashboard that replays a simulated storm, and a citizen client where you file a report that the dashboard in the same browser counts. All community content is synthetic, and your reports stay in your browser.'
themes: [civic-digital-twins]
# D111: the paper is facts.md §6 [10] (§5.3: the prototype is part of it).
papers: [dtrue-2026-csudt-framework]
# TODO(jimmy): passport (D111): question for cs-udt and its status.
# facts.md has nothing to quote for them, so the passport leaves them out.
facts: ['5.3', '7']
# Coauthored (D46): authors as the DTRUE 2026 certificate gives them (facts.md §6 [10]).
# TODO(jimmy): screenshots of the demo (facts.md §7 media) for a preview image.
# The page's opening (Dec 15, 2026, content rule 7) retells the datasheet and the demo's three
# steps in plain words (facts.md §5.3); it adds no fact. A report counts only where it has a
# place in the replay area (facts.md §5.3), and the story says so.
story:
  - label: What it feels like
    text: You press Play on the planner dashboard and a simulated storm, modeled on Hurricane Irma, runs past in 36 seconds. Sensor readings, residents’ reports and social posts appear on the map, and a cell turns confirmed only when all three line up in it. Then you open the citizen client and file a report or answer a one-tap quest. The dashboard in the same browser counts each report that has a place in the replay area.
  - label: Under the hood
    text: A zero-install browser client for residents, a planner dashboard and one convergence rule. When only two channels line up, nearby residents get a one-tap quest naming what is missing.
  - label: What stays in your browser
    text: Your reports. The two halves share them through your browser’s local storage, with no server; only the map’s tiles come from OpenStreetMap.
---
