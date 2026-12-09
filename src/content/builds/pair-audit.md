---
title: 'PairAudit: multi-stream AI grounding and evaluation lab'
when: Dec 2026
# D107: first on /builds and featured there with its sandbox (Jimmy, Dec 9, 2026), so it sits
# before CS-UDT (order 1); the facts.md §7 table lists it first too.
order: 0
featured: true
summary: A local evaluation suite and a four-lab sandbox. It joins AI chat logs with my own records across 18 data streams to see what the chat log alone misses. The sandbox runs on synthetic personas, in your browser.
datasheet:
  - { label: Status, value: 'Working paper and local evaluation suite, Dec 2026' }
  - { label: Stack, value: 'Python 3.8+ standard library and SQLite, a local multilingual MiniLM-L12-v2 ONNX embedding model, and a static web lab. Nothing is uploaded' }
  - { label: Data, value: 'My own records, one person (N = 1): 285,991 timestamped events across 18 data streams, 2016–2026, processed on my computer' }
  - { label: Coding, value: '200 full episodes, three-pass grounded coding; no new codes after episode 80. Blind second pass: κ = 0.827, Gwet''s AC1 = 0.829' }
  - { label: Comparisons, value: 'Placebos shifted in time by ±7, ±14 and +60 days' }
  - { label: Sandbox, value: 'Four labs on synthetic personas, in English and Chinese, light and dark. Nothing you type or click leaves your browser' }
tags: [AI evaluation, grounding, local-first, web]
areas: [ai, web]
hardestBug: 'The chat export put hidden Extended Thinking text ahead of the visible reply in 2,145 JSON turns, which skewed the opening-sentence and three-word reuse measures, so I removed those blocks first. I also recovered 8 of 9 YouTube checks, missing from the paused watch history, from Chrome URLs, and split the fixed 180-second window at the exact moment each reply finished (t_reply_done).'
live:
  href: /demos/pair-audit/
  label: Try the interactive sandbox
  note: 'Opens the four labs on this site: lock-before-reveal grounding, single logs against the joined timeline, a shorthand simulation, and a clause inspector. Every persona and log in them is synthetic, and nothing you type leaves your browser.'
# TODO(jimmy): the suite's public repository, if it is open source. Until then the page doesn't
# call it open source; with the address, add a `code:` link here (D100's field) and the words.
themes: [grounding]
facts: ['5.11', '7']
# D107 (Jimmy, Dec 9, 2026; facts.md §5.11, §7, D29): his numbers, in plain words (no "law",
# no "proving"), with no venue and no submission status anywhere.
---

Chat logs and thumbs-up ratings see only the chat. Across 5,344 of my own prompts outside teaching, I gave 5 thumbs-up (0.09%) and 0 thumbs-down. PairAudit joins the chat log with my other records, on my own computer, to see what happened after each answer.

## What the joined records showed

One person's records (N = 1), observed rather than set up as an experiment. Each rate is compared with the same measure shifted in time (a placebo).

| What | Measured | Compared with |
| --- | --- | --- |
| A same-topic move in another channel within 30 minutes of an answer | 4.99% of turns (397 of 7,950) | 0.088% for the shifted placebo (56.8×) |
| ...a Google search | 2.72% | 107.6× |
| ...a page in Chrome (docs, Scholar, forums) | 1.58% | 42.3× |
| ...the other vendor's AI | 85 turns (1.07%); 67 of 85 (78.8%) unannounced | 37.5× |
| Waiting while a reply with 10+ tool calls was still running | 5.19% (41 of 790 turns; median wait 368.5 s) | 0.57% with no tools: a monotonic 9.15× rise |
| Matched fall-semester daily searches (ten-year time series) | 33.0 → 18.3 per day (44.6% fewer) | AI topic entropy flat: 1.87 → 1.94 bits |
| Ungrounded inference on short prompts | 7.21% (15 of 208) | 1.69%, within the same strata (4.26×) |
| Three-word sequences from an AI reply that reappeared in my own text within 30 days | 11.01% (519 of 4,713 turns) | 0.233% for the +60-day placebo (47.3×) |

- 8 of the 9 YouTube checks were missing from the paused YouTube watch history; they survived only in Chrome's URLs.
- The two vendors' logs alone disagreed on what I used them for: research and writing looked like 6.3% of the traffic in one and 24.8% in the other, with 3.38 MB copied and pasted by hand across 266 turns between them.
- A pre-registered falsification test left out Google Lens use (1.40×, under the 1.5× threshold).

## Where it starts

PairAudit extends the grounding check of my dissertation ([Grounding](/research/grounding/)): in Study 2, 505 of 1,130 units (44.7%) were inferred; in Study 1, 34 of 57 tutor assertions (59.6%). "Inferred" means the student's material doesn't show it, not that it is false: an inferred claim may still be true.

## The sandbox

- **Lab 1** asks you to lock a verdict on six claims about a synthetic engineer before you see the assistant's explanations, then shows the records. The chat-only judge it compares you with is an illustrative assumption, not a measurement.
- **Lab 2** sets single-assistant logs beside the joined timeline in five synthetic episodes. Its wait slider shows the measured rate of the nearest tool-count bucket.
- **Lab 3** is an illustrative simulation of terse prompts over 18 months; its curves come from a formula, and the measured numbers sit in the box beside them.
- **Lab 4** tags each clause of a reply as grounded, inferred or flattery with a simple keyword-overlap heuristic and a few hand-written cue phrases. It runs in your browser and sends nothing.
