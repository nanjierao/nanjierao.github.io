// The build timeline on /builds/ (D112, brief 08) and its "Timeline | Table" toggle, against the
// production build: the toggle by keyboard, its state, the address, the page without scripts,
// every mark's link, the undated column, the phone's vertical timeline (newest first), axe in
// both themes at 390 and 1280 px with and without reduced motion, and no sideways scroll at
// 320 px with text at 200%. The years and lanes themselves are checked against facts.md by
// tests/unit/build-timeline.test.ts; here the page is held to what it draws.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

const UNDATED = ['cte-activity-recognition', 'gaze-log-platform'];

const views = (page: Page) => page.locator('[data-build-views]');
const panel = (page: Page, view: 'timeline' | 'table') =>
  page.locator(`[data-view-panel="${view}"]`);
const toggle = (page: Page, name: 'Timeline' | 'Table') =>
  page.getByRole('group', { name: 'Show the builds as' }).getByRole('button', { name });
const chart = (page: Page) => page.locator('[data-build-timeline] .btl__chart');
const list = (page: Page) => page.locator('[data-build-timeline] .btl__list');

/** Adds a style element (addStyleTag waits for a load event that needs scripts). */
async function addStyle(page: Page, css: string): Promise<void> {
  await page.evaluate((rules) => {
    const style = document.createElement('style');
    style.textContent = rules;
    document.head.append(style);
  }, css);
}

async function axe(page: Page): Promise<string[]> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);
}

/** Boxes of the visible elements a selector matches, skipping text kept for screen readers. */
function boxes(locator: Locator) {
  return locator.evaluateAll((els) =>
    els
      .filter((el) => !el.closest('.visually-hidden'))
      .map((el) => {
        const box = el.getBoundingClientRect();
        return {
          text: (el.textContent ?? '').trim() || el.className,
          left: box.left,
          right: box.right,
          top: box.top,
          bottom: box.bottom,
          width: box.width,
        };
      })
      .filter((box) => box.width > 0),
  );
}

test.describe('the Timeline | Table toggle (D112)', () => {
  test.skip(({ isMobile }) => isMobile, 'The toggle is the same on a phone; checked at 1280 px.');

  test('opens on the timeline; the keyboard switches to the table and back', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/builds/');
    const group = page.getByRole('group', { name: 'Show the builds as' });
    await expect(group.getByRole('button')).toHaveText(['Timeline', 'Table']);
    await expect(toggle(page, 'Timeline')).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle(page, 'Table')).toHaveAttribute('aria-pressed', 'false');
    await expect(panel(page, 'timeline')).toBeVisible();
    await expect(panel(page, 'table')).toBeHidden();
    await expect(chart(page)).toBeVisible();

    // Tab from the heading's neighbourhood: Timeline, then Table, in that order.
    await toggle(page, 'Timeline').focus();
    await page.keyboard.press('Tab');
    await expect(toggle(page, 'Table')).toBeFocused();
    expect(
      await toggle(page, 'Table').evaluate((el) => getComputedStyle(el).outlineStyle),
    ).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(toggle(page, 'Table')).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle(page, 'Timeline')).toHaveAttribute('aria-pressed', 'false');
    await expect(panel(page, 'table')).toBeVisible();
    await expect(panel(page, 'timeline')).toBeHidden();
    await expect(page).toHaveURL(/\/builds\/\?view=table$/);
    await expect(toggle(page, 'Table')).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(toggle(page, 'Timeline')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(toggle(page, 'Timeline')).toHaveAttribute('aria-pressed', 'true');
    await expect(panel(page, 'timeline')).toBeVisible();
    await expect(panel(page, 'table')).toBeHidden();
    await expect(page).toHaveURL(/\/builds\/$/);
  });

  test('marks the pressed view without color alone, on targets of 24 px and more', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/builds/');
    const state = (name: 'Timeline' | 'Table') =>
      toggle(page, name).evaluate((el) => {
        const bar = getComputedStyle(el, '::after');
        const box = el.getBoundingClientRect();
        return {
          weight: getComputedStyle(el).fontWeight,
          bar: bar.content !== 'none' && bar.height === '3px',
          width: box.width,
          height: box.height,
        };
      });
    const pressed = await state('Timeline');
    const plain = await state('Table');
    expect(pressed.bar).toBe(true);
    expect(plain.bar).toBe(false);
    expect(Number(pressed.weight)).toBeGreaterThan(Number(plain.weight));
    for (const box of [pressed, plain]) {
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(box.height).toBeGreaterThanOrEqual(24);
    }
  });

  test('?view=table opens the table, and the choice is kept in the address only', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/builds/?view=table');
    await expect(toggle(page, 'Table')).toHaveAttribute('aria-pressed', 'true');
    await expect(panel(page, 'table')).toBeVisible();
    await expect(panel(page, 'timeline')).toBeHidden();
    await page.goto('/builds/');
    await expect(panel(page, 'timeline')).toBeVisible();
    await expect(panel(page, 'table')).toBeHidden();
    expect(await page.evaluate(() => Object.keys(localStorage))).not.toContain('view');
  });
});

test.describe('the Table view at tablet and desktop widths (Dec 11, 2026)', () => {
  test.skip(({ isMobile }) => isMobile, 'The widths are set here; the phone runs 320 px below.');

  // At 768 to 900 px the name column had shrunk to 26 px, a few letters a line (an 8,904 px
  // table). The headers now lie flat only when the table's own frame has room for them, and the
  // name column keeps at least 7.5rem, so it reads as a column; where it cannot, the frame scrolls.
  for (const width of [320, 768, 820, 880, 1280, 1440])
    test(`keeps the build names readable at ${width} px, with no sideways page scroll`, async ({
      page,
    }) => {
      await isolate(page);
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/builds/?view=table');
      const sizes = await page.evaluate(() => {
        const frame = document.querySelector('.matrix-wrap')!;
        const names = [...document.querySelectorAll('.matrix__build')].map(
          (th) => th.getBoundingClientRect().width,
        );
        const lines = (el: Element) =>
          Math.round(
            el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
          );
        return {
          name: Math.min(...names),
          frameScrolls: frame.scrollWidth > frame.clientWidth,
          // The longest name, in lines of text.
          lines: Math.max(
            ...[...document.querySelectorAll('.matrix__build a')].map((link) => lines(link)),
          ),
          page: document.documentElement.scrollWidth,
        };
      });
      expect(sizes.name >= 119.5 || sizes.frameScrolls, JSON.stringify(sizes)).toBe(true);
      expect(sizes.lines, JSON.stringify(sizes)).toBeLessThanOrEqual(6);
      expect(sizes.page, JSON.stringify(sizes)).toBeLessThanOrEqual(width);
      // The frame takes focus, by name, so a keyboard can scroll it where it scrolls.
      const frame = page.getByRole('region', { name: 'Table: what each build involved' });
      await expect(frame).toHaveAttribute('tabindex', '0');
    });
});

test.describe('without JavaScript', () => {
  test.skip(({ isMobile }) => isMobile, 'Checked at both widths from the desktop project.');

  for (const width of [390, 1280]) {
    test(`shows both views at ${width} px, the table first, and no buttons`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        javaScriptEnabled: false,
        viewport: { width, height: 900 },
      });
      const page = await context.newPage();
      await isolate(page);
      await page.goto('/builds/');
      await expect(views(page)).not.toHaveAttribute('data-ready', '');
      await expect(panel(page, 'table')).toBeVisible();
      await expect(panel(page, 'timeline')).toBeVisible();
      await expect(page.locator('.build-views__toggle')).toBeHidden();
      const table = await panel(page, 'table').boundingBox();
      const timeline = await panel(page, 'timeline').boundingBox();
      expect(table!.y + table!.height).toBeLessThanOrEqual(timeline!.y);
      await expect(page.locator('.matrix tbody tr').first()).toBeVisible();
      await expect(width >= 1024 ? chart(page) : list(page)).toBeVisible();
      await context.close();
    });
  }
});

test.describe('the timeline', () => {
  test.skip(({ isMobile }) => isMobile, 'The phone has its own test below.');

  test('every mark links to a page that exists, and every build card is on it', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/builds/');
    const links = page.locator('[data-build-timeline] a');
    const hrefs = [
      ...new Set(await links.evaluateAll((els) => els.map((a) => a.getAttribute('href')!))),
    ];
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) {
      expect(href, href).toMatch(/^\/(builds|blog)\/[a-z0-9-]+\/$/);
      const response = await page.request.get(href);
      expect(response.status(), href).toBe(200);
    }
    // Every build with a page is on the timeline, by its name, in the chart and in the list.
    const cards = await page
      .locator('.build-card__title a')
      .evaluateAll((els) =>
        els.map((a) => ({ href: a.getAttribute('href')!, name: a.textContent!.trim() })),
      );
    expect(cards.length).toBeGreaterThan(10);
    for (const card of cards) {
      for (const part of ['.btl__chart', '.btl__list']) {
        const link = page.locator(`[data-build-timeline] ${part} a[href="${card.href}"]`).first();
        await expect(link, `${card.href} in ${part}`).toContainText(card.name);
      }
      expect(hrefs).toContain(card.href);
    }
    // The marks without a link are the builds without a page: no build card has them.
    const plain = await page
      .locator('[data-build-timeline] .btl__chart span.btl__hit')
      .evaluateAll((els) =>
        els.map((el) => el.closest('[data-entry]')!.getAttribute('data-entry')),
      );
    expect(plain.length).toBeGreaterThan(0);
    for (const id of plain) expect(cards.map((card) => card.href)).not.toContain(`/builds/${id}/`);
    expect(plain).toContain('tracker-toolbox');
  });

  test('has six lanes, each mark in its build’s lanes, as the list says', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/builds/');
    await expect(chart(page).locator('.btl__lane-name')).toHaveText([
      'AI and LLMs',
      'Sensing and tracking',
      '3D, XR and robots',
      'Hardware',
      'Web and dashboards',
      'User study',
    ]);
    const lanesByEntry = await chart(page)
      .locator('[data-lane]')
      .evaluateAll((lanes) => {
        const out: Record<string, string[]> = {};
        for (const lane of lanes) {
          const name = lane.querySelector('.btl__lane-name')!.textContent!.trim();
          for (const row of lane.querySelectorAll('[data-entry]'))
            (out[row.getAttribute('data-entry')!] ??= []).push(name);
        }
        return out;
      });
    const chipsByEntry = await list(page)
      .locator('[data-entry]')
      .evaluateAll((items) =>
        Object.fromEntries(
          items.map((item) => [
            item.getAttribute('data-entry')!,
            [...item.querySelectorAll('.btl__chip')].map((chip) => chip.textContent!.trim()),
          ]),
        ),
      );
    expect(lanesByEntry).toEqual(chipsByEntry);
    // The three eras, in the plan's words, over the axis.
    await expect(chart(page).locator('.btl__era-label')).toHaveText([
      'Hardware & robots, 2012–2016',
      'Sensing & study platforms, 2018–2022',
      'LLM & evaluation systems, 2026',
    ]);
  });

  test('keeps an Undated column for exactly the builds with no confirmed year', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/builds/');
    const header = chart(page).locator('.btl__year--undated');
    await expect(header).toHaveText('Undated');
    const undated = chart(page).locator('[data-side="undated"]');
    const ids = await undated.evaluateAll((rows) =>
      rows.map((row) => row.getAttribute('data-entry')!),
    );
    expect([...new Set(ids)].sort()).toEqual(UNDATED);
    const column = (await header.boundingBox())!;
    for (const row of await undated.all()) {
      const box = (await row.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(column.x - 1);
      // No year is written beside an undated build.
      expect(await row.locator('.btl__label').innerText()).not.toMatch(/\b(19|20)\d{2}\b/);
    }
    // Every dated mark ends left of the column.
    for (const row of await chart(page).locator('[data-side="left"], [data-side="right"]').all())
      expect((await row.boundingBox())!.x + (await row.boundingBox())!.width).toBeLessThanOrEqual(
        column.x + 1,
      );
    // In the list, the last group.
    await expect(list(page).locator('.btl__group').last().locator('h3')).toHaveText('Undated');
    await expect(list(page).locator('.btl__group').last().locator('[data-entry]')).toHaveCount(2);
  });

  for (const width of [1024, 1280]) {
    test(`draws its labels and marks without collisions at ${width} px`, async ({ page }) => {
      await isolate(page);
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/builds/');
      await page.evaluate(() => document.fonts.ready);
      await expect(chart(page)).toBeVisible();
      const items = await boxes(chart(page).locator('.btl__label, .btl__mark, .btl__era-label'));
      const overlaps: string[] = [];
      items.forEach((a, i) =>
        items.slice(i + 1).forEach((b) => {
          if (
            a.left < b.right - 0.5 &&
            b.left < a.right - 0.5 &&
            a.top < b.bottom - 0.5 &&
            b.top < a.bottom - 0.5
          )
            overlaps.push(`${a.text} × ${b.text}`);
        }),
      );
      expect(overlaps).toEqual([]);
      const frame = (await chart(page).boundingBox())!;
      for (const item of items) {
        expect(item.left, item.text).toBeGreaterThanOrEqual(frame.x - 0.5);
        expect(item.right, item.text).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });
  }

  test('keeps its marks in forced colors', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/builds/');
    const colors = await chart(page)
      .locator('.btl__mark--dot')
      .first()
      .evaluate((el) => ({
        mark: getComputedStyle(el, '::before').backgroundColor,
        text: getComputedStyle(document.body).color,
      }));
    expect(colors.mark).toBe(colors.text);
  });
});

test.describe('on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'The phone project (Pixel 7) at 390 px.');

  test('reads as a vertical timeline, 2026 → 2012, newest first, with each build’s areas', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/builds/');
    await expect(chart(page)).toBeHidden();
    await expect(list(page)).toBeVisible();
    await expect(list(page).locator('.btl__group-title')).toHaveText([
      /^LLM & evaluation systems\s*2026$/,
      /^Sensing & study platforms\s*2018–2022$/,
      /^Hardware & robots\s*2012–2016$/,
      'Undated',
    ]);
    const items = await list(page)
      .locator('[data-entry]')
      .evaluateAll((els) =>
        els.map((el) => ({
          id: el.getAttribute('data-entry')!,
          from: Number(el.getAttribute('data-from') ?? NaN),
          to: Number(el.getAttribute('data-to') ?? NaN),
          top: el.getBoundingClientRect().top,
          left: el.getBoundingClientRect().left,
          chips: el.querySelectorAll('.btl__chip').length,
        })),
      );
    expect(items[0]!.id).toBe('local-ai-video-pipeline');
    const dated = items.filter((item) => !Number.isNaN(item.to));
    const undated = items.filter((item) => Number.isNaN(item.to));
    expect(undated.map((item) => item.id).sort()).toEqual(UNDATED);
    expect(items.slice(-undated.length)).toEqual(undated);
    for (const [a, b] of dated.slice(1).map((item, i) => [dated[i]!, item] as const)) {
      expect(a.to, `${a.id} before ${b.id}`).toBeGreaterThanOrEqual(b.to);
      if (a.to === b.to) expect(a.from, `${a.id} before ${b.id}`).toBeGreaterThanOrEqual(b.from);
    }
    expect(dated.at(-1)!.id).toBe('baby-thermometer');
    // One column, top to bottom, each build with its areas written out.
    for (const [a, b] of items.slice(1).map((item, i) => [items[i]!, item] as const)) {
      expect(b.top).toBeGreaterThan(a.top);
      expect(Math.abs(b.left - a.left)).toBeLessThan(1);
    }
    for (const item of items) expect(item.chips, item.id).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });
});

test.describe('accessibility', () => {
  test.skip(({ isMobile }) => isMobile, 'Both widths from the desktop project.');

  for (const width of [390, 1280])
    for (const colorScheme of ['light', 'dark'] as const)
      for (const reducedMotion of ['no-preference', 'reduce'] as const)
        test(`no axe violations at ${width} px, ${colorScheme}, motion ${reducedMotion}`, async ({
          browser,
          baseURL,
        }) => {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            colorScheme,
            reducedMotion,
            storageState: {
              cookies: [],
              origins: [
                {
                  origin: new URL(baseURL!).origin,
                  localStorage: [{ name: 'ambience', value: 'plain' }],
                },
              ],
            },
          });
          const page = await context.newPage();
          await isolate(page);
          await page.goto('/builds/');
          expect(await axe(page), 'timeline').toEqual([]);
          await toggle(page, 'Table').click();
          await expect(panel(page, 'table')).toBeVisible();
          expect(await axe(page), 'table').toEqual([]);
          await context.close();
        });
});

/** Fits a 320 px window: nothing scrolls sideways, and the views' boxes stay inside it. */
async function fits320(browser: Browser, javaScriptEnabled: boolean, view: string, css: string) {
  const context = await browser.newContext({
    javaScriptEnabled,
    viewport: { width: 320, height: 900 },
  });
  const page = await context.newPage();
  await isolate(page);
  await page.goto(`/builds/${view === 'table' ? '?view=table' : ''}`);
  await addStyle(page, css);
  await page.evaluate(() => document.fonts.ready);
  const result = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside = [
      ...document.querySelectorAll(
        '[data-build-views] .build-views__head *, [data-build-timeline] *, [data-view-panel] figure',
      ),
    ]
      .filter((el) => !el.closest('.visually-hidden') && el.getBoundingClientRect().width > 0)
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.left < -0.5 || r.right > width + 0.5;
      })
      .map((el) => `${el.tagName}.${el.className}`);
    return { scroll: document.documentElement.scrollWidth <= width, outside };
  });
  await context.close();
  return result;
}

test.describe('320 px with text at 200%', () => {
  test.skip(({ isMobile }) => isMobile, 'Checked from the desktop project.');

  const TEXT = [
    ['default text', ''],
    ['text at 200%', 'html { font-size: 200% !important; }'],
  ] as const;
  for (const javaScriptEnabled of [true, false])
    test(`no sideways scroll, ${javaScriptEnabled ? 'with' : 'without'} JavaScript`, async ({
      browser,
    }) => {
      for (const [setting, css] of TEXT)
        for (const view of javaScriptEnabled ? ['timeline', 'table'] : ['both']) {
          expect(
            await fits320(browser, javaScriptEnabled, view, css),
            `${setting}, ${view}`,
          ).toEqual({ scroll: true, outside: [] });
        }
    });

  test('a desktop window with text at 200% gets the list, with no sideways scroll', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/builds/');
    await addStyle(page, 'html { font-size: 200% !important; }');
    await expect(chart(page)).toBeHidden();
    await expect(list(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      1280,
    );
  });
});
