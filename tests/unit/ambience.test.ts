// The findings of the backgrounds (D80, src/data/ambience.ts): every number they show must be in
// content/facts.md, each finding must keep the work facts.md gives it to, paper titles must be
// facts.md's own, threads must be words of the home page's word cloud, and nothing may come from
// the studies the site keeps out of them (the IEEE VR 2020 quiz result, the class study).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import {
  DISSERTATION,
  FINDINGS,
  THREADS,
  WORKS,
  ambiencePayload,
  sentences,
  type PublicationLike,
  type WordLike,
} from '../../src/data/ambience.ts';
import { SCENES } from '../../src/data/sketch-scenes.ts';
import { CLASS_STUDY_FORBIDDEN } from './class-study-patterns.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const FACTS = readFileSync(join(ROOT, 'content', 'facts.md'), 'utf8').replace(/\*\*/g, '');
/** facts.md on one line, without emphasis marks and with straight apostrophes. */
const FACTS_LINE = FACTS.replace(/[*_]/g, '').replace(/\s+/g, ' ');
const plain = (text: string) => text.replace(/’/g, "'");
const PUBLICATIONS = parseYaml(
  readFileSync(join(ROOT, 'src', 'content', 'publications.yaml'), 'utf8'),
) as Array<PublicationLike & { verify?: boolean }>;
const WORDS = (
  parseYaml(readFileSync(join(ROOT, 'content', 'wordcloud.yaml'), 'utf8')) as { words: WordLike[] }
).words;
const PAYLOAD = ambiencePayload(PUBLICATIONS, WORDS);

/** Every string a visitor can read in the card. */
const COPY = [
  ...PAYLOAD.findings.flatMap((f) => [f.short, f.text, f.big ?? '', f.note ?? '']),
  ...PAYLOAD.threads.flatMap((t) => [t.term, t.line]),
  ...PAYLOAD.works.flatMap((w) => [w.label, w.venue, w.title]),
].filter(Boolean);

/** Numbers as written: "69.8", ".34", "1,130", "12" (a lone digit is a count on screen). */
const numbersIn = (text: string) =>
  (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
const inFacts = (number: string) =>
  new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(FACTS);

describe('the findings of the backgrounds (D80)', () => {
  it('show only numbers that are in facts.md', () => {
    for (const text of COPY)
      for (const number of numbersIn(text))
        expect(inFacts(number), `"${number}" in "${text}" is not in facts.md`).toBe(true);
  });

  it('keep each number with the study facts.md gives it to', () => {
    const find = (part: string) => FINDINGS.find((f) => f.text.includes(part))!;
    const pinned: Array<[part: string, work: string, inFacts: RegExp]> = [
      ['69.8%', 'icalt-2026-interest-extraction', /Browsing history had higher precision: 69\.8%/],
      ['2.14 units', 'icalt-2026-interest-extraction', /\(2\.14 vs\. 1\.58 grounded units/],
      ['38.2%', 'icalt-2026-interest-extraction', /38\.2% of each participant's validated/],
      ['1,130', DISSERTATION, /explanations contained 1,130 units/],
      ['2.5 units', DISSERTATION, /mean of 2\.5 units, and 29% of participants/],
      ['88%', DISSERTATION, /88% of the units participants added later/],
      ['r = .34', DISSERTATION, /perceived usefulness of the interest-based session \(r = \.34/],
      ['12 of 35', DISSERTATION, /12 of the 35 participants' disclosures/],
      ['54%', DISSERTATION, /54% of those missing interests were in the two situational phases/],
      ['59.6%', DISSERTATION, /34 \(59\.6%\) were inferred and 23 \(40\.4%\) grounded/],
      ['quarter of writing time', 'icids-2026-hands-as-narrators', /about a quarter of writing/],
      ['10.8 hours', 'dtrue-2026-csudt-framework', /10\.8 hours into a 30-hour replay/],
      ['four confirmed cells', 'dtrue-2026-csudt-framework', /four confirmed cells/],
      ['notecards', 'hcii-2022-information-retrieval', /compared\s+with notecards/],
      ['story illustration', 'icalt-2021-visual-efficiency', /the story illustration and/],
      ['three categories of context', 'icalt-2023-context-for-contextualizing', /three categories/],
    ];
    for (const [part, work, source] of pinned) {
      expect(find(part)?.work, part).toBe(work);
      expect(FACTS_LINE.replace(/\s+/g, ' '), part).toMatch(source);
    }
    // The sentences written in ambience.ts keep facts.md's own words.
    expect(FACTS_LINE).toContain(
      'More disclosure went with higher perceived usefulness of the interest-based session',
    );
    expect(FACTS_LINE).toContain('but not significantly with motivation, relatedness, or quiz');
    expect(FACTS_LINE).toContain('the early, situational phases');
  });

  it('keep the §5.2 caveat with every inferred share', () => {
    for (const finding of FINDINGS.filter((f) => /inferred/.test(f.text) && /%/.test(f.text))) {
      expect(finding.note, finding.short).toContain('Inferred does not mean false');
      expect(finding.note, finding.short).toContain('does not test truth');
    }
  });

  it('take the scenes’ results from the scene of the same paper', () => {
    for (const scene of SCENES.filter((s) => s.paper))
      for (const result of scene.results) {
        const finding = FINDINGS.find((f) => f.text.endsWith(result.text));
        if (finding) expect(finding.work, result.text).toBe(scene.paper);
      }
  });

  it('give every work its title exactly as facts.md has it, and link its citation', () => {
    expect(PAYLOAD.works.map((w) => w.id)).toEqual([...WORKS]);
    for (const work of PAYLOAD.works) {
      expect(FACTS_LINE, work.id).toContain(plain(work.title));
      if (work.id === DISSERTATION) expect(work.href).toBe('/research/interest-identification/');
      else expect(work.href).toBe(`/publications/#${work.id}`);
    }
    // Each work has a finding, and each finding a listed work.
    expect(new Set(PAYLOAD.findings.map((f) => f.w)).size).toBe(WORKS.length);
    expect(PAYLOAD.findings).toHaveLength(FINDINGS.length);
  });

  it('use word-cloud terms as threads, at most two per finding, and join findings', () => {
    for (const thread of THREADS)
      expect(
        WORDS.some((word) => word.text === thread.term),
        thread.term,
      ).toBe(true);
    for (const finding of FINDINGS) {
      expect(finding.threads.length, finding.short).toBeGreaterThan(0);
      expect(finding.threads.length, finding.short).toBeLessThanOrEqual(2);
      for (const term of finding.threads)
        expect(
          THREADS.some((t) => t.term === term),
          term,
        ).toBe(true);
    }
    // Every thread but the one on hand enactment joins at least two findings.
    for (const thread of THREADS) {
      const count = FINDINGS.filter((f) => f.threads.includes(thread.term)).length;
      expect(count, thread.term).toBeGreaterThanOrEqual(thread.term === 'hand enactment' ? 1 : 2);
    }
    // The word cloud's blurb is used wherever no line of its own is written.
    for (const [i, thread] of THREADS.entries())
      if (!thread.line)
        expect(PAYLOAD.threads[i]!.line).toBe(
          WORDS.find((word) => word.text === thread.term)!.blurb,
        );
  });

  it('set a large number only where the text shows it, and start the text with a lead', () => {
    for (const finding of FINDINGS) {
      if (!finding.big) continue;
      expect(finding.text, finding.short).toContain(finding.big);
      if (finding.lead) expect(finding.text.startsWith(finding.big), finding.short).toBe(true);
    }
  });

  it('leave out the IEEE VR 2020 study, the class study and participants’ words', () => {
    expect(WORKS).not.toContain('ieeevr-2020-ar-smart-glasses' as never);
    const all = COPY.join(' ');
    // The AR glasses study and its quiz result (experiments.ts: which app scored 52.9 or 38.9).
    expect(all).not.toMatch(/smart glasses|AR glasses|spoken request|object detection/i);
    expect(all).not.toMatch(/52\.9|38\.9|t\(24\)|17 of 25/);
    expect(all).not.toMatch(/autoethnograph|class study|data analysis through/i);
    for (const [what, pattern] of CLASS_STUDY_FORBIDDEN.filter(([w]) => w !== 'a head count'))
      expect(all, what).not.toMatch(pattern);
    // The only quotation is the dissertation's own takeaway, which facts.md §5.1 allows.
    const quotes = [...all.matchAll(/“([^”]+)”/g)].map((m) => m[1]!);
    expect(quotes).toHaveLength(1);
    expect(FACTS_LINE).toContain(plain(quotes[0]!));
    expect(all).not.toMatch(/TODO|VERIFY|DRAFT|—/);
    expect(all).not.toMatch(/\b(passionate|cutting-edge|leverage|innovative)\b/i);
    expect(all).not.toMatch(/best (short )?paper|nominat/i);
  });

  it('split sentences at their ends, not at decimal points', () => {
    expect(sentences('Students confirmed 69.8% of them. Posts carried 2.14 units.')).toEqual([
      'Students confirmed 69.8% of them.',
      'Posts carried 2.14 units.',
    ]);
  });

  it('leave out a finding whose work the site does not list', () => {
    const without = PUBLICATIONS.filter((p) => p.id !== 'icids-2026-hands-as-narrators');
    const payload = ambiencePayload(without, WORDS);
    expect(payload.works.map((w) => w.id)).not.toContain('icids-2026-hands-as-narrators');
    expect(payload.findings.length).toBe(
      FINDINGS.filter((f) => f.work !== 'icids-2026-hands-as-narrators').length,
    );
    for (const finding of payload.findings) expect(finding.w).toBeLessThan(payload.works.length);
  });
});
