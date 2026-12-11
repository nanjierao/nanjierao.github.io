// /ask in its static mode, in a browser: each answer's numbers and names are on the pages it
// cites, the chips open their answer in place and in view, a typed question finds its stored
// answer (shown with the stored question it matched), a question with no stored answer but a page
// of its own names that page, nonsense gets "Not covered on this site" with the email address,
// and the query never leaves the page: no request while typing, nothing stored, nothing in the
// address. Keyboard, screen-reader names, axe in light and dark, 320 px, what is below the
// search held still while typing, a late script, and the page without scripts, complete. The
// library's words are checked in tests/unit/ask.test.ts, the search's ranking in
// tests/unit/ask-search.test.ts.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { shownAskItems } from '../../src/lib/ask.ts';

const PATH = '/ask/';
const EMAIL = 'raon@ufl.edu';
const SHOWN = shownAskItems();
const question = (id: string) => SHOWN.find((item) => item.id === id)!.q;

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

async function ready(page: Page): Promise<void> {
  await page.goto(PATH);
  await expect(page.locator('html')).toHaveAttribute('data-ask-ready', '');
}

const input = (page: Page) => page.getByRole('searchbox', { name: 'Your question' });
const status = (page: Page) => page.locator('[data-ask-status]');
const cards = (page: Page) => page.locator('[data-ask-results] .ask-card');

/** Types a question as a visitor would, key by key, and waits for the answer to settle. */
async function ask(page: Page, text: string): Promise<void> {
  await input(page).fill('');
  await input(page).click();
  await page.keyboard.type(text, { delay: 15 });
  await page.keyboard.press('Enter');
}

async function axe(page: Page): Promise<string[]> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`);
}

test.describe('the page', () => {
  test('is the static mode: an intro, a search box, chips by audience, and every answer', async ({
    page,
  }) => {
    const external = await isolate(page);
    await ready(page);
    await expect(page.locator('h1')).toHaveText('Ask');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('.lede')).toContainText('written from this site’s own pages');
    await expect(page.locator('#ask-note')).toHaveText(
      'Your question is matched against the stored answers here, in your browser. It is not sent anywhere or saved. No AI model answers it: the answers were written in advance.',
    );
    await expect(status(page)).toHaveText('Type a question, or pick one below.');
    await expect(page.locator('.ask-group__title')).toHaveText([
      'For anyone',
      'For faculty',
      'For industry',
      'For students',
    ]);
    await expect(page.locator('details[data-ask-item]')).toHaveCount(SHOWN.length);
    // Without anything typed, no result shows, and the page asked no other site for anything.
    await expect(page.locator('[data-ask-results]')).toBeHidden();
    expect(external).toEqual([]);
  });

  test('cites only pages that answer, and scenes that are there', async ({ page, request }) => {
    await isolate(page);
    await page.goto(PATH);
    const hrefs = await page
      .locator('.ask-list .ask-answer__sources a')
      .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')!))]);
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) {
      expect(href, href).toMatch(/^\//);
      const [path, fragment] = href.split('#');
      const response = await request.get(path!);
      expect(response.status(), href).toBe(200);
      const html = await response.text();
      expect(html, href).not.toContain('<p class="eyebrow">Coming soon</p>');
      if (fragment) expect(html, href).toContain(`id="${fragment}"`);
    }
  });

  test('each answer’s numbers and names are on the pages it cites', async ({ request }) => {
    // "Each answer is written from this site's own pages and links the ones its facts come
    // from" (the lede): every number of an answer, and every name in it (a capitalized word not
    // starting a sentence, or a word with capitals inside it, such as "PCB" or "LociVision"), is
    // in the text of at least one page the answer cites, as built.
    const text = (html: string) =>
      html
        .replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&#39;|&#x27;|&apos;|’/g, "'")
        .replace(/&quot;|[“”]/g, '"')
        .replace(/&nbsp;|&#160;|[\u00a0\u2009\u202f]/g, ' ')
        .replace(/\s+/g, ' ');
    const pages = new Map<string, string>();
    const missing: string[] = [];
    for (const item of SHOWN) {
      const answer = item.a.replace(/’/g, "'");
      const wanted = new Set(
        answer.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? [],
      );
      for (const match of answer.matchAll(/\b[A-Z][A-Za-z0-9&+-]*[A-Za-z0-9]\b/g)) {
        const before = answer.slice(0, match.index).trimEnd();
        const starts = before === '' || /[.?!:—]$/.test(before);
        if (starts && !/[A-Z].*[A-Z]/.test(match[0])) continue;
        // "AI" is the site's common noun, not a fact: the answer about this page says "No AI
        // model answers your question here".
        if (match[0] === 'AI') continue;
        wanted.add(match[0]);
      }
      let corpus = '';
      for (const source of item.sources) {
        const path = source.split('#')[0]!;
        if (!pages.has(path)) pages.set(path, text(await (await request.get(path)).text()));
        corpus += ` ${pages.get(path)}`;
      }
      for (const word of wanted)
        if (!corpus.includes(word))
          missing.push(`${item.id}: "${word}" (${item.sources.join(', ')})`);
    }
    expect(missing).toEqual([]);
  });

  test('ends with its own closing tag: its scripts are inside the document', async ({
    request,
  }) => {
    const html = await (await request.get(PATH)).text();
    expect(html.trimEnd()).toMatch(/<\/html>$/);
    expect(html.indexOf('ask.astro_astro_type_script')).toBeLessThan(html.indexOf('</main>'));
  });

  test('an address to an answer opens it', async ({ page }) => {
    await isolate(page);
    await page.goto(`${PATH}#q-cv`);
    await expect(page.locator('details[data-ask-item="cv"]')).toHaveAttribute('open', '');
    await expect(page.locator('#q-cv')).toBeInViewport();
  });
});

test.describe('the chips', () => {
  test('open their answer in place, under their group, and close it again', async ({ page }) => {
    await isolate(page);
    await ready(page);
    const group = page.locator('.ask-group').filter({ hasText: 'For faculty' });
    const chip = group.getByRole('button', { name: question('publications') });
    await expect(chip).toHaveAttribute('aria-expanded', 'false');
    const slot = page.locator(`#${await chip.getAttribute('aria-controls')}`);
    await expect(slot).toBeHidden();
    await chip.click();
    await expect(chip).toHaveAttribute('aria-expanded', 'true');
    await expect(slot).toBeVisible();
    await expect(slot.locator('.ask-card__q')).toHaveText(question('publications'));
    await expect(slot.locator('.ask-answer__text')).toContainText('Twelve peer-reviewed papers');
    await expect(slot.getByRole('link', { name: 'Publications' })).toHaveAttribute(
      'href',
      '/publications/',
    );
    await expect(page.locator('[data-ask-chip-status]')).toHaveText(
      `Answer shown below these questions: ${question('publications')}`,
    );
    // Another chip of the group takes its place; the first is no longer open.
    const other = group.getByRole('button', { name: question('honors') });
    await other.click();
    await expect(chip).toHaveAttribute('aria-expanded', 'false');
    await expect(other).toHaveAttribute('aria-expanded', 'true');
    await expect(slot.locator('.ask-card__q')).toHaveText(question('honors'));
    await other.click();
    await expect(other).toHaveAttribute('aria-expanded', 'false');
    await expect(slot).toBeHidden();
    // Each group opens its own answer: one chip per group at a time.
    await page
      .locator('.ask-group')
      .filter({ hasText: 'For students' })
      .getByRole('button', { name: question('iiu') })
      .click();
    await expect(page.locator('#ask-slot-students .ask-card__q')).toHaveText(question('iiu'));
    expect(page.url()).toMatch(/\/ask\/$/);
  });

  test('bring the answer they open into view, on a phone too', async ({ page }) => {
    await isolate(page);
    await ready(page);
    // The first group's first chip: on a phone its answer opens under all of the group's chips,
    // below the screen, so the page scrolls just enough to show it.
    const chip = page.locator('.ask-group').first().locator('.ask-chip').first();
    await chip.scrollIntoViewIfNeeded();
    if (test.info().project.name === 'phone') await chip.tap();
    else await chip.click();
    await expect(chip).toHaveAttribute('aria-expanded', 'true');
    const slot = page.locator('#ask-slot-general');
    await expect(slot.locator('.ask-card__q')).toBeInViewport();
    await expect(slot.locator('.ask-answer__text')).toBeInViewport();
    await expect(chip).toBeFocused();
  });

  test('are reached and used with the keyboard', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium');
    await isolate(page);
    await ready(page);
    // From the search box, Tab moves on to the first chip; Enter and Space open and close it.
    await input(page).focus();
    await page.keyboard.press('Tab');
    const first = page.locator('.ask-chip').first();
    await expect(first).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Space');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    // The focus ring shows.
    const outline = await first.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe('solid');
  });
});

test.describe('a typed question', () => {
  const PHRASINGS: Array<[text: string, id: string]> = [
    ['how do I email him', 'contact'],
    ['can I see his resume?', 'cv'],
    ['browsing history or social media posts', 'study2'],
    ['did he win any awards', 'honors'],
    ['what programming languages does he know', 'stack'],
    ['is this an AI chatbot', 'about-this-assistant'],
  ];

  test('finds the stored answer it means, shown with the question it matched', async ({ page }) => {
    await isolate(page);
    await ready(page);
    for (const [text, id] of PHRASINGS) {
      await ask(page, text);
      const first = cards(page).first();
      await expect(first.locator('.ask-card__label'), text).toHaveText('Closest stored question');
      await expect(first.locator('.ask-card__q'), text).toHaveText(question(id));
      await expect(first.locator('.ask-answer__sources a').first(), text).toBeVisible();
      expect(await cards(page).count(), text).toBeLessThanOrEqual(3);
      await expect(status(page), text).toContainText(question(id));
    }
  });

  test('that nothing here answers gets “Not covered on this site” and the email address', async ({
    page,
  }) => {
    await isolate(page);
    await ready(page);
    for (const text of ['asdfgh qwerty zxcv', 'what is his phone number']) {
      await ask(page, text);
      await expect(status(page), text).toContainText('Not covered on this site.');
      const mail = status(page).getByRole('link', { name: EMAIL });
      await expect(mail, text).toHaveAttribute('href', `mailto:${EMAIL}`);
      await expect(page.locator('[data-ask-results]'), text).toBeHidden();
    }
    // The address is text a visitor can select and copy.
    const selected = await status(page)
      .getByRole('link', { name: EMAIL })
      .evaluate((link) => {
        const range = document.createRange();
        range.selectNodeContents(link);
        const selection = getSelection()!;
        selection.removeAllRanges();
        selection.addRange(range);
        return [selection.toString(), getComputedStyle(link).userSelect];
      });
    expect(selected[0]).toBe(EMAIL);
    expect(selected[1]).not.toBe('none');
    // Clearing the box brings the hint back.
    await input(page).fill('');
    await input(page).press('Enter');
    await expect(status(page)).toHaveText('Type a question, or pick one below.');
  });

  test('that has no stored answer but a page of its own names the page, with the email address', async ({
    page,
  }) => {
    await isolate(page);
    await ready(page);
    for (const [text, href, title] of [
      ['what is LociVision', '/builds/locivision/', 'LociVision'],
      ['feng shui', '/builds/fengshui-hci/', 'Feng Shui × HCI: Spatial Reading'],
    ] as const) {
      await ask(page, text);
      await expect(status(page), text).toContainText('No stored answer fits.');
      await expect(status(page).getByRole('link', { name: title }), text).toHaveAttribute(
        'href',
        href,
      );
      await expect(status(page).getByRole('link', { name: EMAIL }), text).toHaveAttribute(
        'href',
        `mailto:${EMAIL}`,
      );
      await expect(status(page), text).not.toContainText('Not covered');
      await expect(page.locator('[data-ask-results]'), text).toBeHidden();
    }
  });

  test('never leaves the page: no request while typing, nothing stored, nothing in the address', async ({
    page,
    context,
  }) => {
    await isolate(page);
    await ready(page);
    await page.waitForLoadState('networkidle');
    const storage = () =>
      page.evaluate(async () => ({
        local: JSON.stringify(Object.entries(localStorage).sort()),
        session: JSON.stringify(Object.entries(sessionStorage).sort()),
        cookie: document.cookie,
        databases: JSON.stringify(
          ((await indexedDB.databases?.()) ?? []).map((db) => db.name).sort(),
        ),
      }));
    const before = await storage();
    const cookiesBefore = await context.cookies();
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await ask(page, 'what is his dissertation about');
    await expect(cards(page).first()).toBeVisible();
    await ask(page, 'zzzz not a real question');
    await expect(status(page)).toContainText('Not covered');
    await page
      .locator('.ask-group')
      .first()
      .getByRole('button', { name: question('who') })
      .click();
    expect(requests).toEqual([]);
    expect(await storage()).toEqual(before);
    expect(await context.cookies()).toEqual(cookiesBefore);
    expect(new URL(page.url()).search).toBe('');
    expect(new URL(page.url()).hash).toBe('');
    expect(page.url()).not.toMatch(/real|question|dissertation/);
  });

  test('is a keyboard and screen-reader path: label, polite status, results after the box', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium');
    await isolate(page);
    await ready(page);
    await expect(input(page)).toHaveAttribute('autocomplete', 'off');
    await expect(input(page)).toHaveAttribute('spellcheck', 'false');
    await expect(status(page)).toHaveAttribute('role', 'status');
    // Tab from the top of the page reaches the box.
    await page.locator('h1').click();
    let tabs = 0;
    while (!(await input(page).evaluate((el) => el === document.activeElement)) && tabs < 40) {
      await page.keyboard.press('Tab');
      tabs += 1;
    }
    await expect(input(page)).toBeFocused();
    await page.keyboard.type('xprize robot');
    await expect(cards(page).first().locator('.ask-card__q')).toHaveText(question('xprize'));
    // The next Tab goes into the answer that appeared: its first source link.
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/builds/xprize-avatar-robot/');
    // Escape-free: the box keeps its text when focus moves on, and the results stay.
    await expect(input(page)).toHaveValue('xprize robot');
  });

  test('holds what is below it still while typing: it moves down at most, never back up', async ({
    page,
  }) => {
    await isolate(page);
    await ready(page);
    const heading = page.locator('#ask-start-title');
    const top = () => heading.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    const rest = await top();
    const seen: number[] = [];
    // One answer, then three, then one, then none, then one again: the space the answers took
    // stays, so the chips below never jump back up and down with each word.
    for (const text of [
      'xprize robot',
      'what does he teach',
      'teacher',
      'qqqq zzzz',
      'feng shui',
      'phd thesis',
    ]) {
      await ask(page, text);
      await expect(status(page)).not.toHaveText('Type a question, or pick one below.');
      await page.waitForTimeout(250);
      seen.push(await top());
    }
    for (let index = 1; index < seen.length; index += 1)
      expect(seen[index]!, `after "${index}"`).toBeGreaterThanOrEqual(seen[index - 1]! - 0.5);
    // Clearing the box gives the room back.
    await input(page).fill('');
    await input(page).press('Enter');
    await expect(status(page)).toHaveText('Type a question, or pick one below.');
    expect(Math.abs((await top()) - rest)).toBeLessThan(0.5);
  });

  test('moves nothing on the page that the visitor did not move', async ({ page }) => {
    await isolate(page);
    await ready(page);
    await page.evaluate(() => {
      (window as unknown as { shifts: number }).shifts = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { value: number; hadRecentInput: boolean }
        >)
          if (!entry.hadRecentInput)
            (window as unknown as { shifts: number }).shifts += entry.value;
      }).observe({ type: 'layout-shift', buffered: false });
    });
    await ask(page, 'flood digital twin');
    await expect(cards(page).first()).toBeVisible();
    await ask(page, 'qqqq');
    await expect(status(page)).toContainText('Not covered');
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => (window as unknown as { shifts: number }).shifts)).toBe(0);
  });
});

test.describe('accessibility', () => {
  for (const colorScheme of ['light', 'dark'] as const)
    for (const width of [390, 1280])
      test(`axe finds nothing at ${width} px in ${colorScheme}: at rest, with results, with a chip open, and with “Not covered”`, async ({
        page,
      }) => {
        await isolate(page);
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme });
        await ready(page);
        expect(await axe(page), 'at rest').toEqual([]);
        await ask(page, 'what does he teach');
        await expect(cards(page).first()).toBeVisible();
        await page
          .locator('.ask-group')
          .nth(1)
          .getByRole('button', { name: question('grounding') })
          .click();
        await page.locator('details[data-ask-item="study1"] summary').click();
        expect(await axe(page), 'with results and a chip open').toEqual([]);
        await ask(page, 'xyzzy plugh');
        await expect(status(page)).toContainText('Not covered');
        expect(await axe(page), 'not covered').toEqual([]);
      });

  test('every control is at least 24 px tall and wide', async ({ page }) => {
    await isolate(page);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await ready(page);
      await ask(page, 'awards');
      const small = await page
        .locator('main a, main button, main input, main summary')
        .evaluateAll((els) =>
          els
            .filter((el) => !el.closest('p, .ask-answer'))
            .map((el) => {
              const box = el.getBoundingClientRect();
              return { text: el.textContent!.trim().slice(0, 30), w: box.width, h: box.height };
            })
            .filter(({ w, h }) => w > 0 && (w < 23.9 || h < 23.9)),
        );
      expect(small, `${width} px`).toEqual([]);
    }
  });

  for (const javaScriptEnabled of [true, false])
    test(`fits a 320 px phone with 200% text, ${javaScriptEnabled ? 'with' : 'without'} JavaScript`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        javaScriptEnabled,
        reducedMotion: 'reduce',
        viewport: { width: 320, height: 900 },
      });
      const page = await context.newPage();
      await isolate(page);
      await page.goto(PATH);
      await page.evaluate(() => {
        const style = document.createElement('style');
        style.textContent = 'html { font-size: 200% !important; }';
        document.head.append(style);
      });
      if (javaScriptEnabled) {
        await expect(page.locator('html')).toHaveAttribute('data-ask-ready', '');
        await ask(page, 'browsing history or social media posts');
        await expect(cards(page).first()).toBeVisible();
        await page.locator('.ask-chip').first().click();
      }
      await page.locator('details[data-ask-item="ai-eval-post-training-fit"] summary').click();
      const { scrollWidth, spills } = await page.evaluate(() => {
        const edge = document.documentElement.clientWidth + 0.5;
        const found: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = node.textContent?.trim();
          if (!text || node.parentElement?.closest('.visually-hidden, template')) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const right = Math.max(0, ...[...range.getClientRects()].map((rect) => rect.right));
          if (right > edge)
            found.push(`"${text.slice(0, 30)}" in .${node.parentElement?.className}`);
        }
        return { scrollWidth: document.documentElement.scrollWidth, spills: found };
      });
      expect(spills).toEqual([]);
      expect(scrollWidth).toBeLessThanOrEqual(320);
      await context.close();
    });
});

test.describe('without scripts', () => {
  test('lists every question and answer with its sources; the chips link to them', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await isolate(page);
    await page.goto(PATH);
    // No search box: it would do nothing here.
    await expect(page.locator('[data-ask-search]')).toBeHidden();
    const items = page.locator('details[data-ask-item]');
    await expect(items).toHaveCount(SHOWN.length);
    for (const item of SHOWN) {
      const details = page.locator(`details[data-ask-item="${item.id}"]`);
      await expect(details.locator('summary')).toHaveText(item.q);
      await expect(details.locator('.ask-answer__text')).toHaveText(item.a);
      expect(await details.locator('.ask-answer__sources a').count(), item.id).toBe(
        item.sources.length,
      );
    }
    // A chip is a link to its answer, which opens where the browser can (Chromium).
    const chip = page.locator('a.ask-chip[data-ask-chip="cv"]').first();
    await expect(chip).toHaveAttribute('href', '#q-cv');
    await chip.click();
    await expect(page.locator('details[data-ask-item="cv"]')).toHaveAttribute('open', '');
    // The email address is on the page as well.
    await expect(page.locator('.ask-email a')).toHaveAttribute('href', `mailto:${EMAIL}`);
    // (axe needs scripts to run, so it checks this page with them, above, and below with the
    // page's own script blocked, the same page a visitor without it gets.)
    await context.close();
  });

  test('when the page’s script starts late, the search box comes back', async ({ page }) => {
    await isolate(page);
    await page.route(/\/_astro\/ask\.astro_astro_type_script/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 5500));
      await route.continue();
    });
    // A module script runs before the page's load events, so do not wait for them.
    await page.goto(PATH, { waitUntil: 'commit' });
    await expect(page.locator('html')).toHaveAttribute('data-ask-failed', '', { timeout: 8000 });
    await expect(page.locator('[data-ask-search]')).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-ask-ready', '', { timeout: 10000 });
    await expect(page.locator('html')).not.toHaveAttribute('data-ask-failed', '');
    await expect(page.locator('[data-ask-search]')).toBeVisible();
    await ask(page, 'xprize robot');
    await expect(cards(page).first().locator('.ask-card__q')).toHaveText(question('xprize'));
  });

  test('when the page’s script fails to load, the search box goes and the rest stays', async ({
    page,
  }) => {
    await isolate(page);
    await page.route(/\/_astro\/ask\.astro_astro_type_script/, (route) => route.abort());
    await page.goto(PATH);
    await expect(page.locator('html')).toHaveAttribute('data-ask-failed', '', { timeout: 8000 });
    await expect(page.locator('[data-ask-search]')).toBeHidden();
    await expect(page.locator('a.ask-chip').first()).toBeVisible();
    await expect(page.locator('details[data-ask-item]')).toHaveCount(SHOWN.length);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      expect(await axe(page), colorScheme).toEqual([]);
    }
  });
});
