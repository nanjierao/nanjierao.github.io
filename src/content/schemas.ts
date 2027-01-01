// Content schemas, shared by src/content.config.ts and the Vitest content checks.
// Image fields take a validator so tests can substitute a plain string check for Astro's
// `image()` helper, which only exists inside the collection config.
import { z } from 'astro/zod';
import { hasLoneBoldMarker, noteLead, noteText } from '../lib/notes.ts';

/** Astro's `image()` in the collection config; a plain validator in tests. */
type ImageValidator<T extends z.ZodType> = () => T;

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Use YYYY-MM-DD' });
/** Year, year-month, or full date: content dates are only as precise as facts.md. */
const partialDate = z
  .string()
  .regex(/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/, { error: 'Use YYYY, YYYY-MM or YYYY-MM-DD' });

/** Where a fact came from, e.g. "5.1" for content/facts.md §5.1. */
const factsRefs = z.array(z.string().regex(/^\d+(?:\.\d+)?$/)).min(1);

/** A YouTube video id: 11 letters, digits, "_" or "-" (src/lib/youtube.ts checks the same). */
export const youtubeId = z.string().regex(/^[A-Za-z0-9_-]{11}$/, {
  error: 'A YouTube video id has 11 characters: letters, digits, _ and -',
});

/** A video's length as YouTube shows it, m:ss (D85). */
export const videoLength = z
  .string()
  .regex(/^\d{1,2}:[0-5]\d$/, { error: 'Use m:ss, as YouTube shows the length' });

export const CONTEXTS = ['personal', 'embodied', 'civic'] as const;
export const CONTEXT_LABELS: Record<(typeof CONTEXTS)[number], string> = {
  personal: 'Personal',
  embodied: 'Embodied',
  civic: 'Civic',
};

/** Label of the group that lists studies still running (D69), after the three contexts. */
export const ONGOING_LABEL = 'Ongoing';

/**
 * Research pages (D27, D45, D69): five themes grouped under three contexts, and studies that are
 * still running, which are listed apart from the contexts under "Ongoing".
 */
export const themeSchema = z
  .object({
    title: z.string().min(1),
    /** One of the three contexts. A study that is still running has none. */
    context: z.enum(CONTEXTS).optional(),
    /** A study that is still running. */
    status: z.enum(['ongoing']).optional(),
    order: z.number().int(),
    /** One plain sentence for cards and the meta description. */
    summary: z.string().min(1).max(200),
    /** False where the page opens with its own summary, so the card sentence is not repeated. */
    lede: z.boolean().default(true),
    facts: factsRefs,
    /** Publication ids (see publications.yaml) to list at the end of the page. */
    publications: z.array(z.string()).default([]),
    builds: z.array(z.string()).default([]),
    /** After the text, a list of this work's sketch scenes, which are on /scenes/ (D73, D109). */
    scenes: z.enum(['teachers']).optional(),
    /** The page marks claims grounded or inferred (D30), so the key sits on top of it (D109). */
    marks: z.boolean().default(false),
  })
  .refine((theme) => Boolean(theme.context) !== (theme.status === 'ongoing'), {
    error: 'A research page has one of the three contexts, or is ongoing: not both, not neither',
  });

export const PUBLICATION_TYPES = ['conference', 'extended-abstract', 'in-preparation'] as const;

/** Publications (facts.md §6). */
export const publicationSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    /** Item number in facts.md §6 (1–12); in-preparation items have none. */
    factsNumber: z.number().int().min(1).max(12).optional(),
    type: z.enum(PUBLICATION_TYPES),
    authors: z.array(z.string().min(1)).min(1),
    /** Required for published work; in-preparation manuscripts have no year yet. */
    year: z.number().int().min(2000).max(2100).optional(),
    title: z.string().min(1),
    venue: z.string().min(1),
    /** Venue acronym for the publication timeline, e.g. "ICALT". */
    venueShort: z.string().min(1).max(10).optional(),
    /** Publisher, pages and similar, as in facts.md. */
    details: z.string().optional(),
    /** Status notes from facts.md, e.g. "Full paper, accepted". */
    notes: z.array(z.string()).default([]),
    /** A recognition from facts.md §10, shown as a badge, e.g. "Best Paper Mention". */
    award: z.string().min(1).optional(),
    firstAuthor: z.boolean(),
    /** D28: one-sentence TL;DR; hidden while `draft` is true. */
    tldr: z.object({ text: z.string().min(1), draft: z.boolean() }).optional(),
    /** facts.md VERIFY: hidden from the site until Jimmy confirms. */
    verify: z.boolean().default(false),
    url: z.url().optional(),
    /**
     * The paper's video on Jimmy's YouTube channel (facts.md §6 "Videos", D85), linked beside
     * the paper with its length. The title is the video's own, exactly as uploaded.
     */
    video: z
      .strictObject({ id: youtubeId, title: z.string().min(1), length: videoLength })
      .optional(),
    themes: z.array(z.string()).default([]),
  })
  .refine((pub) => pub.type === 'in-preparation' || pub.year !== undefined, {
    error: 'Published work needs a year',
  })
  .refine((pub) => pub.type === 'in-preparation' || pub.factsNumber !== undefined, {
    error: 'Published work needs its facts.md §6 item number',
  })
  .refine((pub) => pub.type === 'in-preparation' || pub.venueShort !== undefined, {
    error: 'Published work needs a venueShort for the timeline',
  });

/** What a build involved, for the matrix on /builds; each mark follows its datasheet. */
export const BUILD_AREAS = ['ai', 'sensing', 'spatial', 'hardware', 'web', 'study'] as const;
export const BUILD_AREA_LABELS: Record<(typeof BUILD_AREAS)[number], string> = {
  ai: 'AI and LLMs',
  sensing: 'Sensing and tracking',
  spatial: '3D, XR and robots',
  hardware: 'Hardware',
  web: 'Web and dashboards',
  study: 'User study',
};

/** Builds (facts.md §7), each with its own page: the fields, then the checks across them. */
const buildFields = <T extends z.ZodType>(image: ImageValidator<T>) =>
  z.object({
    title: z.string().min(1),
    /** When, as facts.md gives it (e.g. "2018–21", "Sept 2021"); omitted where facts.md has a TODO. */
    when: z.string().min(1).optional(),
    /** Display order on /builds (editorial; follows the table in facts.md §7). */
    order: z.number().int(),
    summary: z.string().min(1).max(220),
    /** Datasheet lines, each traceable to facts.md §7. */
    datasheet: z.array(z.object({ label: z.string(), value: z.string() })).min(1),
    tags: z.array(z.string()).default([]),
    areas: z.array(z.enum(BUILD_AREAS)).default([]),
    video: z
      .object({
        id: youtubeId,
        /** What the facade prints after "Play video:". */
        title: z.string(),
        start: z.number().int().positive().optional(),
        /** Whose channel the video is on, when it isn't Jimmy's. */
        channel: z.string().optional(),
      })
      .optional(),
    images: z.array(z.object({ src: image(), alt: z.string().min(10) })).default([]),
    /** D29: optional "Hardest bug & fix", only from facts.md §7. */
    hardestBug: z.string().optional(),
    /**
     * Content rule 7 (Dec 15, 2026): the page's opening, under its subtitle and before its demo:
     * a few short paragraphs, each with a run-in label (what it feels like to use, how it works,
     * what stays in your browser), told in plain words from what the page's datasheet already says.
     */
    story: z
      .array(z.strictObject({ label: z.string().min(1), text: z.string().min(1) }))
      .min(2)
      .max(4)
      .optional(),
    links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
    /**
     * D93, D101: the build's demo, run elsewhere, as the page's primary button, with what it does.
     * The button reads "Try it" unless `label` says otherwise (D96: "Play the game").
     */
    live: z
      .object({
        // A demo run elsewhere (https), or one this site serves under /demos/ (CS-UDT).
        href: z.string().regex(/^(?:https:\/\/[a-z0-9.-]+(?:\/\S*)?|\/demos\/[a-z0-9-]+\/)$/),
        label: z.string().min(1).optional(),
        note: z.string().min(1),
        /**
         * Dec 11, 2026 (Jimmy: "把第一次交互提前 - 这个也需要更多的引导"): a newcomer's first steps
         * in the demo, in plain words, shown as a numbered list under the button.
         */
        start: z.array(z.string().min(1)).min(2).max(4).optional(),
      })
      .optional(),
    /**
     * D100: the build's public source on GitHub, as a button after the demo, with one sentence
     * on what the repository holds.
     */
    code: z
      .object({
        href: z.string().regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/),
        label: z.string().min(1),
        note: z.string().min(1),
      })
      .optional(),
    /**
     * D119: the build's web version, played in the page behind a click-to-play poster
     * (src/components/GameEmbed.astro), on the build page and on /builds. Nothing is asked of
     * its host until the visitor presses play. It goes with `live`, the same game on its own
     * page, where the poster leads without scripts.
     */
    embed: z
      .strictObject({
        src: z.string().regex(/^https:\/\/[a-z0-9.-]+\/\S*$/),
        /** The game's name, for the button and the frame's accessible name. */
        title: z.string().min(1),
        /** The play button's words, in place of "Play <title> here" (D122). */
        button: z.string().min(1).optional(),
        poster: image(),
        alt: z.string().min(10),
        /** What pressing play loads and how the game is played, under the box. */
        note: z.string().min(1),
      })
      .optional(),
    themes: z.array(z.string()).default([]),
    /** Shown at the top of /builds with its demo button. At most one build is featured. */
    featured: z.boolean().default(false),
    /*
     * The project passport (D111, src/lib/passport.ts), the card at the top of the build page.
     * Its Role and Status are the datasheet's rows of those names, shown there and not repeated
     * in the datasheet; its years are `when`. Every field below is left out where facts.md has
     * nothing for it (a TODO(jimmy) comment in the file says what is missing).
     */
    /** What the build was for, as a question in facts.md's words (§7, or its research section). */
    question: z
      .string()
      .min(1)
      .refine((text) => text.endsWith('?'), { error: 'The passport’s question ends with “?”' })
      .optional(),
    /** The peer-reviewed papers facts.md ties the build to, by their id in publications.yaml. */
    papers: z.array(z.string().regex(/^[a-z0-9-]+$/)).default([]),
    /**
     * Daily notes (by date) and blog posts (by folder name) about this build, and only those
     * whose subject is the build.
     */
    notes: z
      .array(
        z.string().regex(/^\d{4}-\d{2}-\d{2}(?:-[a-z0-9]+(?:-[a-z0-9]+)*)?$/, {
          error: 'A note’s date (YYYY-MM-DD) or a blog post’s folder name',
        }),
      )
      .default([]),
    /** D104: the build this one was split from, by its id (the spatial reading: LociVision). */
    partOf: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    /** D111: when the page's own words were last revised (YYYY-MM-DD), shown as "Updated
     *  December 2026". Set by hand with a revision of substance, never for a formatting pass. */
    updated: isoDay.optional(),
    facts: factsRefs,
    /** Hidden until the missing facts arrive (TODO(jimmy) in the file). */
    draft: z.boolean().default(false),
  });

export const buildSchema = <T extends z.ZodType>(image: ImageValidator<T>) =>
  buildFields(image).refine(
    (build) =>
      !build.embed ||
      (build.live !== undefined &&
        new URL(build.embed.src).host === new URL(build.live.href, 'https://localhost').host),
    { error: 'An embed goes with `live`, the same game on its own page, on the same host' },
  );

/** Talks (facts.md §11). Dated talks get time-aware wording (D26). */
export const talkSchema = z
  .object({
    id: z.string(),
    event: z.string().min(1),
    year: z.number().int(),
    kind: z.enum(['first-author-presentation', 'oral-presentation', 'paper-presentation']),
    title: z.string().optional(),
    location: z.string().optional(),
    startDate: isoDay.optional(),
    endDate: isoDay.optional(),
    timeZone: z.string().default('America/New_York'),
    /** D26 wording; required when the talk has dates. */
    wording: z
      .object({ upcoming: z.string(), ongoing: z.string().optional(), past: z.string() })
      .optional(),
    link: z.string().optional(),
  })
  .refine((talk) => !talk.startDate || talk.wording, {
    error: 'Dated talks need upcoming/past wording (D26)',
  })
  .refine((talk) => !talk.endDate || (talk.startDate && talk.endDate >= talk.startDate), {
    error: 'endDate must be on or after startDate',
  });

/** Dated news for "Recent" on the homepage. */
export const newsSchema = z
  .object({
    id: z.string(),
    /** As precise as facts.md allows. */
    date: partialDate,
    text: z.string().min(1).optional(),
    /** Time-aware item (D26): wording switches on the visitor's clock. */
    event: z
      .object({
        start: isoDay,
        end: isoDay.optional(),
        timeZone: z.string().default('America/New_York'),
        upcoming: z.string(),
        ongoing: z.string().optional(),
        past: z.string(),
      })
      .optional(),
    link: z.object({ href: z.string(), label: z.string() }).optional(),
    /** D93: a second link after the first, as in the LociVision item (its page and live version). */
    also: z.object({ href: z.string(), label: z.string() }).optional(),
    facts: factsRefs,
  })
  .refine((item) => !item.also || item.link, { error: 'A second link needs a first one' })
  .refine((item) => Boolean(item.text) !== Boolean(item.event), {
    error: 'A news item has either fixed text or time-aware event wording, not both',
  });

/** Longest item of a daily note: a bold lead and a short paragraph, with room to spare. */
export const NOTE_LINE_MAX = 1000;
/**
 * Longest part of an item that the home page card shows: its bold lead, or else the whole item.
 * An item without a lead is a short sentence, and the card stays as short as the cards beside it.
 */
export const NOTE_CARD_MAX = 300;

/** What every line of a note is: his words on one line, bold in pairs, nothing a quote would eat. */
const noteWords = z
  .string()
  .min(1)
  .max(NOTE_LINE_MAX)
  .refine((line) => line === line.trim(), {
    error: 'No space at the start or end of a line',
  })
  .refine((line) => !/[\r\n\u2028\u2029]/.test(line), {
    error: 'One item per line, without line breaks inside it',
  })
  .refine((line) => !hasLoneBoldMarker(line), {
    error: 'Bold comes in pairs, **like this**: a ** that does not pair up would show as asterisks',
  })
  .refine((line) => !/\p{Cc}/u.test(line), {
    // "\t" in double quotes becomes a tab: such a line belongs in single quotes.
    error: 'No tabs or other control characters (a backslash escape inside double quotes?)',
  });

/** An item of a note in the first format: the home card shows its lead, or all of it. */
const noteItem = noteWords.refine(
  (line) => (noteLead(line) ?? noteText(line)).length <= NOTE_CARD_MAX,
  {
    error: `An item without a bold lead, and a lead, are at most ${NOTE_CARD_MAX} characters: the home card shows them`,
  },
);

/** Most paragraph pairs a note has: a note is one short story, and the blog holds the long one. */
export const NOTE_PAIRS_MAX = 8;

/**
 * Daily notes: one file per day, src/content/notes/<YYYY-MM-DD>.yaml, in Jimmy's words. The file
 * name is the date. Two formats. Until Dec 2026 (D71): `lines`, about three items. Since D98:
 * `pairs`, one story told paragraph by paragraph in Chinese and in English, shown side by side,
 * with one drawing made from it and, when the blog has it, the address of its full version.
 */
export const noteSchemaWith = <T extends z.ZodType>(image: ImageValidator<T>) =>
  z
    .object({
      /**
       * D71: about three items, one per line, as he numbers them: a short sentence, or a bold
       * lead (**like this**) and a short paragraph, on what he did that day and what he learned.
       */
      lines: z.array(noteItem).min(1).max(5).optional(),
      /**
       * D98: the day's one note, paragraph by paragraph. Each pair says the same thing in
       * Chinese and in English. The first pair is the note's opening sentence: the home card
       * shows it, so it stays short.
       */
      pairs: z
        .array(z.object({ zh: noteWords, en: noteWords }).strict())
        .min(1)
        .max(NOTE_PAIRS_MAX)
        .refine(
          (pairs) =>
            [pairs[0]?.zh ?? '', pairs[0]?.en ?? ''].every(
              (line) => noteText(line).length <= NOTE_CARD_MAX,
            ),
          {
            error: `The first pair is at most ${NOTE_CARD_MAX} characters in each language: the home card shows it`,
          },
        )
        .refine((pairs) => pairs.every((pair) => /\p{Script=Han}/u.test(pair.zh)), {
          error: 'zh is the Chinese paragraph of a pair',
        })
        .optional(),
      /** D98: the note's drawing, a file beside the note, with what it shows in both languages. */
      picture: z
        .object({
          src: image(),
          alt: z.string().min(10).max(500),
          alt_zh: z.string().min(2).max(200),
        })
        .strict()
        .optional(),
      /** D98: the blog post that tells this note in full, by its folder name. */
      full: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/, {
          error: 'full is a blog post\u2019s folder name, such as 2026-12-03-short-english-slug',
        })
        .optional(),
    })
    .strict()
    .refine((note) => Boolean(note.lines) !== Boolean(note.pairs), {
      error: 'A note has either lines (three items, D71) or pairs (Chinese and English, D98)',
    })
    .refine((note) => Boolean(note.pairs) || (!note.picture && !note.full), {
      error: 'A drawing and a full version belong to a note written in pairs',
    });

/** The schema with a plain string for the drawing's path, for the unit tests. */
export const noteSchema = noteSchemaWith(() => z.string().regex(/^\.\/[\w.-]+\.svg$/));

/**
 * Blog posts. Since D98 the blog holds, for now, the full versions of daily notes: `bilingual`
 * posts, written for this site in Chinese and English side by side (index.mdx, with the Pair,
 * Zh, En, Wide and Picture components), each naming its daily note. Jimmy's Zhihu answers (D41),
 * in Chinese with an English title and summary, carry `zhihu_url`. A post is one or the other.
 */
export const blogSchema = z
  .object({
    title: z.string().min(1),
    title_en: z.string().min(1),
    summary_en: z.string().min(40).max(600),
    date: z.coerce.date(),
    lang: z.enum(['zh-CN']).default('zh-CN'),
    zhihu_url: z
      .url()
      .refine((url) => /^https:\/\/(?:www\.|zhuanlan\.)?zhihu\.com\//.test(url), {
        error: 'zhihu_url must point to zhihu.com',
      })
      .optional(),
    /** D98: written for this site in Chinese and English, paragraph by paragraph. */
    bilingual: z.boolean().default(false),
    /** D98: the daily note this post is the full version of, by its date. */
    note: isoDay.optional(),
    tags: z.array(z.string()).min(1).max(5),
    draft: z.boolean().default(false),
  })
  .refine((post) => post.bilingual !== Boolean(post.zhihu_url), {
    error: 'A post is a Zhihu answer (zhihu_url) or written for this site (bilingual: true)',
  })
  .refine((post) => post.bilingual || !post.note, {
    error: 'Only a post written for this site is the full version of a daily note',
  });

/** Keyword-index groups (once the homepage word cloud's), named after the planned portals
 *  (SITE_PLAN §4). */
export const WORD_GROUPS = ['ask', 'hands', 'life'] as const;
export const WORD_GROUP_LABELS: Record<(typeof WORD_GROUPS)[number], string> = {
  ask: 'Research',
  hands: 'Building and sensing',
  life: 'Teaching and life',
};

/** The keyword index on the research overview (content/wordcloud.yaml; D111). */
export const wordSchema = z.object({
  text: z.string().min(1).max(40),
  weight: z.number().int().min(1).max(5),
  portal: z.enum(WORD_GROUPS),
  /** A page on this site. */
  link: z.string().regex(/^\/(?:[a-z0-9-]+\/)*$/, { error: 'Use a site path like /research/' }),
  /** The research map's cell the word belongs to (src/data/research-map.ts), as
   *  <column>-<row>; the keyword then links to that cell. */
  cell: z
    .string()
    .regex(/^(?:ask|records|body|places)-(?:rely|accuracy|privacy|teachers)$/, {
      error: 'Use a research-map cell like records-accuracy',
    })
    .optional(),
  /** At most 15 words; true per facts.md. */
  blurb: z
    .string()
    .min(1)
    .refine((text) => text.split(/\s+/).length <= 15, { error: 'Keep blurbs to 15 words' })
    .optional(),
});
