// The capability map (D122, /capabilities/): complete without scripts; choosing a kind of work, a
// question or a skill lights what it is connected to and filters the evidence; the choice stays in
// the address; the table opens row by row; and the page is usable by keyboard, at every width, in
// both themes, and after a translation in place. The data and the rules have unit tests of their
// own (tests/unit/capabilities.test.ts).
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PATH = '/capabilities/';
const DATA = JSON.parse(
  readFileSync(new URL('../../src/data/capabilityMatrix.json', import.meta.url), 'utf8'),
) as {
  teaser: { text: string; until: string };
  stats: Array<{ value: string; label: string; href: string }>;
  pillars: Array<{ id: string; shortTitle: string }>;
  themes: Array<{ id: string; title: string; question: string }>;
  skills: Array<{ id: string; label: string; pillarIds: string[] }>;
  evidence: Array<{
    id: string;
    title: string;
    pillarIds: string[];
    themeIds: string[];
    skills: Record<string, string>;
  }>;
};

/** Keep every test offline, and remember what the page asked for elsewhere. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

/** Opens the map and waits until its controls answer. */
async function open(page: Page, address = ''): Promise<{ external: string[]; problems: string[] }> {
  const external = await isolate(page);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto(PATH + address);
  await expect(page.locator('.cap')).toHaveAttribute('data-ready', 'true');
  return { external, problems };
}

const cards = (page: Page) => page.locator('.cap-card');
const names = (page: Page) => page.locator('.cap-card__name');
const status = (page: Page) => page.locator('.cap-bar [role="status"]');
const pillar = (page: Page, id: string) => page.locator(`[data-pillar="${id}"] button`);
const skill = (page: Page, id: string) => page.locator(`[data-skill="${id}"] button`);
const question = (page: Page, name: string) =>
  page.locator('.cap-questions').getByRole('button', { name });
const reset = (page: Page) => page.getByRole('button', { name: 'Show all 17' });
const titles = (test: (item: (typeof DATA.evidence)[number]) => boolean) =>
  DATA.evidence.filter(test).map((item) => item.title);

async function axe(page: Page): Promise<string[]> {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== 'running'),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((node) => node.target.join(' ')).join(' | ')}`,
  );
}

test.describe('the capability map at rest', () => {
  test('opens with what it is, five figures that link to their proof, and all 17 pieces', async ({
    page,
  }) => {
    const { external, problems } = await open(page);
    await expect(page.locator('h1')).toHaveText('What I can do, and how you can check it');
    await expect(page.locator('main .lede')).toHaveText(
      'I have a Ph.D. in Human-Centered Computing. I build things, from AI tools to robots, and I check whether they work. Pick a skill to see the projects and papers behind it.',
    );
    // The page belongs to the tab "About".
    await expect(page.locator('header a[href="/about/"]').first()).toHaveAttribute(
      'aria-current',
      /.+/,
    );
    const figures = page.getByRole('list', { name: 'In numbers' }).getByRole('link');
    await expect(figures).toHaveText(
      DATA.stats.map((stat) => new RegExp(`^\\s*${stat.value}\\s*${stat.label}\\s*$`)),
    );
    // The line on upcoming work, word for word, comes down by itself after its month.
    const today = new Date().toISOString().slice(0, 10);
    await expect(page.locator('.teaser')).toHaveCount(today <= DATA.teaser.until ? 1 : 0);
    if (today <= DATA.teaser.until)
      await expect(page.locator('.teaser')).toHaveText(`Next: ${DATA.teaser.text}`);
    await expect(page.locator('.cap h2')).toHaveText([
      'Five kinds of work',
      'Twenty skills',
      'Five questions',
      'Seventeen pieces of evidence',
    ]);
    await expect(names(page)).toHaveText(DATA.evidence.map((item) => item.title));
    await expect(status(page)).toHaveText('Showing all 17');
    await expect(reset(page)).toBeHidden();
    await expect(page.locator('.cap-table')).toBeHidden();
    // Nothing is rated: no meter, no progress bar, no slider, no percentage of a skill.
    await expect(
      page.locator('.cap :is(meter, progress, [role="meter"], [role="progressbar"])'),
    ).toHaveCount(0);
    await expect(page.locator('.cap-map')).not.toContainText('%');
    expect(external).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('each headline figure is shown by the page it opens', async ({ page }) => {
    await isolate(page);
    const main = page.locator('main');
    await page.goto('/publications/');
    await expect(main.locator('.pub')).toHaveCount(12);
    await page.goto('/research/experiments/');
    await expect(main).toContainText(
      'I ran six of them as first author and co-authored three more',
    );
    await page.goto('/builds/sweet-hop/');
    await expect(main).toContainText('12, from Mint Patisserie to Grand Royal Finale');
    await expect(main).toContainText('17 polymer-clay characters, pastries and props');
    await page.goto('/builds/which-baseline/');
    await expect(main).toContainText('402 of 402 district figures agree');
    await page.goto('/teaching/');
    await expect(main).toContainText(/eight courses/i);
    await expect(main).toContainText(/eleven semesters/i);
  });

  test('every link of the page on this site answers', async ({ page, request }) => {
    await open(page);
    const hrefs = await page
      .locator('main a[href^="/"]')
      .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')!))]);
    expect(hrefs.length).toBeGreaterThan(20);
    for (const href of hrefs) {
      // The fixture build has no real posts: a post's own folder stands for its page.
      const post = /^\/blog\/([a-z0-9-]+)\/$/.exec(href);
      if (post)
        expect(
          existsSync(new URL(`../../src/content/blog/${post[1]}/index.mdx`, import.meta.url)),
          href,
        ).toBe(true);
      else expect((await request.get(href)).status(), href).toBe(200);
    }
    // What leaves the site goes to his repositories, his demos and the papers' DOIs.
    const outside = await page
      .locator('main a[href^="http"]')
      .evaluateAll((links) => [
        ...new Set(links.map((link) => new URL((link as HTMLAnchorElement).href).host)),
      ]);
    expect(outside.sort()).toEqual([
      'doi.org',
      'github.com',
      'jimmyraouf.github.io',
      'locivision-demo.raon-3fc.workers.dev',
    ]);
  });

  test('reads complete without JavaScript: both views, and no control that does nothing', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(PATH);
    await expect(cards(page)).toHaveCount(17);
    await expect(page.locator('.cap-table__row')).toHaveCount(17);
    await expect(page.locator('.cap-table')).toBeVisible();
    for (const item of DATA.skills)
      await expect(page.locator(`[data-skill="${item.id}"]`)).toContainText(item.label);
    await expect(page.locator('.cap button:enabled:visible')).toHaveCount(0);
    await expect(page.locator('.cap-bar')).toBeHidden();
    // The facts behind a card open on their own.
    const first = cards(page).first();
    await first.locator('summary').click();
    await expect(first.locator('.cap-more')).toBeVisible();
    await context.close();
  });

  test('loads React on this page alone, within a budget of its own', async ({ page }) => {
    await open(page);
    const island = (await page
      .locator('astro-island')
      .evaluateAll((islands) =>
        islands.flatMap((el) => [
          el.getAttribute('component-url')!,
          el.getAttribute('renderer-url')!,
        ]),
      ))!;
    const seen = new Set<string>();
    const weigh = (path: string): number => {
      if (seen.has(path)) return 0;
      seen.add(path);
      const file = readFileSync(new URL(`../../dist${path}`, import.meta.url));
      let size = gzipSync(file).length;
      for (const [, name] of file.toString().matchAll(/from\s*["'`]\.\/([^"'`]+\.js)["'`]/g))
        size += weigh(`/_astro/${name}`);
      return size;
    };
    // React and the map itself: about 75 KB gzipped, over the 50 KB of a content page (D122).
    const total = island.reduce((sum, path) => sum + weigh(path), 0);
    expect(total).toBeGreaterThan(10_000);
    expect(total).toBeLessThan(85_000);
    for (const path of ['/', '/about/', '/builds/']) {
      await page.goto(path);
      await expect(page.locator('astro-island'), path).toHaveCount(0);
    }
  });
});

test.describe('choosing on the capability map', () => {
  test('a skill shows the evidence behind it, and in each card the sentence that says why', async ({
    page,
  }) => {
    const { problems } = await open(page);
    await skill(page, 'python').click();
    await expect(skill(page, 'python')).toHaveAttribute('aria-pressed', 'true');
    const expected = DATA.evidence.filter((item) => 'python' in item.skills);
    await expect(names(page)).toHaveText(expected.map((item) => item.title));
    await expect(page.locator('.cap-proof dd')).toHaveText(
      expected.map((item) => item.skills.python!),
    );
    await expect(status(page)).toHaveText(`Showing ${expected.length} of 17: Python`);
    await expect(page).toHaveURL(/\/capabilities\/\?skill=python$/);
    // Its kinds of work light up with it; the others step back.
    for (const item of DATA.pillars)
      await expect(page.locator(`[data-pillar="${item.id}"]`)).toHaveAttribute(
        'data-lit',
        DATA.skills.find((s) => s.id === 'python')!.pillarIds.includes(item.id) ? 'on' : 'off',
      );
    // A second skill adds its evidence; the same button takes it away again.
    await skill(page, 'unity-csharp').click();
    await expect(names(page)).toHaveText(
      titles((item) => 'python' in item.skills || 'unity-csharp' in item.skills),
    );
    await expect(status(page)).toHaveText('Showing 6 of 17: Python or Unity');
    await skill(page, 'unity-csharp').click();
    await expect(cards(page)).toHaveCount(expected.length);
    await reset(page).click();
    await expect(cards(page)).toHaveCount(17);
    await expect(page).toHaveURL(/\/capabilities\/$/);
    await expect(reset(page)).toBeHidden();
    expect(problems).toEqual([]);
  });

  test('every count on the page is the number of pieces it shows', async ({ page }) => {
    await open(page);
    const check = async (button: ReturnType<typeof skill>, expected: string[]) => {
      await button.click();
      await expect(names(page)).toHaveText(expected);
      const name = `${expected.length} ${expected.length === 1 ? 'piece' : 'pieces'} of evidence`;
      expect(await button.textContent()).toContain(name);
      await button.click();
      await expect(cards(page)).toHaveCount(17);
    };
    for (const item of DATA.pillars)
      await check(
        pillar(page, item.id),
        titles((piece) => piece.pillarIds.includes(item.id)),
      );
    for (const item of DATA.themes)
      await check(
        question(page, item.title),
        titles((piece) => piece.themeIds.includes(item.id)),
      );
    for (const item of DATA.skills)
      await check(
        skill(page, item.id),
        titles((piece) => item.id in piece.skills),
      );
  });

  test('a kind of work, a question and a skill narrow each other', async ({ page }) => {
    await open(page);
    await pillar(page, 'offline-edge-ai').click();
    await question(page, 'Is it private?').click();
    await expect(page.locator('.cap-questions__full')).toHaveText(
      DATA.themes.find((theme) => theme.id === 'privacy-by-design')!.question,
    );
    await expect(names(page)).toHaveText(
      titles(
        (item) =>
          item.pillarIds.includes('offline-edge-ai') && item.themeIds.includes('privacy-by-design'),
      ),
    );
    await expect(status(page)).toHaveText(
      'Showing 5 of 17: Offline and full-stack AI, asking “Is it private?”',
    );
    // One kind of work at a time: another takes its place.
    await pillar(page, 'hcai-eval').click();
    await expect(pillar(page, 'offline-edge-ai')).toHaveAttribute('aria-pressed', 'false');
    // Nothing in common is said in words, with the way back beside it.
    await reset(page).click();
    await pillar(page, '3d-compiled-ux').click();
    await skill(page, 'webgazer-gaze').click();
    await expect(cards(page)).toHaveCount(0);
    await expect(status(page)).toHaveText(
      'Nothing matches all of that at once: Eye tracking, within 3D graphics and simulation',
    );
    await reset(page).click();
    await expect(cards(page)).toHaveCount(17);
  });

  test('a shared address opens as it was sent, and ignores what it does not know', async ({
    page,
  }) => {
    await open(page, '?pillar=verification-engineering&skill=sql-sqlite,nope&view=table');
    await expect(pillar(page, 'verification-engineering')).toHaveAttribute('aria-pressed', 'true');
    await expect(skill(page, 'sql-sqlite')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Table', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('.cap-table__toggle')).toHaveText(
      titles(
        (item) =>
          'sql-sqlite' in item.skills && item.pillarIds.includes('verification-engineering'),
      ),
    );
    // After a visit to a page it links, Back returns to the same choice.
    await page.goto('/privacy/');
    await page.goBack();
    await expect(page.locator('.cap')).toHaveAttribute('data-ready', 'true');
    await expect(skill(page, 'sql-sqlite')).toHaveAttribute('aria-pressed', 'true');
    await open(page, '?pillar=constructor&question=%3Cb%3E&skill=toString&view=3d');
    await expect(status(page)).toHaveText('Showing all 17');
  });

  test('arrives from a shared address without showing everything first', async ({ page }) => {
    await isolate(page);
    await page.addInitScript(() => {
      const seen: number[] = [];
      (window as unknown as { seen: number[] }).seen = seen;
      const look = () => {
        const cards = [...document.querySelectorAll('.cap-card')].filter(
          (card) => getComputedStyle(card).visibility === 'visible',
        );
        if (document.body && seen.at(-1) !== cards.length) seen.push(cards.length);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.goto(`${PATH}?pillar=verification-engineering#evidence`);
    await expect(page.locator('.cap')).toHaveAttribute('data-ready', 'true');
    await expect(cards(page)).toHaveCount(8);
    await expect(page.locator('.cap-head h2')).toBeInViewport();
    expect(await page.evaluate(() => (window as unknown as { seen: number[] }).seen)).not.toContain(
      17,
    );
  });

  test('works from the keyboard, and the line at the foot never hides the focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page);
    await pillar(page, 'hcai-eval').focus();
    await page.keyboard.press('Enter');
    await expect(pillar(page, 'hcai-eval')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(pillar(page, 'hcai-eval')).toHaveAttribute('aria-pressed', 'false');
    await pillar(page, 'hcai-eval').focus();
    await page.keyboard.press('Enter');
    const bar = page.locator('.cap-bar');
    // Right after the chosen control comes the way to its evidence, seen once it has the focus.
    await page.keyboard.press('Tab');
    const jump = page.locator('[data-pillar="hcai-eval"] .cap-jump');
    await expect(jump).toBeFocused();
    expect((await jump.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    // Tab through every other control of the map: each is in the window, above the bar.
    for (let step = 0; step < 24; step++) {
      await page.keyboard.press('Tab');
      const [focus, foot, height] = await page.evaluate(() => {
        const box = document.activeElement!.getBoundingClientRect();
        const line = document.querySelector('.cap-bar')!.getBoundingClientRect();
        return [[box.top, box.bottom], line.top, window.innerHeight] as const;
      });
      expect(focus[0], `step ${step}`).toBeGreaterThanOrEqual(0);
      expect(focus[1], `step ${step}`).toBeLessThanOrEqual(Math.max(foot, height) + 1);
      if (foot < height) expect(focus[1], `step ${step}`).toBeLessThanOrEqual(foot + 1);
    }
    await expect(skill(page, 'cem-physics')).toBeFocused();
    await expect(bar).toBeVisible();
    // "Show all 17" goes away with the choice, and hands the focus back to what was chosen.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.cap-head')).not.toBeInViewport();
    await reset(page).focus();
    await page.keyboard.press('Enter');
    await expect(reset(page)).toBeHidden();
    await expect(pillar(page, 'hcai-eval')).toBeFocused();
    await expect(pillar(page, 'hcai-eval')).toBeInViewport();
    // At the evidence it stays there instead: the focus goes to the heading's row.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    const heading = page.locator('.cap-head h2');
    await expect(heading).toBeInViewport();
    await reset(page).focus();
    // Scrolled just past the heading, with the button still in the window: the window follows.
    await heading.evaluate((h2) => window.scrollBy(0, h2.getBoundingClientRect().bottom + 4));
    await expect(heading).not.toBeInViewport();
    await expect(reset(page)).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('#evidence')).toBeFocused();
    await expect(heading).toBeInViewport();
  });

  test('hides no focused control on a phone either, with three skills chosen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '?skill=python,ts-react-astro,sql-sqlite&question=privacy-by-design');
    await expect(status(page)).toHaveText(
      /^Showing \d+ of 17: any of 3 skills, asking “Is it private\?”$/,
    );
    await pillar(page, 'hcai-eval').focus();
    const hidden: string[] = [];
    for (let step = 0; step < 34; step++) {
      const name = await page.evaluate(() => {
        const box = document.activeElement!.getBoundingClientRect();
        const bar = document.querySelector('.cap-bar')!.getBoundingClientRect();
        const covered = bar.top < window.innerHeight && box.top >= bar.top && box.bottom > bar.top;
        return covered && !document.activeElement!.closest('.cap-bar')
          ? document.activeElement!.textContent
          : null;
      });
      if (name) hidden.push(name);
      await page.keyboard.press('Tab');
    }
    expect(hidden).toEqual([]);
  });

  test('keeps the strip at a phone’s foot to one line, with the choice in words under the heading', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '?pillar=hcai-eval&skill=r-stats,python&question=primary-evidence-grounding');
    const strip = (await page.locator('.cap-bar').boundingBox())!;
    expect(strip.height).toBeLessThan(64);
    expect(strip.y + strip.height).toBeLessThanOrEqual(845);
    await expect(page.locator('.cap-what')).toHaveText(
      'Experimental statistics or Python, within Human-centered AI and evaluation, asking “Can you check it?”',
    );
    // The way to the evidence goes away once it is there, and the way back stays.
    await page.locator('.cap-bar a').click();
    await expect(page.locator('.cap-bar a')).toBeHidden();
    await expect(reset(page)).toBeVisible();
  });

  test('picking a question moves nothing below it, at any width', async ({ page }) => {
    for (const width of [320, 390, 600, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      const top = () =>
        page.locator('.cap-head').evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
      const before = await top();
      for (const theme of DATA.themes) {
        await question(page, theme.title).click();
        expect(await top(), `${theme.title} at ${width}px`).toBe(before);
      }
    }
  });

  test('the answer to a choice is in the window, with the way to the evidence and back', async ({
    page,
  }) => {
    await open(page);
    await skill(page, 'r-stats').scrollIntoViewIfNeeded();
    await skill(page, 'r-stats').click();
    await expect(status(page)).toBeInViewport();
    await expect(cards(page).first()).not.toBeInViewport();
    await page.locator('.cap-bar a').click();
    await expect(page.locator('.cap-head h2')).toBeInViewport();
    await expect(cards(page).first()).toBeInViewport();
  });

  test('draws its threads beside the lists on a wide screen, and lights only what is connected', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page);
    const count = DATA.skills.reduce((sum, item) => sum + item.pillarIds.length, 0);
    await expect(page.locator('.cap-thread')).toHaveCount(count);
    await expect(page.locator('.cap-thread[data-on="true"]')).toHaveCount(0);
    // The pointer alone previews; leaving takes it back.
    await skill(page, 'android-webview-kotlin').hover();
    await expect(page.locator('.cap-thread[data-on="true"]')).toHaveCount(3);
    await expect(cards(page)).toHaveCount(17);
    await page.mouse.move(5, 5);
    await expect(page.locator('.cap-thread[data-on="true"]')).toHaveCount(0);
    await pillar(page, 'hardware-xr-robotics').click();
    // Once something is chosen, the pointer on its way to what it lit does not put that out.
    await skill(page, 'sql-sqlite').hover();
    await page.waitForTimeout(250);
    const lit = DATA.skills.filter((item) => item.pillarIds.includes('hardware-xr-robotics'));
    await expect(page.locator('.cap-thread[data-on="true"]')).toHaveCount(lit.length);
    await expect(page.locator('[data-skill][data-lit="on"]')).toHaveCount(lit.length);
    // Each thread ends at its row.
    const ends = await page.evaluate(() => {
      const frame = document.querySelector('.cap-map')!.getBoundingClientRect();
      const rows = [...document.querySelectorAll('[data-skill]')].map((row) => {
        const box = row.getBoundingClientRect();
        return box.top + box.height / 2 - frame.top;
      });
      return [...document.querySelectorAll<SVGPathElement>('.cap-thread')].map((path) => {
        const end = path.getPointAtLength(path.getTotalLength());
        return Math.min(...rows.map((y) => Math.abs(y - end.y)));
      });
    });
    expect(Math.max(...ends)).toBeLessThan(1);
    // A narrow screen stacks the lists and has no threads.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.cap-threads')).toHaveCount(0);
  });

  test('starts on a page whose kept words the translation has already marked', async ({ page }) => {
    // A visitor who picked a language earlier in the visit (D95): the script marks names and terms
    // in the HTML before React starts, and React must take the page over as it finds it.
    await page.addInitScript(() => sessionStorage.setItem('translate', 'zh-CN'));
    const { problems } = await open(page);
    expect(await page.locator('.cap [translate="no"]').count()).toBeGreaterThan(20);
    await skill(page, 'python').click();
    await expect(status(page)).toHaveText('Showing 5 of 17: Python');
    expect(problems.filter((text) => !/ERR_FAILED|Failed to load resource/.test(text))).toEqual([]);
  });

  test('keeps working after the page was translated in place', async ({ page }) => {
    const { problems } = await open(page);
    // What Google's widget does to a page (D95): every text node moves into a pair of <font>s.
    await page.evaluate(() => {
      const walker = document.createTreeWalker(
        document.querySelector('.cap')!,
        NodeFilter.SHOW_TEXT,
      );
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      for (const node of nodes) {
        if (!node.data.trim()) continue;
        const outer = document.createElement('font');
        const inner = document.createElement('font');
        node.replaceWith(outer);
        outer.append(inner);
        inner.append(document.createTextNode(`x ${node.data}`));
      }
    });
    await skill(page, 'python').click();
    await expect(status(page)).toHaveText('Showing 5 of 17: Python');
    await skill(page, 'python').click();
    await question(page, 'Can it run offline?').click();
    await expect(cards(page)).toHaveCount(2);
    await page.locator('.cap-views button').nth(1).click();
    await page.locator('.cap-table__toggle').first().click();
    await expect(page.locator('.cap-table__details')).toHaveCount(1);
    await page.locator('.cap-bar button').click();
    await expect(page.locator('.cap-table__row')).toHaveCount(17);
    expect(problems).toEqual([]);
  });
});

test.describe('the capability map in words', () => {
  test('says which skills belong to a kind of work, and the reverse, without the threads', async ({
    page,
  }) => {
    await open(page);
    const robots = page.locator('[data-pillar="hardware-xr-robotics"]');
    await expect(robots).toContainText(
      `Its skills: ${DATA.skills
        .filter((item) => item.pillarIds.includes('hardware-xr-robotics'))
        .map((item) => item.label)
        .join('; ')}.`,
    );
    await expect(skill(page, 'unity-csharp')).toHaveAccessibleDescription(
      'Part of: XR, sensing and robotics; 3D graphics and simulation.',
    );
    // The note under the questions is read out; a question's sentence is not read twice.
    const line = page.locator('.cap-questions__full');
    await expect(line).toHaveText(/^I keep coming back to these/);
    await expect(line).not.toHaveAttribute('aria-hidden');
    await question(page, 'Is it private?').click();
    await expect(line).toHaveAttribute('aria-hidden', 'true');
    // A question is described by its own sentence, whichever one is showing.
    for (const theme of DATA.themes)
      await expect(question(page, theme.title)).toHaveAccessibleDescription(theme.question);
    await expect(status(page)).toContainText('Runs through: Human-centered AI and evaluation;');
  });

  test('keeps a question’s sentence while the pointer goes to read it, until Escape', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page);
    const line = page.locator('.cap-questions__full');
    const sentence = DATA.themes[0]!.question;
    await question(page, DATA.themes[0]!.title).hover();
    await expect(line).toHaveText(sentence);
    await line.hover();
    await page.waitForTimeout(250);
    await expect(line).toHaveText(sentence);
    await page.keyboard.press('Escape');
    await expect(line).not.toHaveText(sentence);
  });

  test('marks what is connected with more than a color where there are no threads', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '?pillar=offline-edge-ai');
    const knot = (id: string) =>
      page
        .locator(`[data-skill="${id}"]`)
        .evaluate((row) => getComputedStyle(row, '::before').content);
    expect(await knot('fastapi-flask')).toBe('""');
    expect(await knot('unity-csharp')).toBe('none');
  });

  test('shows the focus on a chosen control in forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    for (const control of [skill(page, 'python'), question(page, 'Can you check it?')]) {
      await control.focus();
      await page.keyboard.press('Enter');
      const look = await control.evaluate((button) => {
        const style = getComputedStyle(button);
        return {
          outline: style.outlineStyle,
          width: style.outlineWidth,
          border: style.borderWidth,
        };
      });
      expect(look).toEqual({ outline: 'solid', width: '3px', border: '3px' });
      await control.evaluate((button: HTMLElement) => button.blur());
      expect(await control.evaluate((button) => getComputedStyle(button).outlineStyle)).toBe(
        'none',
      );
    }
  });
});

test.describe('the table of the capability map', () => {
  test('lists the 17 pieces in three groups against the five kinds of work', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Table', exact: true }).click();
    await expect(page).toHaveURL(/\?view=table$/);
    await expect(page.locator('.cap-cards')).toBeHidden();
    await expect(page.locator('.cap-table__group')).toHaveText([
      'Systems and tools',
      'Published research',
      'Hardware and teaching',
    ]);
    const rows = page.locator('.cap-table__row');
    await expect(rows).toHaveCount(17);
    for (const item of DATA.evidence) {
      const cells = rows
        .filter({ has: page.getByRole('button', { name: item.title, exact: true }) })
        .locator('.cap-table__cell');
      await expect(cells).toHaveText(
        DATA.pillars.map((column) => (item.pillarIds.includes(column.id) ? 'Yes' : 'No')),
      );
    }
  });

  test('gives the names their room on a tablet, and prints its marks', async ({ page }) => {
    for (const width of [768, 1024, 1112]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, '?view=table');
      const narrow = await page
        .locator('.cap-table__row th')
        .first()
        .evaluate((cell) => cell.getBoundingClientRect().width);
      expect(narrow, `${width}px`).toBeGreaterThan(250);
    }
    // No column of years here: the year stands before what the piece is.
    await expect(page.locator('.cap-table__row .cap-table__when').first()).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    expect(
      await page
        .locator('.cap-table__cell i')
        .first()
        .evaluate((mark) => getComputedStyle(mark).getPropertyValue('print-color-adjust')),
    ).toBe('exact');
  });

  test('a row opens for the rest, by a click on it or from its button', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, '?view=table');
    const row = page
      .locator('.cap-table__row')
      .filter({ hasText: 'Which baseline? A Florida reading audit' });
    const button = row.getByRole('button', { name: 'Which baseline? A Florida reading audit' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await row.locator('td.cap-table__key').click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const details = page.locator(`#${await button.getAttribute('aria-controls')}`);
    await expect(details.locator('.cap-table__kinds')).toHaveText('Verification and auditing');
    await expect(details).toContainText(
      'In 46 of 67 districts (grades 3 to 10 together), the change depends on the baseline',
    );
    await expect(details.locator('.cap-more__skills dt')).toHaveText([
      'Python',
      'SQL',
      'Automated testing',
    ]);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.cap-table__details')).toHaveCount(0);
    // The direct links say whose they are, and do not open the row.
    const code = row.getByRole('link', {
      name: 'Code (Which baseline? A Florida reading audit)',
    });
    await expect(code).toHaveAttribute('href', 'https://github.com/JimmyRaoUF/which-baseline');
  });
});

test.describe('the capability map for everyone', () => {
  for (const scheme of ['light', 'dark'] as const)
    test(`axe finds nothing in the ${scheme} theme: at rest, with a choice, in the table`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await open(page);
      expect(await axe(page), 'at rest').toEqual([]);
      await pillar(page, 'offline-edge-ai').click();
      await cards(page).first().locator('summary').click();
      expect(await axe(page), 'with a kind of work').toEqual([]);
      await skill(page, 'llm-apis-rag').click();
      await question(page, 'Can you check it?').click();
      expect(await axe(page), 'with three choices').toEqual([]);
      await reset(page).click();
      await page.getByRole('button', { name: 'Table', exact: true }).click();
      await page.locator('.cap-table__toggle').first().click();
      expect(await axe(page), 'in the table').toEqual([]);
    });

  test('never scrolls sideways, and every control is big enough to hit', async ({ page }) => {
    for (const width of [320, 390, 768, 1024, 1280, 1680]) {
      await page.setViewportSize({ width, height: 900 });
      for (const address of ['', '?skill=llm-apis-rag', '?view=table']) {
        await open(page, address);
        if (address === '?view=table') await page.locator('.cap-table__toggle').first().click();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${address} at ${width}px`,
        ).toBeLessThanOrEqual(width);
        const small = await page
          .locator('.cap button:visible, .cap a:not(.cap-jump):visible, .cap summary:visible')
          .evaluateAll((controls) =>
            controls
              .map((control) => {
                // A kind of work answers anywhere on its card.
                const box = (control.closest('.cap-pillar') ?? control).getBoundingClientRect();
                return { name: control.textContent, w: box.width, h: box.height };
              })
              .filter((box) => box.w < 24 || box.h < 24),
          );
        expect(small, `${address} at ${width}px`).toEqual([]);
      }
    }
  });
});

test.describe('the capability map with larger and looser text', () => {
  test('neither overlaps nor scrolls sideways', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const address of ['', '?view=table'])
      for (const css of [
        // WCAG 1.4.12 text spacing, then 1.4.4 text at twice its size.
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
        'html { font-size: 200% !important; }',
      ]) {
        await open(page, address);
        await page.addStyleTag({ content: css });
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${address} with ${css}`,
        ).toBeLessThanOrEqual(390);
        const overlaps = await page.locator('.figures a').evaluateAll(
          (links) =>
            links.filter((link) => {
              const [number, label] = [...link.children].map((el) => el.getBoundingClientRect());
              return number!.right > label!.left && number!.bottom > label!.top + 1;
            }).length,
        );
        expect(overlaps, css).toBe(0);
      }
  });
});

test.describe('the ways to the capability map', () => {
  test('from the home page’s buttons, from Builds, and from five cards on About', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    await expect(
      page.getByRole('list', { name: 'Quick links' }).getByRole('link', { name: 'Skills' }),
    ).toHaveAttribute('href', PATH);
    await page.goto('/builds/');
    await expect(
      page.locator('main').getByRole('link', { name: 'See what I can do' }),
    ).toHaveAttribute('href', PATH);
    await page.goto('/about/');
    const section = page.locator('section[aria-labelledby="about-capabilities"]');
    await expect(section.locator('h2')).toHaveText('What I can do');
    await expect(section.locator('li a')).toHaveText(DATA.pillars.map((item) => item.shortTitle));
    await expect(section.getByRole('link', { name: 'See all 20 skills' })).toHaveAttribute(
      'href',
      PATH,
    );
    await section.getByRole('link', { name: 'XR, sensing and robotics' }).click();
    await expect(page).toHaveURL(/\/capabilities\/\?pillar=hardware-xr-robotics#evidence$/);
    await expect(page.locator('.cap')).toHaveAttribute('data-ready', 'true');
    await expect(pillar(page, 'hardware-xr-robotics')).toHaveAttribute('aria-pressed', 'true');
    await expect(names(page)).toHaveText(
      titles((item) => item.pillarIds.includes('hardware-xr-robotics')),
    );
  });
});
