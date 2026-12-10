// The "Try it" hub (/try/) and the home page's three layers (D109, redesign briefs 02 and 09):
// the hub's order and its three facts per card, the featured builds, and the evidence under the
// core claim. Every number they show is in content/facts.md, and every link leads to a page.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { TRY_CARDS, TRY_LATER, TRY_LEDE } from '../../src/data/try.ts';
import { FEATURED, evidence } from '../../src/data/home.ts';
import { SCENE_GROUPS } from '../../src/data/sketch-scenes.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md');

/** Numbers as written: "69.8", ".34", "1,130", "12" (a lone digit is a count on screen). */
const numbersIn = (text: string) =>
  (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (n) => !/^\d$/.test(n),
  );
const inFacts = (number: string) =>
  new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(FACTS);

/** The front matter of a build, which holds its demo's address. */
function build(id: string): { live?: { href: string } } | undefined {
  for (const name of [`${id}.md`, `${id}.mdx`]) {
    const path = join(ROOT, 'src', 'content', 'builds', name);
    if (existsSync(path)) return parseYaml(readFileSync(path, 'utf8').split(/^---$/m)[1]!);
  }
  return undefined;
}

/** A page of this site that a link may point to (its path without the #fragment). */
function isPage(href: string): boolean {
  const path = href.split('#')[0]!;
  if (path === '/') return true;
  const slug = path.replace(/^\/|\/$/g, '');
  const builds = /^builds\/([a-z0-9-]+)$/.exec(slug);
  if (builds) return build(builds[1]!) !== undefined;
  const themes = /^research\/([a-z0-9-]+)$/.exec(slug);
  if (themes && !['experiments'].includes(themes[1]!))
    return ['md', 'mdx'].some((ext) =>
      existsSync(join(ROOT, 'src', 'content', 'themes', `${themes[1]}.${ext}`)),
    );
  if (/^blog\/[a-z0-9-]+$/.test(slug))
    return existsSync(join(ROOT, 'src', 'content', 'blog', slug.slice(5)));
  return (
    existsSync(join(ROOT, 'src', 'pages', `${slug}.astro`)) ||
    existsSync(join(ROOT, 'src', 'pages', slug, 'index.astro')) ||
    existsSync(join(ROOT, 'public', slug, 'index.html'))
  );
}

const PAPERS = { count: 12, firstAuthored: 8, from: 2019, to: 2026 };
const COPY = [
  TRY_LEDE,
  TRY_LATER,
  ...TRY_CARDS.flatMap((card) => [card.title, card.what, card.time, card.data, card.leaves]),
  ...FEATURED.flatMap((card) => [card.title, card.text]),
  ...evidence(PAPERS).flatMap((item) => [item.claim, item.card]),
];

describe('the "Try it" hub (D109, brief 09)', () => {
  it('lists the demos in Jimmy’s order, each with its time, data and what leaves the browser', () => {
    expect(TRY_CARDS.map((card) => card.id)).toEqual([
      'pair-audit',
      'locivision',
      'fengshui-hci',
      'cs-udt',
      'scenes',
    ]);
    for (const card of TRY_CARDS) {
      expect(card.time, card.id).toMatch(/^About \d+ minutes?( each)?$/);
      expect(card.data.length, card.id).toBeGreaterThan(10);
      expect(card.leaves, card.id).toMatch(/^Nothing/);
    }
  });

  it('takes each demo’s address from its build, and links pages that exist', () => {
    for (const card of TRY_CARDS) {
      if ('build' in card.tryIt) {
        const href = build(card.tryIt.build)?.live?.href;
        expect(href, card.id).toBeTruthy();
        // The LociVision Worker is the one other site a demo runs on (D93).
        if (/^https:/.test(href!))
          expect(href, card.id).toMatch(/^https:\/\/locivision-demo\.raon-3fc\.workers\.dev\//);
        else expect(isPage(href!), href).toBe(true);
      } else expect(isPage(card.tryIt.href), card.tryIt.href).toBe(true);
      expect(isPage(card.built), card.built).toBe(true);
    }
    // The Worker's address is written once per build, never in the hub's own data.
    expect(read('src', 'data', 'try.ts')).not.toContain('workers.dev');
  });

  it('says what a photo sent to the Worker does, as facts.md has it', () => {
    for (const id of ['locivision', 'fengshui-hci']) {
      const card = TRY_CARDS.find((item) => item.id === id)!;
      expect(card.leaves, id).toMatch(/Cloudflare Worker|same Worker/);
      expect(card.leaves, id).toContain('keeps no photos');
    }
    expect(FACTS).toContain('the Worker and KV keep no\n  photos and no readings');
    expect(FACTS).toContain('before the first photo the visitor\n  sees a one-time notice');
  });

  it('names the portals still being built in one line, with no card for them', () => {
    expect(TRY_LATER).toMatch(/^Still being built/);
    for (const name of ['Ask', 'Hands', 'Life & You']) expect(TRY_LATER).toContain(name);
    for (const card of TRY_CARDS) expect(['ask', 'hands', 'life']).not.toContain(card.id);
    // They are still placeholders; a launched portal gets a card instead of this line.
    for (const page of ['ask', 'hands', 'life'])
      expect(read('src', 'pages', `${page}.astro`), page).toContain('ComingSoon');
  });
});

describe('the home page’s three layers (D109, brief 02)', () => {
  it('features PairAudit, LociVision with the spatial reading, and CS-UDT, from the hub’s cards', () => {
    expect(FEATURED.map((card) => card.parts)).toEqual([
      ['pair-audit'],
      ['locivision', 'fengshui-hci'],
      ['cs-udt'],
    ]);
    const ids = TRY_CARDS.map((card) => card.id);
    for (const card of FEATURED) for (const part of card.parts) expect(ids).toContain(part);
  });

  it('shows all eleven scenes right after the intro strip (D110), and links /scenes/', () => {
    const home = read('src', 'pages', 'index.astro');
    // The default groups: every scene, switched in place.
    expect(home).toMatch(/<SketchScenes skipTo="#featured-heading" \/>/);
    expect(SCENE_GROUPS.flatMap((group) => group.scenes)).toHaveLength(11);
    const order = [
      'intro-name',
      'scenes-heading',
      'featured-heading',
      'research-heading',
      'recent-heading',
    ];
    const at = order.map((id) => home.indexOf(`id="${id}"`));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(home).toContain('href="/scenes/"');
    expect(home).toContain('href="/try/"');
  });

  it('backs the core claim with three pieces of evidence, each with its source', () => {
    const items = evidence(PAPERS);
    expect(items.map((item) => item.id)).toEqual(['papers', 'studies', 'award']);
    expect(items[0]!.claim).toBe('12 peer-reviewed papers');
    // The count is the publication list's; facts.md §6 says the same.
    expect(FACTS).toMatch(/^## 6\. Publications \(12 peer-reviewed;/m);
    const listed = parseYaml(read('src', 'content', 'publications.yaml')) as Array<{
      factsNumber?: number;
    }>;
    expect(listed.filter((pub) => pub.factsNumber !== undefined)).toHaveLength(12);
    // Study 1 (N = 35) and Study 2 (N = 32), as facts.md §5.1 has them.
    expect(FACTS).toContain('existing transcripts of **35** college students');
    expect(FACTS).toContain('**32** retained after data-quality screening');
    // DTRUE 2026 is never called sole-authored (facts.md §5.3).
    const award = items[2]!;
    expect(award.claim).toBe('Best Paper Mention, DTRUE 2026');
    expect(award.card).toContain('with Jatin Verma and Ava Prator');
    for (const item of items) expect(isPage(item.source.href), item.source.href).toBe(true);
    expect(read('src', 'pages', 'cv.astro')).toContain('id="cv-honors"');
  });

  it('shows only numbers that are in facts.md, in plain words', () => {
    for (const text of COPY)
      for (const number of numbersIn(text))
        expect(inFacts(number), `"${number}" in "${text}" is not in facts.md`).toBe(true);
    for (const text of COPY) {
      expect(text).not.toMatch(/passionate|cutting-edge|leverage|innovative|recruit/i);
      expect(text).not.toContain('—');
    }
  });

  it('keeps every old address: the scenes and studies have new homes, nothing is removed', () => {
    for (const page of ['scenes', 'try']) expect(isPage(`/${page}/`), page).toBe(true);
    // Old links to a scene or to the studies on the home page are sent on by the home page.
    const home = read('src', 'pages', 'index.astro');
    expect(home).toContain("location.replace('/scenes/' + hash)");
    expect(home).toContain("location.replace('/research/#learners-and-teachers')");
    // No page links a scene on the home page any more.
    for (const file of ['src/data/experiments.ts', 'src/pages/research/[slug].astro'])
      expect(read(file), file).not.toMatch(/[`'"]\/#sk-/);
  });
});
