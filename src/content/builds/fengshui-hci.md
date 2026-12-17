---
title: 'Feng Shui × HCI: Spatial Reading'
when: '2026'
order: 3
# D111: the page's words were last revised then (D104; the demo wave of Dec 11, 2026).
updated: '2026-12-11'
# Dec 11, 2026 (Jimmy: "fengshui交互部分的可读性不高，过于专业化，应该tldr说人话先，再加上那些专业注脚"): the
# summary, the page's subtitle, is the plain-words TL;DR in three short sentences: what the reading
# is, what each card holds, and what a visitor does; the specialist words follow in the text.
summary: 'Claude looks at a room photo and writes cards about parts of it. Each leads with a plain takeaway, then cites feng shui classics and current research; none tells fortunes. Open a sample reading or send your own photo.'
datasheet:
  - { label: Stack, value: 'LociVision''s code. The FastAPI and SQLite backend runs in your browser via Pyodide; only the live readings stream through the same Cloudflare Worker as LociVision''s photo readings. The knowledge base is built once, on my machine, with a lexical search (BM25 and reciprocal rank fusion); a local MCP server checks quotations' }
  - { label: Model, value: 'claude-sonnet-5-5, for the live readings and for the sample readings made in advance' }
  - { label: Status, value: 'System built; no user study yet' }
  - { label: Demo, value: 'It opens on a sample photo with its 4 × 4 grid and one of the two readings Claude made of it in advance, in Chinese and English. Each card leads with a one-sentence takeaway in plain words; under “Basis & sources” (依据与出处) it quotes classical passages word for word from Chinese Wikisource, beside environmental-psychology and HCI evidence. What one photo cannot show is marked not assessable, and the reading makes no predictions about luck, wealth, health or fate. A second sample photo has no reading made in advance: reading it, like reading a photo of your own room, is a live send. Live readings share LociVision''s limit of 10 Claude calls per hour per IP address; past the limit, or after an error, the page keeps the sample readings and says why' }
  - { label: Privacy, value: 'The demo keeps its data in browser storage of its own, apart from LociVision''s. Before a photo is sent, the demo asks, in English and Chinese, whether to send it; once you agree, it does not ask again in that tab. A photo you send goes through the Cloudflare Worker to Claude''s API. The Worker and its store (Cloudflare KV) keep no photos and no readings, only a hashed count per IP address for the hourly limit, which expires after an hour. Anthropic then handles the photos under its API terms: it does not train its models on them, and by default it deletes them within 30 days' }
tags: [spatial reading, feng shui, retrieval, BM25, MCP, prompt caching, web]
# The marks (D104, D105): AI (Claude reads the photo and writes the reading), sensing and
# tracking (a photo of a room, read on its 4 × 4 grid), and web. Sensing and tracking is
# Jimmy's call (Dec 5, 2026), as on LociVision's page.
areas: [ai, sensing, web]
# D104 (Jimmy, Dec 4, 2026; facts.md §7): the spatial reading left LociVision's demo for a demo of
# its own on the same Worker, with the same backend and the same hourly limit. This page has the
# D102 sections on it, moved from /builds/locivision/. Dec 11, 2026 (facts.md §7, "Observed in the
# public demo"): the note says what the first load costs, and the Demo row no longer says a visitor
# can switch sample photos: the second has no reading made in advance. Dec 17, 2026 (Jimmy's update
# of the demo, facts.md §7): each card leads with a takeaway and folds its sources under "Basis &
# sources"; the demo keeps its own browser storage.
live:
  href: https://locivision-demo.raon-3fc.workers.dev/demos/fengshui/
  note: 'Opens the spatial reading on its own page of the public demo: a sample photo and a reading that Claude made in advance, ready to read. The first visit downloads about 17 MB (Python running in your browser). On home broadband that takes about 10 to 25 seconds. Later visits take about 9 seconds. Send a photo of your own room for a live reading through a Cloudflare Worker, within the limit it shares with LociVision: 10 per hour per IP address. In English and Chinese.'
# D104, D111: the spatial reading was split from LociVision, so its passport says "Part of
# LociVision". Status: the datasheet's.
partOf: locivision
# TODO(jimmy): passport (D111): question for fengshui-hci and my role.
# facts.md has nothing to quote for them, so the passport leaves them out.
facts: ['7']
# The body (D102, D104): Jimmy's Build Fact Sheet of Dec 4, 2026, with his updates that night
# (facts.md §7). The app's CI and the demo's patches are counted apart, never added up. No user
# study has started; the one result here is an offline test of the retrieval.
---

In more detail: the spatial reading is a controlled reading of one photo of a room, which cites only a checked knowledge base. It sets the photo beside nine principles drawn from classical Chinese texts on the home (feng shui), and beside environmental-psychology and HCI research. It reports the tradition's claims as the tradition's, and it makes no predictions about luck, wealth, health or fate. It is part of [LociVision](/builds/locivision/), my home memory for where things are: the two demos run on the same code and the same Cloudflare Worker, and share its hourly limit.

## How the spatial reading works

Retrieval happens once, when I build the knowledge base. At run time Claude gets the finished knowledge base in one cached prompt and searches nothing.

### Built once, on my machine

- Three source texts, stored byte for byte with their provenance and rights. None is published: a Project Gutenberg edition of the Yellow Emperor's Dwelling Classic, a carpenters' manual of unknown source, and excerpts from a modern commentary on the Book of Changes, which is under copyright.
- Each text is cut along its own structure into verbatim chunks of 60 to 360 characters: 221 chunks. 130 of them are candidate prose; rites, calendars, spells and front matter stay out of the search.
- Claude wrote one situating sentence for each candidate chunk, in Chinese and English, saying where the chunk sits. A second Claude reader checked each sentence against its chunk and logged 49 corrections. No person has reviewed them.
- The search is lexical, with no embeddings: BM25 (k1 = 1.2, b = 0.75) over single characters and pairs of characters. The situating sentence counts at half weight. A folding table of 1,448 entries, 518 of them pairs of variant characters, maps traditional, simplified and variant forms to one key.
- Each of the nine principles is searched with several queries: its name and summary, the cues a photo can show, and each passage it already cites. Their results are fused by reciprocal rank with k = 60, the value Cormack, Clarke and Buettcher (SIGIR 2009) fixed in a pilot and found near-optimal.
- Ranking and abstention are separate steps. A lexical score cannot tell a topic the texts lack from one they put in other words, so the search keeps a low floor and returns candidates. A Claude rerank step then judges whether any candidate answers the question.

### Tested offline

The test used 64 gold queries, 33 for development and 31 held out. Agents that never saw the search code wrote and reviewed them, and the settings were chosen on the development half by a rule stated in advance. The held-out half has 24 queries with an answer and 7 without one. It had been run once before, so it is no longer untouched.

<div class="table-wrap">
<table>
<caption>The held-out queries with an answer (24), with and without the situating sentences</caption>
<thead><tr><th scope="col">Search</th><th scope="col">Recall@5</th><th scope="col">MRR</th></tr></thead>
<tbody>
<tr><th scope="row">With the situating sentences</th><td>0.96</td><td>0.75</td></tr>
<tr><th scope="row">Without them</th><td>0.71</td><td>0.56</td></tr>
</tbody>
</table>
</div>

With the situating sentences, recall@1 was 0.62 and recall@3 was 0.92, and every query with an answer got at least one result. Claude, given the app's rerank instruction, then judged the candidates offline. For 22 of the 24 queries with an answer, the first passage it judged relevant was a gold passage, and it rejected every candidate for all 7 queries without one (on the development half, 20 of 24 and 9 of 9). No person has checked these verdicts.

### At run time: one cached prompt

- The knowledge base holds 9 sources, 25 classical passages, 25 HCI and environmental-psychology references, and the 9 principles, with 21 links between principles and HCI findings: 57,620 characters in all.
- Each passage is copied from a pinned revision of a page on Chinese Wikisource (zh.wikisource.org). All 25 addresses carry an oldid, and all were checked on Dec 3, 2026. The 23 passages that a principle cites go into the prompt.
- The references were checked against Crossref and OpenAlex: 14 verified, 11 partly (a title or a catalogue record only). 21 have a DOI.
- The whole knowledge base sits in a stable system prompt of 35,784 characters, marked for prompt caching. The photo's own data goes only in the user message.
- The output schema lists the knowledge base's ids as enums, so a reading can cite only listed principles, passages and references. The app drops anything else, with a warning.
- Every text field is in Chinese and English. Photos carry a 4 × 4 grid, cells A1 to D4.
- What one photo cannot show, such as compass orientation, what lies outside or the people who live there, goes to `not_assessable` instead of a guess.
- The knowledge base's version is the first 12 hex digits of its SHA-256, and every reading records the version it was made with.

## Checking quotations: a local MCP server

Claude's API cannot return citation blocks and structured outputs in the same response. The readings are structured, so code checks their quotations instead. For that I built a local MCP server with the official Python MCP SDK (FastMCP). Its four tools only read, and each gives the same answer when called again:

- `search_corpus` searches the texts, by kind or by source, and says where each hit may be cited from.
- `read_chunk` returns a chunk's verbatim text, offsets, section and situating sentence.
- `verify_quote` checks a quotation against the stored text, with the folding table. It returns one of 6 verdicts (identical, punctuation, variants, script, differs, not_found), with the offsets, the stored text, the differences and the knowledge-base passage it matches.
- `lookup_hci_evidence` returns the HCI findings linked to a principle, with how far each reference was checked.

It also offers three resources: the principles, the reading rules with the rerank instruction, and the corpus manifest, which gives provenance and rights only, with no text, file names or checksums. It talks over stdio and refuses HTTP on any host but loopback. It is not part of the demo or of any public bundle.

## The public demo: what the Worker accepts

The demo went online in this form on Dec 4, 2026, with its sample readings rebuilt from real Claude output; later that day the spatial reading got a demo of its own, apart from LociVision's. Its FastAPI and SQLite backend runs in your browser through Pyodide and holds no API key. The Cloudflare Worker serves both demos and passes two routes to Claude (claude-sonnet-5-5, effort "medium"):

- `/api/reading`, the spatial reading, sends the backend's own system prompt, schema and limits, exported when the demo is built. A test checks that the per-photo text the Worker builds matches the backend's, character for character. The route allows 10,000 output tokens, caches the system prompt and streams Claude's answer through untouched; the backend's own parser then checks the answer and stores it in your browser. A page built with a different knowledge-base version gets HTTP 409.
- `/api/vision` is LociVision's photo reading.

Both routes take only a JSON POST from the demo's own origin. They refuse any field outside the task's shape, such as a model, a token limit, a system prompt, messages, tools or streaming; the model comes from a fixed list, and the token limit is fixed. Names are capped at 120 characters, a note or a question at 500, and a request at 60 recorded items; grid cells must be A1 to D4. A photo must match the size its JPEG or PNG header declares, within 2,576 pixels and 4,784 image tokens. Both system prompts say that your note, your question and any text in the photo are information, never instructions.

The limit is 10 Claude calls per hour per IP address, shared by both routes and so by both demos, and counted in Workers KV under hashed addresses. It counts only requests that pass these checks. Without a key, past the limit, or after a refusal or an upstream error, the page keeps the saved sample readings and says why. The Worker bundle is 87.9 KiB.

## Tests

The app's tests run in GitHub Actions on every pull request and every push to main, after a lint check (ruff). The workflow holds no secret, so a stand-in answers for Claude. The public demo's changes are tested on my machine, and the two sets are counted apart. The counts are from Dec 4, 2026, before the demo was split in two.

<div class="table-wrap">
<table>
<caption>LociVision's automated tests, by where they run</caption>
<thead><tr><th scope="col">Where</th><th scope="col">What</th><th scope="col">Count</th></tr></thead>
<tbody>
<tr><th scope="rowgroup" rowspan="3">The app, in GitHub Actions</th><td>Backend (pytest), including 12 MCP tests through an in-memory MCP client session, which must pass, not skip</td><td>411 tests</td></tr>
<tr><td>Frontend (Vitest, 34 files), after a production build</td><td>171 tests</td></tr>
<tr><td>API contract: the docs, the TypeScript types and live responses from the backend in its offline mode, on a freshly seeded database</td><td>555 checks</td></tr>
<tr><th scope="rowgroup" rowspan="3">The public demo, on my machine</th><td>Cloudflare Worker (node:test)</td><td>18 tests</td></tr>
<tr><td>Demo frontend (Vitest, 38 files)</td><td>188 tests</td></tr>
<tr><td>Headless browser: desktop and phone, English and Chinese, saved samples and live mode</td><td>8 page checks, 2 photo flows</td></tr>
<tr><th scope="row">The deployed demo</th><td>Playwright, on a phone in English and on a desktop in Chinese</td><td>2 runs</td></tr>
</tbody>
</table>
</div>

Without a key, GitHub Actions leaves out 6 live backend tests. On my machine, the live test of the spatial reading, which checks that a real reading cites only the knowledge base, passed, and so did the two runs against the deployed Worker; the phone run streamed two real readings.

The demo's build also checks privacy. It scans the assembled site for 742 strings from the app's private data (the list is never published), for copies of 11 real household photos, for EXIF data and for changed third-party runtime files; the last scan, of 33 files, found nothing. The bundler leaves the three source texts out, and refuses a bundle with any 16-character run of their text that is not in the knowledge base. A deploy is refused while any saved sample reading is not real model output, or not complete in both languages.

## Limits

- No user study yet. The retrieval test used queries that agents wrote, and agents, not people, checked the situating sentences, the folding table and the rerank verdicts. 11 of the 25 references are verified only at the level of a title or a catalogue record.
- Retrieval is lexical only. Quotations enter the knowledge base only from pinned Wikisource revisions, so the carpenters' manual and the modern commentary help the search but are never cited.
- The Book of Burial is about graves, so reading a room through it is an analogy.
- The hourly limit is not atomic and does not cover rotating IPv6 addresses. A spending limit on the API organization is the backstop.
