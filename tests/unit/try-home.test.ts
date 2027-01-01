// The "Try it" hub (/try/) and the home page's three layers (D109, redesign briefs 02 and 09):
// the hub's order and its three facts per card, the featured builds, and the evidence under the
// core claim. Every number they show is in content/facts.md, and every link leads to a page.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { TRY_CARDS, TRY_LATER, TRY_LEDE, TRY_START } from '../../src/data/try.ts';
import { FEATURED, evidence } from '../../src/data/home.ts';
import { SCENE_GROUPS } from '../../src/data/sketch-scenes.ts';
import { inFacts as inFactsMd, numbersIn } from './facts-numbers.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md');

/** Numbers as written (a lone digit is a count on screen), each looked up in facts.md. */
const inFacts = (number: string) => inFactsMd(number, FACTS);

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
  TRY_START.label,
  TRY_START.parts.map((part) => part.text).join(''),
  ...TRY_CARDS.flatMap((card) => [
    card.title,
    card.what,
    card.time,
    card.load ?? '',
    card.data,
    card.leaves,
  ]),
  ...FEATURED.flatMap((card) => [card.title, card.text]),
  ...evidence(PAPERS).flatMap((item) => [item.claim, item.card]),
];

describe('the "Try it" hub (D109, brief 09)', () => {
  it('lists the demos in Jimmy’s order, each with its time, data and what leaves the browser', () => {
    expect(TRY_CARDS.map((card) => card.id)).toEqual([
      'locivision',
      'fengshui-hci',
      'cs-udt',
      'sweet-hop', // Dec 31, 2026 (D122)
      'scenes',
      'ask',
    ]);
    for (const card of TRY_CARDS) {
      expect(card.time, card.id).toMatch(/^About \d+ minutes?\b/);
      expect(card.data.length, card.id).toBeGreaterThan(10);
      expect(card.leaves, card.id).toMatch(/^Nothing/);
    }
  });

  it('gives the times measured on Dec 11, 2026, and says so in its source (facts.md §7)', () => {
    // At 230 words a minute plus the actions; "About 2 minutes" each was too short (Jimmy, Dec 11).
    expect(Object.fromEntries(TRY_CARDS.map((card) => [card.id, card.time]))).toEqual({
      locivision: 'About 3 minutes after the first load',
      'fengshui-hci': 'About 3 minutes to read the sample, longer to read every card',
      'cs-udt': 'About 3 minutes, with a report filed',
      'sweet-hop': 'About 1 minute a level, by taps or clicks (no keyboard controls)',
      scenes: 'About 1 minute each',
      ask: 'About 1 minute for two or three questions',
    });
    expect(read('src', 'data', 'try.ts')).toContain('measured that day in an audit of the demos');
    for (const line of [
      'The "Try it" hub\'s times (/try/, D109). Measured on Dec 11, 2026',
      'read at 230 words a minute',
      '- LociVision: about 3 minutes after the first load',
      '- The spatial reading: about 3 minutes to read the sample',
      '- CS-UDT: about 3 minutes with a report filed',
      '- The sketch scenes: about 1 minute each',
      '- Ask (Dec 17, 2026): about 1 minute for two or three questions',
      '- Sweet Hop (Dec 31, 2026, D122): about 1 minute a level',
    ])
      expect(FACTS, line).toContain(line);
  });

  it('says what the two demos on the Worker download before they can be used (facts.md §7)', () => {
    for (const card of TRY_CARDS) {
      if (['locivision', 'fengshui-hci'].includes(card.id))
        expect(card.load, card.id).toBe(
          'About 17 MB the first time (Python running in your browser): about 10 to 25 seconds on home broadband, about 9 seconds on later visits',
        );
      // Sweet Hop, on GitHub Pages (measured Dec 31, 2026; D122).
      else if (card.id === 'sweet-hop')
        expect(card.load).toBe(
          'About 9 MB the first time, then about 0.9 MB of music for each new kitchen theme',
        );
      // The demos on this site load in a moment: no line about it.
      else expect(card.load, card.id).toBeUndefined();
    }
    // Measured on Dec 11, 2026: 17,091 KB; usable after 10.6 s on a fast line, 22.7 s at 10 Mbps;
    // a later visit about 9 s.
    const flat = FACTS.replace(/\s+/g, ' ');
    for (const measured of [
      'downloads about 17 MB (17,091 KB in 32 requests for LociVision, 33 for the spatial reading)',
      'It could be used after 10.6 s on a fast line, 22.7 s at 10 Mbps and 97 s at 1.6 Mbps',
      'a later visit, with the files cached, took about 9 s',
      'Its first load is about 9.1 MB over the wire',
      'the music of each other theme adds about 0.9 MB',
      'The site says "about 17 MB" and "about 10 to 25 seconds on home broadband the first time, about 9 seconds on later visits"',
    ])
      expect(flat, measured).toContain(measured);
  });

  it('says what each demo does in words that match it (Jimmy, Dec 11, 2026)', () => {
    const card = (id: string) => TRY_CARDS.find((item) => item.id === id)!;
    // CS-UDT: the first confirmation in its replay is a store shortage, not a flood.
    expect(card('cs-udt').what).toContain('converge into confirmed events.');
    expect(card('cs-udt').what).not.toContain('flood events');
    // CS-UDT serves its map and QR libraries itself; only the map tiles come from OpenStreetMap.
    expect(card('cs-udt').leaves).toBe(
      'Nothing you enter. The map asks OpenStreetMap for its tiles',
    );
    // The LociVision card states the hourly limit, as its build page does.
    expect(card('locivision').leaves).toContain('up to 10 photo readings per hour per IP address');
    expect(FACTS).toContain('rate-limited to 10 photo analyses per hour per IP');
    // The spatial reading leads in plain words, a short sentence that says what a visitor gets;
    // the specialist words come after (Jimmy: "应该tldr说人话先，再加上那些专业注脚").
    const [plain, ...rest] = card('fengshui-hci').what.split(/(?<=\.) /);
    expect(plain).toBe('Claude looks at a room photo and writes cards about parts of it.');
    expect(plain!.split(' ').length).toBeLessThanOrEqual(16);
    expect(plain).not.toMatch(/HCI|environmental|Wikisource|knowledge base|controlled/);
    expect(rest.join(' ')).toMatch(/environmental-psychology and HCI/);
    expect(rest.join(' ')).toContain('none tells fortunes');
    // facts.md: the reading's cards, each outlining the cells of the photo it is about, and no
    // predictions about luck, wealth, health or fate.
    expect(FACTS).toContain(
      "a\n    click on one of a reading's cards outlines the cells of the photo it is about",
    );
    expect(FACTS).toContain('no predictions about luck, wealth, health or fate');
  });

  it('tells a newcomer where to start, with the two demos that take least', () => {
    expect(TRY_START.label).toBe('New here?');
    expect(TRY_START.parts.map((part) => part.text).join('')).toBe(
      'Start with the sketch scenes: about a minute each, with nothing to wait for or send. Then try the CS-UDT flood digital twin in three steps (watch a storm, file a report, watch again), about three minutes.',
    );
    expect(TRY_START.parts.flatMap((part) => (part.href ? [part.href] : []))).toEqual([
      '/scenes/',
      '/demos/csudt/',
    ]);
    for (const part of TRY_START.parts)
      if (part.href) expect(isPage(part.href), part.href).toBe(true);
    // The same times as the cards give.
    const time = (id: string) => TRY_CARDS.find((card) => card.id === id)!.time;
    expect(time('scenes')).toBe('About 1 minute each');
    expect(time('cs-udt')).toMatch(/^About 3 minutes/);
    // CS-UDT's three steps, as its demo page gives them.
    const steps = read('src', 'pages', 'demos', 'csudt', 'index.astro');
    expect(steps).toContain('Try it in three steps');
    for (const step of [
      '<strong>Watch.</strong>',
      '<strong>Report.</strong>',
      '<strong>Watch again.</strong>',
    ])
      expect(steps, step).toContain(step);
  });

  it('takes each demo’s address from its build, and links pages that exist', () => {
    for (const card of TRY_CARDS) {
      if ('build' in card.tryIt) {
        const href = build(card.tryIt.build)?.live?.href;
        expect(href, card.id).toBeTruthy();
        // Two other sites run a demo: the LociVision Worker (D93) and, for Sweet Hop, GitHub Pages
        // under Jimmy's own account (D119, D122).
        if (/^https:/.test(href!))
          expect(href, card.id).toMatch(
            card.id === 'sweet-hop'
              ? /^https:\/\/jimmyraouf\.github\.io\/sweet-hop\/$/
              : /^https:\/\/locivision-demo\.raon-3fc\.workers\.dev\//,
          );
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
    // The notice comes back in a new tab or after "Not now" (observed Dec 11, 2026), so no card
    // calls it one-time.
    for (const card of TRY_CARDS) expect(card.leaves, card.id).not.toMatch(/one-time|once/);
    expect(FACTS).toContain("agreeing is kept for the tab's session only");
  });

  it('names the portals still being built in one line, with no card for them', () => {
    expect(TRY_LATER).toMatch(/^Still being built/);
    for (const name of ['Hands', 'Life & You']) expect(TRY_LATER).toContain(name);
    expect(TRY_LATER).not.toContain('Ask');
    for (const card of TRY_CARDS) expect(['hands', 'life']).not.toContain(card.id);
    for (const page of ['hands', 'life'])
      expect(read('src', 'pages', `${page}.astro`), page).toContain('ComingSoon');
  });

  it('shows Ask as the last card, after the demos (Jimmy, Dec 17, 2026; D113)', () => {
    expect(read('src', 'pages', 'ask.astro')).not.toContain('ComingSoon');
    const ask = TRY_CARDS.at(-1)!;
    expect(ask.id).toBe('ask');
    expect(ask.tryIt).toEqual({ href: '/ask/' });
    expect(ask.builtLabel).toBe('All the answers');
    expect(ask.leaves).toContain('is not sent or saved');
    expect(ask.data).toContain('no AI model answers');
    // Jimmy has not yet read the answers: no card calls them reviewed.
    for (const card of TRY_CARDS) expect(`${card.what} ${card.data}`).not.toMatch(/reviewed/i);
    // The page it is built from says the same.
    expect(read('src', 'data', 'ask.ts')).toContain('It is not sent anywhere or saved.');
  });
});

describe('the home page’s three layers (D109, brief 02)', () => {
  it('features LociVision with the spatial reading, CS-UDT and Sweet Hop, from the hub’s cards', () => {
    expect(FEATURED.map((card) => card.parts)).toEqual([
      ['locivision', 'fengshui-hci'],
      ['cs-udt'],
      ['sweet-hop'], // Dec 31, 2026 (D122)
    ]);
    const ids = TRY_CARDS.map((card) => card.id);
    for (const card of FEATURED) for (const part of card.parts) expect(ids).toContain(part);
  });

  it('shows all eleven scenes right after the intro strip (D111), and links /scenes/', () => {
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
