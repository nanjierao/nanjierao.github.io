// The backgrounds (D80): Plain, Sea life and Memory pieces, the control in the band under the
// header, the art in the free margins, and the finding card. The rest of the suite runs on
// Plain (playwright.config.ts); these tests set the background they need.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Kind = 'plain' | 'sea' | 'pieces';

const ORIGIN = 'http://localhost:4321';
const FRESH = { cookies: [], origins: [] };
const stored = (kind: Kind) => ({
  cookies: [],
  origins: [{ origin: ORIGIN, localStorage: [{ name: 'ambience', value: kind }] }],
});

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<void> {
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
}

/** Sets the stored background for every page this test opens. */
async function choose(page: Page, kind: Kind): Promise<void> {
  await page.addInitScript((value) => {
    try {
      localStorage.setItem('ambience', value);
    } catch {
      // Not reachable here.
    }
  }, kind);
}

/** The browser's default text size, as a visitor sets it in the browser's settings. */
async function defaultFontSize(page: Page, size: number): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', {
    fontSizes: { standard: size, fixed: Math.round(size * 0.8125) },
  });
}

/** Waits until the art has been drawn and has faded in. */
async function artShown(page: Page): Promise<void> {
  await page.waitForFunction(() => document.querySelector('.amb-art.is-in') !== null);
  await page.waitForTimeout(900);
}

const running = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((animation) => {
        const target = (animation.effect as KeyframeEffect | null)?.target;
        return animation.playState === 'running' && target?.closest('.amb-art');
      }).length,
  );

/** Text on the page that the art may never touch, and the art's boxes. */
async function overlaps(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    const text: Array<{ l: number; r: number; t: number; b: number; s: string }> = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const data = (node as Text).data.trim();
      const el = node.parentElement;
      if (!data || !el || el.closest('.amb-art, script, style, dialog')) continue;
      // Text clipped to nothing, such as the word cloud's blurbs for screen readers, is not seen.
      let clipped = false;
      for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) {
        const style = getComputedStyle(a);
        const box = a.getBoundingClientRect();
        if (
          style.getPropertyValue('clip').startsWith('rect(0') ||
          (box.width <= 1 && style.overflow === 'hidden')
        ) {
          clipped = true;
          break;
        }
      }
      if (clipped) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width < 0.5 || r.height < 0.5 || r.bottom + scrollY <= 0) continue;
        text.push({
          l: r.left,
          r: r.right,
          t: r.top + scrollY,
          b: r.bottom + scrollY,
          s: data.slice(0, 30),
        });
      }
    }
    // The margins are fixed to the window while the text scrolls past them: no text may share
    // their columns at any height. The band's motif scrolls with the page.
    for (const el of document.querySelectorAll('.amb-m *, .amb-motif, .amb-motif *')) {
      const r = el.getBoundingClientRect();
      if (r.width < 0.5 || r.height < 0.5) continue;
      const fixed = Boolean(el.closest('.amb-m'));
      for (const t of text) {
        const sideways = r.left < t.r && r.right > t.l;
        const level = fixed || (r.top + scrollY < t.b && r.bottom + scrollY > t.t);
        if (sideways && level)
          found.push(`"${t.s}" under ${el.tagName}.${el.getAttribute('class')}`);
      }
      if (found.length > 5) break;
    }
    return found;
  });
}

/** Points across every link and control, at several scroll positions: none may hit the art. */
async function blockedTargets(page: Page): Promise<string[]> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const view = page.viewportSize()!.height;
  const found: string[] = [];
  for (let y = 0; y < height; y += Math.round(view * 0.8)) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    found.push(
      ...(await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(
          'a[href], button, input, label, summary, [tabindex]',
        )) {
          if (el.closest('.amb-art')) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || r.bottom <= 0 || r.top >= innerHeight) continue;
          for (const fx of [0.05, 0.5, 0.95])
            for (const fy of [0.2, 0.5, 0.8]) {
              const x = r.left + r.width * fx;
              const y = r.top + r.height * fy;
              if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
              if (document.elementFromPoint(x, y)?.closest('.amb-art'))
                out.push(`${(el.textContent ?? el.tagName).trim().slice(0, 30)} @${Math.round(x)}`);
            }
        }
        return out;
      })),
    );
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  return found;
}

test.describe('the pick, before first paint (D80)', () => {
  test.use({ storageState: FRESH });

  test('a first visit draws one of the three, evenly, before the body exists', async ({ page }) => {
    await isolate(page);
    // The head script's draw is the page's first call to Math.random: fix it, once.
    for (const [value, kind] of [
      [0, 'plain'],
      [0.34, 'sea'],
      [0.67, 'pieces'],
      [0.999, 'pieces'],
    ] as const) {
      const context = await page.context().browser()!.newContext();
      const fresh = await context.newPage();
      await isolate(fresh);
      await fresh.addInitScript((draw) => {
        const real = Math.random;
        let first = true;
        Math.random = () => (first ? ((first = false), draw) : real());
        const seen: Array<{ value?: string; body: boolean }> = [];
        (window as unknown as { seen: typeof seen }).seen = seen;
        new MutationObserver((records) => {
          for (const record of records)
            if (record.attributeName === 'data-ambience')
              seen.push({
                value: document.documentElement.dataset.ambience,
                body: document.body !== null,
              });
        }).observe(document, { attributes: true, subtree: true });
      }, value);
      await fresh.goto('/privacy/');
      await fresh.waitForTimeout(500);
      const seen = await fresh.evaluate(
        () => (window as unknown as { seen: Array<{ value?: string; body: boolean }> }).seen,
      );
      // Set once, while the head was parsed, and never changed after.
      expect(seen, `draw ${value}`).toEqual([{ value: kind, body: false }]);
      expect(await fresh.evaluate(() => sessionStorage.getItem('ambience'))).toBe(kind);
      await context.close();
    }
  });

  test('keeps the draw for the visit, from page to page', async ({ page }) => {
    await isolate(page);
    await page.goto('/');
    const first = await page.locator('html').getAttribute('data-ambience');
    expect(['plain', 'sea', 'pieces']).toContain(first);
    for (const path of ['/publications/', '/research/', '/'])
      await page
        .goto(path)
        .then(() => expect(page.locator('html')).toHaveAttribute('data-ambience', first!));
  });

  test('moves nothing: the page sits where it does on Plain and without scripts', async ({
    browser,
  }) => {
    test.slow();
    const where: Record<string, number[]> = {};
    const cls: Record<string, number> = {};
    let gap = 0;
    // Each in a fresh window, as a first visit. The web fonts are held back, so their swap,
    // which shifts the page on every background alike, does not blur the comparison.
    for (const kind of ['plain', 'sea', 'pieces'] as const) {
      const context = await browser.newContext({
        storageState: stored(kind),
        viewport: { width: 1280, height: 720 },
      });
      const page = await context.newPage();
      await isolate(page);
      await page.route(/\.woff2?$/, (route) => route.abort());
      await page.addInitScript(() => {
        const w = window as unknown as { shifts: Array<{ value: number; nodes: string[] }> };
        w.shifts = [];
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as unknown as Array<{
            value: number;
            hadRecentInput: boolean;
            sources?: Array<{ node?: Node | null }>;
          }>)
            if (!entry.hadRecentInput)
              w.shifts.push({
                value: entry.value,
                nodes: (entry.sources ?? []).map((s) => {
                  const node = s.node instanceof Element ? s.node : s.node?.parentElement;
                  if (!node) return '';
                  // The theme toggle, revealed by its own script, moves the header's row on
                  // every background alike when that script runs after first paint.
                  const bar = node.closest('.site-header__bar') ? 'header row: ' : '';
                  return `${bar}${node.tagName}.${node.className}`;
                }),
              });
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto('/');
      if (kind !== 'plain') await artShown(page);
      await page.waitForTimeout(1500);
      where[kind] = await page.evaluate(() =>
        ['.site-header__bar', 'h1', '#main', '.site-footer'].map((s) =>
          Math.round(document.querySelector(s)!.getBoundingClientRect().bottom + scrollY),
        ),
      );
      const shifts = await page.evaluate(
        () => (window as unknown as { shifts: Array<{ value: number; nodes: string[] }> }).shifts,
      );
      // Shifts outside the header's row; nothing the backgrounds add ever shifts.
      const counted = shifts.filter((s) => !s.nodes.every((n) => n.startsWith('header row: ')));
      cls[kind] = counted.reduce((sum, s) => sum + s.value, 0);
      for (const shift of shifts)
        for (const node of shift.nodes) expect(node, kind).not.toMatch(/amb-/);
      expect(counted, kind).toEqual([]);
      gap = await page.evaluate(() =>
        Math.round(
          document.querySelector('h1')!.getBoundingClientRect().top -
            document.querySelector('.site-header__bar')!.getBoundingClientRect().bottom,
        ),
      );
      await context.close();
    }
    expect(where.sea).toEqual(where.plain);
    expect(where.pieces).toEqual(where.plain);
    expect(cls.sea!).toBeLessThanOrEqual(cls.plain! + 0.001);
    expect(cls.pieces!).toBeLessThanOrEqual(cls.plain! + 0.001);
    // Without scripts the band is gone and main keeps its top padding: the heading sits as far
    // under the header's rule. (Without scripts the header itself differs: no theme toggle.)
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 1280, height: 720 },
    });
    const off = await context.newPage();
    await isolate(off);
    await off.goto('/');
    const without = await off.evaluate(() =>
      Math.round(
        document.querySelector('h1')!.getBoundingClientRect().top -
          document.querySelector('.site-header__bar')!.getBoundingClientRect().bottom,
      ),
    );
    expect(without).toBe(gap);
    await context.close();
  });
});

test.describe('a stored choice (D80)', () => {
  test.use({ storageState: stored('pieces') });

  test('wins over the draw on every page, and a new choice is kept', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const path of ['/', '/publications/'])
      await page
        .goto(path)
        .then(() => expect(page.locator('html')).toHaveAttribute('data-ambience', 'pieces'));
    await artShown(page);
    await page.locator('[data-amb-choice="plain"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    await expect(page.locator('.amb-art')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('ambience'))).toBe('plain');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
  });
});

test.describe('Save-Data, forced colors, print and no JavaScript (D80)', () => {
  test.use({ storageState: stored('sea') });

  test('Save-Data gives Plain without the picker, and keeps "Show a finding"', async ({ page }) => {
    await isolate(page);
    const art: string[] = [];
    page.on('request', (request) => {
      if (/\/_astro\/art\.|findings\.json/.test(request.url())) art.push(request.url());
    });
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
    );
    await page.goto('/');
    await page.waitForTimeout(1000);
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    await expect(page.locator('[data-amb-pick]')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Show a finding' })).toBeVisible();
    await expect(page.locator('.amb-art')).toHaveCount(0);
    expect(art).toEqual([]);
  });

  test('forced colors give Plain without the picker; the card still opens', async ({ page }) => {
    await isolate(page);
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    await expect(page.locator('[data-amb-pick]')).toBeHidden();
    await expect(page.locator('.amb-art')).toHaveCount(0);
    const find = page.getByRole('button', { name: 'Show a finding' });
    await find.click();
    await expect(page.locator('dialog.amb-dlg')).toHaveAttribute('open', '');
    await expect(page.locator('.amb-card__text')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(find).toBeFocused();
  });

  test('print shows neither the band nor the art', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await artShown(page);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-amb-band]')).toBeHidden();
    await expect(page.locator('.amb-m')).toBeHidden();
  });

  test('without JavaScript nothing of it shows, and the page is Plain', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await isolate(page);
    for (const path of ['/', '/publications/']) {
      await page.goto(path);
      await expect(page.locator('[data-amb-band]')).toBeHidden();
      await expect(page.getByRole('button', { name: 'Show a finding' })).toBeHidden();
      await expect(page.locator('.amb-art')).toHaveCount(0);
      expect(await page.locator('html').getAttribute('data-ambience')).toBeNull();
    }
    await context.close();
  });
});

test.describe('the control (D80)', () => {
  test.use({ storageState: stored('sea') });

  test('a radio group with the current choice marked by a check, weight and border', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const group = page.getByRole('radiogroup', { name: 'Background' });
    await expect(group.getByRole('radio')).toHaveCount(3);
    await expect(group.getByRole('radio', { name: 'Sea life' })).toBeChecked();
    // "Show a finding" is not a fourth choice.
    await expect(group.getByRole('button')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Show a finding' })).toBeVisible();
    const looks = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[data-amb-choice]')].map((choice) => {
        const box = choice.querySelector<HTMLElement>('.amb-choice__box')!;
        const style = getComputedStyle(box);
        const r = choice.getBoundingClientRect();
        return {
          value: choice.dataset.ambChoice,
          weight: Number(style.fontWeight),
          border: style.borderTopColor,
          check: getComputedStyle(box, '::before').content,
          size: parseFloat(style.fontSize),
          target: [r.width, r.height],
        };
      }),
    );
    const text = await page.evaluate(() => getComputedStyle(document.body).color);
    for (const look of looks) {
      expect(look.size, look.value).toBeGreaterThanOrEqual(14);
      expect(look.target[0], look.value).toBeGreaterThanOrEqual(32);
      expect(look.target[1], look.value).toBeGreaterThanOrEqual(32);
      if (look.value === 'sea') {
        expect(look.weight).toBeGreaterThanOrEqual(600);
        expect(look.border).toBe(text);
        expect(look.check).not.toBe('none');
      } else {
        expect(look.weight, look.value).toBeLessThan(600);
        expect(look.border, look.value).not.toBe(text);
        expect(look.check, look.value).toBe('none');
      }
    }
  });

  test('works with the keyboard: arrows change the background, which is kept', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await artShown(page);
    await page.getByRole('button', { name: 'Show a finding' }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Sea life' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'pieces');
    await expect(page.locator('.amb-m .amb-pieces')).toHaveCount(2);
    expect(await page.evaluate(() => localStorage.getItem('ambience'))).toBe('pieces');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    await expect(page.locator('.amb-art')).toHaveCount(0);
    await expect(page.getByRole('radio', { name: 'Plain' })).toBeChecked();
  });

  test('sits behind a "Background" button on a narrow screen', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const toggle = page.locator('[data-amb-toggle]');
    await expect(toggle).toHaveAccessibleName('Background: Sea life');
    await expect(page.getByRole('radiogroup', { name: 'Background' })).toBeHidden();
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('radio', { name: 'Sea life' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'pieces');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAccessibleName('Background: Memory pieces');
    const box = await page.locator('[data-amb-band]').boundingBox();
    expect(box!.height).toBeLessThanOrEqual(32.5);
  });

  test('wraps at 320 px and with 200% text, with no sideways scroll', async ({ page }) => {
    await isolate(page);
    const fits = () =>
      page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const band = [...document.querySelectorAll('[data-amb-band] *')].filter(
          (el) => el.getBoundingClientRect().width > 0 && !el.closest('.amb-art'),
        );
        return {
          scroll: document.documentElement.scrollWidth <= width,
          inside: band.every((el) => {
            const r = el.getBoundingClientRect();
            return r.left >= -0.5 && r.right <= width + 0.5;
          }),
        };
      });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    expect(await fits()).toEqual({ scroll: true, inside: true });
    await page.locator('[data-amb-toggle]').click();
    expect(await fits()).toEqual({ scroll: true, inside: true });
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await defaultFontSize(page, 32);
      await page.goto('/publications/');
      expect(await fits(), `${width} px, 200% text`).toEqual({ scroll: true, inside: true });
      if (width === 390) {
        await page.locator('[data-amb-toggle]').click();
        expect(await fits(), 'menu open').toEqual({ scroll: true, inside: true });
      }
    }
  });
});

test.describe('the art stays in free space (D80)', () => {
  test.skip(({ isMobile }) => isMobile, 'Margins exist on wide screens; phones test the band.');

  const SETS = [
    { width: 1280, font: 16, columns: 2 },
    { width: 1440, font: 16, columns: 2 },
    { width: 1920, font: 16, columns: 2 },
    { width: 1920, font: 20, columns: 2 },
    { width: 1920, font: 24, columns: 2 },
    { width: 1440, font: 20, columns: 0 },
    { width: 1440, font: 32, columns: 0 },
  ];

  for (const kind of ['sea', 'pieces'] as const)
    test(`${kind}: never over or under text, never in the way of a click`, async ({ page }) => {
      test.slow();
      await isolate(page);
      await choose(page, kind);
      for (const set of SETS) {
        const label = `${set.width} px, ${set.font} px text`;
        await page.setViewportSize({ width: set.width, height: 900 });
        await defaultFontSize(page, set.font);
        for (const path of ['/', '/publications/', '/research/experiments/']) {
          await page.goto(path);
          // The art loads after first paint: wait until nothing more arrives.
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(400);
          await expect(page.locator('.amb-col'), `${label} ${path}`).toHaveCount(set.columns);
          expect(await overlaps(page), `${label} ${path}`).toEqual([]);
          if (path !== '/research/experiments/' && set.font !== 24)
            expect(await blockedTargets(page), `${label} ${path}`).toEqual([]);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
            ),
            `${label} ${path}`,
          ).toBe(true);
        }
      }
    });

  test('with WCAG text spacing too, and it redraws as the window and the text change', async ({
    page,
  }) => {
    await isolate(page);
    await choose(page, 'sea');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await artShown(page);
    await page.addStyleTag({
      content:
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
    });
    await page.waitForTimeout(500);
    expect(await overlaps(page)).toEqual([]);
    await expect(page.locator('.amb-col')).toHaveCount(2);
    // A narrower window: no margin is wide enough, so the band takes a small motif instead.
    await page.setViewportSize({ width: 1100, height: 900 });
    await expect(page.locator('.amb-col')).toHaveCount(0);
    await expect(page.locator('.amb-motif')).toHaveCount(1);
    expect(await overlaps(page)).toEqual([]);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.amb-col')).toHaveCount(2);
    // Larger text set by the page itself: the content widens, and the margins give up the art.
    await page.addStyleTag({ content: 'html { font-size: 150% !important; }' });
    await expect(page.locator('.amb-col')).toHaveCount(0);
    expect(await overlaps(page)).toEqual([]);
  });

  test('is decorative: hidden from assistive technology, with no tab stops', async ({ page }) => {
    await isolate(page);
    await choose(page, 'pieces');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await artShown(page);
    expect(await page.locator('.amb-m').getAttribute('aria-hidden')).toBe('true');
    expect(
      await page
        .locator('.amb-m')
        .evaluate(
          (layer) =>
            layer.querySelectorAll('a, button, input, [tabindex], [contenteditable]').length,
        ),
    ).toBe(0);
    // Only the carriers take the pointer.
    const pointer = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.amb-m *')]
        .filter((el) => getComputedStyle(el).pointerEvents !== 'none')
        .every((el) => el.closest('[data-work]')),
    );
    expect(pointer).toBe(true);
  });
});

test.describe('on a phone (D80)', () => {
  test.use({ storageState: stored('pieces') });

  test('a small motif in the band, beside its buttons, or nothing where it does not fit', async ({
    page,
  }) => {
    await isolate(page);
    for (const [width, motif] of [
      [390, 1],
      [320, 0],
    ] as const) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/');
      await page.waitForTimeout(1200);
      await expect(page.locator('.amb-motif'), `${width} px`).toHaveCount(motif);
      await expect(page.locator('.amb-m')).toHaveCount(0);
      expect(await overlaps(page), `${width} px`).toEqual([]);
      if (motif) {
        const [art, band, find] = await Promise.all(
          ['.amb-motif', '[data-amb-band]', '[data-amb-find]'].map(
            async (s) => (await page.locator(s).boundingBox())!,
          ),
        );
        expect(art!.y).toBeGreaterThanOrEqual(band!.y);
        expect(art!.y + art!.height).toBeLessThanOrEqual(band!.y + band!.height + 0.5);
        expect(art!.x + art!.width).toBeLessThan(find!.x);
        expect(
          await page.locator('.amb-motif').evaluate((el) => getComputedStyle(el).pointerEvents),
        ).toBe('none');
      }
    }
  });
});

test.describe('the finding card (D80)', () => {
  test.use({ storageState: stored('plain') });

  test('opens from "Show a finding", moves focus to the finding, and gives it back', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    const find = page.getByRole('button', { name: 'Show a finding' });
    await find.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('dialog.amb-dlg');
    await expect(dialog).toHaveAttribute('open', '');
    expect(await page.evaluate(() => document.querySelector('dialog:modal') !== null)).toBe(true);
    const text = page.locator('.amb-card__text');
    await expect(text).toBeFocused();
    await expect(dialog).toHaveAccessibleName(/^A finding \d+ of \d+$/);
    const first = await text.textContent();
    // The finding's paper, linked to its citation.
    const href = await page.locator('.amb-card__src a').getAttribute('href');
    expect(href).toMatch(/^\/publications\/#[a-z0-9-]+$|^\/research\/[a-z-]+\/$/);
    await page.getByRole('button', { name: 'Another finding' }).click();
    await expect(text).not.toHaveText(first!);
    await expect(text).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(find).toBeFocused();
    await find.click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(find).toBeFocused();
    // A citation link lands on its entry.
    if (href!.startsWith('/publications/#')) {
      await page.goto(href!);
      await expect(page.locator(href!.slice('/publications/'.length))).toBeVisible();
    }
  });

  test('a light veil, a large serif number, its threads as a timeline of HTML labels', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/publications/');
    await page.getByRole('button', { name: 'Show a finding' }).click();
    const veil = await page
      .locator('dialog.amb-dlg')
      .evaluate((d) => getComputedStyle(d, '::backdrop').backgroundColor);
    const alpha = Number(/[\d.]+(?=\)$)/.exec(veil.replace(/\s/g, ''))?.[0] ?? 1);
    expect(veil).not.toBe('rgba(0, 0, 0, 0)');
    expect(alpha).toBeGreaterThan(0.3);
    expect(alpha).toBeLessThan(1);
    // Look through the findings for one with a number.
    for (let i = 0; i < 20 && !(await page.locator('.amb-big').count()); i++)
      await page.getByRole('button', { name: 'Another finding' }).click();
    const big = await page.locator('.amb-big').evaluate((el) => ({
      font: getComputedStyle(el).fontFamily,
      size: getComputedStyle(el).fontSize,
    }));
    expect(big.font).toMatch(/Source Serif/);
    expect(parseFloat(big.size)).toBeGreaterThanOrEqual(32);
    // The timeline: one lane per thread, works as rows, labels of 12 px or more, no SVG text.
    const lanes = await page.locator('.amb-ths > li').count();
    expect(await page.locator('.amb-tl__lane-h').count()).toBe(lanes);
    expect(await page.locator('.amb-tl__work').count()).toBe(7);
    const sizes = await page
      .locator('.amb-tl__work, .amb-tl__lane-h, .amb-go__w')
      .evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).fontSize)));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
    expect(await page.locator('.amb-card text').count()).toBe(0);
    await expect(page.locator('.amb-dot.is-current')).toHaveCount(lanes);
    // A thread's other findings open from it.
    const go = page.locator('.amb-go').first();
    if (await go.count()) {
      const name = (await go.textContent())!;
      await go.click();
      await expect(page.locator('.amb-card__text')).toBeFocused();
      await expect(page.locator('.amb-go', { hasText: name })).toHaveCount(0);
    }
  });

  test('scrolls inside itself at 200% text, with its buttons reachable', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await defaultFontSize(page, 32);
    await page.goto('/publications/');
    await page.getByRole('button', { name: 'Show a finding' }).click();
    const card = page.locator('.amb-card');
    const box = await card.evaluate((el) => ({
      top: el.getBoundingClientRect().top,
      bottom: el.getBoundingClientRect().bottom,
      window: innerHeight,
      scroll: el.scrollHeight > el.clientHeight,
      wide: el.scrollWidth > el.clientWidth + 1,
    }));
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(box.window);
    expect(box.scroll).toBe(true);
    expect(box.wide).toBe(false);
    const last = page.locator('.amb-card button').last();
    await last.focus();
    await expect(last).toBeInViewport();
    // Close stays in view at the top of the card.
    await expect(page.getByRole('button', { name: 'Close' })).toBeInViewport();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('dialog.amb-dlg')).not.toHaveAttribute('open', '');
  });

  test('on a wide screen a carrier opens its work’s finding, joined to its threads', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Carriers live in the margins of wide screens.');
    await isolate(page);
    await choose(page, 'sea');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await artShown(page);
    const works = (await (await page.request.get('/ambience/findings.json')).json()) as {
      works: Array<{ href: string }>;
    };
    const carrier = page.locator('.amb-m [data-work]').nth(2);
    const work = Number(await carrier.getAttribute('data-work'));
    await carrier.click({ force: true });
    await expect(page.locator('.amb-card__text')).toBeFocused();
    await expect(page.locator('.amb-card__src a')).toHaveAttribute('href', works.works[work]!.href);
    await expect(page.locator('.amb-ov__ring')).toHaveCount(1);
    await expect(page.locator('.amb-ov__leader')).toHaveCount(1);
    expect(await page.locator('.amb-ov__carrier').count()).toBeGreaterThan(0);
    // The art holds still while the card is open.
    expect(await running(page)).toBe(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Show a finding' })).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await running(page)).toBeGreaterThan(0);
  });
});

test.describe('motion (D80)', () => {
  test.skip(({ isMobile }) => isMobile, 'Checked where the margins have art.');

  test('nothing moves under reduced motion', async ({ page }) => {
    await isolate(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const kind of ['sea', 'pieces'] as const) {
      await choose(page, kind);
      await page.goto('/');
      await page.waitForSelector('.amb-art.is-in');
      expect(await running(page), kind).toBe(0);
      const first = await page.locator('.amb-m').screenshot();
      await page.waitForTimeout(1500);
      expect((await page.locator('.amb-m').screenshot()).equals(first), kind).toBe(true);
    }
  });

  test('about 60 animations at most, transforms and opacity only, held when the tab hides', async ({
    page,
  }) => {
    await isolate(page);
    for (const width of [1280, 1920, 2560]) {
      for (const kind of ['sea', 'pieces'] as const) {
        await choose(page, kind);
        await page.setViewportSize({ width, height: 1080 });
        await page.goto('/');
        await artShown(page);
        const count = await running(page);
        expect(count, `${kind} at ${width}`).toBeGreaterThan(0);
        expect(count, `${kind} at ${width}`).toBeLessThanOrEqual(60);
        const properties = await page.evaluate(() => [
          ...new Set(
            document
              .getAnimations()
              .filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest('.amb-art'))
              .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes())
              .flatMap((frame) => Object.keys(frame))
              .filter((key) => !['offset', 'computedOffset', 'easing', 'composite'].includes(key)),
          ),
        ]);
        for (const property of properties)
          expect(['transform', 'opacity', 'translate', 'rotate', 'scale']).toContain(property);
      }
    }
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(await running(page)).toBe(0);
  });
});

test.describe('accessibility with the art (D80)', () => {
  for (const kind of ['sea', 'pieces'] as const)
    for (const scheme of ['light', 'dark'] as const)
      test(`${kind} has no axe violations (${scheme}), with the card closed and open`, async ({
        page,
      }) => {
        await isolate(page);
        await choose(page, kind);
        await page.emulateMedia({ colorScheme: scheme });
        for (const path of ['/', '/publications/']) {
          await page.goto(path);
          await page.waitForFunction(() => {
            const cloud = document.querySelector('[data-wordcloud]');
            const box = cloud?.querySelector<HTMLElement>('[data-cloud]');
            return !box || box.clientWidth < 600 || cloud!.classList.contains('is-cloud');
          });
          await page.waitForTimeout(1200);
          const axe = () =>
            new AxeBuilder({ page })
              .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
              .analyze()
              .then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`));
          expect(await axe(), `${path}`).toEqual([]);
          if (path === '/publications/') {
            await page.getByRole('button', { name: 'Show a finding' }).click();
            await expect(page.locator('.amb-card__text')).toBeFocused();
            expect(await axe(), `${path}, card open`).toEqual([]);
          }
        }
      });
});

test('with the art, the home page stays under 50 KB of JavaScript, with no framework', async ({
  page,
}) => {
  await isolate(page);
  await choose(page, 'pieces');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await artShown(page);
  await page.getByRole('button', { name: 'Show a finding' }).click();
  await expect(page.locator('.amb-card__text')).toBeFocused();
  const files = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((entry) => new URL(entry.name))
      .filter((url) => url.host === location.host && url.pathname.endsWith('.js'))
      .map((url) => url.pathname),
  );
  expect(files.some((file) => /\/_astro\/art\./.test(file))).toBe(true);
  expect(files.some((file) => /\/_astro\/card\./.test(file))).toBe(true);
  let total = 0;
  for (const file of new Set(files))
    total += gzipSync(readFileSync(new URL(`../../dist${file}`, import.meta.url))).length;
  for (const body of await page
    .locator('script:not([src]):not([type="application/ld+json"])')
    .allTextContents())
    total += gzipSync(body).length;
  expect(total).toBeLessThan(50_000);
  expect(files.join(' ')).not.toMatch(/client\.[\w-]+\.js/);
});
