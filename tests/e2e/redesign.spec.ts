// Redesign wave 1 (D109): the home page in three layers, the "Try it" hub, the key to the
// grounded/inferred marks with its source cards, and every old address still answering.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<void> {
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
}

async function axe(page: Page, within?: string): Promise<string[]> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  const builder = new AxeBuilder({ page }).withTags([
    'wcag2a',
    'wcag2aa',
    'wcag21a',
    'wcag21aa',
    'wcag22aa',
    'best-practice',
  ]);
  const results = await (within ? builder.include(within) : builder).analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`);
}

const KEY = 'Solid = shown in the source · Dotted = inferred · How to read this site';

test.describe('the home page in three layers (D109, brief 02)', () => {
  test('the first screen: name, role, core claim, actions with Try it, and three pieces of evidence', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    await expect(page.locator('.intro__claim')).toHaveText(
      'I study where an AI’s knowledge of a person should come from, and how anyone can check it.',
    );
    await expect(page.getByRole('list', { name: 'Quick links' }).getByRole('link')).toHaveText([
      /^CV/,
      'Publications',
      'Skills',
      'Try it',
      'Email',
    ]);
    await expect(
      page.getByRole('list', { name: 'Quick links' }).getByRole('link', { name: 'Try it' }),
    ).toHaveAttribute('href', '/try/');
    const evidence = page.getByRole('list', { name: 'Evidence' });
    await expect(evidence.locator('summary .mark')).toHaveText([
      '12 peer-reviewed papers',
      'Dissertation studies with 35 and 32 students',
      'Best Paper Mention, DTRUE 2026',
    ]);
    // The key sits right above them.
    await expect(page.locator('.intro .mark-legend')).toHaveText(KEY);
    // Every source a card names answers.
    const sources = await evidence
      .locator('.claim__card a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    expect(sources).toEqual([
      '/publications/',
      '/research/interest-identification/',
      '/cv/#cv-honors',
    ]);
    for (const href of sources) {
      const response = await page.goto(href);
      expect(response?.status(), href).toBe(200);
    }
    await expect(page.locator('#cv-honors')).toHaveCount(1);
  });

  test('the second layer: the research in brief and the featured builds, each with its demos', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    const featured = page.locator('section[aria-labelledby="featured-heading"]');
    await expect(featured.locator('h3')).toHaveText([
      'LociVision and the spatial reading',
      'CS-UDT flood digital twin',
      'Sweet Hop, a 3D clay bakery game',
    ]);
    // D122: version 3.0, played on its own page or read about on its build page.
    const sweet = featured.getByRole('article', { name: 'Sweet Hop, a 3D clay bakery game' });
    await expect(sweet.getByRole('link', { name: /^Try it/ })).toHaveAttribute(
      'href',
      'https://jimmyraouf.github.io/sweet-hop/',
    );
    await expect(sweet.getByRole('link', { name: /^How it was built/ })).toHaveAttribute(
      'href',
      '/builds/sweet-hop/',
    );
    await expect(
      featured.getByRole('link', { name: 'How it was built (Feng Shui × HCI: Spatial Reading)' }),
    ).toHaveAttribute('href', '/builds/fengshui-hci/');
    await expect(
      featured.getByRole('link', { name: 'Try it (CS-UDT flood digital twin)' }),
    ).toHaveAttribute('href', '/demos/csudt/');
    await expect(featured.getByRole('link', { name: /^All \d+ builds$/ })).toHaveAttribute(
      'href',
      '/builds/',
    );
    await expect(
      featured.getByRole('link', { name: 'a self-healing local AI video pipeline' }),
    ).toHaveAttribute('href', '/blog/2026-12-08-imac-blackout/');
    // GitHub shows three items at most on the home page.
    await expect(page.locator('[data-github-activity]')).toHaveAttribute('data-limit', '3');
  });

  test('is far shorter than before, ships no React, and fits a phone', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    // 8,358 px on the live site before D109 at this width, 3,885 after with the fixtures
    // (D109); with the scenes first again (D111), Jimmy accepted about 3,900 to 4,050.
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(4100);
    const scripts = await page
      .locator('script[src]')
      .evaluateAll((list) => list.map((s) => s.getAttribute('src')!));
    expect(scripts.filter((src) => /react|client\./i.test(src))).toEqual([]);
    await expect(page.locator('astro-island')).toHaveCount(0);
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
  });

  test('sends old links on to where their sections went', async ({ page }) => {
    await isolate(page);
    await page.goto('/#learners-and-teachers');
    await expect(page).toHaveURL(/\/research\/#learners-and-teachers$/);
    // D111: every scene is on the home page again, so its old links stay here and open it.
    for (const id of ['tracker', 'dorm', 'home', 'zoom']) {
      await page.goto(`/#sk-${id}`);
      await expect(page, id).toHaveURL(new RegExp(`/#sk-${id}$`));
      await expect(page.locator(`.sk__scene[data-scene="${id}"]`)).toHaveClass(/is-active/);
    }
    await page.goto('/#scenes');
    await expect(page).toHaveURL(/\/#scenes$/);
    await expect(page.locator('#scenes')).toBeInViewport();
  });
});

test.describe('the sketch scenes on the first screen (D111)', () => {
  test('come right after the intro strip, with all eleven to switch in place', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const intro = (await page.locator('.intro').boundingBox())!;
    // The compact strip: about 280 to 330 px at 1280.
    expect(intro.height).toBeGreaterThanOrEqual(260);
    expect(intro.height).toBeLessThanOrEqual(340);
    // In the first screen's lower half: the heading and the buttons for every scene.
    const heading = (await page.locator('#scenes-heading').boundingBox())!;
    expect(heading.y).toBeGreaterThan(400);
    expect(heading.y + heading.height).toBeLessThan(800);
    const tabs = page.locator('.sk__tabs button[data-scene-button]');
    await expect(tabs).toHaveCount(11);
    const lastTab = (await tabs.last().boundingBox())!;
    expect(lastTab.y + lastTab.height).toBeLessThan(800);
    await expect(page.locator('.sk__group-label')).toHaveText([
      'Learners',
      'Hands',
      'City',
      'Home',
      'Teachers',
    ]);
    // A scene switches in place: the page does not move.
    const before = await page.evaluate(() => window.scrollY);
    await page.locator('[data-scene-button="home"]').click();
    await expect(page.locator('.sk__scene[data-scene="home"]')).toHaveClass(/is-active/);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await expect(page.locator('.scenes__all a')).toHaveAttribute('href', '/scenes/');
  });

  test('peek in at the foot of a phone’s first screen', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const heading = (await page.locator('#scenes-heading').boundingBox())!;
    expect(heading.y).toBeLessThan(844);
  });
});

test.describe('the "Try it" hub (D109, brief 09)', () => {
  test('lists the demos in order, each with its time, data and what leaves the browser', async ({
    page,
  }) => {
    await isolate(page);
    // Two clicks from home at most: one is enough.
    await page.goto('/');
    await page
      .getByRole('list', { name: 'Quick links' })
      .getByRole('link', { name: 'Try it' })
      .click();
    await expect(page).toHaveURL(/\/try\/$/);
    await expect(page.locator('h1')).toHaveText('Try it');
    const cards = page.locator('.try-card');
    await expect(cards.locator('h2')).toHaveText([
      'LociVision',
      'Feng Shui × HCI: Spatial Reading',
      'CS-UDT flood digital twin',
      'Sweet Hop: a 3D clay bakery contraption game',
      'Eleven sketch scenes',
      'Ask about my work',
    ]);
    // Dec 11, 2026: the two demos on the Worker say what their first load costs, and the 3D game
    // does too (D122).
    const facts = ['Time', 'Data', 'Leaves your browser'];
    const withLoad = ['Time', 'First load', 'Data', 'Leaves your browser'];
    for (const [index, card] of (await cards.all()).entries()) {
      await expect(card.locator('dt')).toHaveText([0, 1, 3].includes(index) ? withLoad : facts);
      await expect(card.locator('dd').last()).toHaveText(/^Nothing/);
      await expect(card.getByRole('link', { name: /^Try it \(/ })).toHaveCount(1);
      await expect(
        card.getByRole('link', {
          name: index === 5 ? /^All the answers \(/ : /^How it was built \(/,
        }),
      ).toHaveCount(1);
    }
    await expect(cards.nth(0).locator('dd').nth(1)).toHaveText(
      'About 17 MB the first time (Python running in your browser): about 10 to 25 seconds on home broadband, about 9 seconds on later visits',
    );
    // A newcomer is told where to start: two links, to the demos that take least.
    const start = page.locator('.try-start');
    await expect(start).toHaveText(
      'New here? Start with the sketch scenes: about a minute each, with nothing to wait for or send. Then try the CS-UDT flood digital twin in three steps (watch a storm, file a report, watch again), about three minutes.',
    );
    await expect(start.getByRole('link', { name: 'sketch scenes' })).toHaveAttribute(
      'href',
      '/scenes/',
    );
    await expect(start.getByRole('link', { name: 'CS-UDT flood digital twin' })).toHaveAttribute(
      'href',
      '/demos/csudt/',
    );
    // No empty cards: the portals still being built are one line under the cards.
    await expect(page.locator('.try-later')).toHaveText(
      /^Still being built, so not here yet: Hands/,
    );
    // Ask is the last card (Jimmy, Dec 17, 2026), no longer a line under the cards.
    await expect(page.locator('.try-ask')).toHaveCount(0);
    await expect(
      cards.nth(5).getByRole('link', { name: 'Try it (Ask about my work)' }),
    ).toHaveAttribute('href', '/ask/');
    // Every link on this site answers; the Worker's demos and the game are on sites of their own.
    const hrefs = await page
      .locator('.try-card a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    // Each page once: a link to a part of a page (/scenes/#how-made) answers with that page.
    const pages = new Set(hrefs.filter((h) => h.startsWith('/')).map((h) => h.split('#')[0]!));
    for (const href of pages) {
      const response = await page.goto(href);
      expect(response?.status(), href).toBe(200);
    }
    expect(hrefs.filter((h) => !h.startsWith('/'))).toEqual([
      'https://locivision-demo.raon-3fc.workers.dev/demos/locivision/',
      'https://locivision-demo.raon-3fc.workers.dev/demos/fengshui/',
      'https://jimmyraouf.github.io/sweet-hop/',
    ]);
  });

  test('lines up the buttons of each row of cards at their foot (1280 px)', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/try/');
    const tops = await page
      .locator('.try-card .button--primary')
      .evaluateAll((buttons) => buttons.map((b) => Math.round(b.getBoundingClientRect().top)));
    // Rows of two (Dec 15, 2026): with Sweet Hop the six cards fill three rows (D122).
    expect(tops).toHaveLength(6);
    expect(new Set(tops.slice(0, 2)).size, `first row: ${tops.slice(0, 2)}`).toBe(1);
    expect(new Set(tops.slice(2, 4)).size, `second row: ${tops.slice(2, 4)}`).toBe(1);
    expect(tops[2]!, `second row: ${tops.slice(2, 4)}`).toBeGreaterThan(tops[0]!);
    expect(new Set(tops.slice(4)).size, `third row: ${tops.slice(4)}`).toBe(1);
    expect(tops[4]!, `third row: ${tops.slice(4)}`).toBeGreaterThan(tops[2]!);
    // The line on where a demo runs sits above its button, not under it.
    for (const card of await page.locator('.try-card:has(.try-card__where)').all())
      expect(
        await card.evaluate(
          (el) =>
            el.querySelector('.try-card__where')!.getBoundingClientRect().bottom <=
            el.querySelector('.try-card__actions')!.getBoundingClientRect().top,
        ),
      ).toBe(true);
  });

  test('ships no JavaScript of its own and fits a phone', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/try/');
    await expect(page.locator('astro-island')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
});

test.describe('the key to the marks and the source cards (D109, brief 05)', () => {
  test('sits on top of every page with marks, and nowhere else', async ({ page }) => {
    await isolate(page);
    for (const path of [
      '/research/',
      '/research/grounding/',
      '/research/interest-identification/',
    ]) {
      await page.goto(path);
      // D111: on a long page the key closes the page's head, under the title and its subtitle;
      // elsewhere it is first in the content. Either way, before the first section.
      const key = page.locator('main .mark-legend').first();
      await expect(key, path).toHaveText(KEY);
      expect(
        await page.evaluate(() => {
          const main = document.querySelector('main')!;
          const legend = main.querySelector('.mark-legend')!;
          const head = main.querySelector('.long__head');
          const firstSection = main.querySelector('h2');
          return {
            placed: head
              ? legend.parentElement === head && !legend.nextElementSibling
              : main.firstElementChild === legend,
            beforeSections:
              !firstSection ||
              Boolean(
                legend.compareDocumentPosition(firstSection) & Node.DOCUMENT_POSITION_FOLLOWING,
              ),
          };
        }),
        path,
      ).toEqual({ placed: true, beforeSections: true });
      // Line style and label as well as color.
      await expect(key.locator('.mark--grounded')).toHaveCSS('text-decoration-style', 'solid');
      await expect(key.locator('.mark--inferred')).toHaveCSS('text-decoration-style', 'dotted');
    }
    for (const path of ['/cv/', '/builds/', '/try/', '/scenes/']) {
      await page.goto(path);
      await expect(page.locator('main .mark-legend'), path).toHaveCount(0);
    }
  });

  test('links the explainer, with the Study 2 numbers and “Inferred does not mean false”', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/research/grounding/');
    await page.locator('main .mark-legend').first().getByRole('link').click();
    await expect(page).toHaveURL(/\/research\/#how-to-read$/);
    const section = page.locator('#how-to-read');
    await expect(section.locator('h2')).toHaveText('How to read this site');
    await expect(section).toContainText('nearly half of them (44.7%) were inferred');
    await expect(section).toContainText('1,130 units of information');
    await expect(section).toContainText('Inferred does not mean false.');
    await expect(section).toContainText('A made-up example');
    await expect(section.locator('details.claim--grounded summary')).toContainText(
      'Sam repairs bikes.',
    );
    await expect(section.locator('details.claim--inferred summary')).toContainText(
      'Sam wants to study engineering.',
    );
  });

  test('a source card opens with Enter and closes with Esc, giving the focus back', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    const first = page.locator('.evidence details').first();
    const summary = first.locator('summary');
    await expect(summary).toHaveAccessibleName('12 peer-reviewed papers (shown in the source)');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.claim__card')).toBeVisible();
    await expect(first.locator('.claim__kind')).toHaveText('Solid: shown in the source');
    // Esc from a link inside the card closes it too.
    await first.locator('.claim__card a').focus();
    await page.keyboard.press('Escape');
    await expect(first).not.toHaveAttribute('open', '');
    await expect(summary).toBeFocused();
    // The inferred example says so in words, with a dotted edge.
    await page.goto('/research/#how-to-read');
    const inferred = page.locator('#how-to-read details.claim--inferred');
    await inferred.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(inferred.locator('.claim__kind')).toHaveText('Dotted: inferred');
    await expect(inferred.locator('.claim__card')).toHaveCSS('border-left-style', 'dotted');
    await page.keyboard.press('Escape');
    await expect(inferred).not.toHaveAttribute('open', '');
  });

  test('reads and opens without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    const first = page.locator('.evidence details').first();
    await expect(first.locator('summary')).toBeVisible();
    await first.locator('summary').click();
    await expect(first.locator('.claim__card')).toBeVisible();
    await expect(first.locator('.claim__card')).toContainText('first-authored');
    await context.close();
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`the home page, /try/, /scenes/ and the explainer have no axe violations, cards open (${scheme})`, async ({
      page,
    }) => {
      await isolate(page);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      for (const path of ['/', '/try/', '/scenes/', '/research/#how-to-read']) {
        await page.goto(path);
        for (const card of await page.locator('details.claim').all())
          await card.evaluate((el) => ((el as HTMLDetailsElement).open = true));
        // On the research overview, the explainer: the rest of the page has its own checks.
        expect(
          await axe(page, path.includes('#') ? path.slice(path.indexOf('#')) : undefined),
          path,
        ).toEqual([]);
      }
    });
  }
});

test.describe('every old address still answers (D109)', () => {
  test('every build, demo and blog page in the sitemap, and the demos outside it', async ({
    request,
  }) => {
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    const paths = [...sitemap.matchAll(/<loc>https:\/\/nanjierao\.github\.io([^<]+)<\/loc>/g)]
      .map(([, path]) => path!)
      .filter((path) => /^\/(builds|demos|blog|research|scenes|try)\//.test(path));
    expect(paths.length).toBeGreaterThan(20);
    for (const path of [...paths, '/demos/csudt/', '/demos/locivision/', '/scenes/', '/try/']) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
    }
  });
});
