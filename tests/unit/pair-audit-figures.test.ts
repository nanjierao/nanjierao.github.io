// PairAudit's six figures (D108): src/data/pair-audit-figures.ts draws them on /builds/pair-audit/,
// and the sandbox's fifth tab draws the same data from a JSON copy. Every number shown is in
// content/facts.md §5.11 ("Figure series"), the parts add up to the totals Jimmy gave, the copy
// in the sandbox is identical, and the words stay plain (CLAUDE.md content rule 7).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PAIRAUDIT_FIGURES,
  PAIRAUDIT_SEARCH_YEARS,
  PAIRAUDIT_TIERS,
  type Text,
} from '../../src/data/pair-audit-figures.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');

const FACTS = read('content', 'facts.md').replace(/\*\*/g, '');
const SERIES = FACTS.slice(
  FACTS.indexOf('Figure series (Jimmy, Dec 9, 2026'),
  FACTS.indexOf('## 6. Publications'),
);
/** The same, with facts.md's line breaks read as spaces. */
const SERIES_FLAT = SERIES.replace(/\s+/g, ' ');
const DEMO = read('public', 'demos', 'pair-audit', 'index.html');
const BUILD = read('src', 'content', 'builds', 'pair-audit.mdx');

/** Numbers of two or more digits (or with a decimal point), as figures.test.ts reads them. */
function numbersIn(text: string): string[] {
  return (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
}
const inFacts = (number: string) =>
  new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(FACTS);

/** Every string a visitor can read in the figures, with where it is. */
function strings(value: unknown, path: string, out: Array<[string, string]> = []) {
  if (typeof value === 'string') out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((item, i) => strings(item, `${path}[${i}]`, out));
  else if (value && typeof value === 'object')
    for (const [key, item] of Object.entries(value))
      // Identifiers and drawing options, not text.
      if (!['id', 'kind', 'tone', 'showValue'].includes(key)) strings(item, `${path}.${key}`, out);
  return out;
}
const TEXT = PAIRAUDIT_FIGURES.flatMap((figure) => strings(figure, figure.id));

const round = (value: number, digits: number) => Number(value.toFixed(digits));
const share = (part: number, whole: number, digits = 2) => round((part / whole) * 100, digits);
const figure = (id: string) => PAIRAUDIT_FIGURES.find((item) => item.id === id)!;

describe("PairAudit's six figures (D108)", () => {
  it('are the six series, in order', () => {
    expect(PAIRAUDIT_FIGURES.map((item) => item.id)).toEqual([
      'searches',
      'after-answer',
      'wait-split',
      'vendor-logs',
      'openers',
      'around-prompt',
    ]);
  });

  it('show only numbers that facts.md holds, in English and in Chinese', () => {
    expect(TEXT.length).toBeGreaterThan(300);
    for (const [where, text] of TEXT)
      expect(
        numbersIn(text).filter((number) => !inFacts(number)),
        where,
      ).toEqual([]);
  });

  it('print each value as it is drawn, on a scale that holds it', () => {
    const shown = (display: string) => Number(display.replace(/[^\d.]/g, ''));
    for (const item of PAIRAUDIT_FIGURES) {
      const marks =
        item.kind === 'columns'
          ? item.panels.flatMap((panel) => panel.columns.map((mark) => ({ mark, max: panel.max })))
          : item.panels.flatMap((panel) => panel.bars.map((mark) => ({ mark, max: panel.max })));
      for (const { mark, max } of marks) {
        expect(shown(mark.display), `${item.id}: ${mark.label.en}`).toBe(mark.value);
        expect(mark.value, `${item.id}: ${mark.label.en}`).toBeLessThanOrEqual(max);
        expect(mark.value).toBeGreaterThanOrEqual(0);
      }
      if (item.kind === 'columns')
        for (const panel of item.panels)
          // Values printed over a few columns only, so no two labels collide.
          expect(panel.columns.filter((column) => column.showValue).length).toBeLessThanOrEqual(3);
    }
  });

  it('carry a data table and a note for every figure, in both languages', () => {
    for (const item of PAIRAUDIT_FIGURES) {
      for (const text of [item.title, item.note] as Text[]) {
        expect(text.en, item.id).toBeTruthy();
        expect(text.zh, item.id).toMatch(/[一-鿿]/);
      }
      for (const row of item.table.rows) expect(row).toHaveLength(item.table.head.length);
    }
    expect(figure('searches').table.rows).toHaveLength(11);
    expect(figure('around-prompt').table.rows).toHaveLength(24);
  });

  it('series 1: the years add up to 85,970 searches, and per day is events ÷ active days', () => {
    expect(PAIRAUDIT_SEARCH_YEARS.reduce((sum, row) => sum + row.events, 0)).toBe(85970);
    for (const row of PAIRAUDIT_SEARCH_YEARS) {
      expect(Math.abs(row.events / row.days - row.perDay), String(row.year)).toBeLessThanOrEqual(
        0.05 + 1e-9,
      );
      const line = `| ${row.year} | ${row.events.toLocaleString('en-US')} | ${row.days} | ${row.perDay.toFixed(1)} | ${row.long.toFixed(1)}% | ${row.entropy.toFixed(2)} |`;
      expect(SERIES, String(row.year)).toContain(line);
    }
  });

  it('series 2: every rate is hits ÷ 7,950, and the union is 56.8× its placebo', () => {
    const rows = figure('after-answer').table.rows;
    for (const row of rows) {
      const [hits, turns] = (row[1] as string).replace(/,/g, '').split(' / ').map(Number);
      expect(turns).toBe(7950);
      expect(`${share(hits!, turns!).toFixed(2)}%`, row[1] as string).toBe(row[2]);
      expect(SERIES).toContain(`| ${row[1]} | ${row[2]} | ${row[3]} |`);
    }
    // The placebo rate is printed rounded, so the ratio is checked to within 0.1.
    expect(Math.abs(397 / 7950 / (0.088 / 100) - 56.8)).toBeLessThan(0.1);
  });

  it('series 3: the tiers add up to 2,419 turns, and the rates are hits ÷ turns', () => {
    expect(PAIRAUDIT_TIERS.reduce((sum, row) => sum + row.turns, 0)).toBe(2419);
    for (const row of PAIRAUDIT_TIERS) {
      for (const [rate, of] of [
        [row.running, row.runningOf],
        [row.breakAfter, row.breakOf],
      ] as const) {
        const [hits, turns] = of.split(' of ').map(Number);
        expect(turns, row.tier.en).toBe(row.turns);
        expect(share(hits!, turns!), `${row.tier.en}: ${of}`).toBe(rate);
      }
    }
    expect(round(41 / 790 / (3 / 529), 2)).toBe(9.15);
  });

  it('series 4: both logs together are the two logs weighted by their turns', () => {
    for (const panel of figure('vendor-logs').panels as Array<{
      label: Text;
      bars: Array<{ value: number }>;
    }>) {
      const [a, b, both] = panel.bars.map((bar) => bar.value) as [number, number, number];
      expect(Math.abs((5719 * a + 2476 * b) / 8195 - both), panel.label.en).toBeLessThan(0.1);
    }
    expect(5719 + 2476).toBe(8195);
  });

  it('series 5: every rate is count ÷ replied turns', () => {
    for (const row of figure('openers').table.rows) {
      const [count, turns] = (row[2] as string).replace(/,/g, '').split(' / ').map(Number);
      expect(`${share(count!, turns!).toFixed(2)}%`, row[2] as string).toBe(row[3]);
      expect(SERIES).toContain(`| ${row[2]} | ${row[3]} |`);
    }
  });

  it('series 6: the 24 bins are the ones in facts.md, and the lead-lag asymmetry is −0.186', () => {
    for (const row of figure('around-prompt').table.rows) {
      const name = (row[0] as Text).en.replace(' min', '');
      expect(SERIES_FLAT, name).toContain(`${name}: ${row[1]}`);
    }
    expect(round((216 - 315) / (216 + 315), 3)).toBe(-0.186);
  });

  it('use plain words: no proof, law, rival or covert, and no em dash', () => {
    for (const [where, text] of TEXT) {
      expect(text, where).not.toMatch(
        /falsif|foraging|\brivals?\b|\bcovert|undercount|\blaws?\b|\bprov(e|es|ed|en|ing)\b|—/i,
      );
      expect(text, where).not.toMatch(/证明|定律|开源|证伪/);
    }
  });

  it('reach the sandbox as an identical copy, under a fifth tab', () => {
    const copy = DEMO.match(
      /<script type="application\/json" id="pa-fig-data">([\s\S]*?)<\/script>/,
    )?.[1];
    expect(copy).toBeTruthy();
    expect(JSON.parse(copy!)).toEqual(JSON.parse(JSON.stringify(PAIRAUDIT_FIGURES)));
    expect(DEMO).toContain('data-tab="5" data-i18n="tab5">5. Empirical Benchmark Figures</button>');
    expect(DEMO).toContain('tab5: "5. Empirical Benchmark Figures",');
    expect(DEMO).toContain('tab5: "5. 真实基准统计图集",');
    expect(DEMO).toMatch(/l5Desc: "Measured, not synthetic:/);
  });

  it('are drawn on the build page from the same data', () => {
    expect(BUILD).toContain(
      "import { PAIRAUDIT_FIGURES } from '../../data/pair-audit-figures.ts';",
    );
    expect(BUILD).toContain('PAIRAUDIT_FIGURES.map(');
    expect(BUILD).toMatch(/^## The archive in six figures$/m);
  });
});
