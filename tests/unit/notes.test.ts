// Daily notes (D71): the files in src/content/notes/ (the real site) and tests/fixtures/notes/
// (synthetic notes for the end-to-end tests), and the helpers the pages use.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDocument, Scalar, visit } from 'yaml';
import {
  blogSchema,
  NOTE_CARD_MAX,
  NOTE_LINE_MAX,
  NOTE_PAIRS_MAX,
  noteSchema,
} from '../../src/content/schemas.ts';
import { TEACHING_ASSISTANT, TEACHING_MENTORING } from '../../src/data/cv.ts';
import { PERSON } from '../../src/data/site.ts';
import {
  BLOG_NOTE_DAYS,
  formatNoteDay,
  formatNoteMonth,
  groupNotesByMonth,
  hasLoneBoldMarker,
  isNoteDate,
  newestNotes,
  noteLead,
  noteLine,
  noteParts,
  noteText,
} from '../../src/lib/notes.ts';
import { CLASS_STUDY_FORBIDDEN, COURSE_NUMBER, VENUE_YEAR } from './class-study-patterns.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const SITE = join(ROOT, 'src', 'content', 'notes');
const FIXTURES = join(ROOT, 'tests', 'fixtures', 'notes');

/**
 * Lines of real notes that a pattern below flags but that Jimmy confirmed are fine, for example
 * "ISO 8601", which is not a course number. Each key is the first 16 hex characters of the line's
 * SHA-256, as the failing test prints it. Each value is a reason of a few words with the date,
 * written by the session and never pasted from his message ("Jimmy, 2026-11-26: an RFC number,
 * not a course number."): it names no course, person, count or facts.md §15 detail, and the
 * patterns run over it too. Add one only on his word, in that note's pull request (add-note
 * skill, step 5).
 */
const CLEARED_LINES: Readonly<Record<string, string>> = {};

const fingerprint = (line: string) => createHash('sha256').update(line).digest('hex').slice(0, 16);

/**
 * Every note file: what the YAML says, and how each of its values is written in it. A note's
 * `lines` here are all the words it shows, in either format: its items (D71), or its paragraphs
 * in both languages and what its drawing shows (D98).
 */
function readNotes(dir: string) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.yaml'))
    .map((name) => {
      const raw = readFileSync(join(dir, name), 'utf8');
      const doc = parseDocument(raw);
      // Every value in the file, as written: an item, a paragraph of a pair, the drawing's path
      // and words, the full version's name.
      const items: Array<{ style: string | undefined; source: string; comment?: string }> = [];
      visit(doc, {
        Scalar(key, node) {
          if (key === 'key') return;
          items.push({
            style: node.type ?? undefined,
            source: node.range ? raw.slice(node.range[0], node.range[1]) : '',
            comment: node.comment || node.commentBefore || undefined,
          });
        },
      });
      const data = doc.toJS() as unknown;
      const parsed = noteSchema.safeParse(data).data;
      return {
        name,
        id: name.replace(/\.yaml$/, ''),
        raw,
        doc,
        data,
        items,
        parsed,
        lines: [
          ...(parsed?.lines ?? []),
          ...(parsed?.pairs?.flatMap((pair) => [pair.zh, pair.en]) ?? []),
          ...(parsed?.picture ? [parsed.picture.alt, parsed.picture.alt_zh] : []),
        ],
      };
    });
}

const site = readNotes(SITE);
const fixtures = readNotes(FIXTURES);
const today = new Date().toISOString().slice(0, 10);

/** An email address with a real top-level domain (so "astro@7.4.1" is a version, not an address). */
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}\b/g;

/** Checked on every line. Each pattern is narrow, so that ordinary sentences pass. */
const EVERY_LINE: ReadonlyArray<readonly [what: string, pattern: RegExp]> = [
  // The markers sessions write: TODO(jimmy): …, **VERIFY**, DRAFT.
  ['a marker', /\bTODO\(|\bVERIFY\b|\bDRAFT\b/],
  // CLAUDE.md rule 12, the class study's course: capitals before four digits that are not a year
  // ("ABC 1234"), or three letters joined to them ("abc1234", "abc-1234").
  [
    'a course number',
    /(?<![A-Za-z])(?:[A-Z]{3}[\s-]*|[A-Za-z]{3}-?)(?!(?:19|20)\d{2}(?!\d))\d{4}[A-Za-z]?(?![A-Za-z\d])/,
  ],
  [
    'a review-board or protocol number',
    /\bIRB[\s#:-]*\d|\bprotocol\s*(?:no\.?|number|#)?\s*[A-Z]*\d{4,}/i,
  ],
];

/**
 * A line that mentions a study, a course or the people in one also gets the class study's rules.
 * "Of course" is not a course, and 实验室 (a lab) is not an experiment.
 */
const ABOUT_A_STUDY =
  /\b(?:stud(?:y|ies|ents?)|participants?|consent\w*|co-?authors?|courses?|class(?:es|mates?)?|instructors?|TAs?|teaching\s+assistants?|surveys?|diar(?:y|ies))\b|研究|实验(?!室)|课|学生|同学|参与者|被试|同意书|共同作者|问卷|日记|助教/iu;
const NOT_A_COURSE = /\bof\s+course\b/gi;

/**
 * Words that come with a course. A line with one also gets the course-number pattern in any case
 * ("abc 1234"), which on every line would stop sentences like "Did 8000 steps today."
 */
const ABOUT_A_COURSE =
  /\b(?:labs?|lectures?|homework|assignments?|exams?|midterms?|quiz(?:zes)?|syllabus|semesters?|rubrics?|recitations?|office\s+hours)\b|作业|考试|期中|期末|学期/iu;

/**
 * The class study's rules for a line about a study, without its broad address pattern: every
 * line is checked for addresses already, and that pattern reads "astro@7.4.1" as one.
 */
const STUDY_RULES = CLASS_STUDY_FORBIDDEN.filter(([what]) => what !== 'an email address');

/** People, or what stands for them in a count, in English or Chinese. */
const WHO = String.raw`(?:学生|同学|参与者|被试|人(?!工智能|机)|共同作者|作者|同意书|问卷|日记|\b(?:students?|co-?authors?|authors?|participants?|people|classmates?|volunteers?|respondents?|responses?|consent\s*forms?|surveys?|diar(?:y|ies))\b)`;
const NUMBER_WORD = String.raw`one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|hundreds?|several|dozens?`;

/**
 * More of the class study's rules, for notes, in either language or both mixed: a head count with
 * up to two words between the number and the people ("two more students", "7+ students",
 * "7个participants", "十多个学生", "七份同意书"); joining or leaving without "has" ("joined",
 * "sign up了", "学生加入"); a name with a Chinese title ("甲老师"), not a role ("课的老师", "当助教").
 */
const MORE_FORBIDDEN: ReadonlyArray<readonly [what: string, pattern: RegExp]> = [
  [
    'a head count',
    new RegExp(String.raw`\b(?:\d+\+?|${NUMBER_WORD})\s+(?:[a-z-]+\s+){0,2}${WHO}`, 'iu'),
  ],
  [
    'a head count',
    new RegExp(
      String.raw`[0-9０-９一二两三四五六七八九十几百]+[多来余]?\s*(?:个|位|名|份)\s*${WHO}`,
      'iu',
    ),
  ],
  [
    'who has joined',
    /\b(?:joined|signed\s+up|dropped\s+out|withdrew|consented)\b|\b(?:join|sign\s*up|drop(?:\s*out)?|withdraw|quit)\s*了/iu,
  ],
  [
    'who has joined',
    new RegExp(
      String.raw`${WHO}[^。，；！？]{0,6}(?:加入|报名|退出|同意)|报名|签了?同意书|退课`,
      'iu',
    ),
  ],
  [
    'a person with a title',
    /[^\P{Script=Han}的和跟与同给对问找请让被是有个位名们当做]\s*(?:老师|教授|助教)|\b\p{Lu}\p{Ll}+\s*(?:老师|教授|助教)/u,
  ],
];

/**
 * Course codes the site already shows on /teaching: the courses Jimmy assisted in, from his own
 * list (facts.md §8, D88), and the one in the page's Mentoring section (facts.md §9). They are
 * public, and none is the class study's (TODO(jimmy), D88: confirm this for the codes added on
 * Nov 29, 2026), so a note may name them; any other code waits for Jimmy (add-note skill, step 3).
 */
const PUBLIC_COURSES = [
  ...new Set([
    ...TEACHING_ASSISTANT.rows.map((row) => row.code),
    ...TEACHING_MENTORING.flatMap((line) => line.match(/\b[A-Z]{3} \d{4}\b/g) ?? []),
  ]),
];

/** What the patterns flag in one line, by what it looks like; never the line itself. */
function flags(line: string): string[] {
  let text = line.replace(VENUE_YEAR, '');
  if (PERSON.email) text = text.replaceAll(PERSON.email, '');
  for (const code of PUBLIC_COURSES)
    text = text.replace(new RegExp(`\\b${code.replace(' ', '[\\s-]*')}\\b`, 'gi'), '');
  const topic = text.replace(NOT_A_COURSE, '');
  const rules: ReadonlyArray<readonly [what: string, pattern: RegExp]> = ABOUT_A_STUDY.test(topic)
    ? [...EVERY_LINE, ...STUDY_RULES, ...MORE_FORBIDDEN]
    : ABOUT_A_COURSE.test(topic)
      ? [...EVERY_LINE, ['a course number', COURSE_NUMBER]]
      : EVERY_LINE;
  return [...new Set(rules.filter(([, pattern]) => pattern.test(text)).map(([what]) => what))];
}

/**
 * Every problem in these lines, named by file, line number and fingerprint, without the text.
 * A cleared line skips the patterns, but no line may hold an address other than the public one.
 */
function problemsIn(
  name: string,
  lines: readonly string[],
  cleared: Readonly<Record<string, string>> = CLEARED_LINES,
): string[] {
  return lines.flatMap((line, i) => {
    const at = `${name}, line ${i + 1} (fingerprint ${fingerprint(line)})`;
    const problems = [...line.matchAll(EMAIL)]
      .filter(([address]) => address !== PERSON.email)
      .map(() => `${at}: an email address other than ${PERSON.email ?? 'none'}`);
    if (!cleared[fingerprint(line)]) problems.push(...flags(line).map((what) => `${at}: ${what}`));
    return problems;
  });
}

describe('daily notes on the site (D71)', () => {
  it('keeps only dated notes, their drawings and the README in src/content/notes', () => {
    for (const name of readdirSync(SITE)) {
      if (name === 'README.md') continue;
      expect(name, 'a note is <YYYY-MM-DD>.yaml, its drawing <YYYY-MM-DD>.svg').toMatch(
        /^\d{4}-\d{2}-\d{2}\.(?:yaml|svg)$/,
      );
    }
  });

  for (const [where, dir, notes] of [
    ['src/content/notes', SITE, site],
    ['tests/fixtures/notes', FIXTURES, fixtures],
  ] as const) {
    it(`gives each note in pairs in ${where} its own drawing, a plain SVG with nothing hidden (D98)`, () => {
      const drawings = readdirSync(dir).filter((name) => name.endsWith('.svg'));
      const named = notes.flatMap((note) =>
        note.parsed?.picture ? [note.parsed.picture.src.replace(/^\.\//, '')] : [],
      );
      // Every drawing belongs to the note of its day, and every named drawing is there.
      expect(drawings.sort()).toEqual([...named].sort());
      for (const note of notes) {
        if (!note.parsed?.pairs) continue;
        expect(note.parsed.picture?.src, note.name).toBe(`./${note.id}.svg`);
        const svg = readFileSync(join(dir, `${note.id}.svg`), 'utf8');
        expect(svg, note.name).toMatch(/^<svg\b[^>]*\bviewBox="0 0 \d+ \d+"/);
        // Shown as an image, so it brings nothing with it: no script, no link out, no embedded
        // file, and no metadata block (the content-credential manifest a chat export adds).
        expect(svg, note.name).not.toMatch(
          /<script|<metadata|<foreignObject|<image\b|href\s*=|url\(|@import|c2pa|data:/i,
        );
        expect(problemsIn(`${note.id}.svg`, [svg.replace(/<[^>]+>/g, ' ')])).toEqual([]);
      }
    });
  }

  for (const [where, notes] of [
    ['src/content/notes', site],
    ['tests/fixtures/notes', fixtures],
  ] as const) {
    it(`gives each note in ${where} a real date that has already come`, () => {
      for (const note of notes) {
        expect(isNoteDate(note.id), note.name).toBe(true);
        // Notes are dated in Jimmy's time zone, which is never ahead of UTC.
        expect(note.id <= today, `${note.name} is dated after ${today}`).toBe(true);
      }
    });

    it(`reads each note in ${where} with the schema, in quotes that keep every line as written`, () => {
      for (const note of notes) {
        expect(note.doc.errors, note.name).toEqual([]);
        expect(noteSchema.safeParse(note.data).error?.issues ?? [], note.name).toEqual([]);
        note.items.forEach((item, i) => {
          const at = `${note.name}, value ${i + 1}`;
          // A plain line would end at " #" and could turn "Learned: …" into a key.
          expect([Scalar.QUOTE_SINGLE, Scalar.QUOTE_DOUBLE], `${at}: quote the line`).toContain(
            item.style,
          );
          // In double quotes a backslash starts an escape ("\t" turns into a tab); in single
          // quotes it stays as written.
          if (item.style === Scalar.QUOTE_DOUBLE)
            expect(
              item.source,
              `${at}: write a line with a backslash in single quotes ('' for an apostrophe)`,
            ).not.toContain('\\');
          // A single quote that ends the line early leaves the rest of it as a YAML comment.
          expect(item.comment, `${at}: a quote ended early, and the rest became a comment`).toBe(
            undefined,
          );
        });
      }
    });

    it(`keeps ${where} free of markers, other addresses and study identifiers`, () => {
      // When this fails on one of Jimmy's lines, change neither his words nor these patterns:
      // hold the note back and ask him (add-note skill, step 5). A line he clears goes into
      // CLEARED_LINES, by the fingerprint this prints.
      expect(notes.flatMap((note) => problemsIn(note.name, note.lines))).toEqual([]);
    });
  }

  it('finds leads without asterisks in them, in every note', () => {
    for (const note of [...site, ...fixtures])
      for (const line of note.lines) expect(noteLead(line) ?? '', note.name).not.toContain('*');
  });

  it('clears only lines that are in a note, each with a reason', () => {
    const lines = site.flatMap((note) => note.lines.map(fingerprint));
    for (const [key, reason] of Object.entries(CLEARED_LINES)) {
      expect(lines, `${key} matches no line of a note`).toContain(key);
      expect(reason.trim().length, `${key} gives no reason`).toBeGreaterThan(10);
      // The reason is public too: it must pass the same patterns.
      expect(problemsIn(`the reason for ${key}`, [reason], {})).toEqual([]);
    }
  });

  it('labels the test notes as synthetic, and covers what the layout must handle', () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(3);
    for (const note of fixtures) expect(note.raw, note.name).toMatch(/^# Synthetic daily note/);
    const lines = fixtures.flatMap((note) => note.lines);
    const marked = lines.map((line) => {
      const { lang, parts } = noteLine(line);
      return { lang, runs: parts.flatMap((part) => part.runs) };
    });
    expect(lines.some((line) => line.includes('#'))).toBe(true);
    expect(lines.some((line) => line.includes("'"))).toBe(true);
    expect(lines.some((line) => line.includes('\\'))).toBe(true);
    // A line all in Chinese (one starts with a number), a Chinese line with an English word, an
    // English line with Chinese.
    expect(marked.some((line) => line.lang === 'zh-CN')).toBe(true);
    expect(lines.some((line) => /^\d/.test(line) && noteLine(line).lang === 'zh-CN')).toBe(true);
    expect(marked.some((line) => !line.lang && line.runs[0]?.lang === 'zh-CN')).toBe(true);
    expect(
      marked.some((line) => !line.lang && !line.runs[0]?.lang && line.runs.some((run) => run.lang)),
    ).toBe(true);
    expect(new Set(fixtures.map((note) => note.id.slice(0, 7))).size).toBeGreaterThan(1);
    // The newest note reaches the home page's card: it has Chinese, and a long name with no
    // place to break, which must wrap on a phone. It also has "protocol v2", which this test
    // lets through: the class-study page's end-to-end check of the home page must leave the
    // card out, or it would stop such a note.
    const newest = [...fixtures].sort((a, b) => b.id.localeCompare(a.id))[0];
    expect(newest?.lines.some((line) => /\p{Script=Han}/u.test(line))).toBe(true);
    expect(newest?.lines.some((line) => /\S{40,}/.test(line))).toBe(true);
    expect(newest?.lines.some((line) => /\bprotocol\s+\S*\d/.test(line))).toBe(true);
    // An item with a bold lead, which the card shows by its lead, and items without one.
    expect(newest?.lines.some((line) => noteLead(line))).toBe(true);
    expect(newest?.lines.some((line) => !noteLead(line) && /\bprotocol\s/.test(line))).toBe(true);
  });
});

describe('daily notes: the patterns', () => {
  // Synthetic lines only: none of them is about the real class study (CLAUDE.md rule 12).
  it('let ordinary sentences through', () => {
    const ordinary = [
      'Ran 5000 meters before breakfast.',
      'Wrote the 1500 words of my discussion chapter.',
      'Cleared every TODO in the site code today.',
      'Learned how the QUIC protocol 0-RTT handshake works, and read about protocol v2.',
      'Submitted a paper to DIS 2027 and read two CHI 2026 papers.',
      'Led my COP 3530 discussion section today.',
      'Bumped astro@7.4.1 and answered a question sent to raon@ufl.edu.',
      'Signed up for a 10K race in December.',
      'Had lunch with two people from my lab.',
      'Did 8000 steps today.',
      '今天跑了 5 公里，学会了用 Playwright 截图。',
      '读了一篇 CHI 论文，有九个作者。',
      // Words that look like a study or a course but are not.
      'Of course, two people from my lab came to lunch.',
      'Of course I ran 5000 meters before breakfast.',
      '和实验室的两个人吃了午饭。',
      '今天一个人在实验室待到很晚。',
      // Lines about a study or a course without a count, a joining or a name.
      'Bumped astro@7.4.1 on the course website.',
      "TA'd two sections of the course today.",
      'Wrote the Study 2 analysis plan and a survey design.',
      'Graded the homework for my COP 3530 section.',
      '今天读了一个人机交互方向的研究。',
      '瑜伽课的老师人很好。',
      '研究生院的老师帮我改了论文格式。',
      '当助教的第一周，讲了两个小时。',
    ];
    expect(problemsIn('ordinary', ordinary, {})).toEqual([]);
  });

  it('flag course and protocol numbers, markers and other addresses', () => {
    const flagged = (line: string) => problemsIn('x', [line], {}).map((p) => p.split(': ')[1]);
    expect(flagged('Example only: ABC 1234 met today.')).toEqual(['a course number']);
    expect(flagged('Example only: abc1234 and abc-1234.')).toEqual(['a course number']);
    // In lower or title case with a space, a code counts in a line about a course.
    expect(flagged('Example only: graded abc 1234 homework tonight.')).toEqual(['a course number']);
    expect(flagged('Example only: gave the Abc 1234 lecture.')).toEqual(['a course number']);
    expect(flagged('Abc 1234 lab today, example only.')).toEqual(['a course number']);
    expect(flagged('Example only: IRB-000000 came back.')).toEqual([
      'a review-board or protocol number',
    ]);
    expect(flagged('Example only: protocol ET0000000.')).toEqual([
      'a review-board or protocol number',
    ]);
    expect(flagged('TODO(jimmy): example only.')).toEqual(['a marker']);
    expect(flagged('Example only: write to someone@example.com.')).toEqual([
      `an email address other than ${PERSON.email ?? 'none'}`,
    ]);
  });

  it('flag a head count or who joined, in a line about a study or a course', () => {
    const flagged = (line: string) => problemsIn('x', [line], {}).length > 0;
    expect(flagged('In a made-up study, 7 participants signed up.')).toBe(true);
    expect(flagged('A made-up example: two more students joined the sample course.')).toBe(true);
    expect(flagged('A made-up example: three co-authors agreed.')).toBe(true);
    expect(flagged('Example only: Dr. Example visited the sample class.')).toBe(true);
    expect(flagged('虚构的例子：这个研究又有三个同学报名了。')).toBe(true);
    expect(flagged('虚构的例子：有同学退出了这门课。')).toBe(true);
    expect(flagged('Example only: the course ABC 2050 started.')).toBe(true);
    // Counts that are approximate, above twelve, or of forms; mixed Chinese and English.
    for (const line of [
      'Example only: 7+ students are in the made-up study so far.',
      'Example only: thirteen students are in the made-up study now.',
      'Example only: got 7 consent forms back for the made-up study.',
      'A made-up example: two more joined class today.',
      '虚构的例子：这个研究现在有十多个学生。',
      '虚构的例子：收到了七份同意书。',
      '虚构的例子：又有一个人加入了研究。',
      '虚构的例子：这个课题又多了两个人。',
      '虚构的例子：这个study有7个participants。',
      '虚构的例子：又有两个participants加入了study。',
      '虚构的例子：又有学生sign up了study。',
      '虚构的例子：这门课的甲老师今天来了。',
    ])
      expect(flagged(line), line).toBe(true);
    // The same words in a line about neither are fine.
    expect(flagged('Seven people came to the reading group.')).toBe(false);
  });

  it('skip the patterns for a line Jimmy cleared, but never the address check', () => {
    const line = 'Read RFC 9110 on HTTP caching.';
    expect(problemsIn('x', [line], {})).toHaveLength(1);
    expect(
      problemsIn('x', [line], { [fingerprint(line)]: 'An RFC, not a course number.' }),
    ).toEqual([]);
    const address = 'Example only: wrote to someone@example.com.';
    expect(
      problemsIn('x', [address], { [fingerprint(address)]: 'Cleared, but still an address.' }),
    ).toHaveLength(1);
  });
});

describe('daily notes: the schema', () => {
  const lines = (...values: unknown[]) => noteSchema.safeParse({ lines: values }).success;

  it('takes one to five short lines', () => {
    expect(lines('One.')).toBe(true);
    expect(lines('One.', 'Two.', 'Three.')).toBe(true);
    expect(lines('1', '2', '3', '4', '5')).toBe(true);
    expect(lines()).toBe(false);
    expect(lines('1', '2', '3', '4', '5', '6')).toBe(false);
    // An item without a bold lead is a short sentence: the home card shows it whole.
    expect(lines('x'.repeat(NOTE_CARD_MAX))).toBe(true);
    expect(lines('x'.repeat(NOTE_CARD_MAX + 1))).toBe(false);
    // An item with a bold lead may be longer; the card shows the lead alone.
    expect(lines(`**A lead.** ${'x'.repeat(NOTE_LINE_MAX - 12)}`)).toBe(true);
    expect(lines(`**A lead.** ${'x'.repeat(NOTE_LINE_MAX - 11)}`)).toBe(false);
    expect(lines(`**${'A'.repeat(NOTE_CARD_MAX - 1)}.** Rest.`)).toBe(true);
    expect(lines(`**${'A'.repeat(NOTE_CARD_MAX)}.** Rest.`)).toBe(false);
  });

  it('refuses empty lines, padded lines, line breaks, control characters and anything but text', () => {
    expect(lines('')).toBe(false);
    expect(lines(' Padded.')).toBe(false);
    expect(lines('Two\nsentences.')).toBe(false);
    expect(lines('Two\u2028sentences.')).toBe(false);
    // What "\textbf" and "\begin" turn into inside YAML double quotes: a tab, a backspace.
    expect(lines('Fixed \textbf.')).toBe(false);
    expect(lines('Fixed \begin.')).toBe(false);
    expect(lines('Fixed \\textbf and \\begin, as written.')).toBe(true);
    expect(lines({ Learned: 'a key, not a sentence' })).toBe(false);
    expect(noteSchema.safeParse({}).success).toBe(false);
  });

  it('takes bold in pairs only, so no asterisks show', () => {
    expect(lines('**A bold lead.** And the rest of the item.')).toBe(true);
    expect(lines('A sentence with **one bold phrase** and **another**.')).toBe(true);
    expect(lines('A lone ** marker.')).toBe(false);
    expect(lines('**A lead that never closes. And the rest.')).toBe(false);
    expect(lines('Empty bold: ****.')).toBe(false);
    expect(lines('** Spaced inside **.')).toBe(false);
    expect(lines('One * star, as in 5 * 3, stays as written.')).toBe(true);
    // Asterisks in code or maths are not bold: their ** stay, so the line waits for Jimmy
    // instead of losing them.
    for (const line of [
      'In Python 2**10 is 1024 and 2**20 is about a million.',
      'x**2 + y**2',
      'Called f(**kwargs) and g(**opts).',
      'Globs: src/**/*.ts and tests/**/*.ts.',
      '***Bold italic*** text.',
      'I tried ***bold italic*** today.',
      '**Started a lead and forgot to close it. Then **one bold phrase** later.',
    ])
      expect(lines(line), line).toBe(false);
    expect(lines('今天**学到**了一件事。')).toBe(true);
    expect(lines('(**Note:** a bold label in brackets.)')).toBe(true);
  });
});

describe('daily notes: the schema of a note in pairs (D98)', () => {
  const pair = { zh: '今天的一句话。', en: 'One sentence for today.' };
  const picture = { src: './2026-12-03.svg', alt: 'A drawing of a terminal.', alt_zh: '终端' };
  const ok = (note: unknown) => noteSchema.safeParse(note).success;

  it('takes paragraphs in Chinese and English, a drawing and the name of the full version', () => {
    expect(ok({ pairs: [pair] })).toBe(true);
    expect(ok({ pairs: [pair, pair, pair], picture, full: '2026-12-03-cli-ai-words' })).toBe(true);
    expect(ok({ pairs: Array.from({ length: NOTE_PAIRS_MAX }, () => pair) })).toBe(true);
    expect(ok({ pairs: Array.from({ length: NOTE_PAIRS_MAX + 1 }, () => pair) })).toBe(false);
    expect(ok({ pairs: [] })).toBe(false);
    // A later paragraph may be long; the opening pair is what the home card shows.
    const long = { zh: `中文${'字'.repeat(NOTE_CARD_MAX)}`, en: 'x'.repeat(NOTE_CARD_MAX + 1) };
    expect(ok({ pairs: [pair, long] })).toBe(true);
    expect(ok({ pairs: [long, pair] })).toBe(false);
    expect(ok({ pairs: [{ ...pair, en: 'x'.repeat(NOTE_LINE_MAX + 1) }] })).toBe(false);
  });

  it('wants both languages in every pair, Chinese in zh, and nothing else in a pair', () => {
    expect(ok({ pairs: [{ zh: pair.zh }] })).toBe(false);
    expect(ok({ pairs: [{ en: pair.en }] })).toBe(false);
    expect(ok({ pairs: [{ zh: 'English in the Chinese column.', en: pair.en }] })).toBe(false);
    expect(ok({ pairs: [{ ...pair, fr: 'Une phrase.' }] })).toBe(false);
    expect(ok({ pairs: [{ ...pair, en: ' Padded.' }] })).toBe(false);
    expect(ok({ pairs: [{ ...pair, en: 'A lone ** marker.' }] })).toBe(false);
    expect(ok({ pairs: [{ ...pair, zh: '两行\n中文。' }] })).toBe(false);
  });

  it('keeps the two formats apart, and a drawing and a full version with a note in pairs', () => {
    expect(ok({ lines: ['One.'], pairs: [pair] })).toBe(false);
    expect(ok({ lines: ['One.'], picture })).toBe(false);
    expect(ok({ lines: ['One.'], full: '2026-12-03-cli-ai-words' })).toBe(false);
    expect(ok({ pairs: [pair], picture: { ...picture, alt_zh: undefined } })).toBe(false);
    expect(ok({ pairs: [pair], picture: { ...picture, src: 'https://example.org/x.svg' } })).toBe(
      false,
    );
    expect(ok({ pairs: [pair], full: 'Not a folder name' })).toBe(false);
    expect(ok({ pairs: [pair], extra: true })).toBe(false);
  });

  it('gives a paragraph its bold and plain stretches, without the asterisks', () => {
    expect(noteParts('**今天的一句话。**')).toEqual([{ strong: true, text: '今天的一句话。' }]);
    expect(noteParts('Plain, then **bold 中文**, then plain.')).toEqual([
      { strong: false, text: 'Plain, then ' },
      { strong: true, text: 'bold 中文' },
      { strong: false, text: ', then plain.' },
    ]);
  });
});

describe('daily notes and their full versions on the blog (D98)', () => {
  const BLOG = join(ROOT, 'src', 'content', 'blog');
  const BLOG_FIXTURES = join(ROOT, 'tests', 'fixtures', 'blog');
  /** A post's front matter, read with the blog schema. */
  const post = (dir: string, folder: string) => {
    const file = ['index.mdx', 'index.md']
      .map((name) => join(dir, folder, name))
      .find((path) => existsSync(path));
    if (!file) return undefined;
    const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';
    return blogSchema.parse(parseDocument(front).toJS());
  };

  for (const [where, notes, blog] of [
    ['src/content', site, BLOG],
    ['tests/fixtures', fixtures, BLOG_FIXTURES],
  ] as const) {
    it(`names, in ${where}, only full versions that are on the blog and name the note back`, () => {
      for (const note of notes) {
        const full = note.parsed?.full;
        if (!full) continue;
        const found = post(blog, full);
        expect(found, `${note.name}: no post ${full}`).toBeDefined();
        expect(found?.bilingual, `${full} is written for this site`).toBe(true);
        expect(found?.draft, `${full} is published`).toBe(false);
        expect(found?.note, `${full} names its note`).toBe(note.id);
      }
    });
  }
});

describe('daily notes: helpers', () => {
  it('accepts only real calendar days', () => {
    expect(isNoteDate('2026-11-25')).toBe(true);
    expect(isNoteDate('2028-02-29')).toBe(true);
    expect(isNoteDate('2026-02-29')).toBe(false);
    expect(isNoteDate('2026-13-01')).toBe(false);
    expect(isNoteDate('2026-11-31')).toBe(false);
    expect(isNoteDate('2026-1-05')).toBe(false);
    expect(isNoteDate('2026-11-25-notes')).toBe(false);
  });

  it('writes the day with its weekday, and the month with its year', () => {
    expect(formatNoteDay('2026-11-25')).toBe('Wednesday, November 25');
    expect(formatNoteDay('2027-01-01')).toBe('Friday, January 1');
    expect(formatNoteMonth('2026-11')).toBe('November 2026');
    // On /blog/ (D90), with no month heading above the day, the day names its year.
    expect(formatNoteDay('2026-11-25', true)).toBe('Wednesday, November 25, 2026');
    expect(formatNoteDay('2027-01-01', true)).toBe('Friday, January 1, 2027');
  });

  it('picks the newest days for /blog/, newest first (D90)', () => {
    const ids = [
      '2026-10-01',
      '2026-11-25',
      '2026-09-30',
      '2026-11-02',
      '2026-10-31',
      '2026-11-24',
    ];
    const notes = ids.map((id) => ({ id }));
    expect(BLOG_NOTE_DAYS).toBe(5);
    expect(newestNotes(notes).map((note) => note.id)).toEqual([
      '2026-11-25',
      '2026-11-24',
      '2026-11-02',
      '2026-10-31',
      '2026-10-01',
    ]);
    expect(newestNotes(notes, 2).map((note) => note.id)).toEqual(['2026-11-25', '2026-11-24']);
    // Fewer notes than days: all of them; none: none. The list passed in is left as it was.
    expect(newestNotes(notes.slice(0, 2)).map((note) => note.id)).toEqual([
      '2026-11-25',
      '2026-10-01',
    ]);
    expect(newestNotes([])).toEqual([]);
    expect(newestNotes(notes, 0)).toEqual([]);
    expect(notes.map((note) => note.id)).toEqual(ids);
  });

  it('groups by month, newest month and newest day first', () => {
    const ids = ['2026-10-01', '2026-11-25', '2026-09-30', '2026-11-02', '2026-10-31'];
    expect(
      groupNotesByMonth(ids.map((id) => ({ id }))).map(({ month, notes }) => [
        month,
        notes.map((note) => note.id),
      ]),
    ).toEqual([
      ['2026-11', ['2026-11-25', '2026-11-02']],
      ['2026-10', ['2026-10-31', '2026-10-01']],
      ['2026-09', ['2026-09-30']],
    ]);
    expect(groupNotesByMonth([])).toEqual([]);
  });

  it('marks Chinese text as Chinese, by runs, and keeps every character', () => {
    const marked = (line: string) => {
      const { lang, parts } = noteLine(line);
      const runs = parts.flatMap((part) => part.runs);
      expect(runs.map((run) => run.text).join('')).toBe(noteText(line));
      return [lang ?? null, runs.filter((run) => run.lang).map((run) => run.text)];
    };
    // Chinese without Latin letters: the whole line, its numbers and punctuation included.
    for (const line of [
      '今天把网站的新页面做好了。',
      '今天跑了 5 公里。',
      '他说“好的”。',
      '3点才睡，书看完了。',
      '2026年的第一场雪。',
      '今天跑了5.2公里。',
      '手机电量只剩12.5%。',
      '下午3:30开会。',
      '今天写了3,000字。',
      '今天好累……',
      '11月25日，下雪了。',
      '——今天的感想。',
    ])
      expect(marked(line), line).toEqual(['zh-CN', []]);
    // Chinese with English terms: each run of Chinese, the terms in the page's English.
    expect(marked('今天学会用 Playwright 截图。')).toEqual([null, ['今天学会用', '截图。']]);
    expect(marked('读了 CHI paper')).toEqual([null, ['读了']]);
    expect(marked('和advisor开了weekly meeting，讨论了CHI submission。')).toEqual([
      null,
      ['和', '开了', '，讨论了', '。'],
    ]);
    // English with a Chinese phrase: only the phrase.
    expect(marked('Cooked 红烧肉 for dinner.')).toEqual([null, ['红烧肉']]);
    expect(marked('Read 《人类简史》 again.')).toEqual([null, ['《人类简史》']]);
    expect(marked('Wrote 饶楠杰 beside my name on the CV.')).toEqual([null, ['饶楠杰']]);
    // No Chinese at all.
    expect(marked('Finished the notes page today.')).toEqual([null, []]);
    expect(marked('2026: 12 of 12.')).toEqual([null, []]);
  });

  it("marks each bold part as one part, keeps the words, and finds an item's lead", () => {
    // Each part: bold or not, then its runs, a Chinese run as "zh-CN:text".
    const shown = (line: string) => {
      const { lang, parts } = noteLine(line);
      const runs = parts.flatMap((part) => part.runs);
      expect(runs.map((run) => run.text).join('')).toBe(noteText(line));
      return [
        lang ?? null,
        parts.map(
          (part) =>
            `${part.strong ? 'bold' : ''}|${part.runs.map((run) => (run.lang ? `${run.lang}:${run.text}` : run.text)).join('+')}`,
        ),
      ];
    };
    expect(shown('**A bold lead.** And the rest of the item.')).toEqual([
      null,
      ['bold|A bold lead.', '| And the rest of the item.'],
    ]);
    expect(shown('Plain, then **bold** in the middle.')).toEqual([
      null,
      ['|Plain, then ', 'bold|bold', '| in the middle.'],
    ]);
    // A Chinese item with a bold lead: the whole line is Chinese, the lead is bold.
    expect(shown('**今天学到的一件事。** 写下来才记得住。')).toEqual([
      'zh-CN',
      ['bold|今天学到的一件事。', '| 写下来才记得住。'],
    ]);
    // A bold lead with a Chinese phrase in an English item is one bold part.
    expect(shown('**Cooked 红烧肉.** It took two hours.')).toEqual([
      null,
      ['bold|Cooked +zh-CN:红烧肉+.', '| It took two hours.'],
    ]);
    expect(noteText('**A** and **B**, then C.')).toBe('A and B, then C.');
    expect(noteText('No bold, 5 * 3.')).toBe('No bold, 5 * 3.');
    expect(noteText('In Python 2**10 is 1024.')).toBe('In Python 2**10 is 1024.');
    // A lead is a whole sentence in bold, with more of the item after it.
    expect(noteLead('**A bold lead.** And the rest.')).toBe('A bold lead.');
    expect(noteLead('**A question?** Yes.')).toBe('A question?');
    expect(noteLead('**He said "go."** So I went.')).toBe('He said "go."');
    expect(noteLead('**今天学到的一件事。**写下来才记得住。')).toBe('今天学到的一件事。');
    expect(noteLead('**All of it bold.**')).toBe(undefined);
    expect(noteLead('A sentence with **bold** later.')).toBe(undefined);
    expect(noteLead('**Lead.**and no space')).toBe(undefined);
    // A bold label or word is not a lead: the card shows the whole item.
    expect(noteLead('**What I did:** finished the notes page.')).toBe(undefined);
    expect(noteLead('**React** was too big for the page.')).toBe(undefined);
    expect(noteLead('**50 KB** is the most JavaScript a page may ship.')).toBe(undefined);
    expect(noteLead('**Budget first**: I set **50 KB** per page.')).toBe(undefined);
    expect(noteLead('**Done**, and **then** more.')).toBe(undefined);
    expect(hasLoneBoldMarker('**A** and ** B')).toBe(true);
    expect(hasLoneBoldMarker('**A** and **B**')).toBe(false);
  });
});
