---
title: 'Which baseline? A Florida FAST reading audit'
when: Dec 2026
# After Sweet Hop, as facts.md §7 lists it (D120).
order: 6
summary: 'Did Florida’s fourth-grade reading rate fall five points or rise one? It depends on which published 2023 baseline you subtract. A small, reproducible audit of public state data that shows both.'
# The passport (D111): the question, role and status as facts.md's "Which baseline?" block words them.
question: 'Did Florida’s fourth-grade reading rate fall?'
datasheet:
  - { label: Role, value: 'Built it independently, with AI assistance, from public data only' }
  - { label: Status, value: 'Public since Dec 19, 2026; its model evaluation set is written but not yet run' }
  - { label: Data, value: 'Public, rounded FLDOE FAST ELA Reading end-of-year aggregates: 8 statewide grade rows and 67 combined-grade district rows; no student records' }
  - { label: Finding, value: 'Grade 4 in 2023 was 58% as first published and 52% on the 2024 standard, against 53% in 2024: a five-point drop or a one-point rise' }
  - { label: Districts, value: 'In 46 of 67 district rows the displayed change depends on the baseline; 3 switch between a printed tie and a change' }
  - { label: Checks, value: 'Hash-verified transcriptions, a SQLite join checked in both directions, and a match against the 67 official printed changes (402 of 402 district figures agree: 67 districts, six figures each); any unknown mark, blank, duplicate or unmatched row stops the build' }
  - { label: Built with, value: 'Python 3.12 standard library, SQLite, 16 unit tests and a GitHub Actions workflow; one static HTML page' }
  - { label: Evaluation set, value: 'A 12-item development set with a structured scorer and protocol; no live model evaluations run yet' }
tags: [public data, education, Python, SQLite, reproducibility]
# The marks (D61): an interactive page on the web.
areas: [web]
live:
  href: https://jimmyraouf.github.io/which-baseline/
  note: 'Opens the comparison on GitHub Pages. It asks no other site for anything and keeps nothing in your browser.'
  # What the page itself opens on and offers (facts.md §7, "Which baseline?").
  start:
    - 'It opens on statewide grade 4: both calculations end at 53%.'
    - 'Try Grade 3, Alachua or Washington, or pick any grade or district from the list.'
code:
  href: https://github.com/JimmyRaoUF/which-baseline
  label: View on GitHub
  note: 'Open source under the MIT License: the build script, SQL, tests and the decision record. FLDOE’s reports stay FLDOE’s.'
facts: ['7']
# D120 (Jimmy, Dec 20, 2026; facts.md §7 "Which baseline?"). TODO(jimmy): "Dec 2026" comes from
# the repository's dates; say if it was built earlier.
---

## The question

Did Florida's fourth-grade reading rate fall? In 2024 it was 53%. The first report for the year before said 58%, so it looks like a five-point drop.

But the 2024 report restates the year before on the same standard, at 52%. On that baseline the rate rose by a point. Both numbers are real; they answer different questions. The page puts them side by side, for every statewide grade and district, so you can see where the choice flips the story.

## What it refuses to do

- It never rebuilds a rate from rounded percentages, or a count from a rounded rate.
- It stops on an unknown mark, a blank rate, a duplicate or an unmatched row instead of guessing.
- It makes no causal claim. The comparison describes two annual groups of students; it cannot say which children improved, or how much of the change the new scoring explains.
