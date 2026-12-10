// Figures and the keyword index (once the homepage word cloud): every number they show must be in
// content/facts.md, the parts of each bar must add up, and every word must link to a page that
// exists today, and to a cell of the research map where it names one (D111).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { z } from 'astro/zod';
import { WORD_GROUPS, publicationSchema, wordSchema } from '../../src/content/schemas.ts';
import { CARE_SKETCHES } from '../../src/data/care-sketches.ts';
import {
  GROUNDING,
  PUB_TIMELINE_MARK,
  STUDY1_KNOWLEDGE,
  STUDY1_STATS,
  STUDY2_SOURCES,
  STUDY2_STATS,
  CSUDT_REPLAY,
  SEG_DIMENSIONS,
  type SplitRow,
} from '../../src/data/figures.ts';
import { TIMELINE } from '../../src/data/cv.ts';
import { MAP_CELLS, isMapCell, nodesIn, type MapCell } from '../../src/data/research-map.ts';
import { isListedPublication } from '../../src/lib/visibility.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const FACTS = readFileSync(join(ROOT, 'content', 'facts.md'), 'utf8').replace(/\*\*/g, '');

/** Numbers as written, e.g. "69.8", ".44", "1,130", "38.2" (a lone "1"–"9" is too common to test). */
function numbersIn(text: string): string[] {
  return (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
}

function expectInFacts(text: string, where: string): void {
  for (const number of numbersIn(text)) {
    const pattern = new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`);
    expect(pattern.test(FACTS), `${where}: "${number}" is not in facts.md`).toBe(true);
  }
}

const percent = (part: number, whole: number, digits: number) =>
  ((part / whole) * 100).toFixed(digits);

describe('figure numbers (src/data/figures.ts)', () => {
  it('come from facts.md', () => {
    for (const metric of STUDY2_SOURCES.metrics) {
      for (const datum of metric.values) expectInFacts(datum.display, metric.label);
      if (metric.note) expectInFacts(metric.note, metric.label);
    }
    for (const stat of [...STUDY1_STATS, ...STUDY2_STATS]) {
      expectInFacts(`${stat.value} ${stat.label}`, stat.label);
    }
    for (const row of [...STUDY1_KNOWLEDGE, ...GROUNDING]) {
      expectInFacts(`${row.label} ${row.total.display} ${row.total.unit}`, row.label);
      for (const segment of row.segments) {
        expectInFacts(
          `${segment.display} ${segment.share ?? ''}`,
          `${row.label}: ${segment.label}`,
        );
      }
    }
    expectInFacts(`${CSUDT_REPLAY.hours} ${CSUDT_REPLAY.firstConfirmation.display}`, 'replay');
    // The replay with the conditions the DTRUE 2026 abstract gives (facts.md §5.3, D86).
    const replay = CSUDT_REPLAY.byHour;
    const line = FACTS.replace(/\s+/g, ' ');
    expect(line).toContain(
      `with simulated phone barometers in ${CSUDT_REPLAY.neighborhoods} neighborhoods: first three-channel confirmation ${CSUDT_REPLAY.firstConfirmation.display} hours into a ${CSUDT_REPLAY.hours}-hour replay`,
    );
    expect(line).toContain(
      `by hour ${replay.hour}, ${replay.confirmedCells} confirmed cells and ${replay.openQuests} open quests; official stations alone, as in a zero-install deployment, gave ${replay.stationsAlone}.`,
    );
    for (const dimension of SEG_DIMENSIONS) expect(FACTS).toContain(dimension);
  });

  it('show values that match their display text', () => {
    for (const metric of STUDY2_SOURCES.metrics) {
      for (const datum of metric.values) {
        expect(Number(datum.display.replace('%', ''))).toBe(datum.value);
        expect(datum.value).toBeLessThanOrEqual(metric.max);
      }
    }
  });

  it('split bars add up, and their shares match the counts', () => {
    const check = (row: SplitRow) => {
      const sum = row.segments.reduce((total, segment) => total + segment.value, 0);
      expect(sum, row.label).toBe(row.total.value);
      expect(Number(row.total.display.replace(/,/g, '')), row.label).toBe(row.total.value);
      for (const segment of row.segments) {
        // A remainder facts.md doesn't state is drawn but not numbered.
        if (segment.display) expect(Number(segment.display), segment.label).toBe(segment.value);
        else expect(segment.kind, segment.label).toBe('rest');
        if (!segment.share) continue;
        const digits = segment.share.includes('.') ? 1 : 0;
        expect(segment.share, `${row.label}: ${segment.label}`).toBe(
          `(${percent(segment.value, row.total.value, digits)}%)`,
        );
      }
    };
    [...STUDY1_KNOWLEDGE, ...GROUNDING].forEach(check);
  });

  it('use grounded/inferred styling only on the grounding check', () => {
    for (const row of STUDY1_KNOWLEDGE) {
      for (const segment of row.segments) expect(['focus', 'rest']).toContain(segment.kind);
    }
    for (const row of GROUNDING) {
      expect(row.segments.map((segment) => segment.kind).sort()).toEqual(['grounded', 'inferred']);
    }
  });
});

describe('publication timeline: the marked years (D83)', () => {
  const section = (from: string, to: string) => FACTS.slice(FACTS.indexOf(from), FACTS.indexOf(to));
  const label = `"${PUB_TIMELINE_MARK.label}"`;

  it('carry the label and the years facts.md §6 gives, word for word', () => {
    expect(PUB_TIMELINE_MARK.label).toBe('Full-time dad');
    const paragraph = section('## 6.', '## 7.')
      .split('\n\n')
      .find((text) => text.includes(label));
    expect(paragraph, `facts.md §6 has no paragraph with ${label}`).toBeDefined();
    for (const year of PUB_TIMELINE_MARK.years) expect(paragraph).toContain(String(year));
    // §15 records that the marks stay as D83 made them (D96 took family members off its list).
    expect(section('## 15.', '## 16.')).toContain(label);
  });

  it('name drawings for the marked years, and only for them', () => {
    expect(Object.keys(PUB_TIMELINE_MARK.sketches).map(Number)).toEqual([
      ...PUB_TIMELINE_MARK.years,
    ]);
    for (const ids of Object.values(PUB_TIMELINE_MARK.sketches)) {
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) expect(CARE_SKETCHES[id], id).toBeDefined();
    }
  });

  it('are years with no listed paper', () => {
    const raw = parseYaml(
      readFileSync(join(ROOT, 'src', 'content', 'publications.yaml'), 'utf8'),
    ) as unknown;
    const years = z
      .array(publicationSchema)
      .parse(raw)
      .filter(isListedPublication)
      .map((pub) => pub.year);
    for (const year of PUB_TIMELINE_MARK.years) expect(years).not.toContain(year);
  });

  it('are drawn as path data, with no words in them', () => {
    for (const { groups } of Object.values(CARE_SKETCHES)) {
      for (const { shapes } of groups) {
        for (const shape of shapes) {
          // Path data only: commands and numbers, never words.
          expect(shape.d).toMatch(/^[MLCZlmcz0-9 .,-]+$/);
          expect(Boolean(shape.stroke) !== Boolean(shape.fill)).toBe(true);
        }
      }
    }
  });
});

describe('theme pages', () => {
  const dir = join(ROOT, 'src', 'content', 'themes');
  const bodies = readdirSync(dir)
    .filter((name) => /\.mdx?$/.test(name))
    .map((name) => {
      const text = readFileSync(join(dir, name), 'utf8');
      const body = text.slice(text.indexOf('\n---\n', 4) + 5);
      // Code lines (imports) and JSX attribute names carry no facts.
      return { name, body: body.replace(/^import .*$/gm, '') };
    });

  it('show only numbers that are in facts.md', () => {
    for (const { name, body } of bodies) expectInFacts(body, name);
  });
});

describe('CV timeline (src/data/cv.ts)', () => {
  it('uses dates in a form the timeline can draw', () => {
    for (const { items } of TIMELINE) {
      for (const item of items) {
        expect(item.start, item.label).toMatch(/^\d{4}(?:-\d{2})?$/);
        if (item.end) expect(item.end, item.label).toMatch(/^(?:\d{4}(?:-\d{2})?|present)$/);
        expect(item.when, item.label).toMatch(/\d{4}/);
      }
    }
  });
});

describe('keyword index, once the word cloud (content/wordcloud.yaml)', () => {
  const raw = parseYaml(readFileSync(join(ROOT, 'content', 'wordcloud.yaml'), 'utf8')) as {
    words: unknown[];
  };
  const words = raw.words.map((word) => wordSchema.parse(word));

  const themeIds = readdirSync(join(ROOT, 'src', 'content', 'themes')).map((name) =>
    name.replace(/\.mdx?$/, ''),
  );
  const publishedBuilds = readdirSync(join(ROOT, 'src', 'content', 'builds'))
    .filter(
      (name) =>
        !/^draft:\s*true$/m.test(readFileSync(join(ROOT, 'src/content/builds', name), 'utf8')),
    )
    .map((name) => name.replace(/\.mdx?$/, ''));
  const PLACEHOLDERS = ['/hands/', '/ask/', '/life/'];

  function pageExists(link: string): boolean {
    const research = /^\/research\/([a-z0-9-]+)\/$/.exec(link);
    if (research) return themeIds.includes(research[1]!);
    const build = /^\/builds\/([a-z0-9-]+)\/$/.exec(link);
    if (build) return publishedBuilds.includes(build[1]!);
    const pages = join(ROOT, 'src', 'pages');
    return (
      existsSync(join(pages, link, 'index.astro')) ||
      existsSync(join(pages, `${link.replace(/\/$/, '')}.astro`))
    );
  }

  it('has words in every group, each text once', () => {
    for (const group of WORD_GROUPS) {
      expect(words.filter((word) => word.portal === group).length).toBeGreaterThan(3);
    }
    const texts = words.map((word) => word.text.toLowerCase());
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('links every word to a page that exists, not a coming-soon placeholder', () => {
    for (const word of words) {
      expect(pageExists(word.link), `${word.text} → ${word.link}`).toBe(true);
      expect(PLACEHOLDERS, word.text).not.toContain(word.link);
    }
  });

  it('keeps blurbs free of markers, and their numbers in facts.md', () => {
    for (const word of words) {
      if (!word.blurb) continue;
      expect(word.blurb, word.text).not.toMatch(/TODO|VERIFY|DRAFT/);
      expect(word.blurb, word.text).not.toMatch(
        /\b(passionate|cutting-edge|leverage|innovative)\b/i,
      );
      expectInFacts(word.blurb, word.text);
    }
  });

  it('gives a map cell only where the research map has that cell, with items in it (D111)', () => {
    const cells = words.filter((word) => word.cell !== undefined);
    expect(cells.length).toBeGreaterThan(0);
    for (const word of cells) {
      expect(isMapCell(word.cell!), `${word.text} → ${word.cell}`).toBe(true);
      expect(MAP_CELLS, word.text).toContain(word.cell);
      expect(nodesIn(word.cell as MapCell).length, `${word.text} → ${word.cell}`).toBeGreaterThan(
        0,
      );
    }
    // A cell that is not on the map is refused when the content is loaded.
    expect(() =>
      wordSchema.parse({
        text: 'x',
        weight: 1,
        portal: 'ask',
        link: '/research/',
        cell: 'records',
      }),
    ).toThrow();
  });
});
