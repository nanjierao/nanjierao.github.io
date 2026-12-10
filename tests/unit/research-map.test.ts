// The research map and the keyword index on the research overview (D111): the map's grid, its
// items and where they sit, the work listed under it, the keyword index's links into it, and its
// context colors. Every link leads to a page or a demo of this site, every paper is a listed
// publication with its year, every number is in content/facts.md, and nothing hidden, in
// preparation or about the class study's people reaches it.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import {
  MAP_ALSO,
  MAP_AXES,
  MAP_CELLS,
  MAP_COLUMNS,
  MAP_HOW_TO_READ,
  MAP_NODES,
  MAP_ROWS,
  NODE_TYPES,
  cellAnchor,
  cellLabel,
  isMapCell,
  mapCellsFor,
  nodesIn,
  type MapCell,
} from '../../src/data/research-map.ts';
import { TRY_CARDS } from '../../src/data/try.ts';
import { CLASS_STUDY_FORBIDDEN, COURSE_NUMBER, VENUE_YEAR } from './class-study-patterns.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md');
const CLASS_STUDY = 'data-analysis-through-ai';

/** Numbers as written: "69.8", "1,130", "35" (a lone digit is a count on screen). */
const numbersIn = (text: string) =>
  (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
const inFacts = (number: string) =>
  new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(FACTS);

interface Publication {
  id: string;
  type: string;
  year?: number;
  verify?: boolean;
  themes?: string[];
}
const PUBLICATIONS = parseYaml(read('src', 'content', 'publications.yaml')) as Publication[];
const LISTED = PUBLICATIONS.filter((pub) => pub.type !== 'in-preparation' && !pub.verify);

/** A build's or a research page's front matter, or undefined when it has no file. */
function frontMatter(dir: 'builds' | 'themes', id: string): Record<string, unknown> | undefined {
  for (const name of [`${id}.md`, `${id}.mdx`]) {
    const path = join(ROOT, 'src', 'content', dir, name);
    if (existsSync(path)) return parseYaml(readFileSync(path, 'utf8').split(/^---$/m)[1]!);
  }
  return undefined;
}

/** A page of this site that a link may point to (its path without the #fragment). */
function isPage(href: string): boolean {
  const path = href.split('#')[0]!;
  const slug = path.replace(/^\/|\/$/g, '');
  const build = /^builds\/([a-z0-9-]+)$/.exec(slug);
  if (build) {
    const data = frontMatter('builds', build[1]!);
    return data !== undefined && data.draft !== true;
  }
  const theme = /^research\/([a-z0-9-]+)$/.exec(slug);
  if (theme && theme[1] !== 'experiments') return frontMatter('themes', theme[1]!) !== undefined;
  return (
    existsSync(join(ROOT, 'src', 'pages', `${slug}.astro`)) ||
    existsSync(join(ROOT, 'src', 'pages', slug, 'index.astro')) ||
    existsSync(join(ROOT, 'public', slug, 'index.html'))
  );
}

/** A heading's id as Astro writes it (github-slugger), for links into a research page. */
const slug = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');

/** A demo's address: its build's `live.href`, or the card's own address on this site. */
function demoHref(card: string): string | undefined {
  const item = TRY_CARDS.find((entry) => entry.id === card);
  if (!item) return undefined;
  if ('href' in item.tryIt) return item.tryIt.href;
  const live = frontMatter('builds', item.tryIt.build)?.live as { href?: string } | undefined;
  return live?.href;
}

const hrefOf = (node: (typeof MAP_NODES)[number]) =>
  typeof node.href === 'string' ? node.href : demoHref(node.href.tryCard);

describe('the research map’s grid (D111)', () => {
  it('has Jimmy’s four columns and four rows, in his order', () => {
    expect(MAP_COLUMNS.map((column) => [column.id, column.label])).toEqual([
      ['ask', 'Asking the person'],
      ['records', 'Reading their records'],
      ['body', 'Sensing hands and gaze'],
      ['places', 'Sensing places'],
    ]);
    expect(MAP_ROWS.map((row) => [row.id, row.label])).toEqual([
      ['rely', 'Which to rely on?'],
      ['accuracy', 'How accurate and well grounded?'],
      ['privacy', 'What does it cost in privacy?'],
      ['teachers', 'How do teachers use it?'],
    ]);
    expect(MAP_AXES.columns).toBe('Where knowledge of a person or place comes from');
    expect(MAP_AXES.rows).toBe('What the research asks');
    expect(MAP_HOW_TO_READ.split(/[.!?](?:\s|$)/).filter(Boolean)).toHaveLength(1);
  });

  it('gives each of its 16 cells a unique id of the form map-<column>-<row>', () => {
    expect(MAP_CELLS).toHaveLength(16);
    const anchors = MAP_CELLS.map(cellAnchor);
    expect(new Set(anchors).size).toBe(16);
    for (const anchor of anchors)
      expect(anchor).toMatch(
        /^map-(?:ask|records|body|places)-(?:rely|accuracy|privacy|teachers)$/,
      );
    expect(cellAnchor('records-accuracy')).toBe('map-records-accuracy');
    expect(cellLabel('records-accuracy')).toBe(
      'Reading their records · How accurate and well grounded?',
    );
    expect(isMapCell('records-accuracy')).toBe(true);
    expect(isMapCell('records-cost')).toBe(false);
  });

  it('names each type in words beside its shape', () => {
    expect(NODE_TYPES.map((type) => [type.id, type.shape])).toEqual([
      ['paper', 'Circle'],
      ['project', 'Square'],
      ['demo', 'Triangle'],
    ]);
    const map = read('src', 'components', 'ResearchMap.astro');
    // Context and type are written out on every item, not carried by color or shape alone.
    expect(map).toContain('<span class="rmap__word">{CONTEXT_LABELS[node.context]}</span>');
    expect(map).toContain('{typeWord(node)},');
    // A table with headers for screen readers, and a caption.
    expect(map).toContain('<th scope="col"');
    expect(map).toContain('<th scope="row"');
    expect(map).toContain('<caption');
  });
});

describe('the research map’s items (D111)', () => {
  it('has unique ids, a known type and context, cells of the grid, a reason and its sources', () => {
    expect(new Set(MAP_NODES.map((node) => node.id)).size).toBe(MAP_NODES.length);
    for (const node of MAP_NODES) {
      expect(
        NODE_TYPES.map((type) => type.id),
        node.id,
      ).toContain(node.type);
      expect(['personal', 'embodied', 'civic'], node.id).toContain(node.context);
      expect(node.cells.length, node.id).toBeGreaterThan(0);
      expect(new Set(node.cells).size, node.id).toBe(node.cells.length);
      for (const cell of node.cells) expect(isMapCell(cell), `${node.id}: ${cell}`).toBe(true);
      expect(node.reason.length, node.id).toBeGreaterThan(20);
      expect(node.facts, node.id).toMatch(/^§\d/);
      expect(node.label, node.id).not.toMatch(/passionate|cutting-edge|leverage|innovative/i);
    }
  });

  it('links each item to a page of this site, or a demo through the "Try it" hub', () => {
    for (const node of MAP_NODES) {
      const href = hrefOf(node);
      expect(href, node.id).toBeDefined();
      if (typeof node.href === 'string') {
        expect(href, node.id).toMatch(/^\//);
        expect(isPage(href!), href).toBe(true);
      } else {
        expect(node.type, node.id).toBe('demo');
        // The Worker's address is written once, in its build (D93), never in the map's data.
        expect(node.build, node.id).toBeDefined();
      }
    }
    expect(read('src', 'data', 'research-map.ts')).not.toContain('workers.dev');
  });

  it('links into a research page only at a heading that page has', () => {
    for (const node of MAP_NODES) {
      if (typeof node.href !== 'string' || !node.href.includes('#')) continue;
      const [path, fragment] = node.href.split('#') as [string, string];
      const theme = /^\/research\/([a-z0-9-]+)\/$/.exec(path)?.[1];
      expect(theme, node.href).toBeDefined();
      const source = ['md', 'mdx']
        .map((ext) => join(ROOT, 'src', 'content', 'themes', `${theme}.${ext}`))
        .find((file) => existsSync(file))!;
      const headings = [...readFileSync(source, 'utf8').matchAll(/^#{2,4} (.+)$/gm)].map((m) =>
        slug(m[1]!),
      );
      expect(headings, node.href).toContain(fragment);
    }
  });

  it('makes each paper a listed publication, with its year and its research pages', () => {
    for (const node of MAP_NODES.filter((item) => item.publication)) {
      const pub = PUBLICATIONS.find((item) => item.id === node.publication);
      expect(pub, node.id).toBeDefined();
      expect(node.type, node.id).toBe('paper');
      expect(pub!.year, node.id).toBe(node.year);
      expect(pub!.type, node.id).not.toBe('in-preparation');
      expect(pub!.verify, node.id).not.toBe(true);
      for (const theme of pub!.themes ?? []) expect(node.themes, node.id).toContain(theme);
      // The year is in the label wherever the label names a venue.
      if (/\(.*\d{4}\)$/.test(node.label)) expect(node.label, node.id).toContain(String(node.year));
    }
  });

  it('makes each project or demo a published build, with its research pages', () => {
    for (const node of MAP_NODES.filter((item) => item.type !== 'paper')) {
      expect(node.build, node.id).toBeDefined();
      const data = frontMatter('builds', node.build!);
      expect(data, node.id).toBeDefined();
      expect(data!.draft, node.id).not.toBe(true);
      expect([...node.themes].sort(), node.id).toEqual(
        [...((data!.themes as string[] | undefined) ?? [])].sort(),
      );
    }
  });

  it('colors each item by the context of its research pages', () => {
    for (const node of MAP_NODES)
      for (const theme of node.themes) {
        const data = frontMatter('themes', theme);
        expect(data, `${node.id}: ${theme}`).toBeDefined();
        expect(data!.context, `${node.id}: ${theme}`).toBe(node.context);
      }
  });

  it('takes every year and every number it shows or explains from facts.md', () => {
    for (const node of MAP_NODES) {
      expect(inFacts(String(node.year)), `${node.id}: ${node.year}`).toBe(true);
      for (const text of [node.label, node.reason])
        for (const number of numbersIn(text))
          expect(inFacts(number), `"${number}" in ${node.id} is not in facts.md`).toBe(true);
    }
    for (const item of MAP_ALSO)
      for (const text of ['label' in item ? item.label : '', item.reason])
        for (const number of numbersIn(text))
          expect(inFacts(number), `"${number}" in ${item.id} is not in facts.md`).toBe(true);
  });

  it('says an inferred share is not a falsehood wherever it gives one (facts.md §5.2)', () => {
    const shares = MAP_NODES.filter((node) => /%\)\s+(?:were\s+)?inferred/.test(node.reason));
    expect(shares.map((node) => node.id)).toEqual(['study-1', 'study-2']);
    for (const node of shares) expect(node.reason, node.id).toMatch(/does not make them false/);
  });

  it('places the work where Jimmy’s plan puts it', () => {
    const cellsOf = (id: string) => MAP_NODES.find((node) => node.id === id)?.cells ?? [];
    // PairAudit, project and demo: reading records, for accuracy and for privacy.
    for (const id of ['pair-audit', 'pair-audit-sandbox']) {
      expect(cellsOf(id), id).toContain('records-accuracy');
      expect(cellsOf(id), id).toContain('records-privacy');
    }
    expect(hrefOf(MAP_NODES.find((node) => node.id === 'pair-audit-sandbox')!)).toBe(
      '/demos/pair-audit/',
    );
    // Study 2 (IEEE ICALT 2026) reads records; Study 1 asks.
    expect(cellsOf('study-2')).toContain('records-accuracy');
    expect(cellsOf('study-2')).toContain('records-privacy');
    for (const cell of cellsOf('study-1')) expect(cell).toMatch(/^ask-/);
    // Hands and gaze.
    for (const id of [
      'hands-as-narrators',
      'hcii-2021-puppet-system',
      'puppet-system',
      'gaze-log-platform',
      'ieeevr-2020-ar-smart-glasses',
      'ar-smart-glasses',
    ])
      for (const cell of cellsOf(id)) expect(cell, id).toMatch(/^body-/);
    // Places.
    for (const id of [
      'dtrue-2026-csudt-framework',
      'cs-udt',
      'cs-udt-demo',
      'locivision',
      'locivision-demo',
      'fengshui-hci',
      'fengshui-hci-demo',
    ])
      for (const cell of cellsOf(id)) expect(cell, id).toMatch(/^places-/);
    // The three teacher papers: the row "How do teachers use it?".
    for (const id of [
      'icalt-2021-visual-efficiency',
      'hcii-2022-information-retrieval',
      'icalt-2023-context-for-contextualizing',
    ])
      for (const cell of cellsOf(id)) expect(cell, id).toMatch(/-teachers$/);
    // Every demo on the map is a demo of the "Try it" hub.
    const demos = MAP_NODES.filter((node) => node.type === 'demo');
    expect(demos.map((node) => (node.href as { tryCard: string }).tryCard).sort()).toEqual(
      ['cs-udt', 'fengshui-hci', 'locivision', 'pair-audit'].sort(),
    );
  });

  it('keeps PairAudit’s status as facts.md §5.11 gives it, with no venue', () => {
    const text = MAP_NODES.filter((node) => node.build === 'pair-audit')
      .flatMap((node) => [node.label, node.reason])
      .join(' ');
    expect(text).not.toMatch(/open[- ]source|submitted|under review|accepted|conference|journal/i);
    expect(FACTS).toContain('Working paper and local evaluation suite, Dec 2026');
  });

  it('lists every cell’s items in one place, and shows nothing in preparation', () => {
    const total = MAP_CELLS.reduce((sum, cell) => sum + nodesIn(cell as MapCell).length, 0);
    expect(total).toBe(MAP_NODES.reduce((sum, node) => sum + node.cells.length, 0));
    for (const node of MAP_NODES) {
      expect(node.id, node.id).not.toMatch(/^wip-/);
      expect(node.publication ?? '', node.id).not.toMatch(/^wip-/);
      expect(`${node.label} ${node.reason}`, node.id).not.toMatch(/in preparation|Target:/i);
    }
  });
});

describe('the work listed under the map (D111)', () => {
  it('lists each paper, build and research page of the overview that has no cell', () => {
    const onMap = new Set(MAP_NODES.flatMap((node) => node.publication ?? []));
    const also = new Set(
      MAP_ALSO.filter((item) => item.kind === 'publication').map((item) => item.id),
    );
    // Every listed paper is on the map or under it, not both.
    for (const pub of LISTED) expect(onMap.has(pub.id) !== also.has(pub.id), pub.id).toBe(true);
    for (const item of MAP_ALSO) {
      expect(item.reason.length, item.id).toBeGreaterThan(10);
      if (item.kind === 'publication') {
        const pub = LISTED.find((entry) => entry.id === item.id);
        expect(pub, item.id).toBeDefined();
        expect(item.label, item.id).toContain(String(pub!.year));
      } else if (item.kind === 'build') {
        expect(isPage(`/builds/${item.id}/`), item.id).toBe(true);
        expect(
          MAP_NODES.some((node) => node.build === item.id),
          item.id,
        ).toBe(false);
      } else expect(isPage(`/research/${item.id}/`), item.id).toBe(true);
    }
    // Every research page is on the map through its items, or listed under it.
    for (const theme of [
      'interest-identification',
      'grounding',
      'teacher-support',
      'embodied-learning',
      'civic-digital-twins',
      CLASS_STUDY,
    ]) {
      const placed = MAP_NODES.some((node) => node.themes.includes(theme));
      const listed = MAP_ALSO.some((item) => item.kind === 'theme' && item.id === theme);
      expect(placed !== listed, theme).toBe(true);
    }
  });

  it('names the class study by its page’s own title only (facts.md §5.9, rule 12)', () => {
    const entry = MAP_ALSO.find((item) => item.id === CLASS_STUDY);
    expect(entry?.kind).toBe('theme');
    expect(entry && 'label' in entry).toBe(false);
    expect(MAP_NODES.some((node) => node.themes.includes(CLASS_STUDY))).toBe(false);
    for (const [what, pattern] of CLASS_STUDY_FORBIDDEN)
      expect(entry!.reason.replace(VENUE_YEAR, ''), what).not.toMatch(pattern);
    // No course number or titled person anywhere in the map or the index.
    for (const file of [
      ['src', 'data', 'research-map.ts'],
      ['src', 'components', 'ResearchMap.astro'],
      ['src', 'components', 'KeywordIndex.astro'],
    ]) {
      const text = read(...file).replace(VENUE_YEAR, '');
      expect(text, file.join('/')).not.toMatch(COURSE_NUMBER);
      expect(text, file.join('/')).not.toMatch(/\b(?:Dr|Prof|Professor|Mr|Mrs|Ms|Mx)\.?\s+\p{Lu}/u);
    }
  });
});

describe('links into the map (D111)', () => {
  it('gives the cells of a paper, a build or a research page, in the table’s order', () => {
    expect(mapCellsFor('publication', 'icalt-2026-interest-extraction')).toEqual([
      'map-records-rely',
      'map-records-accuracy',
      'map-records-privacy',
    ]);
    expect(mapCellsFor('build', 'pair-audit')).toEqual([
      'map-records-accuracy',
      'map-records-privacy',
    ]);
    expect(mapCellsFor('theme', 'teacher-support')).toEqual([
      'map-ask-teachers',
      'map-records-teachers',
    ]);
    expect(mapCellsFor('theme', CLASS_STUDY)).toEqual([]);
    expect(mapCellsFor('publication', 'hcomp-2020-explanation-types')).toEqual([]);
    for (const node of MAP_NODES)
      for (const theme of node.themes)
        for (const cell of node.cells)
          expect(mapCellsFor('theme', theme), theme).toContain(cellAnchor(cell));
  });
});

describe('the keyword index (D111, content/wordcloud.yaml)', () => {
  const words = (
    parseYaml(read('content', 'wordcloud.yaml')) as {
      words: Array<{ text: string; link: string; cell?: string }>;
    }
  ).words;

  it('sends a keyword with a cell to a cell of the map that holds its page', () => {
    const withCell = words.filter((word) => word.cell);
    expect(withCell.length).toBeGreaterThan(5);
    for (const word of withCell) {
      expect(isMapCell(word.cell!), `${word.text}: ${word.cell}`).toBe(true);
      const nodes = nodesIn(word.cell as MapCell);
      expect(nodes.length, word.text).toBeGreaterThan(0);
      // The keyword's own page is one of the cell's items, their build page or research page.
      const pages = nodes.flatMap((node) => [
        hrefOf(node)!.split('#')[0]!,
        ...(node.build ? [`/builds/${node.build}/`] : []),
        ...node.themes.map((theme) => `/research/${theme}/`),
      ]);
      expect(pages, word.text).toContain(word.link);
    }
  });

  it('replaces the word cloud on the research overview, after the map', () => {
    const page = read('src', 'pages', 'research', 'index.astro');
    expect(existsSync(join(ROOT, 'src', 'components', 'WordCloud.astro'))).toBe(false);
    expect(page).not.toContain('WordCloud');
    const map = page.indexOf('<ResearchMap />');
    const index = page.indexOf('<KeywordIndex />');
    expect(map).toBeGreaterThan(page.indexOf('<h1>Research</h1>'));
    expect(index).toBeGreaterThan(map);
    expect(page.indexOf('contexts.map(')).toBeGreaterThan(index);
    // Old links to the topics land on the index.
    expect(read('src', 'components', 'KeywordIndex.astro')).toContain(
      '<h2 id="topics-heading">Keyword index</h2>',
    );
  });
});

describe('the context colors (D111, src/styles/tokens.css)', () => {
  const css = read('src', 'styles', 'tokens.css');
  const values = (name: string) =>
    [...css.matchAll(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'gi'))].map((m) =>
      m[1]!.toLowerCase(),
    );
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  it('uses Jimmy’s colors in the light theme and one set in both dark blocks', () => {
    expect(values('color-context-personal')[0]).toBe('#2a5d9f');
    expect(values('color-context-embodied')[0]).toBe('#8b3d74');
    expect(values('color-context-civic')[0]).toBe('#7a5410');
    for (const name of ['personal', 'embodied', 'civic']) {
      const [, dark, darkByToggle] = values(`color-context-${name}`);
      expect(dark, name).toBeDefined();
      expect(darkByToggle, name).toBe(dark);
    }
  });

  it('keeps every context color at 4.5:1 or more on the page and on a surface, both themes', () => {
    const [bgLight, bgDark] = values('color-bg');
    const [surfaceLight, surfaceDark] = values('color-surface');
    for (const name of ['personal', 'embodied', 'civic']) {
      const [light, dark] = values(`color-context-${name}`);
      for (const [color, ground] of [
        [light, bgLight],
        [light, surfaceLight],
        [dark, bgDark],
        [dark, surfaceDark],
      ] as Array<[string, string]>)
        expect(contrast(color, ground), `${name} ${color} on ${ground}`).toBeGreaterThanOrEqual(
          4.5,
        );
    }
  });
});
