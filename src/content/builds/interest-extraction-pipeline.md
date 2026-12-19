---
title: LLM interest-extraction pipeline
when: ICALT 2026 study
order: 6
summary: The pipeline behind my IEEE ICALT 2026 study. An AI read students’ browsing history and social posts and proposed their interests, with explanations; each student confirmed or rejected them.
datasheet:
  - { label: Front end, value: Qualtrics }
  - { label: Back end, value: 'JavaScript backend calling the OpenAI API' }
  - { label: Prompting, value: 'Five-step extraction prompt; no cross-call retention' }
  - { label: Use, value: 'Used by 77 participants' }
tags: [LLM pipeline, study platform]
areas: [ai, web, study]
themes: [interest-identification, grounding]
# D111: the question is Study 2's, as facts.md §5.1 puts it ("Study 2 asks how accurately an LLM
# reads those interests from students' browsing history and social media posts"); the paper is
# §6 [2], Study 2 at IEEE ICALT 2026.
question: How accurately does an LLM read students’ interests from their browsing history and social media posts?
papers: [icalt-2026-interest-extraction]
# TODO(jimmy): passport (D111): my role and status.
# facts.md has nothing to quote for them, so the passport leaves them out.
facts: ['7', '5.1']
# TODO(jimmy): a diagram of the pipeline (facts.md §7 media).
---
