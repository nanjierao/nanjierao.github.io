# Daily notes

One note per day, added with the `add-note` skill (`.claude/skills/add-note/`; D71, D98). The
page is `/notes/`. The footer links it on every page, and on the home page the first card in Recent shows
the newest note (an item with a bold lead by its lead alone, with a link to the full note).
`/blog/`, under the tab "Blog & notes", shows the newest five days in full, drawn by the same
component as `/notes/` (`src/components/NoteDay.astro`; D90).

## Since Dec 3, 2026: one note in Chinese and English, with a drawing (D98)

```
src/content/notes/<YYYY-MM-DD>.yaml   the file name is the note's date
src/content/notes/<YYYY-MM-DD>.svg    its drawing
```

```yaml
pairs:
  - zh: '**今天的一句话。**'
    en: '**The day in one sentence.**'
  - zh: '起因、经过，一段一段写。'
    en: 'What led to it and what came of it, paragraph by paragraph.'
picture:
  src: './2026-12-03.svg'
  alt: 'What the drawing shows, in English.'
  alt_zh: '这张图画的是什么'
full: '2026-12-03-short-english-slug'
```

- One note a day, one story: each pair is one paragraph, said in Chinese and in English. The
  page shows a pair as one row, Chinese left and English right, and stacks them on a phone
  (`src/components/bilingual/`). At most eight pairs; the long version belongs on the blog.
- The first pair is the note's opening sentence, at most 300 characters in each language: the
  home card shows it, without its bold.
- `picture` is the note's one drawing, an SVG beside the note, shown after the opening pair. It
  is a plain drawing: no script, no link, no embedded image and no `<metadata>` block (a chat
  export adds one; take it out). Its `alt` says what it shows in English and `alt_zh` in Chinese.
- `full` is the folder name of the blog post that tells the note in full, when there is one; that
  post names the note back (`note:` in its front matter). The link shows only when the post is
  built.
- The words are Jimmy's, as his drafting session sent them after his two writing skills. Copy
  them exactly; quoting, bold and the checks below are as in the first format. A draft he sends
  to be revised goes through his skills here first, and he gets a list of every change (D121).

## Until November 2026: three items (D71)

```
src/content/notes/<YYYY-MM-DD>.yaml   the file name is the note's date
```

```yaml
lines:
  - 'What I did today, in one short sentence.'
  - '**Or a bold lead.** And a short paragraph after it, with Jimmy''s apostrophe written twice.'
  - 'A third short note.'
```

- The items are Jimmy's words, as he sent them, one per line: each item he numbers is one line,
  and the page numbers them again. No edits, translations or additions.
- Write every line in single quotes, with each apostrophe written twice (`'it''s'`), and copy
  everything else exactly, backslashes included. Single quotes read no escapes, so a `#`, a `: `
  or a `\` stays as he wrote it. `npm run format` switches a line to double quotes only where that
  keeps the text. A unit test fails on an unquoted line, on a double-quoted line with a backslash
  (where `\t` would turn into a tab), and on a line whose quote ended early.
- One to five items (`noteSchema` in `src/content/schemas.ts`): a short sentence of at most 300
  characters, or a bold lead written `**like this**` (a whole sentence, at most 300 characters)
  and a short paragraph, at most 1,000 characters in all. The home card shows a lead alone and
  any other item whole; a bold label or word ("**Did:**", "**React** was…") is not a lead. Bold
  is the only formatting and shows as bold on /notes/. Asterisks in code or maths (`2**10`,
  `f(**kwargs)`) are not bold, and a `**` that does not pair up as bold fails the schema, so the
  session asks Jimmy instead of dropping his asterisks.
- Chinese text is marked `lang="zh-CN"` on the page by itself (`noteLine` in
  `src/lib/notes.ts`): a whole line when it has Chinese characters and no Latin letters, its
  numbers and punctuation included; otherwise each run of Chinese characters, and the rest of
  the line reads as the page's English.
- Before anything is written here, every line is checked against facts.md §15 and CLAUDE.md
  content rules 12 and 13 (the class study). If one touches them, Jimmy is asked instead. So is
  a line with a course code that is not on /teaching, however it is written.
- `tests/unit/notes.test.ts` also refuses some patterns: a marker such as `TODO(`, a course or
  review-board number, an email address other than the public one, and, in a line about a study
  or a course, a head count, who joined or a name with a title. A course code in lower case with
  a space (`abc 1234`) counts only in a line about a study or a course, or with a word such as
  homework or lecture, since on every line that pattern would stop sentences like "Did 8000
  steps today." When the test flags one of his lines, the note waits for Jimmy (add-note skill,
  step 5); a line he clears goes into `CLEARED_LINES` there, by fingerprint, with a short reason
  the session writes, which the patterns check too.
