# Blog posts

One folder per post. The URL is `/blog/<folder name>/`. Posts with `draft: true` are not built.
The formatter leaves this folder alone (`.prettierignore`): a post's words, tables and quotes stay
as Jimmy sent them.

## A post written for this site, in Chinese and English (D98)

For now the blog holds the full versions of daily notes: the note's story with more context and
more pictures, paragraph by paragraph in both languages.

```
src/content/blog/<YYYY-MM-DD>-<short-english-slug>/
  index.mdx     front matter, then the post as pairs
  drawing.svg   its drawings beside it, imported at the top of index.mdx
```

```yaml
title: 中文标题
title_en: English title
summary_en: Two or three plain sentences that only summarize the post.
date: 2026-12-03
bilingual: true
note: '2026-12-03' # the daily note this post tells in full (quoted: a string, not a date)
tags: [language, HCI]
```

```mdx
import drawing from './drawing.svg';

<Pair>
<Zh>

中文段落。

</Zh>
<En>

The same paragraph in English.

</En>
</Pair>

<Picture src={drawing} alt="What it shows, in English." altZh="这张图画的是什么" />

<Wide table="A short name for the table">

| 英文 English | 中文 Chinese |
| --- | --- |
| Prompt | 提示词 |

</Wide>
```

- `Pair`, `Zh`, `En`, `Wide` and `Picture` come from the post page; a post does not import them.
  Each pair is one row, Chinese left and English right, stacked on a phone. `Wide` spans both
  columns (a table whose cells hold both languages, a list of sources); with `table="…"` the
  table gets a frame that scrolls on a phone, named for screen readers.
- Chinese inside the English column and inside `Wide` is marked `lang="zh-CN"` by itself.
- Keep his characters: write `\\>` where the text has `\>` (Markdown would drop the backslash),
  and give each source its address as a link, `[https://…](https://…)`.
- A drawing is a plain SVG with no `<metadata>` block, script, link or embedded image.
- A YouTube video of his goes in as `<Video id="…" title="…" />`, a click-to-load facade (D106).
- A silent clip of his (D106) sits beside the post as `.mp4` with a `.png` poster (its last
  frame is a good one), both imported at the top and placed between pairs:
  `<Clip src={clip} poster={clipPoster} label="Silent whiteboard clip: …" captionZh="…" caption="…" />`.
  It plays muted in a loop while on screen and never under reduced motion. Before committing,
  strip the clip (`ffmpeg -i in.mp4 -map 0:v -c copy -map_metadata -1 -map_chapters -1
  -fflags +bitexact -flags:v +bitexact -movflags +faststart out.mp4`) and the poster
  (`npm run strip-images`), watch every frame, and allowlist the fingerprints `check:privacy`
  prints for the clip in `src/` and its hashed copy in `dist/_astro/`.
- A shell script goes in a fenced block (```` ```bash ````), once in each column; its `# `
  comments are not headings to the content tests.

## A Zhihu answer (D41), when Jimmy ports one

Created by `/post-zhihu` (`.claude/skills/post-zhihu/`): `index.md` with Jimmy's Chinese text,
unchanged, and its images beside it (`./figure-1.jpg`).

```yaml
title: 中文标题（as written on Zhihu）
title_en: English title (faithful translation)
summary_en: Two or three plain sentences that only summarize the post.
date: 2026-11-01
lang: zh-CN
zhihu_url: https://www.zhihu.com/question/…/answer/…
tags: [learning, AI]
draft: false
```

A post is one or the other: `bilingual: true`, or a `zhihu_url` (`blogSchema` in
`src/content/schemas.ts`).
