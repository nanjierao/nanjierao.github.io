// The capability map (D122, /capabilities/): Jimmy's matrix of Dec 31, 2026 in the site's words.
// Its links hold together, every count is a count of work a visitor can open, every number is in
// content/facts.md, and the rules for choosing, sharing and reading it do what the page says.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import raw from '../../src/data/capabilityMatrix.json';
import {
  NOTHING,
  CAPABILITIES_LEDE,
  CAPABILITIES_TITLE,
  isEmpty,
  litBy,
  matches,
  pieces,
  readAddress,
  statusOf,
  workOf,
  writeAddress,
  type CapabilityMap,
  type Evidence,
} from '../../src/data/capabilities.ts';
import { CO_AUTHORED, FIRST_AUTHOR } from '../../src/data/experiments.ts';
import { layThreads } from '../../src/components/capabilities/threads.ts';
import { inFacts, numbersIn } from './facts-numbers.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md');
const FACTS_LINE = FACTS.replace(/\s+/g, ' ');

/** The map as the page uses it, without the addresses the build looks up. */
const MAP = {
  ...raw,
  evidence: raw.evidence.map((piece) => ({ ...piece, links: [] })) as unknown as Evidence[],
} as unknown as CapabilityMap;
const piece = (id: string) => raw.evidence.find((item) => item.id === id)!;
const PAPERS = parseYaml(read('src', 'content', 'publications.yaml')) as Array<{
  id: string;
  firstAuthor?: boolean;
  type: string;
}>;

/** Every sentence and label a visitor can read from the data. */
const COPY: string[] = [
  CAPABILITIES_TITLE,
  CAPABILITIES_LEDE,
  raw.teaser.text,
  ...raw.stats.map((stat) => `${stat.value} ${stat.label}`),
  ...raw.pillars.flatMap((pillar) => [pillar.title, pillar.shortTitle, pillar.summary]),
  ...raw.themes.flatMap((theme) => [theme.title, theme.question]),
  ...raw.skills.flatMap((skill) => [skill.label, skill.tools]),
  ...raw.evidence.flatMap((item) => [
    item.title,
    item.tag,
    item.line,
    item.key,
    ...item.chips,
    ...item.more,
    ...Object.values(item.skills).map(String),
    ...item.links.map((link) => link.label),
  ]),
];

describe('the capability map’s data (D122)', () => {
  it('keeps the shape of Jimmy’s matrix: 5 pillars, 5 questions, 20 skills in 6 groups, 17 pieces', () => {
    expect(raw.pillars).toHaveLength(5);
    expect(raw.themes).toHaveLength(5);
    expect(raw.skills).toHaveLength(20);
    expect(raw.skillCategories).toHaveLength(6);
    expect(raw.evidence).toHaveLength(17);
    for (const items of [raw.pillars, raw.themes, raw.skills, raw.evidence])
      expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    // The counts of his matrix, in the map's order (it crosses the fewest threads).
    expect(
      raw.pillars.map((pillar) => [
        pillar.id,
        workOf(MAP.evidence, 'pillar', pillar.id).length,
        pillar.accentColor,
      ]),
    ).toEqual([
      ['hcai-eval', 8, '#2563EB'],
      ['hardware-xr-robotics', 5, '#D97706'],
      ['offline-edge-ai', 7, '#0D9488'],
      ['verification-engineering', 8, '#DC2626'],
      ['3d-compiled-ux', 4, '#7C3AED'],
    ]);
  });

  it('rates nothing: no score, percentage or level anywhere, only links that can be counted', () => {
    for (const item of [...raw.pillars, ...raw.skills])
      for (const key of Object.keys(item))
        expect(key).not.toMatch(/level|score|rating|weight|percent|proficien|years/i);
    for (const skill of raw.skills)
      expect(workOf(MAP.evidence, 'skill', skill.id).length, skill.id).toBeGreaterThan(0);
  });

  it('draws a thread only where there is work under that pillar that shows that skill', () => {
    for (const skill of raw.skills)
      for (const pillar of skill.pillarIds)
        expect(
          workOf(MAP.evidence, 'skill', skill.id).some((item) => item.pillarIds.includes(pillar)),
          `${pillar} and ${skill.id}`,
        ).toBe(true);
    expect(raw.skills.reduce((sum, skill) => sum + skill.pillarIds.length, 0)).toBe(38);
  });

  it('wears his colors in the light theme, and a step of each in the dark one', () => {
    const css = read('src', 'components', 'capabilities', 'accents.css');
    for (const pillar of raw.pillars) {
      const steps = [...css.matchAll(new RegExp(`--cap-${pillar.id}: (#[0-9a-f]{6});`, 'g'))];
      expect(steps.map(([, color]) => color)).toHaveLength(3);
      expect(steps[0]![1]).toBe(pillar.accentColor.toLowerCase());
      // The dark step is the same whether the system or the visitor asks for it.
      expect(steps[1]![1]).toBe(steps[2]![1]);
      expect(steps[1]![1]).not.toBe(steps[0]![1]);
    }
  });

  it('says for each link between a skill and a piece of work what shows it', () => {
    for (const item of raw.evidence)
      for (const [skill, proof] of Object.entries(item.skills)) {
        const words = String(proof);
        expect(words.length, `${item.id}, ${skill}`).toBeGreaterThan(20);
        expect(words, `${item.id}, ${skill}`).toMatch(/\.$/);
      }
  });

  it('shows only numbers that content/facts.md holds', () => {
    for (const text of COPY)
      for (const number of numbersIn(text))
        expect(inFacts(number, FACTS), `${number} in "${text}"`).toBe(true);
  });

  it('puts at most two numbers in a sentence of prose, and none of a paper’s statistics', () => {
    const prose = [
      ...raw.pillars.map((pillar) => pillar.summary),
      ...raw.evidence.map((item) => item.line),
    ];
    for (const text of prose) {
      expect(numbersIn(text, { digits: true }).length, text).toBeLessThanOrEqual(2);
      expect(text).not.toMatch(/κ|η|\bp\s*[<=]|\b[Ft]\(\d/);
    }
  });

  it('keeps to the house style: plain words, no hype, no em dash', () => {
    for (const text of COPY) {
      expect(text, text).not.toMatch(
        /passionate|cutting-edge|leverag|innovative|synerg|state-of-the-art|world-class|expert\b/i,
      );
      expect(text, text).not.toContain('—');
      expect(text, text).not.toMatch(/["']/);
    }
  });

  it('leaves out what the facts keep off the site (facts.md §15, §18)', () => {
    const all = COPY.join('\n');
    expect(all).not.toMatch(/citations?\b/i);
    expect(all).not.toMatch(/unable to determine/i);
    expect(all).not.toMatch(/\bD1\b(?! database)/);
    // What he did with others is never claimed alone.
    expect(piece('dtrue-2026-flood-twin').more.join(' ')).toContain(
      'with Jatin Verma and Ava Prator',
    );
    expect(piece('movie-rec-explanations').more.join(' ')).toContain('co-author');
    expect(piece('creative-storytelling-studies').more.join(' ')).toContain(
      'Co-author of the CHI 2020 study',
    );
  });

  it('never lets "inferred" read as "false"', () => {
    const interests = piece('dissertation-icalt-2026');
    expect(interests.more.join(' ')).toContain('Inferred doesn’t mean false');
  });

  it('gives the work on upcoming papers one line, his own, with a day to come down', () => {
    expect(FACTS_LINE).toContain(raw.teaser.text);
    expect(raw.teaser.until).toBe('2027-01-31');
  });

  it('points every headline number at the page that shows it', () => {
    const papers = PAPERS.filter((paper) => paper.type !== 'in-preparation');
    const value = (id: string) => raw.stats.find((stat) => stat.id === id)!;
    expect(value('publications').value).toBe(String(papers.length));
    expect(value('publications').label).toBe(
      `peer-reviewed papers, ${papers.filter((paper) => paper.firstAuthor).length} as first author`,
    );
    // The studies as the experiments page counts them, without its one secondary analysis.
    const ran = FIRST_AUTHOR.filter((row) => row.role === 'First author').length;
    expect(value('controlled-studies').value).toBe(String(ran + CO_AUTHORED.length));
    expect(value('controlled-studies').label).toBe(
      `controlled studies with people, ${ran} as first author`,
    );
    expect(value('teaching').value).toBe('8');
    expect(value('teaching').label).toBe('courses as a teaching assistant, 11 semesters');
    expect(FACTS_LINE).toContain('Eight courses over eleven semesters');
    for (const stat of raw.stats) {
      const path = stat.href.split('#')[0]!.replace(/^\/|\/$/g, '');
      const build = /^builds\/(.+)$/.exec(path);
      expect(
        build
          ? existsSync(join(ROOT, 'src', 'content', 'builds', `${build[1]}.md`))
          : existsSync(join(ROOT, 'src', 'pages', `${path}.astro`)) ||
              existsSync(join(ROOT, 'src', 'pages', path, 'index.astro')),
        stat.href,
      ).toBe(true);
    }
  });

  it('covers all 12 papers once, and names only papers the site lists', () => {
    const listed = raw.evidence.flatMap((item) => item.publicationIds ?? []);
    const papers = PAPERS.filter((paper) => paper.type !== 'in-preparation').map((p) => p.id);
    expect([...listed].sort()).toEqual([...papers].sort());
  });

  it('counts the scales of his own and of co-authored studies alike, and says which is which', () => {
    // Jimmy, Jan 1, 2027 (D123): the dissertation's scales count, and CHI 2020's as HCOMP 2020's do.
    expect(
      raw.evidence.filter((item) => 'psychometrics-ux' in item.skills).map((e) => e.id),
    ).toEqual(
      expect.arrayContaining([
        'dissertation-icalt-2026',
        'creative-storytelling-studies',
        'movie-rec-explanations',
      ]),
    );
    for (const scale of [
      'Writing Apprehension',
      'Creative Self-Efficacy',
      'ICID-S',
      'GEQ',
      'Avatar Identification',
    ]) {
      expect(piece('creative-storytelling-studies').more.join(' '), scale).toContain(scale);
      expect(FACTS_LINE, scale).toContain(scale);
    }
    expect(FACTS_LINE).toContain('"The co-authored ACM CHI 2020 study (fourth author) measured');
    expect(piece('creative-storytelling-studies').more.join(' ')).toContain('fourth of five');
    expect(FACTS_LINE).toContain('on 7-point post-task scales (Ch. 6 §6.4.6–6.4.7, pp. 115–116');
    // Seven points there, five here, and each sentence says whose study it is.
    expect(piece('dissertation-icalt-2026').skills['psychometrics-ux']).toBe(
      '7-point scales for perceived accuracy, satisfaction and privacy, and the IMI, in my dissertation.',
    );
    expect(piece('creative-storytelling-studies').skills['psychometrics-ux']).toBe(
      'Five 5-point scales in the CHI 2020 study I co-authored, Creative Self-Efficacy among them.',
    );
  });

  it('carries as many links as facts.md §18 says', () => {
    const links = raw.evidence.reduce((sum, item) => sum + Object.keys(item.skills).length, 0);
    expect(FACTS_LINE).toContain(
      `The map carries ${links} links between a skill and a piece of evidence`,
    );
  });
});

describe('choosing on the capability map', () => {
  it('shows everything until something is chosen', () => {
    expect(isEmpty(NOTHING)).toBe(true);
    expect(MAP.evidence.filter((item) => matches(item, NOTHING))).toHaveLength(17);
    expect(statusOf(MAP, NOTHING)).toEqual({ count: 'Showing all 17', what: '' });
    expect(litBy(MAP, NOTHING)).toBeNull();
  });

  it('agrees with every count on the page', () => {
    for (const pillar of MAP.pillars)
      expect(
        MAP.evidence.filter((item) => matches(item, { ...NOTHING, pillar: pillar.id })).length,
      ).toBe(workOf(MAP.evidence, 'pillar', pillar.id).length);
    for (const skill of MAP.skills)
      expect(
        MAP.evidence.filter((item) => matches(item, { ...NOTHING, skills: [skill.id] })).length,
      ).toBe(workOf(MAP.evidence, 'skill', skill.id).length);
  });

  it('adds skills up and narrows by pillar and question', () => {
    const any = { ...NOTHING, skills: ['unity-csharp', 'webgazer-gaze'] };
    expect(MAP.evidence.filter((item) => matches(item, any)).map((item) => item.id)).toEqual([
      'icids-2026-hands-narrators',
      'hcii-2021-digital-puppet',
    ]);
    expect(statusOf(MAP, any)).toEqual({ count: 'Showing 2 of 17', what: 'Eye tracking or Unity' });
    const narrowed = { ...any, pillar: 'hcai-eval' };
    expect(MAP.evidence.filter((item) => matches(item, narrowed)).map((item) => item.id)).toEqual([
      'icids-2026-hands-narrators',
    ]);
  });

  it('says so when nothing fits, instead of showing an empty page', () => {
    const none = { pillar: '3d-compiled-ux', theme: null, skills: ['webgazer-gaze'] };
    expect(MAP.evidence.some((item) => matches(item, none))).toBe(false);
    expect(statusOf(MAP, none)).toEqual({
      count: 'Nothing matches all of that at once',
      what: 'Eye tracking, within 3D graphics and simulation',
    });
  });

  it('keeps its line short however many skills are chosen', () => {
    const many = { ...NOTHING, skills: ['python', 'unity-csharp', 'sql-sqlite'] };
    expect(statusOf(MAP, many).what).toBe('any of 3 skills');
    // Every part says how it narrows the others.
    expect(
      statusOf(MAP, { ...many, pillar: 'offline-edge-ai', theme: 'privacy-by-design' }).what,
    ).toBe('any of 3 skills, within Offline and full-stack AI, asking “Is it private?”');
    expect(statusOf(MAP, { ...NOTHING, theme: 'privacy-by-design' }).what).toBe('“Is it private?”');
  });

  it('keeps a choice in the address and reads it back', () => {
    const choice = {
      pillar: 'offline-edge-ai',
      theme: 'privacy-by-design',
      skills: ['python', 'llm-apis-rag'],
    };
    const href = writeAddress('https://example.org/capabilities/', choice, 'table');
    expect(href).toBe(
      'https://example.org/capabilities/?pillar=offline-edge-ai&question=privacy-by-design&skill=python,llm-apis-rag&view=table',
    );
    expect(readAddress(new URL(href).search, MAP)).toEqual({ choice, view: 'table' });
    expect(writeAddress(href, NOTHING, 'map')).toBe('https://example.org/capabilities/');
  });

  it('ignores what an address makes up', () => {
    expect(
      readAddress('?pillar=<script>&question=x&skill=python,nope,python&view=3d', MAP),
    ).toEqual({ choice: { pillar: null, theme: null, skills: ['python'] }, view: 'map' });
  });

  it('counts in words a screen reader can say', () => {
    expect(pieces(1)).toBe('1 piece of evidence');
    expect(pieces(8)).toBe('8 pieces of evidence');
  });

  it('lights a pillar’s skills, a skill’s pillars, and for a question whatever its work uses', () => {
    const pillar = litBy(MAP, { ...NOTHING, pillar: 'hardware-xr-robotics' })!;
    expect([...pillar.pillars]).toEqual(['hardware-xr-robotics']);
    expect([...pillar.skills]).toEqual(
      raw.skills.filter((s) => s.pillarIds.includes('hardware-xr-robotics')).map((s) => s.id),
    );
    expect(pillar.threads.size).toBe(pillar.skills.size);
    const skill = litBy(MAP, { ...NOTHING, skills: ['unity-csharp'] })!;
    expect([...skill.pillars]).toEqual(['hardware-xr-robotics', '3d-compiled-ux']);
    expect([...skill.threads]).toEqual([
      'hardware-xr-robotics|unity-csharp',
      '3d-compiled-ux|unity-csharp',
    ]);
    const question = litBy(MAP, { ...NOTHING, theme: 'offline-compute-runtime' })!;
    expect(question.threads.size).toBe(0);
    expect(question.skills).toContain('cem-physics');
    expect(question.skills).not.toContain('unity-csharp');
  });
});

describe('the threads', () => {
  const pillars = [
    { id: 'a', x: 100, y: 50 },
    { id: 'b', x: 100, y: 250 },
  ];
  const skills = [
    { id: 's', group: 'one', pillarIds: ['a', 'b'], x: 300, y: 40 },
    { id: 't', group: 'one', pillarIds: ['b'], x: 300, y: 80 },
    { id: 'u', group: 'two', pillarIds: ['a'], x: 300, y: 260 },
  ];

  it('run from the pillar to the skill, one for each link', () => {
    const threads = layThreads(pillars, skills);
    expect(threads.map(({ pillar, skill }) => `${pillar} ${skill}`)).toEqual([
      'a s',
      'b s',
      'b t',
      'a u',
    ]);
    for (const thread of threads) {
      const from = pillars.find((item) => item.id === thread.pillar)!;
      const to = skills.find((item) => item.id === thread.skill)!;
      expect(thread.d.startsWith(`M${from.x.toFixed(1)} ${from.y.toFixed(1)}C`)).toBe(true);
      expect(thread.d.endsWith(` ${to.x.toFixed(1)} ${to.y.toFixed(1)}`)).toBe(true);
      // Smooth strands between the two: never left of the pillar or right of the skill.
      const xs = [...thread.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x]) => Number(x));
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(from.x);
      expect(Math.max(...xs)).toBeLessThanOrEqual(to.x);
      expect([...xs].sort((x, y) => x - y)).toEqual(xs);
    }
  });

  it('leave out a pillar that is not on the map', () => {
    expect(layThreads(pillars.slice(0, 1), skills)).toHaveLength(2);
  });
});
