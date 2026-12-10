// The backgrounds (D80, D84): Plain, Sea life and Memory pieces, the control in the band under
// the header, the art in the free margins, and the finding card. The rest of the suite runs on
// Plain (playwright.config.ts); these tests set the background they need.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Kind = 'plain' | 'sea' | 'pieces';

const FRESH = { cookies: [], origins: [] };
/** A stored choice for the preview server's own origin (the config's baseURL). */
const state = (baseURL: string | undefined, kind: Kind) => ({
  cookies: [],
  origins: [
    { origin: new URL(baseURL!).origin, localStorage: [{ name: 'ambience', value: kind }] },
  ],
});
/** The same, for test.use. */
const stored =
  (kind: Kind) =>
  async (
    { baseURL }: { baseURL: string | undefined },
    use: (value: ReturnType<typeof state>) => Promise<void>,
  ) =>
    use(state(baseURL, kind));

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

/** Opens the header's Settings (D110), where the Background choices are, if it is closed. */
async function openSettings(page: Page): Promise<void> {
  const settings = page.locator('[data-settings]');
  if (!(await settings.evaluate((el) => (el as HTMLDetailsElement).open)))
    await settings.locator('> summary').click();
}

/** Picks a background in Settings, as a visitor does. */
async function pick(page: Page, kind: Kind): Promise<void> {
  await openSettings(page);
  await page.locator(`[data-amb-choice="${kind}"]`).click();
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

/** Opens finding `index` in the open card, as a thread's button would, and waits two frames. */
const openFindingAt = (page: Page, index: number) =>
  page.evaluate(async (i) => {
    const go = document.createElement('button');
    go.dataset.go = String(i);
    document.querySelector('.amb-card')!.append(go);
    go.click();
    go.remove();
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, index);

interface Payload {
  works: Array<{ href: string }>;
  findings: Array<{
    w: number;
    t: number[];
    short: string;
    text: string;
    big?: string;
    lead?: boolean;
  }>;
}

const findings = (page: Page) =>
  page.evaluate(
    () => fetch('/ambience/findings.json').then((response) => response.json()) as Promise<Payload>,
  );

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
      let r = el.getBoundingClientRect();
      // A column cuts off what reaches out of it (overflow: hidden): that part is neither seen
      // nor hit, as while a column has taken a new size and its new painting is on its way.
      const col = el.parentElement?.closest('.amb-col');
      if (col) {
        const c = col.getBoundingClientRect();
        const left = Math.max(r.left, c.left);
        const top = Math.max(r.top, c.top);
        r = new DOMRect(
          left,
          top,
          Math.min(r.right, c.right) - left,
          Math.min(r.bottom, c.bottom) - top,
        );
      }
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
      // The draw lasts for the visit only (/privacy): it is never a stored choice.
      expect(await fresh.evaluate(() => localStorage.getItem('ambience')), `draw ${value}`).toBe(
        null,
      );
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

  test('a choice made after the draw wins on the next page, and only the choice is stored', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    // Sea life drawn: the head script's first call to Math.random.
    await page.addInitScript(() => {
      const real = Math.random;
      let first = true;
      Math.random = () => (first ? ((first = false), 0.4) : real());
    });
    await page.goto('/privacy/');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'sea');
    await pick(page, 'plain');
    await page.goto('/publications/');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    expect(
      await page.evaluate(() => [
        sessionStorage.getItem('ambience'),
        localStorage.getItem('ambience'),
      ]),
    ).toEqual(['sea', 'plain']);
  });

  test('moves nothing: the page sits where it does on Plain, 0.5rem lower than without scripts', async ({
    browser,
    baseURL,
  }) => {
    test.slow();
    const where: Record<string, number[]> = {};
    const cls: Record<string, number> = {};
    let gap = 0;
    // Each in a fresh window, as a first visit. The web fonts are held back, so their swap,
    // which shifts the page on every background alike, does not blur the comparison.
    for (const kind of ['plain', 'sea', 'pieces'] as const) {
      const context = await browser.newContext({
        storageState: state(baseURL, kind),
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
    // Without scripts the band is gone and main keeps its 2rem top padding. With them, the band
    // (2rem) and main's own 0.5rem under it put the heading 0.5rem lower, the same on every
    // background. (Without scripts the header itself differs: no theme toggle.)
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
    expect(gap).toBe(without + 8);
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
    await pick(page, 'plain');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    await expect(page.locator('.amb-art')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('ambience'))).toBe('plain');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
  });
});

test.describe('blocked storage (D80)', () => {
  test.use({ storageState: FRESH });

  test('gives Plain on every page, with no errors', async ({ page }) => {
    await isolate(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    // Requests to other hosts are cut off by isolate(): with no storage, the GitHub card asks
    // the API each time. Only this site's own requests count.
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource'))
        errors.push(message.text());
    });
    page.on('requestfailed', (request) => {
      if (new URL(request.url()).hostname === 'localhost') errors.push(request.url());
    });
    await page.addInitScript(() => {
      for (const name of ['localStorage', 'sessionStorage'])
        Object.defineProperty(window, name, {
          configurable: true,
          get() {
            throw new DOMException('blocked', 'SecurityError');
          },
        });
    });
    for (const path of ['/', '/publications/']) {
      await page.goto(path);
      await expect(page.locator('html'), path).toHaveAttribute('data-ambience', 'plain');
      await page.waitForTimeout(500);
      await expect(page.locator('.amb-art'), path).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('Save-Data, forced colors, print and no JavaScript (D80)', () => {
  test.use({ storageState: stored('sea') });

  test('Save-Data gives Plain without the picker, and keeps "Show a finding"', async ({ page }) => {
    await isolate(page);
    const art: string[] = [];
    page.on('request', (request) => {
      if (/\/_astro\/(art|sea|pieces)[.-]|findings\.json/.test(request.url()))
        art.push(request.url());
    });
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
    );
    await page.goto('/');
    await page.waitForTimeout(1000);
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    await openSettings(page);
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
    await openSettings(page);
    await expect(page.locator('[data-amb-pick]')).toBeHidden();
    await expect(page.locator('.amb-art')).toHaveCount(0);
    const find = page.getByRole('button', { name: 'Show a finding' });
    await find.click();
    await expect(page.locator('dialog.amb-dlg')).toHaveAttribute('open', '');
    await expect(page.locator('.amb-card__text')).toBeFocused();
    // The second thread's key and lane stay dashed: only line style and label tell the threads
    // apart once colors are forced.
    const two = (await findings(page)).findings.findIndex(
      (f) => f.short === 'Interests confirmed, by source',
    );
    await openFindingAt(page, two);
    const lines = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>('.amb-k1 .amb-key'),
        ...document.querySelectorAll<HTMLElement>('.amb-tl__cell.amb-k1.is-first'),
      ].map((el) => {
        const style = getComputedStyle(el, el.matches('.amb-key') ? null : '::before');
        const side = el.matches('.amb-key') ? 'Top' : 'Left';
        return [style[`border${side}Style`], style.backgroundColor];
      }),
    );
    expect(lines.length).toBeGreaterThanOrEqual(3);
    for (const line of lines) expect(line).toEqual(['dashed', 'rgba(0, 0, 0, 0)']);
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
    // D110: the choices are in the header's Settings.
    await openSettings(page);
    const group = page.locator('[data-settings]').getByRole('radiogroup', { name: 'Background' });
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
    // D110: Settings opens with Enter; the checked choice is a few Tabs in.
    await page.locator('[data-settings] > summary').focus();
    await page.keyboard.press('Enter');
    const sea = page.getByRole('radio', { name: 'Sea life' });
    for (let i = 0; i < 8 && !(await sea.evaluate((el) => el === document.activeElement)); i++)
      await page.keyboard.press('Tab');
    await expect(sea).toBeFocused();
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

  test('after Back, the checked choice is the page’s background, and another choice still works', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/publications/');
    await openSettings(page);
    await expect(page.getByRole('radio', { name: 'Sea life' })).toBeChecked();
    await page.goto('/cv/');
    await pick(page, 'plain');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    // The page is loaded again from history, and the browser puts back the radio checked then.
    await page.goBack();
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'plain');
    await openSettings(page);
    await expect(page.getByRole('radio', { name: 'Plain' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Sea life' })).not.toBeChecked();
    await pick(page, 'sea');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'sea');
    await expect(page.locator('.amb-m .amb-col')).toHaveCount(2);
  });

  test('its script runs after the page’s own: the last one, after the footer', async ({ page }) => {
    await isolate(page);
    await page.goto('/');
    const order = await page.evaluate(() => {
      const scripts = [...document.querySelectorAll<HTMLScriptElement>('script[type="module"]')];
      const last = scripts.at(-1)!;
      return {
        inBand: document.querySelectorAll('[data-amb-band] script').length,
        afterFooter: Boolean(
          document.querySelector('footer')!.compareDocumentPosition(last) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
        src: last.src,
        inMain: document.querySelectorAll('#main script[type="module"][src]').length,
      };
    });
    expect(order.inMain).toBeGreaterThan(0);
    expect(order.inBand).toBe(0);
    expect(order.afterFooter).toBe(true);
    // That last script is the band's control.
    expect(await (await page.request.get(order.src)).text()).toContain('data-amb-band');
  });

  test('is in the header’s Settings, which opens with Enter and closes with Escape (D110)', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const toggle = page.locator('[data-settings] > summary');
    await expect(toggle).toHaveAccessibleName('Settings');
    await expect(page.getByRole('radiogroup', { name: 'Background' })).toBeHidden();
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-settings]')).toHaveAttribute('open', '');
    await expect(page.getByRole('radiogroup', { name: 'Background' })).toBeVisible();
    await page.getByRole('radio', { name: 'Sea life' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('html')).toHaveAttribute('data-ambience', 'pieces');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-settings]')).not.toHaveAttribute('open', '');
    await expect(toggle).toBeFocused();
    const box = await page.locator('[data-amb-band]').boundingBox();
    expect(box!.height).toBeLessThanOrEqual(32.5);
  });

  test('wraps at 320 px and with 200% text, with no sideways scroll', async ({ page }) => {
    await isolate(page);
    const fits = () =>
      page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const band = [
          ...document.querySelectorAll(
            '[data-amb-band] *, [data-settings][open] .settings__panel *',
          ),
        ].filter((el) => el.getBoundingClientRect().width > 0 && !el.closest('.amb-art'));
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
    await openSettings(page);
    expect(await fits()).toEqual({ scroll: true, inside: true });
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await defaultFontSize(page, 32);
      await page.goto('/publications/');
      expect(await fits(), `${width} px, 200% text`).toEqual({ scroll: true, inside: true });
      await openSettings(page);
      expect(await fits(), `${width} px, 200% text, Settings open`).toEqual({
        scroll: true,
        inside: true,
      });
    }
  });
});

test.describe('the art stays in free space (D80)', () => {
  test.skip(({ isMobile }) => isMobile, 'Margins exist on wide screens; phones test the band.');

  const SETS = [
    { width: 1280, font: 16, columns: 2 },
    { width: 1440, font: 16, columns: 2 },
    { width: 1920, font: 16, columns: 2 },
    { width: 2560, font: 16, columns: 2 },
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
          // Each column keeps 0.5rem from the window's edge.
          const inset = await page.evaluate(() => {
            const half = parseFloat(getComputedStyle(document.documentElement).fontSize) / 2;
            const width = document.documentElement.clientWidth;
            return [...document.querySelectorAll('.amb-col')].map((col) => {
              const r = col.getBoundingClientRect();
              return Math.round(Math.min(r.left, width - r.right) - half);
            });
          });
          for (const room of inset) expect(room, `${label} ${path}`).toBeGreaterThanOrEqual(0);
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
    // 3rem free beside the buttons holds a motif: 52 px at 360 px, 67 at 375, 82 at 390; a
    // 344 px phone has 36 px and a 320 px phone 12, and show the buttons alone.
    for (const [width, motif] of [
      [390, 1],
      [375, 1],
      [360, 1],
      [344, 0],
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

  test('the motif loads neither the card nor the findings: nothing in it opens one', async ({
    page,
  }) => {
    await isolate(page);
    const fetched: string[] = [];
    page.on('request', (request) => {
      if (/\/_astro\/card\.|findings\.json/.test(request.url())) fetched.push(request.url());
    });
    await page.setViewportSize({ width: 390, height: 844 });
    for (const kind of ['sea', 'pieces'] as const) {
      await choose(page, kind);
      for (const path of ['/', '/publications/']) {
        await page.goto(path);
        await artShown(page);
        await expect(page.locator('.amb-motif'), `${kind} ${path}`).toHaveCount(1);
      }
    }
    expect(fetched).toEqual([]);
    // "Show a finding" still loads both, on request.
    await page.getByRole('button', { name: 'Show a finding' }).click();
    await expect(page.locator('.amb-card__text')).toBeFocused();
    expect(fetched.some((url) => /findings\.json/.test(url))).toBe(true);
  });

  test('a change of window height alone keeps the motif: the same node, at full opacity', async ({
    page,
  }) => {
    await isolate(page);
    for (const kind of ['sea', 'pieces'] as const) {
      await choose(page, kind);
      await page.setViewportSize({ width: 390, height: 780 });
      await page.goto('/publications/');
      await artShown(page);
      await page.evaluate(() => {
        (window as unknown as { motif: Element | null }).motif =
          document.querySelector('.amb-motif');
      });
      // A phone's toolbar hiding and coming back.
      for (const height of [844, 780]) {
        await page.setViewportSize({ width: 390, height });
        await page.waitForTimeout(120);
        const now = await page.evaluate(() => {
          const motif = document.querySelector('.amb-motif');
          return {
            same: motif === (window as unknown as { motif: Element | null }).motif,
            opacity: motif ? getComputedStyle(motif).opacity : null,
          };
        });
        expect(now, `${kind} at ${height}`).toEqual({ same: true, opacity: '1' });
      }
    }
  });

  test('the motif holds still under reduced motion, and once the band is out of view', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const moving = () =>
      page.evaluate(
        () =>
          document.getAnimations().filter((animation) => {
            const target = (animation.effect as KeyframeEffect | null)?.target;
            return animation.playState === 'running' && target?.closest('.amb-motif');
          }).length,
      );
    await page.goto('/');
    await artShown(page);
    expect(await moving()).toBeGreaterThan(0);
    // Scrolled away: the band leaves the window and its motif stops.
    await page.evaluate(() => window.scrollTo(0, 3000));
    await page.waitForTimeout(800);
    expect(await moving()).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(800);
    expect(await moving()).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await artShown(page);
    await expect(page.locator('.amb-motif')).toHaveCount(1);
    expect(await moving()).toBe(0);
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
    // No counter: "Another finding" picks at random, not in a sequence.
    await expect(dialog).toHaveAccessibleName('A finding');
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
    // Look through the findings for one with a number and a timeline.
    const both = async () =>
      (await page.locator('.amb-big').count()) > 0 && (await page.locator('.amb-tl').count()) > 0;
    for (let i = 0; i < 60 && !(await both()); i++)
      await page.getByRole('button', { name: 'Another finding' }).click();
    expect(await both()).toBe(true);
    const big = await page.locator('.amb-big').evaluate((el) => ({
      font: getComputedStyle(el).fontFamily,
      size: getComputedStyle(el).fontSize,
    }));
    expect(big.font).toMatch(/Source Serif/);
    expect(parseFloat(big.size)).toBeGreaterThanOrEqual(32);
    // The timeline: one lane per thread, headed by the thread's name, works as rows, labels of
    // 12 px or more, no SVG text.
    const lanes = await page.locator('.amb-ths > li').count();
    expect(await page.locator('.amb-tl__lane-h').count()).toBe(lanes);
    expect(await page.locator('.amb-tl__name').allTextContents()).toEqual(
      await page.locator('.amb-th__name a').allTextContents(),
    );
    expect(await page.locator('.amb-tl__work').count()).toBe(7);
    const sizes = await page
      .locator('.amb-tl__work, .amb-tl__lane-h, .amb-tl__name, .amb-go__w')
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

  test('a finding whose threads stay inside its paper links that paper’s page, not a timeline', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/publications/');
    await page.getByRole('button', { name: 'Show a finding' }).click();
    const seen: string[] = [];
    for (let i = 0; i < 80 && !(await page.locator('.amb-tl-none').count()); i++) {
      seen.push((await page.locator('.amb-card').textContent())!);
      await page.getByRole('button', { name: 'Another finding' }).click();
    }
    const none = page.locator('.amb-tl-none');
    await expect(none).toHaveCount(1);
    await expect(page.locator('.amb-tl')).toHaveCount(0);
    await expect(page.locator('.amb-card__h3')).toHaveText(/^Its (?:two )?threads?$/i);
    await expect(none).toHaveText(
      /^No finding from another paper is on th(?:is thread|ese threads)\. The research page “[^“”]+” has more on this work\.$/,
    );
    expect(await none.locator('a').getAttribute('href')).toMatch(/^\/research\/[a-z-]+\/$/);
    // No card promises more to come, or connects dots it does not have.
    seen.push((await page.locator('.amb-card').textContent())!);
    for (const text of seen) expect(text).not.toMatch(/\byet\b|\d+ of 17/);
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

  test('with larger text on a phone the timeline gives way to its list: no word split, no overlap', async ({
    page,
  }) => {
    test.slow();
    await isolate(page);
    for (const width of [320, 360, 390, 412])
      for (const font of [16, 20, 24, 32]) {
        const label = `${width} px, ${font} px text`;
        await page.setViewportSize({ width, height: 800 });
        await defaultFontSize(page, font);
        // /about/ fits a 320 px window at 200% text before the card opens (/publications/ does
        // not: its timeline of papers widens the page).
        await page.goto('/about/');
        await page.getByRole('button', { name: 'Show a finding' }).click();
        await expect(page.locator('.amb-card__text')).toBeFocused();
        const { findings: all } = await findings(page);
        let shown = 0;
        for (const index of all.keys()) {
          await openFindingAt(page, index);
          const seen = await page.evaluate(() => {
            const problems: string[] = [];
            const card = document.querySelector<HTMLElement>('.amb-card')!;
            if (card.scrollWidth > card.clientWidth + 1)
              problems.push(`the card scrolls sideways by ${card.scrollWidth - card.clientWidth}`);
            const timeline = document.querySelector<HTMLElement>('.amb-tl');
            if (!timeline?.offsetWidth) return { problems, shown: false };
            // A word on two lines: its letters' boxes on two rows (a hyphen may end a line).
            for (const el of timeline.querySelectorAll('.amb-tl__work, .amb-tl__name')) {
              const text = el.firstChild;
              if (!(text instanceof Text)) continue;
              for (const word of text.data.matchAll(/[^\s-]+-?/g)) {
                const range = document.createRange();
                range.setStart(text, word.index);
                range.setEnd(text, word.index + word[0].length);
                const rows = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
                if (rows.size > 1) problems.push(`"${word[0]}" split`);
              }
            }
            // Neighbouring lane names on the same row keep apart.
            const names = [...timeline.querySelectorAll('.amb-tl__name')].map((el) => {
              const range = document.createRange();
              range.selectNodeContents(el);
              return [...range.getClientRects()];
            });
            for (let k = 1; k < names.length; k++)
              for (const a of names[k - 1]!)
                for (const b of names[k]!)
                  if (Math.abs(a.top - b.top) < 4 && b.left < a.right + 1)
                    problems.push('lane names run together');
            return { problems, shown: true };
          });
          if (seen.shown) shown++;
          expect(seen.problems, `${label}, finding ${index}`).toEqual([]);
        }
        // At the default text size the timeline is drawn from 320 px up.
        if (font === 16) expect(shown, label).toBeGreaterThan(0);
        await page.keyboard.press('Escape');
      }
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

  test('the ring and the lifted carriers follow the carriers when the art is painted again', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Carriers live in the margins of wide screens.');
    await isolate(page);
    await choose(page, 'sea');
    await page.setViewportSize({ width: 1920, height: 1000 });
    await page.goto('/');
    await artShown(page);
    const carrier = page.locator('.amb-right [data-work]').first();
    const work = await carrier.getAttribute('data-work');
    await carrier.click({ force: true });
    await expect(page.locator('.amb-ov__ring')).toHaveCount(1);
    const before = await page.locator('.amb-right .amb-wall').getAttribute('src');
    // A narrower window: the margins are painted again (D84), and the carriers move inside
    // them when the new painting arrives, after the card has drawn its overlay.
    await page.setViewportSize({ width: 1700, height: 1000 });
    await expect
      .poll(() => page.locator('.amb-right .amb-wall').getAttribute('src'), { timeout: 8000 })
      .not.toBe(before);
    const off = () =>
      page.evaluate((own) => {
        const center = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2];
        const real = (w: string | null) =>
          document.querySelector(`.amb-m [data-work="${w}"]`)!.getBoundingClientRect();
        const ring = document.querySelector('.amb-ov__ring')!;
        const [x, y] = center(real(own));
        let worst = Math.hypot(
          Number(ring.getAttribute('cx')) - x!,
          Number(ring.getAttribute('cy')) - y!,
        );
        for (const copy of document.querySelectorAll<SVGGElement>('.amb-ov__carrier')) {
          const a = copy.getBoundingClientRect();
          const b = real(copy.dataset.work ?? null);
          worst = Math.max(worst, Math.abs(a.left - b.left), Math.abs(a.top - b.top));
        }
        return worst;
      }, work);
    await expect.poll(off, { timeout: 4000 }).toBeLessThanOrEqual(2);
  });

  test('each thread’s carriers share a margin and its curves; each card shows its finding and ring', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Carriers live in the margins of wide screens.');
    test.slow();
    await isolate(page);
    for (const kind of ['sea', 'pieces'] as const)
      for (const width of [1440, 1920]) {
        const label = `${kind} at ${width}`;
        await choose(page, kind);
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        await artShown(page);
        const payload = await findings(page);
        const drawn = await page.locator('.amb-m [data-work]').evaluateAll((els) =>
          els.map((el) => ({
            work: Number((el as HTMLElement).dataset.work),
            side: el.closest('.amb-left') ? 'left' : el.closest('.amb-right') ? 'right' : '',
          })),
        );
        // Every work has its carrier, once; both margins hold some.
        expect(drawn.map((c) => c.work).sort(), label).toEqual([...payload.works.keys()]);
        expect(new Set(drawn.map((c) => c.side)), label).toEqual(new Set(['left', 'right']));
        // The carriers of one thread sit in one margin, so its curves can join them all.
        const threads = new Set(payload.findings.flatMap((f) => f.t));
        for (const thread of threads) {
          const sides = drawn
            .filter((c) => payload.findings.some((f) => f.w === c.work && f.t.includes(thread)))
            .map((c) => c.side);
          expect(new Set(sides).size, `${label}, thread ${thread}`).toBe(1);
        }
        await page.getByRole('button', { name: 'Show a finding' }).click();
        await expect(page.locator('.amb-card__text')).toBeFocused();
        for (const [index, finding] of payload.findings.entries()) {
          const where = `${label}, finding ${index}`;
          // The drawn works on any of this finding's threads.
          const spans = finding.t.some(
            (thread) =>
              drawn.filter((c) =>
                payload.findings.some((other) => other.w === c.work && other.t.includes(thread)),
              ).length >= 2,
          );
          await openFindingAt(page, index);
          const seen = await page.evaluate((work) => {
            const width = document.documentElement.clientWidth;
            const inside = (selector: string) =>
              [...document.querySelectorAll(selector)].every((el) => {
                const r = el.getBoundingClientRect();
                return r.left >= -0.5 && r.right <= width + 0.5 && r.top >= -0.5;
              });
            const ring = document.querySelector('.amb-ov__ring');
            const own = document
              .querySelector(`.amb-m [data-work="${work}"]`)!
              .getBoundingClientRect();
            return {
              curves: document.querySelectorAll('.amb-ov__thread').length,
              inside: inside('.amb-ov__ring, .amb-ov__leader, .amb-ov__thread'),
              text: document
                .querySelector('.amb-card__text')!
                .textContent!.replace(/\s+/g, ' ')
                .trim(),
              hidden: document.querySelector('.amb-big')?.getAttribute('aria-hidden') ?? null,
              ring: ring && ['cx', 'cy', 'r'].map((name) => Number(ring.getAttribute(name))),
              own: [own.left, own.top, own.right, own.bottom],
            };
          }, finding.w);
          if (spans) expect(seen.curves, where).toBeGreaterThan(0);
          expect(seen.inside, where).toBe(true);
          // The card reads the finding once: a number set apart is read before the sentence,
          // and hidden from assistive technology, since the sentence says it again.
          const apart = finding.big && !finding.lead;
          expect(seen.text, where).toBe(`${apart ? finding.big : ''}${finding.text}`);
          expect(seen.hidden, where).toBe(apart ? 'true' : null);
          // The ring goes round this finding's own carrier.
          expect(seen.ring, where).not.toBeNull();
          const [cx, cy, r] = seen.ring!;
          const [left, top, right, bottom] = seen.own;
          expect(cx! >= left! - r! && cx! <= right! + r!, `${where}: ring x`).toBe(true);
          expect(cy! >= top! - r! && cy! <= bottom! + r!, `${where}: ring y`).toBe(true);
        }
      }
  });

  test('the page under the open card does not scroll, or shift sideways', async ({
    playwright,
    launchOptions,
    isMobile,
    baseURL,
  }) => {
    test.skip(isMobile, 'Classic scrollbars belong to desktop windows.');
    // A window with classic scrollbars, which take width from the page.
    const browser = await playwright.chromium.launch({
      ...launchOptions,
      ignoreDefaultArgs: ['--hide-scrollbars'],
    });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      storageState: state(baseURL, 'sea'),
    });
    const page = await context.newPage();
    await isolate(page);
    await page.goto('/publications/');
    await artShown(page);
    expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth)).toBe(15);
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForTimeout(500);
    const where = () =>
      page.evaluate(() => ({
        y: Math.round(scrollY),
        header: document.querySelector('header a')!.getBoundingClientRect().left,
        main: document.querySelector('#main h1')!.getBoundingClientRect().left,
      }));
    const before = await where();
    await page.locator('.amb-m [data-work]').first().click({ force: true });
    await expect(page.locator('.amb-card__text')).toBeFocused();
    expect(await where()).toEqual(before);
    await page.mouse.move(40, 850);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(400);
    expect(await where()).toEqual(before);
    await page.keyboard.press('Escape');
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBeGreaterThan(before.y);
    await context.close();
    await browser.close();
  });
});

test.describe('when the card or the findings are slow or fail to load (D80)', () => {
  test.use({ storageState: stored('plain') });

  test('a failed load says so under the band, and the next try opens the card', async ({
    page,
  }) => {
    await isolate(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/ambience/findings.json', (route) =>
      route.fulfill({ status: 404, body: '' }),
    );
    await page.goto('/publications/');
    const find = page.getByRole('button', { name: 'Show a finding' });
    const note = page.locator('[data-amb-note]');
    await expect(note).toHaveAttribute('role', 'status');
    await find.click();
    await expect(note).toHaveText('The findings could not load. Please try again.');
    await expect(note).toBeVisible();
    await expect(page.locator('dialog.amb-dlg[open]')).toHaveCount(0);
    await expect(find).not.toHaveAttribute('aria-busy');
    await expect(find).toBeFocused();
    // A modifier alone keeps the note; the next key puts it away, so it never stays over the
    // page (or over the Background choices on a phone) while the visitor moves on.
    await page.keyboard.press('Shift');
    await expect(note).toHaveText('The findings could not load. Please try again.');
    await page.keyboard.press('Tab');
    await expect(note).toHaveText('');
    // So do Escape and a click; the next try, with the findings back, opens the card.
    await find.focus();
    await page.keyboard.press('Enter');
    await expect(note).toHaveText('The findings could not load. Please try again.');
    await page.keyboard.press('Escape');
    await expect(note).toHaveText('');
    await find.click();
    await expect(note).toHaveText('The findings could not load. Please try again.');
    await page
      .locator('footer p')
      .filter({ hasText: 'Annotations' })
      .click({ position: { x: 2, y: 2 } });
    await expect(note).toHaveText('');
    await page.unroute('**/ambience/findings.json');
    await find.click();
    await expect(page.locator('.amb-card__text')).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('a slow load opens no card once the visitor has pressed Escape or moved on', async ({
    page,
  }) => {
    await isolate(page);
    for (const leave of ['Escape', 'Tab'] as const) {
      let release = () => {};
      const held = new Promise<void>((done) => (release = done));
      await page.route('**/ambience/findings.json', async (route) => {
        await held;
        await route.continue();
      });
      await page.goto('/publications/');
      const find = page.getByRole('button', { name: 'Show a finding' });
      await find.focus();
      await page.keyboard.press('Enter');
      await expect(find, leave).toHaveAttribute('aria-busy', 'true');
      await page.keyboard.press(leave);
      await expect(find, leave).not.toHaveAttribute('aria-busy');
      const focused = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 60));
      const arrived = page.waitForResponse('**/ambience/findings.json');
      release();
      await arrived;
      await page.waitForTimeout(300);
      await expect(page.locator('dialog.amb-dlg[open]'), leave).toHaveCount(0);
      expect(await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 60))).toBe(
        focused,
      );
      await page.unroute('**/ambience/findings.json');
    }
  });

  test('a click elsewhere drops a slow request; a touch that scrolls the page does not', async ({
    page,
    isMobile,
  }) => {
    await isolate(page);
    let release = () => {};
    let held = new Promise<void>((done) => (release = done));
    await page.route('**/ambience/findings.json', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/publications/');
    const find = page.getByRole('button', { name: 'Show a finding' });
    const dialog = page.locator('dialog.amb-dlg[open]');
    // A click on text outside main, which moves no focus.
    await find.click();
    await expect(find).toHaveAttribute('aria-busy', 'true');
    await page
      .locator('footer p')
      .filter({ hasText: 'Annotations' })
      .click({ position: { x: 2, y: 2 } });
    await expect(find).not.toHaveAttribute('aria-busy');
    let arrived = page.waitForResponse('**/ambience/findings.json');
    release();
    await arrived;
    await page.waitForTimeout(300);
    await expect(dialog).toHaveCount(0);
    if (!isMobile) return;
    // On a phone, a swipe over the page while the card loads is a scroll, not a move away.
    await page.unroute('**/ambience/findings.json');
    held = new Promise<void>((done) => (release = done));
    await page.route('**/ambience/findings.json', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/publications/');
    await find.tap();
    await expect(find).toHaveAttribute('aria-busy', 'true');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: 200, y: 600 }],
    });
    for (let y = 585; y >= 420; y -= 15)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: 200, y }],
      });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect(find).toHaveAttribute('aria-busy', 'true');
    arrived = page.waitForResponse('**/ambience/findings.json');
    release();
    await arrived;
    await expect(dialog).toHaveCount(1);
  });

  test('a carrier that cannot open the card says so where the visitor is', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Carriers live in the margins of wide screens.');
    await isolate(page);
    await choose(page, 'sea');
    await page.setViewportSize({ width: 1440, height: 900 });
    // As after a deploy that renamed the card's code while the page was open.
    await page.route(/\/_astro\/card[^/]*\.js$/, (route) => route.abort());
    await page.goto('/publications/');
    await artShown(page);
    await expect(page.locator('.amb-m [data-work]')).toHaveCount(7);
    await page.mouse.wheel(0, 1200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(600);
    await page.locator('.amb-m [data-work]').first().click({ force: true });
    const note = page.locator('[data-amb-note]');
    await expect(note).toHaveText('The findings could not load. Please try again.');
    const box = (await note.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(900);
    await expect(page.locator('dialog.amb-dlg[open]')).toHaveCount(0);
  });

  test('margins whose findings failed ask again on a redraw 30 s later', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Carriers live in the margins of wide screens.');
    await isolate(page);
    await page.clock.install();
    await choose(page, 'sea');
    await page.setViewportSize({ width: 1440, height: 900 });
    let calls = 0;
    await page.route('**/ambience/findings.json', (route) => {
      calls++;
      return route.fulfill({ status: 404, body: '' });
    });
    await page.goto('/');
    await artShown(page);
    await expect(page.locator('.amb-m .amb-col')).toHaveCount(2);
    await expect(page.locator('.amb-m [data-work]')).toHaveCount(0);
    expect(calls).toBe(1);
    await page.unroute('**/ambience/findings.json');
    // An early redraw does not ask again.
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.waitForTimeout(1000);
    await expect(page.locator('.amb-m [data-work]')).toHaveCount(0);
    await page.clock.fastForward(31_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.amb-m [data-work]')).toHaveCount(7);
  });

  test('margins drawn without their findings get their carriers once the card loads them', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Carriers live in the margins of wide screens.');
    await isolate(page);
    await choose(page, 'sea');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route('**/ambience/findings.json', (route) =>
      route.fulfill({ status: 404, body: '' }),
    );
    await page.goto('/');
    await artShown(page);
    await expect(page.locator('.amb-m .amb-col')).toHaveCount(2);
    await expect(page.locator('.amb-m [data-work]')).toHaveCount(0);
    await page.unroute('**/ambience/findings.json');
    await page.getByRole('button', { name: 'Show a finding' }).click();
    await expect(page.locator('.amb-card__text')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('.amb-m [data-work]')).toHaveCount(7);
  });

  test('a background’s art that fails to load is asked for once, not on every frame', async ({
    page,
  }) => {
    await isolate(page);
    const asked: string[] = [];
    await page.route(/\/_astro\/pieces-look\.[\w-]+\.js$/, (route) => {
      asked.push(route.request().url());
      return route.fulfill({ status: 404, body: '' });
    });
    await choose(page, 'pieces');
    await page.goto('/');
    await expect.poll(() => asked.length).toBeGreaterThan(0);
    await page.waitForTimeout(3000);
    expect(asked).toHaveLength(1);
    await expect(page.locator('.amb-art')).toHaveCount(0);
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

  test('a few moving groups, transforms and opacity only, held when the tab hides', async ({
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
        // Each moving element is restyled on every frame the page draws: a few only. Sea life's
        // carriers drift in two groups per margin; Memory pieces has two glints and one turning
        // tile per margin (D84).
        expect(count, `${kind} at ${width}`).toBeLessThanOrEqual(kind === 'sea' ? 4 : 6);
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

  test('rests while the visitor scrolls, keeping its pose, and moves on after', async ({
    page,
  }) => {
    await isolate(page);
    await choose(page, 'pieces');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/publications/');
    await artShown(page);
    const poses = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.amb-m .amb-a')].map((el) => {
          const style = getComputedStyle(el);
          const m = new DOMMatrix(style.transform);
          return [m.a, m.b, m.e, m.f, Number(style.opacity)];
        }),
      );
    const before = await poses();
    await page.mouse.move(720, 450);
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(50);
    expect(await running(page)).toBe(0);
    const resting = await poses();
    // No jump: each element is where it was, give or take the motion of a few frames. A glint
    // moves to its next place only while it is unseen (D84), so an unseen one may have moved.
    resting.forEach((pose, i) => {
      if (!pose[4] || !before[i]![4]) return;
      pose.forEach((value, j) => expect(Math.abs(value - before[i]![j]!)).toBeLessThan(0.5));
    });
    await page.waitForTimeout(600);
    expect(await running(page)).toBeGreaterThan(0);
  });
});

test.describe('a redraw in the middle of a scroll (D80)', () => {
  test.skip(({ isMobile }) => isMobile, 'Checked where the margins have art.');

  test('keeps every group’s pose and point of motion when the window’s height changes', async ({
    page,
  }) => {
    await isolate(page);
    for (const kind of ['sea', 'pieces'] as const) {
      await choose(page, kind);
      await page.setViewportSize({ width: 1366, height: 1024 });
      await page.goto('/publications/');
      await artShown(page);
      const held = () =>
        page.evaluate(() => ({
          rest: document.documentElement.classList.contains('amb-rest'),
          poses: [...document.querySelectorAll<HTMLElement>('.amb-m .amb-a')].map((el) => [
            el.style.transform,
            el.style.getPropertyValue('--o'),
          ]),
          tops: [...document.querySelectorAll('.amb-m [data-work]')].map((el) =>
            Math.round(el.getBoundingClientRect().top),
          ),
        }));
      await page.mouse.move(683, 500);
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(50);
      const before = await held();
      expect(before.rest, kind).toBe(true);
      for (const [pose] of before.poses) expect(pose, kind).not.toBe('');
      // The window's height changes while the art rests: the margins are painted again (in a
      // worker, D84), and the page goes on scrolling until the new painting is in.
      await page.setViewportSize({ width: 1366, height: 960 });
      await expect
        .poll(
          async () => {
            await page.mouse.wheel(0, 20);
            return (await held()).tops;
          },
          { intervals: [100], timeout: 8000 },
        )
        .not.toEqual(before.tops);
      const after = await held();
      expect(after.rest, kind).toBe(true);
      expect(after.poses, kind).toEqual(before.poses);
    }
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
        for (const path of ['/', '/research/', '/publications/']) {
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

test.describe('carriers stand out on the art (D84)', () => {
  test.skip(({ isMobile }) => isMobile, 'Carriers live in the margins of wide screens.');

  // The carriers sit on the art, not on the page (D80's 2:1 outline against the page no longer
  // applies): each must stand out from what is around it at 3:1 or more, read from what is
  // drawn. A cut-out carrier's pin has a dark rim, measured in its own image against the paper
  // around the pin; its warm light and its glint are extra cues, with no ratio claimed, but
  // they must be there. A framed photograph has a dark edge on a white mat, one of which stands
  // out from the page. Every carrier is at least 24 px square to hit.
  for (const scheme of ['light', 'dark'] as const)
    test(`by pin, or by mat and edge, at 3:1 or more (${scheme})`, async ({ page }) => {
      await isolate(page);
      await page.emulateMedia({ colorScheme: scheme });
      for (const kind of ['sea', 'pieces'] as const)
        for (const width of [1280, 1440, 1920]) {
          const label = `${kind} at ${width} (${scheme})`;
          await choose(page, kind);
          await page.setViewportSize({ width, height: 900 });
          await page.goto('/');
          await artShown(page);
          const seen = await page.evaluate(async (art) => {
            const probe = document.createElement('i');
            document.body.append(probe);
            const rgba = (value: string) => {
              probe.style.color = 'transparent';
              probe.style.color = value;
              const color = getComputedStyle(probe).color;
              const parts = color.match(/[\d.]+/g)!.map(Number);
              return color.startsWith('color(')
                ? [...parts.slice(0, 3).map((x) => x * 255), parts[3] ?? 1]
                : [...parts.slice(0, 3), parts[3] ?? 1];
            };
            const lum = ([r, g, b]: number[]) => {
              const f = (x: number) => {
                const v = x / 255;
                return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
              };
              return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
            };
            const ratio = (x: number, y: number) =>
              (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
            const quantile = (list: number[], q: number) =>
              [...list].sort((a, b) => a - b)[Math.floor(q * (list.length - 1))]!;
            const page = lum(rgba(getComputedStyle(document.body).backgroundColor));
            const out: Array<{ box: number[]; ratio: number; cues: boolean }> = [];
            for (const el of document.querySelectorAll<HTMLElement>('.amb-m [data-work]')) {
              const r = el.getBoundingClientRect();
              const box = [r.width, r.height];
              if (art === 'sea') {
                // The pin, in the carrier's own image: the darkest tenth of its rim against the
                // middle of the paper around it.
                const [px, py, pr] = el.dataset.pin!.split(' ').map(Number);
                const image = el.querySelector('image')!;
                const img = new Image();
                img.src = image.getAttribute('href')!;
                await img.decode();
                const k = img.naturalWidth / Number(image.getAttribute('width'));
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;
                const g = canvas.getContext('2d')!;
                g.drawImage(img, 0, 0);
                const d = g.getImageData(0, 0, canvas.width, canvas.height).data;
                const rim: number[] = [];
                const paper: number[] = [];
                for (let j = 0; j < canvas.height; j++)
                  for (let i = 0; i < canvas.width; i++) {
                    const o = (j * canvas.width + i) * 4;
                    if (d[o + 3]! < 250) continue;
                    const at = Math.hypot((i + 0.5) / k - px!, (j + 0.5) / k - py!);
                    const l = lum([d[o]!, d[o + 1]!, d[o + 2]!]);
                    if (Math.abs(at - pr!) <= 0.75) rim.push(l);
                    else if (at > 1.6 * pr! && at < 2.6 * pr!) paper.push(l);
                  }
                const halo = getComputedStyle(el.querySelector('.amb-halo')!);
                const glint = el.querySelector<SVGPathElement>('.amb-glint')!;
                const spark = glint.getBoundingClientRect();
                out.push({
                  box,
                  ratio:
                    rim.length && paper.length
                      ? ratio(quantile(rim, 0.1), quantile(paper, 0.5))
                      : 0,
                  cues:
                    Number(halo.opacity) >= 0.5 &&
                    halo.backgroundImage !== 'none' &&
                    getComputedStyle(glint).fill !== 'none' &&
                    spark.width >= 12 &&
                    spark.height >= 12,
                });
              } else {
                // The mat and its edge as drawn, and the frame's shadow.
                const mat = getComputedStyle(el.querySelector('rect[style*="--amb-mat"]')!);
                const shadow = getComputedStyle(el.querySelector('rect')!);
                const [face, edge] = [lum(rgba(mat.fill)), lum(rgba(mat.stroke))];
                out.push({
                  box,
                  ratio: Math.min(
                    ratio(face, edge),
                    Math.max(ratio(face, page), ratio(edge, page)),
                  ),
                  cues: parseFloat(mat.strokeWidth) >= 1 && rgba(shadow.fill)[3]! > 0,
                });
              }
            }
            probe.remove();
            return out;
          }, kind);
          expect(seen, label).toHaveLength(7);
          for (const { box, ratio, cues } of seen) {
            expect(box[0], label).toBeGreaterThanOrEqual(24);
            expect(box[1], label).toBeGreaterThanOrEqual(24);
            expect(ratio, label).toBeGreaterThanOrEqual(3);
            expect(cues, label).toBe(true);
          }
        }
    });
});

test.describe('a change of theme (D84)', () => {
  test.skip(({ isMobile }) => isMobile, 'Checked where the margins have art.');

  test('takes the old picture away at once and paints the art in the new theme’s colors', async ({
    page,
  }) => {
    await isolate(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize({ width: 1440, height: 900 });
    // The art's mean luminance over the page, from its own image (a blob of this page, so it can
    // be read).
    const mean = () =>
      page.evaluate(async () => {
        const img = document.querySelector<HTMLImageElement>('.amb-col .amb-wall')!;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 40;
        canvas.height = 120;
        const g = canvas.getContext('2d')!;
        g.fillStyle = getComputedStyle(document.body).backgroundColor;
        g.fillRect(0, 0, 40, 120);
        g.drawImage(img, 0, 0, 40, 120);
        const d = g.getImageData(0, 0, 40, 120).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4)
          sum += 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!;
        return sum / (d.length / 4);
      });
    for (const kind of ['sea', 'pieces'] as const) {
      await choose(page, kind);
      await page.addInitScript(() => localStorage.setItem('theme', 'light'));
      await page.goto('/');
      await artShown(page);
      const light = await mean();
      const before = await page.locator('.amb-col .amb-wall').first().getAttribute('src');
      // Right after the click, before any new picture can be painted, the old one is on its
      // way out (is-old: opacity 0 within 0.15 s), on both backgrounds.
      const mid = await page.evaluate(async (old) => {
        const layer = document.querySelector('.amb-m')!;
        document.querySelector<HTMLButtonElement>('[data-theme-toggle]')!.click();
        await Promise.resolve(); // the theme's observer has run; no new picture can be in yet
        return {
          old: layer.querySelector('.amb-wall')!.getAttribute('src') === old,
          isOld: layer.classList.contains('is-old'),
        };
      }, before);
      expect(mid.old, kind).toBe(true);
      expect(mid.isOld, kind).toBe(true);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect
        .poll(() => page.locator('.amb-col .amb-wall').first().getAttribute('src'))
        .not.toBe(before);
      await expect(page.locator('.amb-m')).not.toHaveClass(/is-old/);
      await expect(page.locator('.amb-m')).toHaveCSS('opacity', '1');
      expect(await mean(), kind).toBeLessThan(light);
      await expect(page.locator('.amb-m [data-work]')).toHaveCount(7);
    }
  });
});

test.describe('painting again, and from page to page (D84)', () => {
  test.skip(({ isMobile }) => isMobile, 'Checked where the margins have art.');

  test('a window resized by dragging is painted again once it settles, not at every step', async ({
    page,
  }) => {
    await isolate(page);
    await choose(page, 'sea');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/publications/');
    await artShown(page);
    await page.evaluate(() => {
      const w = window as unknown as { placed: number };
      w.placed = 0;
      new MutationObserver((records) => (w.placed += records.length)).observe(
        document.querySelector('.amb-m')!,
        { subtree: true, attributeFilter: ['src'] },
      );
    });
    // About a frame apart, as a window's edge is dragged.
    for (let width = 1455; width <= 1605; width += 15) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(16);
    }
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { placed: number }).placed))
      .toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    // Two walls, each placed once (twice at most, should the drag pause for a moment).
    expect(
      await page.evaluate(() => (window as unknown as { placed: number }).placed),
    ).toBeLessThanOrEqual(4);
  });

  test('the next page with the same margins shows the art kept from the last, with a short fade', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    // On every page: the moment the margins are fully shown, from the start of its load.
    await page.addInitScript(() => {
      const w = window as unknown as { shownAt?: number };
      const check = () => {
        const layer = document.querySelector('.amb-m');
        if (layer && getComputedStyle(layer).opacity === '1') w.shownAt = performance.now();
        else requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    });
    for (const kind of ['sea', 'pieces'] as const) {
      await choose(page, kind);
      await page.goto('/publications/');
      await artShown(page);
      const workers: string[] = [];
      const listen = (request: { url(): string }) => {
        if (/-worker-[\w-]+\.js$/.test(request.url())) workers.push(request.url());
      };
      page.on('request', listen);
      await page.locator('.site-header__cv').click();
      await page.waitForURL('**/cv/');
      const shownAt = await page
        .waitForFunction(() => (window as unknown as { shownAt?: number }).shownAt)
        .then((handle) => handle.jsonValue());
      page.off('request', listen);
      // Nothing was painted on this page: the pictures came from the visit's store.
      expect(workers, kind).toEqual([]);
      await expect(page.locator('.amb-m'), kind).toHaveClass(/is-quick/);
      await expect(page.locator('.amb-m [data-work]'), kind).toHaveCount(7);
      // About 0.3 s on a desktop; a slow machine is given more.
      expect(shownAt, kind).toBeLessThan(1000);
    }
  });
});

test.describe('where the art cannot be painted in a worker (D84)', () => {
  test.skip(({ isMobile }) => isMobile, 'Checked where the margins have art.');

  for (const [why, prepare] of [
    [
      'without OffscreenCanvas',
      (page: Page) =>
        page.addInitScript(() => {
          delete (window as unknown as { OffscreenCanvas?: unknown }).OffscreenCanvas;
        }),
    ],
    [
      'when the worker fails to load',
      (page: Page) =>
        page.route(/-worker-[\w-]+\.js$/, (route) => route.fulfill({ status: 404, body: '' })),
    ],
  ] as const)
    test(`it is painted on the page’s own thread, ${why}`, async ({ page }) => {
      await isolate(page);
      await prepare(page);
      const painters: string[] = [];
      page.on('request', (request) => {
        if (/\/_astro\/(sea|pieces)\.[\w-]+\.js$/.test(request.url())) painters.push(request.url());
      });
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const kind of ['sea', 'pieces'] as const) {
        await choose(page, kind);
        await page.goto('/');
        await artShown(page);
        await expect(page.locator('.amb-m .amb-col'), kind).toHaveCount(2);
        await expect(page.locator('.amb-m [data-work]'), kind).toHaveCount(7);
        expect(await overlaps(page), kind).toEqual([]);
        // It yields between its steps: painted again for another width, no task of the page
        // runs over 250 ms (at full processor speed; a slow one takes longer).
        await page.goto('/publications/');
        await artShown(page);
        await page.evaluate(() => {
          const w = window as unknown as { long: number[] };
          w.long = [];
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) w.long.push(entry.duration);
          }).observe({ type: 'longtask' });
        });
        const before = await page.locator('.amb-col .amb-wall').first().getAttribute('src');
        await page.setViewportSize({ width: 1560, height: 900 });
        await expect
          .poll(() => page.locator('.amb-col .amb-wall').first().getAttribute('src'), {
            timeout: 10_000,
          })
          .not.toBe(before);
        await page.waitForTimeout(300);
        const long = await page.evaluate(() => (window as unknown as { long: number[] }).long);
        expect(Math.max(0, ...long), kind).toBeLessThan(250);
        await page.setViewportSize({ width: 1440, height: 900 });
      }
      // The painters themselves were loaded for this thread.
      expect(painters.length).toBeGreaterThanOrEqual(2);
    });
});

test('with the art, the home page stays under 50 KB of JavaScript, with no framework, and each background’s art is small', async ({
  page,
  baseURL,
}) => {
  await isolate(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  // Each background's art: the shared part, its look and its painter's worker (D84).
  const LIMIT = { sea: 15_500, pieces: 12_000 };
  for (const kind of ['sea', 'pieces'] as const) {
    const files = new Set<string>();
    const listen = (request: { url(): string }) => {
      const url = new URL(request.url());
      if (url.host === new URL(baseURL!).host && url.pathname.endsWith('.js'))
        files.add(url.pathname);
    };
    page.on('request', listen);
    await choose(page, kind);
    await page.goto('/');
    await artShown(page);
    await page.getByRole('button', { name: 'Show a finding' }).click();
    await expect(page.locator('.amb-card__text')).toBeFocused();
    page.off('request', listen);
    const size = (file: string) =>
      gzipSync(readFileSync(new URL(`../../dist${file}`, import.meta.url))).length;
    const list = [...files];
    expect(
      list.some((file) => /\/_astro\/art\./.test(file)),
      kind,
    ).toBe(true);
    expect(
      list.some((file) => /\/_astro\/card\./.test(file)),
      kind,
    ).toBe(true);
    expect(
      list.some((file) => new RegExp(`/_astro/${kind}-worker-`).test(file)),
      kind,
    ).toBe(true);
    // Only this background's own look and worker.
    const other = kind === 'sea' ? 'pieces' : 'sea';
    expect(
      list.filter((file) => new RegExp(`/_astro/${other}[-.]`).test(file)),
      kind,
    ).toEqual([]);
    let total = list.reduce((sum, file) => sum + size(file), 0);
    for (const body of await page
      .locator('script:not([src]):not([type="application/ld+json"])')
      .allTextContents())
      total += gzipSync(body).length;
    expect(total, kind).toBeLessThan(50_000);
    const art = list
      .filter((file) =>
        /\/_astro\/(art\.|sea-look|pieces-look|sea-worker|pieces-worker)/.test(file),
      )
      .reduce((sum, file) => sum + size(file), 0);
    expect(art, kind).toBeLessThan(LIMIT[kind]);
    expect(list.join(' ')).not.toMatch(/client\.[\w-]+\.js/);
  }
});
