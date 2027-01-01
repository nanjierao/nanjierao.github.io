// End-to-end checks against the production build (`npm run build`, then `npm run test:e2e`).
// Network access outside the site is blocked here, so tests also prove the pages work offline
// and fall back quietly when GitHub or YouTube can't be reached.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';
import { parse as parseYaml } from 'yaml';
import { comparePartialDatesDesc } from '../../src/lib/format.ts';
import { BLOG_NOTE_DAYS } from '../../src/lib/notes.ts';
import {
  MAP_COLUMNS,
  MAP_NODES,
  MAP_ROWS,
  cellLabel,
  type MapCell,
} from '../../src/data/research-map.ts';
import { isKeptOffVideo } from '../../scripts/lib/kept-off-videos.ts';
import { isPublishableVideoTitle } from '../../scripts/lib/privacy-rules.ts';

const PAGES = [
  '/',
  '/research/',
  '/research/interest-identification/',
  '/research/grounding/',
  '/research/civic-digital-twins/',
  '/research/embodied-learning/',
  '/research/teacher-support/',
  '/research/data-analysis-through-ai/',
  '/research/experiments/',
  '/publications/',
  '/builds/',
  '/builds/cs-udt/',
  '/builds/locivision/',
  '/builds/fengshui-hci/',
  '/builds/lucky-purple-adventure/',
  '/builds/sweet-hop/',
  '/builds/which-baseline/',
  '/builds/interest-extraction-pipeline/',
  '/builds/gaze-log-platform/',
  '/builds/academic-revision-checklist/',
  '/builds/puppet-system/',
  '/builds/ar-smart-glasses/',
  '/builds/cte-activity-recognition/',
  '/builds/xprize-avatar-robot/',
  '/builds/robot-imitation-thesis/',
  '/builds/baby-thermometer/',
  '/builds/engagement-dashboards/',
  '/teaching/',
  '/cv/',
  '/about/',
  '/capabilities/',
  '/blog/',
  '/notes/',
  '/privacy/',
  '/credits/',
  '/hands/',
  '/ask/',
  '/life/',
  '/demos/csudt/',
  '/try/',
  '/scenes/',
];

const githubEvents = readFileSync(
  new URL('../fixtures/github-events.json', import.meta.url),
  'utf8',
);

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

test.describe('every page', () => {
  for (const path of PAGES) {
    test(`${path} is well-formed`, async ({ page }) => {
      const external = await isolate(page);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page).toHaveTitle(/Nanjie \(Jimmy\) Rao/);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main#main')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://nanjierao.github.io${path}`,
      );
      expect(await page.locator('meta[name="description"]').getAttribute('content')).toBeTruthy();
      // D30: the annotation legend on every page, with line style + label (+ color).
      await expect(page.locator('footer .legend')).toContainText(
        'Solid underline: shown in the source · Dotted: inferred',
      );
      // D70: the one public email address, in the footer of every page.
      await expect(page.locator('footer a[href^="mailto:"]')).toHaveText(['raon@ufl.edu']);
      // D71: the footer links the Daily notes on every page, a second way in beside the home card.
      await expect(page.locator('footer a[href="/notes/"]')).toHaveText('Daily notes');
      await expect(page.locator('footer a[href^="mailto:"]')).toHaveAttribute(
        'href',
        'mailto:raon@ufl.edu',
      );
      // Every image has alt text (empty only for decoration).
      for (const img of await page.locator('img').all()) {
        expect(await img.getAttribute('alt')).not.toBeNull();
      }
      // Only GitHub's public API may be contacted on load, and only from the homepage.
      const allowed = path === '/' ? ['api.github.com'] : [];
      expect(external.filter((host) => !allowed.includes(host))).toEqual([]);
    });

    test(`${path} keeps spaces around links and emphasis`, async ({ page }) => {
      await isolate(page);
      await page.goto(path);
      const html = (await page.content())
        .slice((await page.content()).indexOf('<body'))
        .replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '');
      expect(html).not.toMatch(/[A-Za-z0-9.,;:)](?=<(a|strong|em|cite|time)\b)/);
      expect(html).not.toMatch(/<\/(a|strong|em|cite|time)>(?=[A-Za-z0-9(])/);
      // e.g. "repo· Oct 26": a link followed directly by a span that starts with punctuation.
      expect(html).not.toMatch(/<\/(a|time)>(?=<span[^>]*>[·(])/);
    });

    for (const scheme of ['light', 'dark'] as const) {
      test(`${path} has no axe violations (${scheme})`, async ({ page }) => {
        await isolate(page);
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(path);
        // Check the page as a visitor sees it once it has settled, so axe never measures
        // something half-way through a transition.
        await page.waitForFunction(() =>
          document.getAnimations().every((a) => a.playState !== 'running'),
        );
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
      });
    }
  }
});

test('unknown addresses get the 404 page', async ({ page }) => {
  await isolate(page);
  const response = await page.goto('/no-such-page/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('skip link moves focus to the main content', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  await isolate(page);
  await page.goto('/publications/');
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();
});

test('theme toggle switches to dark and remembers the choice', async ({ page }) => {
  await isolate(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  // D111: the theme button is in the header's Settings.
  await page.locator('[data-settings] > summary').click();
  const toggle = page.getByRole('button', { name: 'Dark theme' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(background).toBe('rgb(21, 21, 19)');
});

test.describe('time-aware wording (D26)', () => {
  // The talks list on /cv and /about always carries the DTRUE 2026 talk. Recent on the home page
  // shows only the three newest news items, so the talk's item is checked there while it is one.
  const dtrueInRecent = (page: Page) =>
    page.locator('.news__item', { has: page.locator('time[datetime="2026-11-20"]') });

  test('says "Upcoming" before DTRUE 2026', async ({ page }) => {
    await isolate(page);
    await page.clock.setFixedTime(new Date('2026-11-10T12:00:00-05:00'));
    for (const path of ['/cv/', '/about/']) {
      await page.goto(path);
      await expect(page.locator('main'), path).toContainText(
        'Upcoming oral presentation at DTRUE 2026',
      );
    }
    await page.goto('/');
    for (const item of await dtrueInRecent(page).all())
      await expect(item).toContainText('Upcoming oral presentation at DTRUE 2026');
  });

  test('says "Presented" after 2026-11-20, even on a page built earlier', async ({ page }) => {
    await isolate(page);
    await page.clock.setFixedTime(new Date('2026-11-21T09:00:00-05:00'));
    for (const path of ['/', '/cv/', '/about/']) {
      await page.goto(path);
      await expect(page.locator('main'), path).not.toContainText('Upcoming oral presentation');
      if (path !== '/')
        await expect(page.locator('main'), path).toContainText('Presented at DTRUE 2026');
      else
        for (const item of await dtrueInRecent(page).all())
          await expect(item).toContainText('Presented at DTRUE 2026');
    }
  });

  test('shows the conferred degree on any date, with no status in brackets (Dec 15, 2026)', async ({
    page,
  }) => {
    await isolate(page);
    const role =
      'Ph.D., Human-Centered Computing, University of Florida, December 2026 · ELX Lab, advised by Dr. Sharon Lynn Chu';
    // The status under the degree (facts.md §2, D117, D118): the roles and the work-authorization line.
    const status =
      'Open to research, applied science, data science, and AI engineering roles · U.S. work authorized · No visa sponsorship required · Open to relocation';
    for (const time of ['2026-12-31T23:00:00-05:00', '2027-01-01T00:30:00-05:00']) {
      await page.clock.setFixedTime(new Date(time));
      await page.goto('/');
      await expect(page.locator('.intro__role')).toHaveText(`${role} ${status}`);
      await expect(page.locator('.intro__status')).toHaveText(status);
    }
    // The name with its credential (D117), and never "Dr." before it.
    await expect(page.locator('#intro-name')).toHaveText(/^Nanjie \(Jimmy\) Rao, Ph\.D\. 饶楠杰/);
    await expect(page).toHaveTitle('Nanjie (Jimmy) Rao, Ph.D.');
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
      'content',
      'Nanjie (Jimmy) Rao, Ph.D.',
    );
    await expect(page.locator('main')).not.toContainText(/\bDr\.? Nanjie|\bDr\.? Rao\b/);
    // Recent has the commencement, a dated item in plain past tense.
    const item = page.locator('.news__item', {
      has: page.locator('time[datetime="2026-12-11"]'),
    });
    await expect(item).toHaveCount(1);
    await expect(item.locator('.news__text')).toHaveText(
      'Crossed the Ph.D. finish line: commencement at the University of Florida, with a Ph.D. in Human-Centered Computing. About me',
    );
    await expect(item.getByRole('link', { name: 'About me' })).toHaveAttribute('href', '/about/');
    await page.goto('/about/');
    await expect(page.locator('.about .prose p').nth(1)).toContainText(
      'I defended my dissertation in October and graduated at commencement on December 11.',
    );
    await page.goto('/cv/');
    await expect(page.locator('.cv-header')).toContainText(
      'Dissertation defended October 2026; commencement December 11, 2026.',
    );
    for (const path of ['/', '/about/', '/cv/', '/ask/']) {
      await page.goto(path);
      await expect(page.locator('body'), path).not.toContainText(
        /(?:Ph\.D\.|doctoral) candidate|will be granted|to be conferred/,
      );
    }
  });
});

test.describe('YouTube facade', () => {
  test('loads nothing from YouTube until clicked, then uses youtube-nocookie.com', async ({
    page,
  }) => {
    const external = await isolate(page);
    await page.goto('/builds/xprize-avatar-robot/');
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(external.filter((host) => host.includes('youtube') || host.includes('ytimg'))).toEqual(
      [],
    );
    await page.getByRole('link', { name: /Play video: ANA Avatar XPRIZE/ }).click();
    const frame = page.locator('iframe');
    await expect(frame).toHaveAttribute(
      'src',
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/u9nYUBc-_s0\?.*start=74/,
    );
    await expect(frame).toHaveAttribute('title', 'ANA Avatar XPRIZE');
  });

  test('works as a plain link to YouTube without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/builds/puppet-system/');
    await expect(page.getByRole('link', { name: /Play video/ })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=OX2zRUeDojg',
    );
    await expect(page.getByRole('button', { name: 'Dark theme' })).toBeHidden();
    await context.close();
  });
});

test.describe('GitHub activity in the browser (D40)', () => {
  test('refreshes from the public API and renders text only', async ({ page }) => {
    await page.route('https://api.github.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: githubEvents }),
    );
    await page.goto('/');
    test.skip(
      (await page.locator('[data-github-activity]').getAttribute('data-allowed-repos')) === null,
      'Build with EXTERNAL_DATA=fixtures to test the refresh',
    );
    const list = page.locator('[data-github-activity] [data-list]');
    await expect(list).toBeVisible();
    // The home page shows the newest three (D109), refreshed as at build time.
    await expect(list.locator('li')).toHaveCount(3);
    await expect(list).toContainText('Pushed commits to JimmyRaoUF/fixture-study-tools');
    await expect(list.locator('script')).toHaveCount(0);
    const cached = await page.evaluate(() => sessionStorage.getItem('github-activity-v1'));
    expect(cached).toContain('fixture-study-tools');
  });

  test("does not refresh without the build's list of approved repositories", async ({ page }) => {
    const events = JSON.parse(githubEvents) as Array<Record<string, unknown>>;
    events.unshift({
      id: '98',
      type: 'PushEvent',
      created_at: '2026-10-27T11:00:00Z',
      repo: { name: 'JimmyRaoUF/never-seen-by-the-build' },
      payload: {},
    });
    let requests = 0;
    await page.route('https://api.github.com/**', (route) => {
      requests++;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(events),
      });
    });
    // Serve the homepage the way a build without GitHub data writes it: no approved list.
    await page.route(
      (url) => url.pathname === '/',
      async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(/ data-allowed-repos="[^"]*"/, '');
        await route.fulfill({ response, body });
      },
    );
    await page.goto('/');
    const root = page.locator('[data-github-activity]');
    expect(await root.getAttribute('data-allowed-repos')).toBeNull();
    await page.waitForLoadState('networkidle');
    expect(requests).toBe(0);
    await expect(root).not.toContainText('never-seen-by-the-build');
    await expect(root).toContainText('More on github.com/JimmyRaoUF');
  });

  test('keeps the build-time content when the API fails', async ({ page }) => {
    await page.route('https://api.github.com/**', (route) =>
      route.fulfill({ status: 403, body: '{"message":"API rate limit exceeded"}' }),
    );
    await page.goto('/');
    const section = page.locator('[data-github-activity]');
    await expect(section).toContainText('More on github.com/JimmyRaoUF');
    await expect(section).not.toContainText('rate limit');
  });
});

test.describe('feeds and crawlers', () => {
  test('RSS, sitemap and robots.txt', async ({ request }) => {
    const rss = await request.get('/rss.xml');
    expect(rss.ok()).toBe(true);
    expect(await rss.text()).toContain('<rss');
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).toContain('https://nanjierao.github.io/research/grounding/');
    expect(sitemap).not.toContain('/hands/');
    expect(sitemap).not.toContain('/404');
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Sitemap: https://nanjierao.github.io/sitemap-index.xml');
  });

  test('gives the public email wherever the site offers contact details (D70)', async ({
    page,
  }) => {
    await isolate(page);
    const MAILTO = 'mailto:raon@ufl.edu';
    await page.goto('/');
    await expect(
      page.getByRole('list', { name: 'Quick links' }).getByRole('link', { name: 'Email' }),
    ).toHaveAttribute('href', MAILTO);
    await page.goto('/about/');
    const contact = page.locator('section[aria-labelledby="about-contact"]');
    await expect(contact.locator('h2')).toHaveText('Contact');
    await expect(contact.locator('p')).toHaveText('Email me at raon@ufl.edu.');
    await expect(contact.getByRole('link', { name: 'raon@ufl.edu' })).toHaveAttribute(
      'href',
      MAILTO,
    );
    await page.goto('/cv/');
    await expect(
      page.locator('.cv-header').getByRole('link', { name: 'raon@ufl.edu' }),
    ).toHaveAttribute('href', MAILTO);
    await page.goto('/privacy/');
    await expect(page.locator('main').getByRole('link', { name: 'raon@ufl.edu' })).toHaveAttribute(
      'href',
      MAILTO,
    );
    // No page links any other address.
    for (const path of PAGES) {
      await page.goto(path);
      for (const href of await page
        .locator('a[href^="mailto:"]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href'))))
        expect(href, path).toBe(MAILTO);
    }
  });

  test('home and about carry a JSON-LD Person with sameAs links', async ({ page }) => {
    await isolate(page);
    await page.goto('/about/');
    const json = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}',
    ) as { '@type': string; sameAs: string[]; email: string };
    expect(json['@type']).toBe('Person');
    expect(json.email).toBe('mailto:raon@ufl.edu');
    expect(json.sameAs).toContain('https://github.com/JimmyRaoUF');
    expect(json.sameAs).toContain('https://www.zhihu.com/people/daozhu');
  });
});

test.describe('daily notes (D71)', () => {
  const CARD = 'section[aria-labelledby="daily-notes"]';
  /** The notes a build can show: the real ones, or the synthetic ones (NOTES_FIXTURES=1). */
  const onDisk = (dir: string) =>
    readdirSync(new URL(`../../${dir}/`, import.meta.url))
      .filter((name) => name.endsWith('.yaml'))
      .map((name) => name.replace(/\.yaml$/, ''))
      .sort()
      .reverse();
  /** Chinese characters must sit inside lang="zh-CN", and Latin letters outside it (WCAG 3.1.2). */
  const misLabelled = (lists: Element[]) =>
    lists.flatMap((list) => {
      const found: string[] = [];
      // A line in Chinese, without Latin letters, is marked as a whole, its numbers included.
      for (const line of list.querySelectorAll('li')) {
        const text = line.textContent ?? '';
        if (
          /\p{Script=Han}/u.test(text) &&
          !/\p{Script=Latin}/u.test(text) &&
          line.getAttribute('lang') !== 'zh-CN'
        )
          found.push(`not marked as a whole: ${text}`);
      }
      const walker = document.createTreeWalker(list, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        const lang = node.parentElement?.closest('[lang]')?.getAttribute('lang');
        if (/\p{Script=Han}/u.test(text) && lang !== 'zh-CN') found.push(`not Chinese: ${text}`);
        if (/[A-Za-z]/.test(text) && lang === 'zh-CN') found.push(`marked Chinese: ${text}`);
      }
      return found;
    });

  test('is the first card in Recent on the home page, with a link to the page', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    const card = page.locator(`#recent-heading ~ .recent-grid > ${CARD}`);
    await expect(card).toHaveCount(1);
    await expect(page.locator('.recent-grid > .card').first()).toHaveAttribute(
      'aria-labelledby',
      'daily-notes',
    );
    await card
      .getByRole('heading', { level: 3 })
      .getByRole('link', { name: 'Daily notes' })
      .click();
    await expect(page).toHaveURL(/\/notes\/$/);
    await expect(page.locator('h1')).toHaveText('Daily notes');
    await expect(page.locator('main .lede')).toHaveText(
      'One note a day, in Chinese and English side by side, with a drawing: one thing from the day, told with what led to it and what came of it. Entries before December 2026 are three short notes each.',
    );
  });

  test('lists the notes newest first by month, or says that there are none yet', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/notes/');
    const notes = page.locator('article.note');
    const ids = await notes.evaluateAll((els) => els.map((el) => el.id));
    // Every note file the build read is on the page: nothing went missing on the way.
    expect([onDisk('src/content/notes'), onDisk('tests/fixtures/notes')]).toContainEqual(ids);
    await page.goto('/');
    const card = page.locator(CARD);
    if (ids.length === 0) {
      await page.goto('/notes/');
      await expect(page.locator('.notes-empty')).toHaveText('No notes yet.');
      await expect(page.locator('main h2')).toHaveCount(0);
      await page.goto('/');
      await expect(card.locator('p')).toHaveText(
        'One note a day, in Chinese and English: what I did, and what I learned.',
      );
      await expect(card.locator('li')).toHaveCount(0);
      return;
    }
    // Newest first: the ids are dates, and they sort.
    expect(ids).toEqual([...ids].sort().reverse());
    // The home card shows the newest note. A note in pairs (D98): its opening pair, in Chinese
    // and in English, and a link to the full note. A note of items (D71): each item, or only
    // its bold lead when it has one, then the link. Chinese is marked there as on the page, and
    // no ** shows.
    await expect(card.locator('time')).toHaveAttribute('datetime', ids[0]!);
    const fullNote = await card
      .getByRole('link', { name: 'Read the full note' })
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    expect(await page.locator('main').innerText()).not.toContain('**');
    const inPairs = (await card.locator('.daily-note--pair').count()) > 0;
    if (inPairs) {
      const opening = await card.locator('.daily-note--pair p').allInnerTexts();
      expect(opening).toHaveLength(2);
      await expect(card.locator('.daily-note--pair p').first()).toHaveAttribute('lang', 'zh-CN');
      expect(await card.locator('.daily-note--pair p').nth(1).evaluateAll(misLabelled)).toEqual([]);
      await expect(card.locator('li')).toHaveCount(0);
      expect(fullNote).toEqual([`/notes/#${ids[0]}`]);
      await page.goto('/notes/');
      const first = notes.first().locator('.pair').first();
      await expect(notes.first()).toHaveClass(/note--pairs/);
      expect([
        await first.locator('.pair__zh').innerText(),
        await first.locator('.pair__en').innerText(),
      ]).toEqual(opening);
    } else {
      const shown = await card.locator('li').allTextContents();
      expect(await card.locator('ol').evaluateAll(misLabelled)).toEqual([]);
      await page.goto('/notes/');
      const items = await notes
        .first()
        .locator('li')
        .evaluateAll((lines) =>
          lines.map((line) => {
            // A lead is a whole sentence in bold at the start, with more after it: after a
            // space, or straight after a Chinese sentence's end (noteLead in src/lib/notes.ts).
            const text = line.textContent ?? '';
            const first = line.firstChild;
            const bold =
              first instanceof HTMLElement && first.tagName === 'STRONG'
                ? (first.textContent ?? '')
                : '';
            const rest = text.slice(bold.length);
            const sentence = /[.!?\u3002\uFF01\uFF1F]['"\u2019\u201D)\uFF09\u300D\u300F]?$/u.test(
              bold,
            );
            const chinese = /[\u3002\uFF01\uFF1F]['"\u2019\u201D)\uFF09\u300D\u300F]?$/u.test(bold);
            const lead =
              bold && sentence && (/^\s+\S/u.test(rest) || (chinese && /^\S/u.test(rest)))
                ? bold
                : null;
            return { text, lead };
          }),
        );
      expect(shown).toEqual(items.map((item) => item.lead ?? item.text));
      expect(fullNote).toEqual(items.some((item) => item.lead) ? [`/notes/#${ids[0]}`] : []);
    }
    expect(await page.locator('main').innerText()).not.toContain('**');
    await expect(page.locator('.notes-empty')).toHaveCount(0);
    // One month heading per month, newest first; each day under its own month.
    const months = await page.locator('section.notes-month').evaluateAll((sections) =>
      sections.map((section) => ({
        heading: section.querySelector('h2')?.textContent ?? '',
        days: [...section.querySelectorAll('article.note')].map((article) => article.id),
      })),
    );
    expect(months.flatMap((month) => month.days)).toEqual(ids);
    expect(new Set(months.map((month) => month.heading)).size).toBe(months.length);
    expect(months.every((month) => month.days.length > 0)).toBe(true);
    for (const month of months)
      for (const day of month.days) {
        const label = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        });
        expect(month.heading).toBe(label);
      }
    // Each day: a heading with its date, and one to five items (D71) or, for a note in pairs
    // (D98), one to eight rows, each with its Chinese on the left and its English on the right.
    for (const id of ids) {
      const note = page.locator(`article.note[id="${id}"]`);
      await expect(note.locator('h3 time')).toHaveAttribute('datetime', id);
      const rows = await note.locator('.pair').count();
      const count = await note.locator('li').count();
      if (rows > 0) {
        expect(count).toBe(0);
        expect(rows).toBeLessThanOrEqual(8);
        await expect(note.locator('.pair > .pair__zh[lang="zh-CN"]')).toHaveCount(rows);
        await expect(note.locator('.pair > .pair__en')).toHaveCount(rows);
        // Its drawing says what it shows in English, and in Chinese for screen readers.
        const picture = note.locator('.pair-picture');
        if ((await picture.count()) > 0) {
          expect((await picture.locator('img').getAttribute('alt'))?.length).toBeGreaterThan(10);
          await expect(picture.locator('figcaption[lang="zh-CN"]')).toHaveText(/\p{Script=Han}/u);
        }
      } else {
        expect(count).toBeGreaterThanOrEqual(1);
        expect(count).toBeLessThanOrEqual(5);
      }
    }
    // Chinese text is marked as Chinese, and nothing else is: in the items, and in the English
    // column of a note in pairs, where each Chinese word it quotes is marked by itself.
    expect(await page.locator('.note__lines').evaluateAll(misLabelled)).toEqual([]);
    expect(await page.locator('.note .pair__en').evaluateAll(misLabelled)).toEqual([]);
  });

  test('keeps the words of a note exactly, and gives each day an address', async ({ page }) => {
    await isolate(page);
    const response = await page.goto('/notes/');
    expect(response?.status()).toBe(200);
    test.skip(
      (await page.locator('article.note[id="2026-10-01"]').count()) === 0,
      'Build with NOTES_FIXTURES=1 to test the notes layout',
    );
    const note = page.locator('article.note[id="2026-10-01"]');
    await expect(note.locator('h3')).toHaveText('Thursday, October 1');
    await expect(note.locator('li').first()).toHaveText(
      'Test note: issue #12 keeps its hash sign, because every line is quoted.',
    );
    await expect(page.locator('article.note[id="2026-10-02"] li').nth(1)).toHaveText(
      "A second sentence with an apostrophe, so the quoting is tested: it's kept as written.",
    );
    // A backslash stays as written (single quotes in the YAML read no escapes).
    await expect(note.locator('li').nth(3)).toHaveText(
      'A backslash stays as written in single quotes: \\textbf{bold} and C:\\temp.',
    );
    // A line in Chinese, without Latin letters, is marked as a whole; in a mixed line, each run
    // of Chinese is.
    const lines = (id: string) => page.locator(`article.note[id="${id}"] li`);
    await expect(lines('2026-10-02').nth(2)).toHaveAttribute('lang', 'zh-CN');
    await expect(lines('2026-10-02').nth(2).locator('span')).toHaveCount(0);
    expect(await lines('2026-10-01').nth(1).getAttribute('lang')).toBeNull();
    await expect(lines('2026-10-01').nth(1).locator('span[lang="zh-CN"]')).toHaveText([
      '测试句子里也可以有一个英文词',
      '。',
    ]);
    await expect(lines('2026-10-01').nth(4).locator('span[lang="zh-CN"]')).toHaveText(['测试短语']);
    // An item's bold lead is bold, and its words are kept without the asterisks.
    // A lead that mixes English and Chinese is one bold element, its Chinese marked inside it.
    const led = lines('2026-10-02').nth(4);
    await expect(led.locator('strong')).toHaveText(
      'A bold lead with a Chinese word, 中文, for a longer test item.',
    );
    await expect(led.locator('strong span[lang="zh-CN"]')).toHaveText('中文');
    await expect(led).toHaveText(
      'A bold lead with a Chinese word, 中文, for a longer test item. The rest of the item follows on the same line, as in a note whose items are a bold lead and a short paragraph. The home page card shows only the lead and links to the full note.',
    );
    // The home card shows the newest test note, with its Chinese line marked, the bold item by
    // its lead alone, and a link to the full note.
    await page.goto('/');
    await expect(page.locator(`${CARD} li`)).toHaveCount(5);
    await expect(page.locator(`${CARD} li`).nth(4)).toHaveText(
      'A bold lead with a Chinese word, 中文, for a longer test item.',
    );
    await expect(
      page.locator(CARD).getByRole('link', { name: 'Read the full note' }),
    ).toHaveAttribute('href', '/notes/#2026-10-02');
    await expect(page.locator(`${CARD} li[lang="zh-CN"]`)).toHaveText([
      '10月2日，这是一句用来检查中文排版的测试句子。',
    ]);
    await page.goto('/notes/');
    // /notes/#<date> brings that day into view: to the top, with a margin above its heading,
    // when the page is long enough below it, and at least fully on screen when it is the last.
    await page.setViewportSize({ width: 390, height: 700 });
    const heading = (id: string) =>
      page
        .locator(`article.note[id="${id}"] h3`)
        .evaluate((el) => [el.getBoundingClientRect().top, el.getBoundingClientRect().bottom]);
    await page.goto('/notes/#2026-10-01');
    const [top] = await heading('2026-10-01');
    expect(top).toBeGreaterThan(0);
    expect(top).toBeLessThan(80);
    await page.goto('/notes/#2026-09-30');
    const [lastTop, lastBottom] = await heading('2026-09-30');
    expect(lastTop).toBeGreaterThan(0);
    expect(lastBottom).toBeLessThanOrEqual(700);
  });

  test('fits the page at every width', async ({ page }) => {
    await isolate(page);
    for (const width of [320, 390, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      for (const path of ['/notes/', '/blog/', '/']) {
        await page.goto(path);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${path} at ${width}px`,
        ).toBeLessThanOrEqual(width);
      }
    }
  });
});

test.describe('blog', () => {
  test('post layout: English title and summary first, Chinese body, Zhihu link', async ({
    page,
  }) => {
    await isolate(page);
    const response = await page.goto('/blog/2026-10-01-fixture-post/');
    test.skip(response?.status() !== 200, 'Build with BLOG_FIXTURES=1 to test the post layout');
    await expect(page.locator('h1')).toHaveText('Test post: a sample used to check the layout');
    await expect(page.locator('.post__body')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.getByRole('link', { name: 'Original on Zhihu' })).toHaveAttribute(
      'href',
      /^https:\/\/www\.zhihu\.com\//,
    );
    // The post image went through Astro's pipeline (no raw file from the post folder).
    await expect(page.locator('.post__body img')).toHaveAttribute('src', /^\/_astro\//);
  });
});

test.describe('Blog & notes (D90)', () => {
  const TAB = '.site-nav a[href="/blog/"]';
  const NOTES = 'section[aria-labelledby="daily-notes"]';
  const POSTS = 'section[aria-labelledby="posts"]';
  const FIXTURE_POST = '/blog/2026-10-01-fixture-post/';
  /** Each day as a page shows it: its date, its address on /notes/, and its items' markup. */
  const days = (articles: Element[]) =>
    articles.map((article) => ({
      id: article.id,
      date: article.querySelector('h3 time')?.getAttribute('datetime') ?? '',
      heading: article.querySelector('h3')?.textContent ?? '',
      link: article.querySelector('h3 a')?.getAttribute('href') ?? null,
      labelledBy: article.getAttribute('aria-labelledby'),
      headingId: article.querySelector('h3')?.id ?? '',
      // A note's items (D71), or the rows, the drawing and the link of a note in pairs (D98).
      items: [...article.querySelectorAll('ol > li, .pair, .pair-picture, .note__full')].map(
        (el) => el.outerHTML,
      ),
      text: [...article.querySelectorAll('ol > li, .pair, .note__full')].map(
        (el) => el.textContent ?? '',
      ),
    }));
  const duplicateIds = (page: Page) =>
    page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    });

  test('the tab reads "Writing" (D111) and is current on /blog/, its posts and /notes/', async ({
    page,
  }) => {
    await isolate(page);
    const tab = page.locator(TAB);
    await page.goto('/blog/');
    await expect(tab).toHaveText('Writing');
    await expect(tab).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.site-nav a[aria-current]')).toHaveCount(1);
    await page.goto('/notes/');
    await expect(tab).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('.site-nav a[aria-current]')).toHaveCount(1);
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(0);
    if ((await page.goto(FIXTURE_POST))?.status() === 200) {
      await expect(tab).toHaveAttribute('aria-current', 'true');
      await expect(page.locator('.breadcrumb a[href="/blog/"]')).toHaveText('Blog & notes');
    }
    for (const path of ['/', '/about/', '/research/']) {
      await page.goto(path);
      expect(await tab.getAttribute('aria-current'), path).toBeNull();
    }
  });

  test('the header keeps the name and its controls on one row, at every width (D111)', async ({
    page,
  }) => {
    await isolate(page);
    for (const width of [
      320, 360, 383, 384, 390, 430, 480, 560, 640, 700, 768, 800, 880, 895, 896, 900, 976, 1024,
      1104, 1200, 1440,
    ]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/blog/');
      const layout = await page.evaluate(() => {
        const rect = (el: Element) => el.getBoundingClientRect();
        const shown = (el: Element | null): el is Element => !!el && rect(el).width > 0;
        const lines = (el: Element) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        };
        const links = [...document.querySelectorAll('.site-nav a')].filter(shown);
        const menu = document.querySelector('.menu > summary');
        const controls = [
          document.querySelector('.site-header__name')!,
          document.querySelector('.site-header__cv')!,
          document.querySelector('[data-settings] > summary')!,
          ...(shown(menu) ? [menu] : []),
        ];
        const boxes = [...links, ...controls].map(rect);
        const overlaps = boxes.some((a, i) =>
          boxes.some(
            (b, j) =>
              i < j &&
              a.left < b.right - 0.5 &&
              b.left < a.right - 0.5 &&
              a.top < b.bottom - 0.5 &&
              b.top < a.bottom - 0.5,
          ),
        );
        const tops = controls.map((el) => Math.round(rect(el).top + rect(el).height / 2));
        return {
          scrollWidth: document.documentElement.scrollWidth,
          tabs: links.length,
          menu: shown(menu),
          rows: Math.max(...tops) - Math.min(...tops),
          split: links.filter((link) => lines(link) > 1).map((link) => link.textContent),
          outside: [...links, ...controls]
            .filter((el) => rect(el).left < 0 || rect(el).right > window.innerWidth)
            .map((el) => el.textContent?.trim()),
          overlaps,
        };
      });
      expect(layout.scrollWidth, `${width}px`).toBeLessThanOrEqual(width);
      // Six tabs from 56rem (896 px); below that, the Menu holds them.
      expect(layout.tabs, `${width}px`).toBe(width >= 896 ? 6 : 0);
      expect(layout.menu, `${width}px`).toBe(width < 896);
      // The name, CV, Settings (and Menu) share one row: their middles within a few pixels.
      expect(layout.rows, `${width}px`).toBeLessThanOrEqual(12);
      expect(layout.split, `${width}px`).toEqual([]);
      expect(layout.outside, `${width}px`).toEqual([]);
      expect(layout.overlaps, `${width}px`).toBe(false);
    }
  });

  test('/blog/ shows the newest notes as /notes/ shows them, each linking to its day', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/notes/');
    const archive = await page.locator('article.note').evaluateAll(days);
    await page.goto('/blog/');
    await expect(page.locator('h1')).toHaveText('Blog & notes');
    await expect(page).toHaveTitle(/^Blog & notes/);
    // D98: the notes, then the posts that tell them in full; the Zhihu answers stay on Zhihu.
    await expect(page.locator('main .lede')).toHaveText(
      'This page has my daily notes and my posts. A note is one thing from the day, in Chinese and English side by side, with a drawing. A post is the full version of a note: the same story with more context and more pictures. My answers on Zhihu, in Chinese, stay there for now. RSS feed of the posts.',
    );
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toBe(
      'Nanjie (Jimmy) Rao’s daily notes, one a day in Chinese and English, and the posts that tell them in full.',
    );
    await expect(
      page.locator('main .lede a[href="https://www.zhihu.com/people/daozhu"]'),
    ).toHaveText('Zhihu');
    await expect(page.locator('main .lede a[href="/rss.xml"]')).toHaveText('RSS feed of the posts');
    // The notes come first, then the posts.
    await expect(page.locator('main h2')).toHaveText(['Daily notes', 'Posts']);
    const section = page.locator(NOTES);
    const shown = await section.locator('article.note').evaluateAll(days);
    expect(shown.length).toBe(Math.min(BLOG_NOTE_DAYS, archive.length));
    // The newest days, newest first, in the same words and the same markup as on /notes/: the
    // same numbered items or paired rows, bold and lang="zh-CN" runs.
    const newest = archive.slice(0, shown.length);
    expect(shown.map((day) => day.date)).toEqual(newest.map((day) => day.id));
    expect(shown.map((day) => day.date)).toEqual(
      shown
        .map((day) => day.date)
        .sort()
        .reverse(),
    );
    expect(shown.map((day) => day.text)).toEqual(newest.map((day) => day.text));
    expect(shown.map((day) => day.items)).toEqual(newest.map((day) => day.items));
    for (const day of shown) {
      // Each day links to its address on /notes/ and leaves that id to /notes/; with no month
      // heading above it, its date names the year.
      expect(day.id).toBe('');
      expect(day.link).toBe(`/notes/#${day.date}`);
      expect(day.labelledBy).toBe(day.headingId);
      expect(day.heading).toBe(
        new Date(`${day.date}T12:00:00Z`).toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC',
        }),
      );
    }
    expect(await page.locator('main').innerText()).not.toContain('**');
    const all = section.getByRole('link', { name: 'All daily notes' });
    await expect(all).toHaveAttribute('href', '/notes/');
    expect(await duplicateIds(page)).toEqual([]);
    if (shown.length === 0) {
      await expect(section.locator('p').first()).toHaveText('No notes yet.');
      return;
    }
    // A day's link lands on that day on /notes/.
    await section.locator('article.note h3 a').first().click();
    await expect(page).toHaveURL(new RegExp(`/notes/#${shown[0]!.date}$`));
    await expect(page.locator(`article.note[id="${shown[0]!.date}"] h3`)).toBeInViewport();
    await page.goto('/blog/');
    await page.locator(NOTES).getByRole('link', { name: 'All daily notes' }).click();
    await expect(page).toHaveURL(/\/notes\/$/);
    await expect(page.locator('h1')).toHaveText('Daily notes');
  });

  test('lists the posts, newest first, each with its date, Chinese title and language', async ({
    page,
  }) => {
    await isolate(page);
    const fixtureBuild = (await page.goto(FIXTURE_POST))?.status() === 200;
    await page.goto('/blog/');
    const section = page.locator(POSTS);
    await expect(section.locator('h2')).toHaveText('Posts');
    const posts = section.locator('.post-item');
    // The posts the build should list: each folder's index.md (or .mdx) that is not a draft, from
    // the folder this build read (tests/fixtures/blog with BLOG_FIXTURES=1).
    const base = new URL(
      fixtureBuild ? '../../tests/fixtures/blog/' : '../../src/content/blog/',
      import.meta.url,
    );
    const published = readdirSync(base, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) =>
        ['index.md', 'index.mdx']
          .map((name) => new URL(`${entry.name}/${name}`, base))
          .filter((file) => existsSync(file))
          .map((file) => {
            const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, 'utf8'))?.[1];
            return {
              folder: entry.name,
              ...(parseYaml(front ?? '') as {
                title_en: string;
                draft?: boolean;
                bilingual?: boolean;
              }),
            };
          }),
      )
      .filter((post) => post.draft !== true);
    await expect(posts).toHaveCount(published.length);
    if (published.length === 0) {
      await expect(section.locator('p')).toHaveText(['No posts yet.']);
      return;
    }
    // Every published post, by its English title, and the newest first.
    expect((await posts.locator('h3 a').allTextContents()).sort()).toEqual(
      published.map((post) => post.title_en).sort(),
    );
    const dates = await posts
      .locator('time')
      .evaluateAll((times) => times.map((time) => time.getAttribute('datetime') ?? ''));
    expect(dates).toEqual([...dates].sort().reverse());
    // Each says whether it is in both languages (D98) or a Zhihu answer in Chinese (D41), and
    // links its own page.
    for (const post of published) {
      const item = posts.filter({ has: page.locator(`a[href="/blog/${post.folder}/"]`) });
      await expect(item).toHaveCount(1);
      await expect(item.locator('.post-item__meta')).toContainText(
        post.bilingual ? 'Chinese and English' : 'Chinese, from Zhihu',
      );
      await expect(item.locator('.post-item__meta [lang="zh-CN"]')).toHaveCount(1);
    }
    if (fixtureBuild) {
      // BLOG_FIXTURES=1: the two synthetic posts, the one in two languages first.
      await expect(posts.locator('h3 a')).toHaveText([
        'Test post: Chinese and English side by side',
        'Test post: a sample used to check the layout',
      ]);
      await expect(posts.locator('time').nth(1)).toHaveAttribute('datetime', '2026-10-01');
    }
  });
});

test('keyboard focus on the YouTube facade is visible', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  await isolate(page);
  await page.goto('/builds/xprize-avatar-robot/');
  const facade = page.locator('yt-facade');
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    if (await facade.evaluate((el) => el.contains(document.activeElement))) break;
  }
  await expect(facade.locator('a')).toBeFocused();
  expect(await facade.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
});

test('the nav marks the current page and the current section differently', async ({ page }) => {
  await isolate(page);
  await page.goto('/builds/');
  const builds = page.locator('.site-nav a[href="/builds/"]');
  await expect(builds).toHaveAttribute('aria-current', 'page');
  await page.goto('/builds/xprize-avatar-robot/');
  await expect(builds).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(0);
});

test('mouse users get no focus ring around the player', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  await isolate(page);
  await page.goto('/builds/xprize-avatar-robot/');
  await page.getByRole('link', { name: /Play video/ }).click();
  await expect(page.locator('yt-facade iframe')).toHaveCount(1);
  expect(await page.locator('yt-facade').evaluate((el) => getComputedStyle(el).outlineStyle)).toBe(
    'none',
  );
});

test('the browser refresh shows only repositories the build approved', async ({ page }) => {
  const events = JSON.parse(githubEvents) as Array<Record<string, unknown>>;
  events.unshift({
    id: '99',
    type: 'PushEvent',
    created_at: '2026-10-27T10:00:00Z',
    repo: { name: 'JimmyRaoUF/not-approved-by-the-build' },
    payload: {},
  });
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(events) }),
  );
  await page.goto('/');
  const root = page.locator('[data-github-activity]');
  test.skip(
    (await root.getAttribute('data-allowed-repos')) === null,
    'Build with EXTERNAL_DATA=fixtures to test the approved-repository filter',
  );
  await expect(root.locator('li').first()).toBeVisible();
  await expect(root).not.toContainText('not-approved-by-the-build');
});

/** Where the build read the video from (fetch-external.ts): fixtures, the network, a kept copy. */
function externalSource(): string | null {
  try {
    const data = JSON.parse(
      readFileSync(new URL('../../src/generated/external.json', import.meta.url), 'utf8'),
    ) as {
      source?: unknown;
    };
    return typeof data.source === 'string' ? data.source : null;
  } catch {
    return null;
  }
}

test('the latest-video card shows the newest title that passes the filters (D54)', async ({
  page,
}) => {
  const external = await isolate(page);
  await page.goto('/');
  const card = page.locator('section[aria-labelledby="latest-video"]');
  test.skip((await card.count()) === 0, 'This build has no video (its feed and cache were empty)');
  // On every build, fixtures or the live feed: a title that passes the build's own filters (§15
  // and the strict family rule), a link to the video on YouTube, its date, a poster served from
  // this site, and nothing asked of YouTube before a click.
  const link = card.locator('.latest-video__title a');
  const title = (await link.textContent())?.trim() ?? '';
  expect(title).not.toBe('');
  expect(isPublishableVideoTitle(title), title).toBe(true);
  const href = await link.getAttribute('href');
  expect(href).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
  expect(isKeptOffVideo(new URL(href!).searchParams.get('v')!)).toBe(false);
  await expect(card.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
  await expect(card.locator('img')).toHaveAttribute('src', /^\/_astro\//);
  await expect(card).not.toContainText('daughter');
  expect(external.filter((host) => host.includes('youtube') || host.includes('ytimg'))).toEqual([]);
  // A fixture build: the newest fixture title names a child, so the card skips to the next one.
  if (externalSource() === 'fixtures')
    await expect(card).toContainText(
      'Fixture video: testing a common piece of advice & what happened',
    );
});

test.describe('CS-UDT phone demo', () => {
  const DEMO = '/demos/csudt/csudt_mobile.html';
  const relayLink = (payload: object, query = '') =>
    `${DEMO}${query}#relay=${encodeURIComponent(Buffer.from(JSON.stringify(payload)).toString('base64'))}`;
  const report = {
    v: 1,
    id: 'r-test-1',
    user: 'Neighbor',
    type: 'Flooded road',
    sev: 4,
    txt: 'Water over the curb',
    hood: 'San Marco',
    coords: null,
    t: 0,
  };
  const injected = (page: Page) =>
    page.evaluate(() => (window as unknown as { __relayed?: number }).__relayed);

  test('shows relayed report fields as text, also after a reload', async ({ page }) => {
    await isolate(page);
    await page.goto(
      relayLink({
        ...report,
        user: '<img src=x onerror="window.__relayed=1">',
        txt: '<b>bold</b><img src=x onerror="window.__relayed=2">',
      }),
    );
    const feed = page.locator('#feedList');
    await expect(feed).toContainText('<b>bold</b>');
    await expect(feed.locator('b, img, script')).toHaveCount(0);
    expect(await injected(page)).toBeUndefined();
    await page.goto(DEMO);
    await expect(feed).toContainText('<b>bold</b>');
    await expect(feed.locator('b, img, script')).toHaveCount(0);
    expect(await injected(page)).toBeUndefined();
  });

  test('accepts a valid relayed report and ignores malformed ones', async ({ page }) => {
    await isolate(page);
    const feed = page.locator('#feedList');
    const bad = [
      { ...report, id: 'bad-type', type: 'Anything', txt: 'marker bad type' },
      { ...report, id: 'bad-sev', sev: 9, txt: 'marker bad severity' },
      { ...report, id: 'bad-coords', coords: ['x', 1], txt: 'marker bad coordinates' },
      { ...report, id: 'bad id!', txt: 'marker bad id' },
    ];
    for (const [i, payload] of bad.entries()) {
      await page.goto(relayLink(payload, `?case=${i}`));
      await expect(feed).not.toContainText(payload.txt);
    }
    await page.goto(relayLink({ ...report, coords: [30.31, -81.66] }, '?case=ok'));
    await expect(feed).toContainText('Water over the curb');
    await expect(feed).toContainText('@Neighbor · relayed');
  });

  test('shrinks photos and keeps working when storage is full', async ({ page }) => {
    await isolate(page);
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('Storage is full', 'QuotaExceededError');
      };
    });
    await page.goto(DEMO);
    await page.locator('nav button[data-v="report"]').click();
    const big = await sharp({
      create: { width: 3000, height: 2000, channels: 3, background: '#3a6' },
    })
      .png()
      .toBuffer();
    await page.setInputFiles('#photoIn', { name: 'big.png', mimeType: 'image/png', buffer: big });
    const photo = page.locator('#photoBox img');
    await expect(photo).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
    expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1024);
    await page.locator('#typeChips .chip').first().click();
    await page.locator('#submitBtn').click();
    await expect(page.locator('#toast')).toContainText("Couldn't save in this browser");
    await expect(page.locator('#feedList .feeditem').first()).toContainText('@You');
    await expect(page.locator('#feedList .feeditem').first().locator('img')).toHaveCount(1);
  });
});

// The prototype's LLM step as Jimmy confirmed it on Nov 29, 2026 (facts.md §5.3, D87): the live
// demo at DTRUE 2026 parsed with Claude on a server, and the copy on this site uses keyword rules
// only. The replay as the DTRUE 2026 extended abstract states it (D86): its counts come with their
// conditions and with the abstract's sentence on what a confirmation means; where the rule's
// channels meet, the rewritten lines use the abstract's words. The texts are pinned whole, as the
// unit tests (tests/unit/csudt-claims.test.ts) hold them to facts.md.
test('the CS-UDT pages say what the live demo did and what the replay shows (D86, D87)', async ({
  page,
}) => {
  const meaning =
    'With a citywide simulated pressure drop, confirmations mark where reports and posts coincided: mechanism behavior, not detection performance';
  const liveDemo =
    'For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only';
  await page.goto('/research/civic-digital-twins/');
  const civic = page.locator('main');
  await expect(civic).toContainText(`${liveDemo}.`);
  await expect(civic).not.toContainText('In the design');
  await expect(civic.locator('.flow')).toContainText('Sensor anomaly');
  await expect(civic.locator('.flow')).not.toContainText('Official');
  const replay = civic.locator('.fig').filter({ has: page.locator('.replay') });
  await expect(replay.locator('.fig__note')).toHaveText(
    `The first confirmation is from the run with simulated phone barometers in 14 neighborhoods, which gave four confirmed cells and three open quests by hour 19; official stations alone, as in a zero-install deployment, gave one. ${meaning}. The replay is simulated and all community content is synthetic.`,
  );
  await expect(civic).not.toContainText('storm’s peak');

  await page.goto('/builds/cs-udt/');
  const rows = await page
    .locator('.datasheet')
    .evaluate((dl) =>
      Object.fromEntries(
        [...dl.querySelectorAll('dt')].map((dt) => [
          dt.textContent!.trim(),
          dt.nextElementSibling!.textContent!.trim(),
        ]),
      ),
    );
  expect(rows.Pipeline).toBe(liveDemo);
  expect(rows.Hosting).toBe(
    'Jatin Verma built and deployed the live demo’s server, which runs on Cloudflare Workers with a D1 database. It stores no exact coordinates, strips photo metadata before storing a photo, and keeps device ids only as hashes',
  );
  expect(rows.Verification).toBe(
    'Three-channel convergence rule: a sensor anomaly, a citizen report and a social post in the same ~2.8 km grid cell, within ±4 h of one of them, whatever their content',
  );
  expect(rows.Engagement).toBe(
    'When only two channels line up, nearby residents get a one-tap verification quest; in the demo, the quests are set in advance',
  );
  expect(rows.Replay).toBe(
    `Simulated 30-hour replay modeled on Hurricane Irma (Sep 10–12, 2017): with simulated phone barometers in 14 neighborhoods, the first three-channel confirmation came 10.8 hours in, and by hour 19 there were four confirmed cells and three open quests; official stations alone, as in a zero-install deployment, gave one. ${meaning}`,
  );
  await expect(page.locator('main')).not.toContainText('In the design');

  // On /builds the prototype has the "AI and LLMs" mark (D61, D87) but no "LLM pipeline" tag: the
  // live demo's parser is Jatin Verma's (D123);
  // the matrix is the Table view since D112.
  await page.goto('/builds/?view=table');
  const row = page
    .locator('.matrix tbody tr')
    .filter({ has: page.getByRole('link', { name: 'CS-UDT flood digital twin' }) });
  const areas = await page.locator('.matrix thead th.matrix__area').allTextContents();
  const ai = areas.findIndex((text) => text.trim() === 'AI and LLMs');
  expect(ai).toBeGreaterThanOrEqual(0);
  await expect(row.locator('td').nth(ai)).toHaveText('yes');
  const card = page
    .locator('.build-card')
    .filter({ has: page.getByRole('link', { name: 'CS-UDT flood digital twin' }) });
  await expect(card.locator('.tag-list')).toContainText('digital twin');
  await expect(card.locator('.tag-list')).not.toContainText('LLM pipeline');

  await page.goto('/demos/csudt/');
  // The two sentences, then the note on the copy's own labels (facts.md §5.3, D87).
  await expect(page.locator('main #about-copy')).toContainText(
    `${liveDemo}. Its labels name the keyword rule and the word that matched.`,
  );
  await expect(page.locator('main')).not.toContainText('In the design');
});

test.describe('learners and teachers on the research overview (D66, D109)', () => {
  const SECTION = '#learners-and-teachers';

  test('is a section after Experiments, with its parts in order and the shared citations', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/research/');
    const section = page.locator(SECTION);
    await expect(section.locator('h2')).toHaveText('Modeling learners and teachers');
    await expect(section.locator('.lt__part > h3')).toHaveText([
      'Observing learners',
      'Modeling teachers',
      'Supporting breadth',
    ]);
    // The research overview ends with Experiments, this section and the key to the marks (D109;
    // since D111 the map and the keyword index come first).
    const headings = await page.locator('main h2').allTextContents();
    expect(headings.slice(-3)).toEqual([
      'Experiments',
      'Modeling learners and teachers',
      'How to read this site',
    ]);
    // Inside the section: the lede, then the diagram and the three parts. The scenes have a
    // section of their own (D79).
    const order = await section.evaluate((el) =>
      ['.lede', '.fig', '.lt__part'].map((selector) => {
        const first = el.querySelector(selector)!;
        return [...el.children].findIndex((child) => child === first || child.contains(first));
      }),
    );
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(new Set(order).size).toBe(3);
    await expect(section.locator('.study')).toHaveCount(4);
    // Each card: a short label as its heading, then the work's own title as a citation.
    await expect(section.locator('.study h4').first()).toHaveText(
      'The dissertation: two evaluations of AI in learning',
    );
    await expect(section.locator('.study cite')).toHaveCount(4);
    await expect(section.locator('#teachers-heading ~ .pub-list .pub')).toHaveCount(3);
    await expect(section.locator('#breadth-heading ~ .pub-list .pub')).toHaveCount(4);
    // The home page (D109, reordered by D111): the intro strip, then these.
    await page.goto('/');
    await expect(page.locator('main h2')).toHaveText([
      'How AI learns about people and places',
      'Featured builds',
      'Research',
      'Recent',
    ]);
  });

  test('has no tab and no page of its own', async ({ page }) => {
    await isolate(page);
    await page.goto('/research/');
    // D111: six tabs; CV is a button beside them.
    await expect(page.locator('.site-nav a')).toHaveText([
      'Research',
      'Builds',
      'Publications',
      'Teaching',
      'Writing',
      'About',
    ]);
    await expect(page.locator('.site-header__cv')).toHaveText('CV');
    const response = await page.goto('/learners-and-teachers/');
    expect(response?.status()).toBe(404);
  });

  test('says "learner model", never "world model", and has no em dash in its text', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/research/');
    const text = await page.locator(SECTION).innerText();
    expect(text).toContain('learner model');
    expect(text).not.toMatch(/world model/i);
    expect(text).not.toContain('—');
  });

  test('every link in the study cards leads to a page that has its target', async ({ page }) => {
    await isolate(page);
    await page.goto('/research/');
    const hrefs = await page
      .locator(`${SECTION} .study__links a`)
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    expect(hrefs.length).toBeGreaterThan(7);
    // One visit per page, then every anchor on it: going from one anchor to another on the same
    // page is not a navigation, so it has no response to check.
    const anchorsByPath = new Map<string, string[]>();
    for (const href of hrefs) {
      const [path, anchor] = href.split('#') as [string, string | undefined];
      anchorsByPath.set(path, [...(anchorsByPath.get(path) ?? []), ...(anchor ? [anchor] : [])]);
    }
    for (const [path, anchors] of anchorsByPath) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      for (const anchor of anchors) {
        await expect(page.locator(`[id="${anchor}"]`), `${path}#${anchor}`).toHaveCount(1);
      }
    }
  });

  test('a citation link marks the citation it points at', async ({ page }) => {
    await isolate(page);
    await page.goto('/research/');
    const link = page.locator(`${SECTION} #ieeevr-2020 .study__links a`, { hasText: 'Citation' });
    await expect(link).toHaveAccessibleName('Citation: IEEE VR 2020');
    await link.click();
    await expect(page).toHaveURL(/\/publications\/#ieeevr-2020-ar-smart-glasses$/);
    await expect(page.locator('#ieeevr-2020-ar-smart-glasses')).toHaveCSS(
      'border-left-width',
      '6px',
    );
  });

  test('fits the page at every width, cards and figures included', async ({ page }) => {
    await isolate(page);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/research/');
      await expect(page.locator(`${SECTION} .study`).first()).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${width}px`,
      ).toBeLessThanOrEqual(width);
    }
  });
});

test.describe('sketch scenes on /scenes/ (D68, D109)', () => {
  const SK = '#scenes .sk';
  const SCENES = ['tracker', 'dorm', 'dining', 'puppet', 'reuptake', 'city', 'home'];
  const scene = (page: Page, id: string) => page.locator(`${SK} [data-scene="${id}"]`);
  const tab = (page: Page, id: string) => page.locator(`${SK} [data-scene-button="${id}"]`);
  /** The one line of a set that the scene's state shows (the others stay in the page, unseen). */
  const shown = (scope: Locator) => scope.locator('.sk__when:visible');
  /** Strokes of a drawing that are not fully drawn, by what the browser renders. */
  const undrawn = (scope: Locator) =>
    scope
      .locator('.sk__ink')
      .evaluateAll(
        (paths) => paths.filter((p) => parseFloat(getComputedStyle(p).strokeDashoffset) > 0).length,
      );

  /** The home page with motion reduced: scenes open finished, and the steps are the visitor's. */
  async function openStill(page: Page) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto('/scenes/');
    await page.locator(SK).scrollIntoViewIfNeeded();
  }

  /** The home page with motion on, at a given speed, scrolled so the first drawing is in view. */
  async function openMoving(page: Page, speed: number) {
    await isolate(page);
    await page.goto('/scenes/');
    await page.locator(SK).evaluate((el, value) => {
      (el as HTMLElement).dataset.speed = String(value);
    }, speed);
    await scene(page, 'tracker')
      .locator('svg[data-svg]')
      .evaluate((el) => el.scrollIntoView({ block: 'center' }));
  }

  test('shows one scene at a time, in Jimmy’s order, with Replay and Show all', async ({
    page,
  }) => {
    await openStill(page);
    // The subtitle, then a line that starts with the cue and says what happens (D79; Dec 11,
    // 2026, for visitors with no context).
    await expect(page.locator(`${SK} .sk__sub`)).toHaveText(
      'Each scene shows where the data comes from, what the system builds from it, and who checks it.',
    );
    await expect(page.locator(`${SK} .sk__guide`)).toHaveText(
      'Pick a scene: it draws itself in under half a minute, then it is your turn. Nothing you pick leaves this browser.',
    );
    await expect(page.locator(`${SK} [data-scene-button]`)).toHaveText([
      'Desk, browser',
      'Dorm, laptop',
      'Dining hall, phone',
      'Classroom, puppet',
      'Story, webcam',
      'Street, flood',
      'Garage, shelf',
      'Classroom, tablet',
      'Classroom, Kinect pilot',
      'Zoom class, laptop',
      'Staff room, focus group',
    ]);
    // Grouped by what is observed, and the groups are named for a screen reader too. The teacher
    // scenes are here too (D76).
    for (const [group, count] of [
      ['Learners', 3],
      ['Hands', 2],
      ['City', 1],
      ['Home', 1],
      ['Teachers', 4],
    ] as const)
      await expect(
        page.getByRole('group', { name: group, exact: true }).getByRole('button'),
      ).toHaveCount(count);
    await expect(page.getByRole('button', { name: 'Replay' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show all' })).toBeVisible();
    // The cue that ends the line over the buttons names them; no scene is a link away any more
    // (D76, D79).
    await expect(page.locator(`${SK} .sk__cue`)).toHaveText(/^Pick a scene/);
    await expect(
      page.getByRole('group', { name: 'Pick a scene', exact: true }).getByRole('button'),
    ).toHaveCount(11);
    await expect(page.locator(`${SK} .sk__bar a`)).toHaveCount(0);
    // The open scene's button is filled in; the others look like buttons waiting to be pressed.
    const fill = (id: string) =>
      tab(page, id).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await fill('tracker')).not.toBe(await fill('dorm'));
    expect(await fill('dorm')).not.toBe('rgba(0, 0, 0, 0)');
    for (const id of SCENES) {
      await tab(page, id).click();
      await expect(tab(page, id)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator(`${SK} [data-scene-button][aria-pressed="true"]`)).toHaveCount(1);
      await expect(page.locator(`${SK} .sk__scene:visible`)).toHaveCount(1);
      await expect(scene(page, id)).toBeVisible();
      await expect(scene(page, id).locator('svg[role="img"]')).toHaveAttribute(
        'aria-label',
        /^Line drawing: /,
      );
      // Every scene answers the subtitle's three questions.
      await expect(scene(page, id).locator('.sk__summary dt')).toHaveText([
        'Data from',
        'It builds',
        'Checked by',
      ]);
    }
    await expect(scene(page, 'tracker').locator('.sk__badge')).toHaveText('Prototype');
    await expect(scene(page, 'city').locator('.sk__badge')).toHaveText('Simulated');
    await expect(scene(page, 'dorm').locator('.sk__badge')).toHaveText('Synthetic sample');
  });

  test('the tracker scene: the answer to the pop-up labels the record, and shows no numbers', async ({
    page,
  }) => {
    await openStill(page);
    const tracker = scene(page, 'tracker');
    const label = shown(tracker.locator('.sk__entry--label'));
    await expect(tracker).toHaveAttribute('data-state', 'ready');
    await expect(label).toHaveText('no answer yet');
    await expect(tracker.locator('.sk__results')).toBeHidden();
    const no = tracker.getByRole('radio', { name: 'No' });
    await expect(
      tracker.getByRole('group', { name: 'Did you learn something in the last minute?' }),
    ).toBeVisible();
    // With the keyboard: focus the choice and press Space.
    await no.focus();
    await page.keyboard.press('Space');
    await expect(tracker).toHaveAttribute('data-state', 'done');
    await expect(label).toHaveText('No, I did not learn anything.');
    await expect(tracker.locator('.sk__results')).toBeVisible();
    // Said once: the answer, and the result it released.
    await expect(page.locator(`${SK} [data-live]`)).toHaveText(
      /^No, I did not learn anything\. The log shows what the learner did\./,
    );
    await tracker.getByRole('radio', { name: 'Yes' }).check();
    await expect(label).toHaveText('Yes, I learned something.');
    expect(await tracker.innerText()).not.toMatch(/\d/);
  });

  test('the dorm and dining-hall scenes: marking the interests shows the study’s numbers', async ({
    page,
  }) => {
    await openStill(page);
    await tab(page, 'dorm').click();
    const dorm = scene(page, 'dorm');
    await expect(dorm.locator('.sk__results')).toBeHidden();
    await expect(dorm.locator('.sk__locked')).toBeVisible();
    // Keyboard only: each interest is a pair of radio buttons named by the interest.
    const groups = ['bouldering', 'film photography', 'home espresso', 'car insurance'];
    for (const [index, name] of groups.entries()) {
      const choice = dorm
        .getByRole('group', { name, exact: true })
        .getByRole('radio', { name: index < 2 ? 'Confirm' : 'Reject' });
      await choice.focus();
      await page.keyboard.press('Space');
      await expect(choice).toBeChecked();
      // Results wait for the last mark.
      if (index < 3) await expect(dorm.locator('.sk__results')).toBeHidden();
    }
    await expect(dorm).toHaveAttribute('data-state', 'done');
    await expect(dorm.locator('[data-tally]')).toBeVisible();
    // The visitor's count, beside the study's share (Dec 11, 2026).
    await expect(dorm.locator('[data-tally]')).toHaveText(
      'You confirmed 2 of 4 (50%). Students in the study confirmed about 70% of theirs.',
    );
    await expect(dorm.locator('.sk__results')).toBeVisible();
    await expect(dorm.locator('.sk__result')).toContainText(
      '70.0% of the interests extracted from their browsing history were confirmed',
    );
    await expect(dorm.locator('.sk__locked')).toBeHidden();

    // The dining-hall scene keeps what the visitor confirmed, and notes the shared interest.
    await tab(page, 'dining').click();
    const dining = scene(page, 'dining');
    await expect(dining.locator('.sk__carried-title')).toHaveText(
      'Already in the learner model, from browsing history',
    );
    await expect(dining.locator('[data-carried-list] li')).toHaveText([
      'bouldering',
      'film photography',
    ]);
    await expect(dining.locator('[data-entry][data-name="bouldering"] [data-also]')).toBeVisible();
    await expect(dining.locator('.sk__after > .sk__results')).toBeHidden();
    for (const row of await dining.locator('.sk__marks').all())
      await row.getByRole('radio', { name: 'Confirm' }).check();
    await expect(dining.locator('[data-tally]')).toHaveText(
      'You confirmed 4 of 4 (100%). Students in the study confirmed about 56% of theirs.',
    );
    const results = dining.locator('.sk__after > .sk__results');
    await expect(results).toBeVisible();
    await expect(results).toContainText('56.0% of the interests extracted from their posts');
    await expect(results).toContainText('2.14 grounded units of information per confirmed');
    await expect(results).toContainText('compared with 1.58 for browsing history');
    // Both learner scenes done: what the two sources add together.
    await expect(dining.locator('.sk__result--both')).toBeVisible();
    await expect(dining.locator('.sk__result--both')).toContainText('38.2%');
  });

  test('the dining-hall scene alone does not show what the two sources add together', async ({
    page,
  }) => {
    await openStill(page);
    await tab(page, 'dining').click();
    const dining = scene(page, 'dining');
    await expect(dining.locator('[data-carried]')).toBeHidden();
    for (const row of await dining.locator('.sk__marks').all())
      await row.getByRole('radio', { name: 'Reject' }).check();
    await expect(dining).toHaveAttribute('data-state', 'done');
    await expect(dining.locator('.sk__after > .sk__results .sk__result').first()).toBeVisible();
    await expect(dining.locator('.sk__result--both')).toBeHidden();
    await expect(dining.locator('.sk__both .sk__locked')).toBeVisible();
  });

  test('the puppet scene: one tap turns the puppet and the character on the screen', async ({
    page,
  }) => {
    await openStill(page);
    await tab(page, 'puppet').click();
    const puppet = scene(page, 'puppet');
    const status = shown(puppet.locator('.sk__status'));
    await expect(puppet).toHaveAttribute('data-facing', 'right');
    await expect(status).toHaveText('The puppet faces right. The character on screen faces right.');
    await expect(puppet.locator('.sk__results')).toBeHidden();
    const transformOf = (part: string) =>
      puppet
        .locator(`[data-part="${part}"]`)
        .first()
        .evaluate((el) => getComputedStyle(el).transform);
    expect(await transformOf('puppet')).toBe('none');
    const turn = puppet.getByRole('button', { name: 'Turn the puppet' });
    await turn.focus();
    await page.keyboard.press('Enter');
    await expect(puppet).toHaveAttribute('data-facing', 'left');
    // Mirrored about its own upright axis, the puppet and its character alike.
    for (const part of ['puppet', 'avatar'])
      expect(await transformOf(part), part).toMatch(/^matrix\(-1, 0, 0, 1, /);
    await expect(status).toHaveText(
      'The puppet faces left. The character on screen faces left too.',
    );
    await expect(puppet.locator('.sk__results')).toBeVisible();
    await expect(puppet.locator('.sk__results')).toContainText('through the IMU');
    await expect(page.locator(`${SK} [data-live]`)).toHaveText(
      /^The puppet faces left\. The character on screen faces left too\. The turn reaches the screen/,
    );
    // A tap on the character in the lens turns both back.
    await puppet.locator('rect.sk__hit').last().click();
    await expect(puppet).toHaveAttribute('data-facing', 'right');
    await expect(status).toHaveText('The puppet faces right. The character on screen faces right.');
  });

  test('the flood scene: switching channels off changes what the map cell shows', async ({
    page,
  }) => {
    await openStill(page);
    await tab(page, 'city').click();
    const city = scene(page, 'city');
    const status = shown(city.locator('.sk__status'));
    const sensor = city.getByRole('switch', { name: 'Sensor', exact: true });
    const report = city.getByRole('switch', { name: 'Citizen report' });
    const post = city.getByRole('switch', { name: 'Social post' });
    await expect(sensor).toBeChecked();
    await expect(status).toHaveText(/^Confirmed\. All three channels/);
    await expect(city.locator('[data-part="cell"]').first()).toBeVisible();
    await expect(city.locator('[data-part="cell-tick"]')).toBeVisible();
    await expect(city.locator('.sk__results')).toBeHidden();
    const height = () => city.evaluate((el) => el.getBoundingClientRect().height);
    const before = await height();

    await sensor.focus();
    await page.keyboard.press('Space');
    await expect(sensor).not.toBeChecked();
    await expect(status).toHaveText(
      /^Verification quest\. Two channels line up\. Nearby residents get a one-tap verification quest/,
    );
    await expect(city.locator('svg[data-svg]')).toHaveAttribute('data-off', 'sensor');
    await expect(city.locator('[data-part="cell"]').first()).toBeHidden();
    await expect(city.locator('[data-part="cell-tick"]')).toBeHidden();
    await expect(city.locator('[data-part="cell-hatch"]').first()).toBeVisible();
    // A switched-off channel says so in the place of its description: the scene keeps its height.
    await expect(city.locator('[data-entry][data-off] .sk__off-note')).toBeVisible();
    await expect(city.locator('[data-entry][data-off] .sk__off-note')).toHaveText('switched off');
    await expect(city.locator('[data-entry][data-off] .sk__why')).toBeHidden();
    expect(await height()).toBe(before);
    // The step is done: the replay's numbers, all from facts.md §5.3, with the conditions the
    // DTRUE 2026 abstract gives them (D86).
    const results = city.locator('.sk__results');
    await expect(results).toBeVisible();
    await expect(results).toContainText('10.8 hours into a 30-hour');
    await expect(results).toContainText(
      'three channels first lined up in one cell (with simulated phone barometers)',
    );
    await expect(results).toContainText(
      'By hour 19, simulated phone barometers in 14 neighborhoods gave four confirmed cells and three open quests; official stations alone, as in a zero-install deployment, gave one.',
    );
    await expect(results).toContainText('mechanism behavior, not detection performance.');
    await expect(results).not.toContainText('storm’s peak');
    // The note under the scene says what the live demo did and what the copy on this site does
    // (facts.md §5.3, D87).
    await expect(city.locator('.sk__source')).toContainText(
      'For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword rules as a fallback. The copy on this site has no server and uses keyword rules only.',
    );

    await report.uncheck();
    await expect(status).toHaveText(/^Not confirmed\. One channel alone/);
    await expect(city.locator('[data-part="cell-hatch"]').first()).toBeHidden();
    await post.uncheck();
    await expect(status).toHaveText(/^No data\./);
    expect(await height()).toBe(before);
    await sensor.check();
    await report.check();
    await post.check();
    await expect(status).toHaveText(/^Confirmed\./);
    await expect(city.locator('[data-part="cell-tick"]')).toBeVisible();
  });

  test('cites the paper under each scene that comes from one, linked to its DOI', async ({
    page,
  }) => {
    await openStill(page);
    const papers: Record<string, string | null> = {
      tracker: null,
      dorm: 'https://doi.org/10.1109/ICALT68022.2026.00023',
      dining: 'https://doi.org/10.1109/ICALT68022.2026.00023',
      puppet: 'https://doi.org/10.1007/978-3-030-77599-5_46',
      reuptake: 'https://doi.org/10.1007/978-3-032-46125-4_11',
      // No link has been found for the DTRUE 2026 extended abstract yet.
      city: '',
    };
    for (const [id, url] of Object.entries(papers)) {
      await tab(page, id).click();
      const reference = scene(page, id).locator('.sk__paper');
      if (url === null) {
        // The tracker is an unpublished prototype: no paper to cite.
        await expect(reference, id).toHaveCount(0);
        continue;
      }
      await expect(reference, id).toBeVisible();
      await expect(reference, id).toHaveText(/^Paper: Rao, N\., .*\(20\d\d\)\. .+\./);
      await expect(reference.locator('cite'), id).toHaveCount(1);
      if (url) {
        await expect(reference.getByRole('link'), id).toHaveAttribute('href', url);
        await expect(reference.getByRole('link'), id).toHaveText(url.replace('https://', ''));
      } else {
        await expect(reference.getByRole('link'), id).toHaveCount(0);
      }
    }
    const city = scene(page, 'city').locator('.sk__paper');
    await expect(city).toContainText('Proceedings: EPiC Series in Computing.');
    await expect(city.locator('.sk__award')).toHaveText('Best Paper Mention');
  });

  test('"Show all" shows results with sample answers, and Replay clears the step', async ({
    page,
  }) => {
    await openStill(page);
    await tab(page, 'dorm').click();
    const dorm = scene(page, 'dorm');
    await dorm.getByRole('group', { name: 'bouldering', exact: true }).getByLabel('Reject').check();
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(dorm).toHaveAttribute('data-state', 'done');
    // The visitor's own mark stays; the sample fills in the rest and says so.
    await expect(
      dorm.getByRole('group', { name: 'bouldering', exact: true }).getByLabel('Reject'),
    ).toBeChecked();
    await expect(
      dorm.getByRole('group', { name: 'car insurance', exact: true }).getByLabel('Reject'),
    ).toBeChecked();
    await expect(dorm.locator('.sk__sample-note')).toBeVisible();
    await expect(dorm.locator('[data-tally]')).toBeHidden();
    await expect(dorm.locator('.sk__results')).toBeVisible();
    await expect(dorm.locator('.sk__results')).toContainText('70.0%');
    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(dorm).toHaveAttribute('data-state', 'ready');
    await expect(dorm.locator('input:checked')).toHaveCount(0);
    await expect(dorm.locator('.sk__results')).toBeHidden();
    await expect(dorm.locator('.sk__sample-note')).toBeHidden();
  });

  test('draws a scene stroke by stroke, caption by caption, and stops at "Show all"', async ({
    page,
  }) => {
    test.slow();
    await openMoving(page, 100);
    await expect(scene(page, 'tracker')).toHaveAttribute('data-state', 'ready', {
      timeout: 20_000,
    });
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '3'));
    await tab(page, 'city').click();
    const city = scene(page, 'city');
    await expect(city).toHaveAttribute('data-state', 'playing');
    // Mid-drawing: some strokes are still to come, the pencil is on the paper, and only the
    // captions and rows reached so far are shown.
    expect(await undrawn(city)).toBeGreaterThan(5);
    await expect(city.locator('.sk__pen[data-on]')).toHaveCount(1);
    expect(await city.locator('.sk__steps li[data-on]').count()).toBeLessThan(7);
    await expect(city.locator('[data-entry][data-on]')).toHaveCount(0);
    await expect(city.locator('svg[data-svg]')).toHaveAttribute('data-count', '0');
    // One stroke per path, so the pencil and the line it draws stay together.
    expect(
      await city
        .locator('.sk__ink')
        .evaluateAll((paths) => paths.filter((p) => /M[^M]*M/.test(p.getAttribute('d') ?? ''))),
    ).toHaveLength(0);
    // The step, its status line and its results are out of reach while it draws.
    await expect(city.getByRole('switch', { name: 'Sensor', exact: true })).toBeHidden();
    await expect(shown(city.locator('.sk__status'))).toHaveCount(0);
    await expect(city.locator('.sk__after .sk__locked')).toBeHidden();
    // Then the data arrives: cards on a wire, a first row, and the map cell starts to count.
    await expect(city.locator('.sk__card').first()).toBeAttached({ timeout: 20_000 });
    await expect(city.locator('[data-entry][data-on]')).toHaveCount(1, { timeout: 20_000 });
    await expect(city.locator('svg[data-svg]')).toHaveAttribute('data-count', '1');
    await expect(city.locator('[data-entry][data-on]')).toHaveCount(2, { timeout: 20_000 });
    await expect(city.locator('[data-part="cell-hatch"]').first()).toBeVisible();

    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '100'));
    await expect(city).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    await expect(city.locator('.sk__steps li[data-on]')).toHaveCount(7);
    for (const caption of await city.locator('.sk__steps li').all())
      await expect(caption).toHaveCSS('opacity', '1');
    await expect(city.locator('[data-entry][data-on]')).toHaveCount(3);
    await expect(city.getByRole('switch', { name: 'Sensor', exact: true })).toBeVisible();
    // With all three channels the cell is filled and ticked.
    await expect(city.locator('svg[data-svg]')).toHaveAttribute('data-count', '3');
    await expect(city.locator('[data-part="cell-tick"]')).toBeVisible();
    // No stroke is left hidden, and the pencil, the wire and the cards are gone.
    expect(await undrawn(city)).toBe(0);
    await expect(city.locator('.sk__pen')).toBeHidden();
    await expect(city.locator('.sk__wire, .sk__card')).toHaveCount(0);

    // Replay at normal speed, then stop it.
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '1'));
    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(city).toHaveAttribute('data-state', 'playing');
    expect(await undrawn(city)).toBeGreaterThan(5);
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(city).toHaveAttribute('data-state', 'done');
    expect(await undrawn(city)).toBe(0);
    await expect(city.locator('.sk__results')).toBeVisible();
    await expect(city.locator('.sk__results')).toContainText('10.8 hours');
  });

  test('draws the first scene when its drawing is in view, once, and says nothing meanwhile', async ({
    page,
  }) => {
    await isolate(page);
    // A short window: the scenes are first on /scenes/ (D79, D109), and a taller one shows enough
    // of the first drawing for it to start as the page opens (tested further down).
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
    await page.goto('/scenes/');
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '25'));
    const tracker = scene(page, 'tracker');
    const live = page.locator(`${SK} [data-live]`);
    // Waiting as blank paper: nothing has been drawn while it was out of view.
    await expect(tracker).toHaveAttribute('data-state', 'playing');
    await expect(tracker.locator('[data-step][data-on]')).toHaveCount(0);
    expect(await undrawn(tracker)).toBeGreaterThan(20);
    // The block's first line in view is not enough.
    await page.locator(`${SK} .sk__sub`).evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await page.waitForTimeout(400);
    await expect(tracker.locator('[data-step][data-on]')).toHaveCount(0);
    // Nor is a tenth of the drawing, when it is reached by scrolling: it starts at a fifth, or at
    // 60 px of it (D79 waited for half; Dec 11, 2026, sooner).
    const tenth = await tracker.locator('svg[data-svg]').evaluate((el) => {
      const box = el.getBoundingClientRect();
      window.scrollBy(0, box.top + box.height / 10 - window.innerHeight);
      const now = el.getBoundingClientRect();
      return (window.innerHeight - now.top) / now.height;
    });
    expect(tenth).toBeGreaterThan(0.05);
    expect(tenth).toBeLessThan(0.16);
    await page.waitForTimeout(400);
    await expect(tracker.locator('[data-step][data-on]')).toHaveCount(0);
    expect(await undrawn(tracker)).toBeGreaterThan(20);
    // Record everything the live region is ever given during the automatic drawing.
    await live.evaluate((el) => {
      const said: string[] = [];
      (window as unknown as { said: string[] }).said = said;
      new MutationObserver(() => {
        if (el.textContent) said.push(el.textContent);
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
    // A quarter of the drawing in view: it starts.
    const quarter = await tracker.locator('svg[data-svg]').evaluate((el) => {
      const box = el.getBoundingClientRect();
      window.scrollBy(0, box.top + box.height * 0.26 - window.innerHeight);
      const now = el.getBoundingClientRect();
      return (window.innerHeight - now.top) / now.height;
    });
    expect(quarter).toBeGreaterThan(0.2);
    expect(quarter).toBeLessThan(0.35);
    await expect(tracker.locator('[data-step][data-on]').first()).toBeVisible();
    await tracker.locator('svg[data-svg]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(tracker).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    expect(await page.evaluate(() => (window as unknown as { said: string[] }).said)).toEqual([]);
    // Scrolling away and back does not draw it again.
    await page.evaluate(() => window.scrollTo(0, 0));
    await tracker.locator('svg[data-svg]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(300);
    await expect(tracker).toHaveAttribute('data-state', 'ready');
    expect(await undrawn(tracker)).toBe(0);
  });

  test('a scene that was opened keeps its state; a first scene left undrawn draws on return', async ({
    page,
  }) => {
    await openMoving(page, 100);
    const tracker = scene(page, 'tracker');
    await expect(tracker).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    await tab(page, 'dorm').click();
    const dorm = scene(page, 'dorm');
    await expect(dorm).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    const mark = dorm.getByRole('group', { name: 'bouldering', exact: true }).getByLabel('Reject');
    await mark.check();
    await tab(page, 'tracker').click();
    await expect(tracker).toHaveAttribute('data-state', 'ready');
    await tab(page, 'dorm').click();
    // Back in the dorm scene: not drawn again, and the mark is still there.
    await expect(dorm).toHaveAttribute('data-state', 'ready');
    await expect(mark).toBeChecked();

    // On a fresh page, leave the first scene before it has drawn: it draws when picked again.
    // (A window short enough that under a fifth of the drawing shows, so it has not started by
    // itself: D79, and Dec 11, 2026.)
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 460 });
    await page.goto('/scenes/');
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '100'));
    await tab(page, 'puppet').click();
    await expect(scene(page, 'puppet')).toHaveAttribute('data-state', 'ready', {
      timeout: 20_000,
    });
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '2'));
    await tab(page, 'tracker').click();
    await expect(scene(page, 'tracker')).toHaveAttribute('data-state', 'playing');
    expect(await undrawn(scene(page, 'tracker'))).toBeGreaterThan(10);
  });

  test('keeps the page still while each scene draws and when its results appear', async ({
    page,
  }) => {
    test.slow();
    await openMoving(page, 100);
    await expect(scene(page, 'tracker')).toHaveAttribute('data-state', 'ready', {
      timeout: 20_000,
    });
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '8'));
    // The tracker and the garage too (Dec 11, 2026: the garage grew when its tally appeared).
    for (const id of ['tracker', 'dorm', 'dining', 'puppet', 'reuptake', 'city', 'home']) {
      // The tracker is open already: Replay draws it again.
      if (id === 'tracker') await page.getByRole('button', { name: 'Replay' }).click();
      else await tab(page, id).click();
      const active = scene(page, id);
      // Sampled on every frame of the drawing: the caption being drawn, the rows and the
      // cards must not change the height of the scene.
      const heights = await active.evaluate(
        (el) =>
          new Promise<number[]>((resolve) => {
            const seen = new Set<number>();
            const sample = () => {
              seen.add(Math.round(el.getBoundingClientRect().height * 10) / 10);
              if ((el as HTMLElement).dataset.state === 'playing') requestAnimationFrame(sample);
              else resolve([...seen]);
            };
            sample();
          }),
      );
      expect(heights, id).toHaveLength(1);
      await page.getByRole('button', { name: 'Show all' }).click();
      await expect(active).toHaveAttribute('data-state', 'done');
      expect(
        Math.round((await active.evaluate((el) => el.getBoundingClientRect().height)) * 10) / 10,
        `${id}, results shown`,
      ).toBe(heights[0]);
    }
  });

  test('a control used while its scene draws ends the drawing; Tab from "Show all" does too', async ({
    page,
  }) => {
    await openMoving(page, 100);
    await expect(scene(page, 'tracker')).toHaveAttribute('data-state', 'ready', {
      timeout: 20_000,
    });
    // Normal speed: the drawing takes many seconds, so the scene is still drawing below.
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '1'));
    await tab(page, 'dorm').click();
    const dorm = scene(page, 'dorm');
    await expect(dorm).toHaveAttribute('data-state', 'playing');
    await page.getByRole('button', { name: 'Show all' }).focus();
    await page.keyboard.press('Tab');
    await expect(dorm).toHaveAttribute('data-state', 'ready');
    // Focus is on the scene's first control, not somewhere down the page.
    await expect(
      dorm.getByRole('group', { name: 'bouldering', exact: true }).getByRole('radio').first(),
    ).toBeFocused();

    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(dorm).toHaveAttribute('data-state', 'playing');
    // Replay starts from blank paper: no wire or card left from the drawing it interrupts.
    await expect(dorm.locator('.sk__wire, .sk__card')).toHaveCount(0);
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(dorm).toHaveAttribute('data-state', 'done');
  });

  test('after Back, the controls show what the scenes hold', async ({ page }) => {
    await openStill(page);
    await tab(page, 'dorm').click();
    const dorm = scene(page, 'dorm');
    for (const row of await dorm.locator('.sk__marks').all())
      await row.getByRole('radio', { name: 'Confirm' }).check();
    await expect(dorm).toHaveAttribute('data-state', 'done');
    await page.goto('/about/');
    await page.goBack();
    await page.locator(SK).scrollIntoViewIfNeeded();
    await tab(page, 'dorm').click();
    const state = await dorm.getAttribute('data-state');
    const checked = await dorm.locator('input:checked').count();
    // Either the page came back as it was, or it started over: never marks without their results.
    expect([state, checked]).toEqual(state === 'done' ? ['done', 4] : ['ready', 0]);
  });

  test('without JavaScript, all eleven scenes are there, these seven finished, with sample answers', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/scenes/');
    await expect(page.locator(`${SK} .sk__scene:visible`)).toHaveCount(11);
    await expect(page.locator(`${SK} .sk__heading`)).toHaveText([
      'Clicks, scrolls, searches and gaze in a browser',
      'Browsing history on a dorm laptop',
      'Social-media posts on a phone',
      'A puppet tracked by a camera and a motion sensor',
      'A story told with the hands, and the return trip to its recording',
      'A flooded street, seen through three channels',
      'Somewhere on this shelf: a memory of where things are',
      /^A student’s experiences/,
      'A teacher’s words, heard by a Kinect and matched to students',
      'A teacher’s words on Zoom, heard by the laptop and matched to students',
      /^What teachers draw on/,
    ]);
    // The scene buttons could do nothing, so none is shown.
    await expect(page.locator(`${SK} [data-scene-button]:visible`)).toHaveCount(0);
    await expect(page.locator(`${SK} .sk__cue`)).toBeHidden();
    // The eleven scenes come before the rest of /scenes/ (D79, D109), so a link leads past them.
    const skip = page.locator(`${SK} .sk__skip a`);
    await expect(skip).toBeVisible();
    await expect(skip).toHaveText('Skip the scenes');
    await skip.click();
    await expect(page).toHaveURL(/#how-made$/);
    const landed = await page.evaluate(() => {
      const target = document.querySelector(':target')!;
      const scenes = document.querySelector('#scenes')!.getBoundingClientRect();
      return {
        id: target.id,
        top: target.getBoundingClientRect().top,
        scenesBottom: scenes.bottom,
      };
    });
    expect(landed.id).toBe('how-made');
    // The scenes are above the window now, and how they were made begins in it.
    expect(landed.scenesBottom).toBeLessThanOrEqual(landed.top);
    expect(landed.top).toBeLessThan(page.viewportSize()!.height);
    await expect(page.locator(`${SK} .sk__ctl`)).toBeHidden();
    await expect(page.getByRole('button', { name: 'Turn the puppet' })).toBeHidden();
    await expect(page.locator(`${SK} .sk__locked:visible`)).toHaveCount(0);
    for (const id of SCENES) {
      const active = scene(page, id);
      // Finished drawings, by what the browser renders: every line fully drawn, every fill in.
      expect(await active.locator('.sk__ink').count(), id).toBeGreaterThan(10);
      expect(await undrawn(active), id).toBe(0);
      for (const fill of await active.locator('.sk__fill:visible').all())
        await expect(fill).toHaveCSS('opacity', '1');
      // Every caption is shown.
      const captions = await active.locator('.sk__steps li').all();
      expect(captions.length, id).toBeGreaterThanOrEqual(6);
      for (const caption of captions) {
        await expect(caption).toBeVisible();
        await expect(caption).toHaveCSS('opacity', '1');
      }
      // The results are plain content.
      await expect(active.locator('.sk__after > .sk__results')).toBeVisible();
    }
    await expect(scene(page, 'dorm').locator('.sk__results')).toContainText('70.0%');
    await expect(scene(page, 'dining').locator('.sk__results')).toContainText('56.0%');
    await expect(scene(page, 'dining').locator('.sk__result--both')).toBeVisible();
    await expect(scene(page, 'dining').locator('.sk__result--both')).toContainText('38.2%');
    await expect(scene(page, 'city').locator('.sk__results')).toContainText('10.8 hours');
    // Sample answers, which cannot be changed, and a line that says they are samples.
    await expect(scene(page, 'dorm').locator('.sk__sample-note')).toBeVisible();
    await expect(scene(page, 'dorm').locator('input:checked')).toHaveCount(4);
    await expect(scene(page, 'dorm').locator('input:enabled')).toHaveCount(0);
    await expect(shown(scene(page, 'tracker').locator('.sk__entry--label'))).toHaveText(
      'Yes, I learned something.',
    );
    await expect(shown(scene(page, 'puppet').locator('.sk__status'))).toHaveText(
      'The puppet faces right. The character on screen faces right.',
    );
    await expect(shown(scene(page, 'city').locator('.sk__status'))).toHaveText(/^Confirmed\./);
    await expect(scene(page, 'city').locator('[data-part="cell-tick"]')).toBeVisible();
    // The Hands as Narrators scene shows its sample reason, the most common one (D89).
    await expect(shown(scene(page, 'reuptake').locator('.sk__status'))).toHaveText(
      /^Forgot details: 249 of 397 episodes/,
    );
    await expect(scene(page, 'reuptake').locator('.sk__results')).toContainText(
      'Roughly a quarter',
    );
    // Switches that could not be used are not shown.
    await expect(scene(page, 'city').locator('.sk__switch:visible')).toHaveCount(0);
    await context.close();
  });

  test('falls back to the finished scenes if its script never starts, and stays there', async ({
    page,
  }) => {
    test.slow();
    await isolate(page);
    await page.route(/SketchScenes.*\.js$/, (route) => route.abort());
    await page.goto('/scenes/');
    // Until the script starts, the open scene is blank paper (D79): the finished drawing the
    // page ships would be wiped a moment later, in the first screen. Hidden, not removed, so
    // the scene keeps its place.
    const ink = scene(page, 'tracker').locator('.sk__ink').first();
    const entry = scene(page, 'tracker').locator('.sk__entry').first();
    await expect(ink).toHaveCSS('visibility', 'hidden');
    await expect(entry).toHaveCSS('visibility', 'hidden');
    expect(await ink.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(0);
    await expect(page.locator(`${SK} .sk__skip`)).toBeHidden();
    await expect(page.locator(SK)).toHaveAttribute('data-failed', '', { timeout: 8_000 });
    await expect(ink).toHaveCSS('visibility', 'visible');
    await expect(entry).toHaveCSS('visibility', 'visible');
    await expect(page.locator(`${SK} .sk__skip a`)).toBeVisible();
    await expect(page.locator(`${SK} .sk__scene:visible`)).toHaveCount(11);
    await expect(page.locator(`${SK} [data-scene-button]:visible`)).toHaveCount(0);
    await expect(page.locator(`${SK} .sk__ctl`)).toBeHidden();
    await expect(scene(page, 'dining').locator('.sk__after > .sk__results')).toBeVisible();
    await expect(scene(page, 'dining').locator('.sk__results')).toContainText('56.0%');
  });

  test('has no accessibility violations in any scene, light or dark, mid-step or finished', async ({
    page,
  }) => {
    test.slow();
    for (const colorScheme of ['light', 'dark'] as const) {
      // A fresh page for each theme, so every scene is scanned before and after its step.
      await openStill(page);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      for (const id of SCENES) {
        await tab(page, id).click();
        for (const finished of [false, true]) {
          if (finished) await page.getByRole('button', { name: 'Show all' }).click();
          await expect(scene(page, id)).toHaveAttribute('data-state', finished ? 'done' : 'ready');
          const results = await new AxeBuilder({ page })
            .include('#scenes .sk')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect(
            results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`),
            `${id}, ${colorScheme}, ${finished ? 'finished' : 'ready'}`,
          ).toEqual([]);
        }
      }
    }
  });

  test('every control is a target of at least 24 px and shows where the focus is', async ({
    page,
  }) => {
    await openStill(page);
    for (const id of SCENES) {
      await tab(page, id).click();
      // The link in a scene's reference is part of a sentence: WCAG 2.5.8 leaves it out. The
      // "Skip drawing" of the other layout, and both under reduced motion, are not shown.
      const controls = page.locator(
        `${SK} .sk__bar :is(button, a):visible, ${SK} [data-scene="${id}"] :is(button, input):visible`,
      );
      for (const control of await controls.all()) {
        const box = (await control.boundingBox())!;
        expect(
          Math.min(box.width, box.height),
          `${id}: ${await control.evaluate((el) => el.outerHTML.slice(0, 80))}`,
        ).toBeGreaterThanOrEqual(24);
      }
    }
    // A drawn face shows the focus ring of the input that lies over it.
    // Tab order: the scene buttons, Replay, Show all, then the open scene's first control.
    await tab(page, 'dorm').click();
    await page.getByRole('button', { name: 'Show all' }).focus();
    await page.keyboard.press('Tab');
    const focused = page.locator(`${SK} [data-scene="dorm"] input:focus`);
    await expect(focused).toHaveCount(1);
    expect(
      await focused.evaluate((el) => getComputedStyle(el.nextElementSibling!).outlineStyle),
    ).toBe('solid');
  });

  test('fits a 375 px phone and wider screens in every scene, with and without JavaScript', async ({
    page,
    browser,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/scenes/');
      for (const id of SCENES) {
        await tab(page, id).click();
        await page.getByRole('button', { name: 'Show all' }).click();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${id} at ${width}px`,
        ).toBeLessThanOrEqual(width);
      }
    }
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 800 },
    });
    const plain = await context.newPage();
    await plain.goto('/scenes/');
    expect(await plain.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await context.close();
  });

  test('on a phone held upright the drawing stays in view while its control is used', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openStill(page);
    await tab(page, 'puppet').click();
    const puppet = scene(page, 'puppet');
    const turn = puppet.getByRole('button', { name: 'Turn the puppet' });
    await turn.scrollIntoViewIfNeeded();
    await turn.click();
    await expect(puppet).toHaveAttribute('data-facing', 'left');
    // The button and the whole drawing are in the window together.
    await expect(turn).toBeInViewport();
    await expect(puppet.locator('svg[data-svg]')).toBeInViewport({ ratio: 1 });
    // A wide window has the panel beside the drawing, and nothing is pinned.
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await puppet.locator('.sk__board').evaluate((el) => getComputedStyle(el).position)).toBe(
      'static',
    );
  });

  test('the home page has all eleven scenes under the intro, switching in place, and links /scenes/ (D111)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto('/');
    const ids = await page
      .locator('main > section')
      .evaluateAll((sections) => sections.map((el) => el.getAttribute('aria-labelledby')));
    expect(ids).toEqual([
      'intro-name',
      'scenes-heading',
      'featured-heading',
      'research-heading',
      'recent-heading',
    ]);
    const home = page.locator('section[aria-labelledby="scenes-heading"]');
    await expect(home.locator('h2')).toHaveText('How AI learns about people and places');
    await expect(home.locator('.sk__scene')).toHaveCount(11);
    // The first scene is open; the buttons pick another in place.
    await expect(home.locator('[data-scene-button]')).toHaveCount(11);
    await expect(home.locator('[data-scene-button="tracker"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(home.locator('.sk__scene.is-active .sk__heading')).toHaveText(
      'Clicks, scrolls, searches and gaze in a browser',
    );
    await expect(home.getByRole('button', { name: 'Replay' })).toBeVisible();
    await expect(home.getByRole('link', { name: `All 11 scenes on one page` })).toHaveAttribute(
      'href',
      '/scenes/',
    );
    // The home page's step works there as on /scenes/.
    await home.locator('.sk__scene.is-active').scrollIntoViewIfNeeded();
    await expect(home.locator('[data-scene="tracker"]')).toBeVisible();
    // /scenes/ has all eleven, under the title and the positioning line.
    await openStill(page);
    await expect(page.locator('#scenes > h1')).toHaveText('How AI learns about people and places');
    await expect(page.locator('#scenes > .scenes__line')).toHaveText(
      'I study where an AI’s knowledge of a person should come from, and how anyone can check it.',
    );
    await page.goto('/');
    // From 62rem the Elsewhere links share the row of the three actions, on one line (D79).
    const intro = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const links = [...document.querySelectorAll('.intro__links a')].map((a) =>
        Math.round(a.getBoundingClientRect().top),
      );
      return {
        actions: box('.intro__actions'),
        links: box('.intro__links'),
        tops: new Set(links).size,
      };
    });
    if (page.viewportSize()!.width >= 992) {
      expect(intro.tops).toBe(1);
      expect(
        Math.abs(
          intro.links.top + intro.links.height / 2 - (intro.actions.top + intro.actions.height / 2),
        ),
      ).toBeLessThan(4);
      expect(intro.links.left).toBeGreaterThan(intro.actions.right);
    } else expect(intro.links.top).toBeGreaterThanOrEqual(intro.actions.bottom);
    await expect(page.locator('#learners-and-teachers')).toHaveCount(0);
    // With the scene shown by the script, there is nothing to skip.
    await expect(home.locator('.sk__skip')).toBeHidden();
  });

  test('the scene buttons are tiles of one height, one size per row: one row on a wide screen, two or three narrower, five on a phone', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    /** Words of the tiles' two lines that the browser broke over two lines. */
    const brokenWords = () =>
      page.locator(`${SK} .sk__tabs`).evaluate((el) => {
        const broken: string[] = [];
        for (const line of el.querySelectorAll('.sk__tab-place, .sk__tab-thing'))
          for (const node of line.childNodes) {
            if (node.nodeType !== Node.TEXT_NODE) continue;
            const text = node.textContent ?? '';
            for (const match of text.matchAll(/\S+/g)) {
              const range = document.createRange();
              range.setStart(node, match.index);
              range.setEnd(node, match.index + match[0].length);
              const tops = [...range.getClientRects()]
                .filter((rect) => rect.width > 0)
                .map((rect) => Math.round(rect.top));
              if (new Set(tops).size > 1) broken.push(match[0]);
            }
          }
        return broken;
      });
    const LABELS = [
      'Desk, browser',
      'Dorm, laptop',
      'Dining hall, phone',
      'Classroom, puppet',
      'Story, webcam',
      'Street, flood',
      'Garage, shelf',
      'Classroom, tablet',
      'Classroom, Kinect pilot',
      'Zoom class, laptop',
      'Staff room, focus group',
    ];
    for (const [width, rows] of [
      // Eleven tiles in one row from 72rem (D94; ten fitted from there too, D89), two full rows
      // from 47rem, three from 30rem (three learner tiles, then four a row), and on a phone the
      // learner tiles across, then two a row. Every breakpoint at its edges.
      [1280, 1],
      [1152, 1],
      [1151, 2],
      [1072, 2],
      [768, 2],
      [752, 2],
      [751, 3],
      [600, 3],
      [480, 3],
      [479, 5],
      [390, 5],
      [360, 5],
      [320, 5],
      [300, 5],
      [256, 5],
      // A phone zoomed in: one tile per row (below 16rem).
      [240, 11],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/scenes/');
      const tiles = page.locator(`${SK} [data-scene-button]`);
      await expect(tiles).toHaveCount(11);
      // offsetTop, not the painted box: the open scene's tile is drawn 2 px lower.
      const boxes = await tiles.evaluateAll((els) =>
        els.map((el) => ({
          top: (el as HTMLElement).offsetTop,
          width: Math.round((el as HTMLElement).offsetWidth),
          height: (el as HTMLElement).offsetHeight,
          // Neither line of a label wraps or is cut off.
          // Lines of text in each part: its height over its line height.
          lines: [...el.querySelectorAll<HTMLElement>('.sk__tab-place, .sk__tab-thing')].map(
            (line) =>
              Math.round(
                line.getBoundingClientRect().height / parseFloat(getComputedStyle(line).lineHeight),
              ),
          ),
          spill: el.scrollWidth - el.clientWidth,
        })),
      );
      expect(new Set(boxes.map((box) => box.top)).size, `${width}px: rows`).toBe(rows);
      expect(Math.min(...boxes.map((box) => box.height)), `${width}px`).toBeGreaterThanOrEqual(44);
      if (rows === 1)
        expect(new Set(boxes.map((box) => box.width)).size, `${width}px: one width`).toBe(1);
      for (const box of boxes) expect(box.spill, `${width}px`).toBeLessThanOrEqual(0);
      // From 320 px, the narrowest the page is made for, every label keeps each part on one line
      // and every tile has one height. Narrower, "Dining hall" may take two lines in its third
      // of the row (as before D89), but no word is ever broken.
      if (width >= 320) {
        expect(new Set(boxes.map((box) => box.height)).size, `${width}px: one height`).toBe(1);
        for (const box of boxes) expect(box.lines, `${width}px`).toEqual([1, 1]);
      }
      expect(await brokenWords(), `${width}px: words broken`).toEqual([]);
      // Two lines to the eye, one name to a screen reader: the comma stays in it.
      for (const [index, label] of LABELS.entries())
        await expect(tiles.nth(index), `${width}px`).toHaveAccessibleName(label);
      // Replay and Show all: beside the scene's heading on a wide screen, in a row of their own
      // on a narrow one; always after the tiles for the keyboard.
      const place = await page.locator(SK).evaluate((el) => {
        const box = (selector: string) => el.querySelector(selector)!.getBoundingClientRect();
        const [ctl, head, heading, tabs] = [
          box('.sk__ctl'),
          box('.sk__scene.is-active .sk__head'),
          box('.sk__scene.is-active .sk__heading'),
          box('.sk__tabs'),
        ];
        return {
          besideHeading: Math.abs(ctl.top - head.top) < 1 && ctl.left >= heading.right,
          belowTiles: ctl.top >= tabs.bottom,
        };
      });
      expect(place.belowTiles, `${width}px`).toBe(true);
      expect(place.besideHeading, `${width}px`).toBe(width >= 992);
      // The tiles and the page as a whole fit the window at every width, even below 320 px, the
      // narrowest the page is made for.
      expect(
        await page.locator(`${SK} .sk__tabs`).evaluate((el) => el.getBoundingClientRect().right),
        `${width}px`,
      ).toBeLessThanOrEqual(width);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${width}px`,
      ).toBeLessThanOrEqual(width);
    }
    // A larger default text size, as a visitor sets it in the browser: the breakpoints are in
    // rem, so a 430 px phone at 20 px is 21.5rem wide and takes the phone's five rows, and no
    // word breaks.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 20, fixed: 16 } });
    for (const [width, rows] of [
      [430, 5],
      [390, 5],
      [360, 5],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/scenes/');
      const tops = await page
        .locator(`${SK} [data-scene-button]`)
        .evaluateAll((els) => els.map((el) => (el as HTMLElement).offsetTop));
      expect(new Set(tops).size, `${width}px at 20 px: rows`).toBe(rows);
      expect(await brokenWords(), `${width}px at 20 px: words broken`).toEqual([]);
    }
  });

  test('the first scene starts as the page opens where a fifth of its drawing shows, and waits where less does; reduced motion shows it finished', async ({
    page,
  }) => {
    await isolate(page);
    const tracker = scene(page, 'tracker');
    /** The share of the first drawing that is inside the window. */
    const inView = () =>
      tracker.locator('svg[data-svg]').evaluate((el) => {
        const box = el.getBoundingClientRect();
        return Math.max(0, Math.min(window.innerHeight, box.bottom) - box.top) / box.height;
      });
    // A fifth of the drawing or more in the first screen: it starts without a scroll (D79 waited
    // for half; Dec 11, 2026, sooner). On /scenes/ that holds on a 13- or 14-inch laptop too
    // (D109), and in a short window.
    for (const [width, height] of [
      [1280, 1000],
      [1280, 900],
      [1440, 790],
      [1366, 768],
      [1280, 700],
      [1280, 600],
      [1366, 560],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/scenes/');
      expect(await inView(), `${width}x${height}`).toBeGreaterThanOrEqual(0.2);
      await expect(
        tracker.locator('[data-step][data-on]').first(),
        `${width}x${height}`,
      ).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
    // A strip of it under 60 px (a very short window), or nothing: it waits as blank paper
    // rather than draw almost all below the window's edge.
    for (const [width, height] of [
      [1440, 510],
      [1366, 490],
      [1280, 460],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/scenes/');
      expect(await inView(), `${width}x${height}`).toBeLessThan(0.2);
      await page.waitForTimeout(800);
      await expect(tracker.locator('[data-step][data-on]'), `${width}x${height}`).toHaveCount(0);
      expect(await undrawn(tracker)).toBeGreaterThan(20);
    }
    // Reduced motion: finished from the start, at any size.
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/scenes/');
    await expect(tracker).toHaveAttribute('data-state', 'ready');
    expect(await undrawn(tracker)).toBe(0);
  });

  test('loads under 50 KB of JavaScript on the home page, and no framework runtime', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/scenes/');
    const sources = await page
      .locator('script[src]')
      .evaluateAll((scripts) => scripts.map((script) => script.getAttribute('src')!));
    expect(sources.length).toBeGreaterThan(0);
    let total = 0;
    for (const src of sources) {
      const file = readFileSync(new URL(`../../dist${src}`, import.meta.url));
      total += gzipSync(file).length;
      // Modules the scripts import are part of what the page loads.
      for (const [, name] of file.toString().matchAll(/from\s*"\.\/([^"]+\.js)"/g))
        total += gzipSync(
          readFileSync(new URL(`../../dist/_astro/${name}`, import.meta.url)),
        ).length;
    }
    expect(total).toBeLessThan(50_000);
    // React's client runtime alone is larger than that (D68): the home page must not load it.
    expect(sources.join(' ')).not.toMatch(/client\.[\w-]+\.js/);
  });
});

test.describe('the Hands as Narrators scene, beside the puppet (D89)', () => {
  const SK = '#scenes .sk';
  const ID = 'reuptake';
  const scene = (page: Page) => page.locator(`${SK} [data-scene="${ID}"]`);
  const tab = (page: Page) => page.locator(`${SK} [data-scene-button="${ID}"]`);
  const shown = (scope: Locator) => scope.locator('.sk__when:visible');
  const undrawn = (scope: Locator) =>
    scope
      .locator('.sk__ink')
      .evaluateAll(
        (paths) => paths.filter((p) => parseFloat(getComputedStyle(p).strokeDashoffset) > 0).length,
      );
  /** The reasons whose marks the drawing shows, by what the browser renders. */
  const pictured = (scope: Locator) =>
    scope.locator('svg [data-part^="pick-"]').evaluateAll((parts) => [
      ...new Set(
        parts
          .filter((part) => {
            const style = getComputedStyle(part);
            return style.visibility !== 'hidden' && style.opacity !== '0';
          })
          .map((part) => part.getAttribute('data-part')),
      ),
    ]);
  /** Every reason: its value, the radio's name and the outcome it shows. */
  const options = (scope: Locator) =>
    scope.locator('.sk__pick input').evaluateAll((inputs) =>
      inputs.map((input) => ({
        value: (input as HTMLInputElement).value,
        name: input.nextElementSibling!.textContent!.trim(),
        sample: input.hasAttribute('data-sample'),
        outcome: input
          .closest('[data-scene]')!
          .querySelector(`.sk__status [data-when="${(input as HTMLInputElement).value}"]`)!
          .textContent!.trim(),
      })),
    );

  async function openStill(page: Page) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto('/scenes/');
    await page.locator(SK).scrollIntoViewIfNeeded();
    await tab(page).click();
    await expect(scene(page)).toHaveAttribute('data-state', 'ready');
  }

  test('tells the study in its steps, and each reason picked shows its count of the 397 episodes', async ({
    page,
  }) => {
    await openStill(page);
    const active = scene(page);
    await expect(
      page.getByRole('group', { name: 'Hands', exact: true }).getByRole('button'),
    ).toHaveText(['Classroom, puppet', 'Story, webcam']);
    await expect(active.locator('.sk__heading')).toHaveText(
      'A story told with the hands, and the return trip to its recording',
    );
    await expect(active.locator('.sk__steps li')).toHaveText([
      'Part one: a table in front of a webcam.',
      'A student makes up a short story and acts it out with their hands while narrating. This is hand enactment.',
      'They are told they will write the story a week later and can go back to the recording, so they need not memorize it.',
      'Part two, about a week later: their own video on one side of the screen, a pane for writing on the other.',
      'The platform logs every play, pause, drag and keystroke, and follows their gaze through the webcam.',
      'Each look back at the video, tied to a logged action, is one return trip: an episode of idea reuptake.',
      'Why does the writer go back?',
    ]);
    await expect(active.locator('.sk__name')).toHaveText([
      'Play and pause',
      'Drag',
      'Keystrokes',
      'Gaze',
    ]);
    // Nothing picked yet: no reason in the drawing, no outcome, results waiting.
    await expect(active.locator('.sk__pick input:checked')).toHaveCount(0);
    expect(await pictured(active)).toEqual([]);
    await expect(shown(active.locator('.sk__status'))).toHaveCount(0);
    await expect(active.locator('.sk__results')).toBeHidden();
    await expect(active.locator('.sk__after .sk__locked')).toHaveText(
      'Make your guess to see what the study found.',
    );
    const all = await options(active);
    expect(all.map((option) => option.name)).toEqual([
      'Forgot details',
      'Organize connections',
      'Confirm completion',
      'Improve quality',
      'Distraction',
    ]);
    expect(all.filter((option) => option.sample).map((option) => option.value)).toEqual(['forgot']);
    const counts: number[] = [];
    for (const [index, option] of all.entries()) {
      const radio = active.getByRole('radio', { name: option.name, exact: true });
      if (index === 0) {
        // With the keyboard: focus the reason and press Space, then Enter to make it the guess
        // (Dec 11, 2026: picking only selects, so the arrow keys can reach every reason first).
        await radio.focus();
        await page.keyboard.press('Space');
        await expect(active).toHaveAttribute('data-state', 'ready');
        await expect(shown(active.locator('.sk__status'))).toHaveCount(0);
        await page.keyboard.press('Enter');
      } else await radio.check();
      await expect(radio).toBeChecked();
      await expect(active).toHaveAttribute('data-state', 'done');
      expect(await pictured(active), option.value).toEqual([`pick-${option.value}`]);
      await expect(shown(active.locator('.sk__status'))).toHaveText(option.outcome);
      counts.push(Number(/: (\d+) of 397 episodes/.exec(option.outcome)![1]));
      await expect(active.locator('.sk__results')).toBeVisible();
      if (index === 0) {
        const live = page.locator(`${SK} [data-live]`);
        await expect(live).toContainText(option.outcome);
        await expect(live).toContainText('Roughly a quarter');
      }
    }
    expect(counts).toEqual([249, 55, 49, 37, 7]);
    await expect(active.locator('.sk__big')).toHaveText([
      'Roughly a quarter',
      '13 of 24',
      '3.4 drags',
    ]);
    await expect(active.locator('.sk__summary dd')).toHaveText([
      'The student’s own recording of their hands, and a log of video actions, keystrokes and webcam gaze while they write',
      'The researchers’ coding of the screen recordings: each return to the recording, with a reason inferred from behavior',
      'A second coder (Cohen’s κ = .87), with each return anchored to a logged event to offset webcam gaze noise',
    ]);
    await expect(active.locator('.sk__source')).toContainText(
      'The drawing is an illustration, not a picture of the study',
    );
    // Nothing in the scene names a child, or an animal but the rabbit of its made-up story.
    expect(await active.innerText()).not.toMatch(
      /\b(child|children|kid|kids|cat|dog|bird|fox|bear|deer|horse|mouse|duck|owl|wolf)s?\b/i,
    );
  });

  test('"Show all" picks the sample and says so; Replay clears the pick', async ({ page }) => {
    await openStill(page);
    const active = scene(page);
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(active).toHaveAttribute('data-state', 'done');
    await expect(active.getByRole('radio', { name: 'Forgot details', exact: true })).toBeChecked();
    expect(await pictured(active)).toEqual(['pick-forgot']);
    await expect(shown(active.locator('.sk__status'))).toHaveText(/^Forgot details: 249 of 397/);
    await expect(active.locator('.sk__sample-note')).toBeVisible();
    await page.getByRole('button', { name: 'Replay' }).click();
    await expect(active).toHaveAttribute('data-state', 'ready');
    await expect(active.locator('input:checked')).toHaveCount(0);
    expect(await pictured(active)).toEqual([]);
    await expect(active.locator('.sk__sample-note')).toBeHidden();
  });

  test('draws without the reasons, keeps the page still, then shows only the one picked', async ({
    page,
  }) => {
    test.slow();
    await isolate(page);
    await page.goto('/scenes/');
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '100'));
    // The page opens on its first scene, the tracker's: let it finish drawing first.
    const tracker = page.locator(`${SK} [data-scene="tracker"]`);
    await tracker.locator('svg[data-svg]').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(tracker).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '4'));
    await tab(page).click();
    const active = scene(page);
    await expect(active).toHaveAttribute('data-state', 'playing');
    // Sampled on every frame: no reason's line is ever traced or shown, and the scene's
    // height never changes.
    const { seen, heights } = await active.evaluate(
      (el) =>
        new Promise<{ seen: string[]; heights: number[] }>((resolve) => {
          const found = new Set<string>();
          const sizes = new Set<number>();
          const sample = () => {
            sizes.add(Math.round(el.getBoundingClientRect().height * 10) / 10);
            for (const part of el.querySelectorAll<SVGPathElement>('svg [data-part^="pick-"]')) {
              const style = getComputedStyle(part);
              const offset = parseFloat(part.style.strokeDashoffset);
              const traced =
                part.classList.contains('sk__ink') &&
                !Number.isNaN(offset) &&
                offset < part.getTotalLength() - 1;
              if (traced || (style.visibility !== 'hidden' && style.opacity !== '0'))
                found.add(part.getAttribute('data-part')!);
            }
            if ((el as HTMLElement).dataset.state === 'playing') requestAnimationFrame(sample);
            else resolve({ seen: [...found], heights: [...sizes] });
          };
          sample();
        }),
    );
    expect(seen).toEqual([]);
    expect(heights).toHaveLength(1);
    await expect(active).toHaveAttribute('data-state', 'ready');
    expect(await undrawn(active)).toBe(0);
    for (const option of await options(active)) {
      await active.getByRole('radio', { name: option.name, exact: true }).check();
      await expect
        .poll(() => pictured(active), { message: option.value })
        .toEqual([`pick-${option.value}`]);
      expect(
        Math.round((await active.evaluate((el) => el.getBoundingClientRect().height)) * 10) / 10,
        option.value,
      ).toBe(heights[0]);
    }
  });

  test('shows the reason picked in line as well as color, also in forced colors', async ({
    page,
  }) => {
    await openStill(page);
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const active = scene(page);
    for (const option of await options(active)) {
      await active.getByRole('radio', { name: option.name, exact: true }).check();
      const lines = active.locator(`svg .sk__ink[data-part="pick-${option.value}"]`);
      expect(await lines.count(), option.value).toBeGreaterThan(0);
      for (const line of await lines.all()) await expect(line).toBeVisible();
    }
  });

  test('without JavaScript, it is there finished, with the sample reason, its paper and its video', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/scenes/');
    const active = scene(page);
    await expect(active).toBeVisible();
    expect(await undrawn(active)).toBe(0);
    await expect(active.getByRole('radio', { name: 'Forgot details', exact: true })).toBeChecked();
    await expect(active.locator('input:enabled')).toHaveCount(0);
    expect(await pictured(active)).toEqual(['pick-forgot']);
    await expect(shown(active.locator('.sk__status'))).toHaveText(/^Forgot details: 249 of 397/);
    await expect(active.locator('.sk__sample-note')).toBeVisible();
    await expect(active.locator('.sk__after > .sk__results')).toBeVisible();
    await expect(active.locator('.sk__paper')).toContainText('Hands as Narrators');
    await expect(active.locator('.sk__paper a')).toHaveAttribute(
      'href',
      'https://doi.org/10.1007/978-3-032-46125-4_11',
    );
    await expect(active.locator('[data-scene-videos]')).toHaveText(
      'On video, a whiteboard summary of the paper: Hands as Narrators (4:19)',
    );
    // After the paper, the platform the study ran on, with its page.
    const platform = active.locator('[data-scene-platform]');
    await expect(platform).toHaveText('Platform: Gaze and interaction-log study platform');
    await expect(platform.getByRole('link')).toHaveAttribute('href', '/builds/gaze-log-platform/');
    expect(
      await platform.evaluate((el) => el.previousElementSibling?.classList.contains('sk__paper')),
    ).toBe(true);
    await context.close();
  });
});

test.describe('the LociVision scene, a made-up garage shelf (D94)', () => {
  const SK = '#scenes .sk';
  const ID = 'home';
  const scene = (page: Page) => page.locator(`${SK} [data-scene="${ID}"]`);
  const tab = (page: Page) => page.locator(`${SK} [data-scene-button="${ID}"]`);
  /** The drawing's parts with a prefix that the browser shows, by what it renders. */
  const visibleParts = (scope: Locator, prefix: string) =>
    scope.locator(`svg [data-part^="${prefix}"]`).evaluateAll((parts) =>
      [
        ...new Set(
          parts
            .filter((part) => {
              const style = getComputedStyle(part);
              return style.visibility !== 'hidden' && style.opacity !== '0';
            })
            .map((part) => part.getAttribute('data-part')),
        ),
      ].sort(),
    );
  /** A proposal's row in the panel, by its name. */
  const row = (scope: Locator, name: string) =>
    scope
      .locator('.sk__entry')
      .filter({ has: scope.page().locator('.sk__name', { hasText: name }) });

  async function openStill(page: Page) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto('/scenes/');
    await page.locator(SK).scrollIntoViewIfNeeded();
    await tab(page).click();
    await expect(scene(page)).toHaveAttribute('data-state', 'ready');
  }

  test('has a group of its own, and opens with every proposal dashed and nothing picked', async ({
    page,
  }) => {
    await openStill(page);
    const active = scene(page);
    await expect(
      page.getByRole('group', { name: 'Home', exact: true }).getByRole('button'),
    ).toHaveText(['Garage, shelf']);
    await expect(active.locator('.sk__heading')).toHaveText(
      'Somewhere on this shelf: a memory of where things are',
    );
    await expect(active.locator('.sk__badge')).toHaveText('Made-up home');
    await expect(active.locator('.sk__steps li')).toHaveText([
      'A garage shelf, with things in front of other things.',
      'On the home’s floor plan, a pin marks the shelf. The pin keeps the shelf’s photos, dated, the newest on top.',
      'The owner puts things away on the bottom tier and takes a photo. Claude reads it through a 4 × 4 grid and proposes what is there, each in a dashed box.',
      'Nothing is saved until the owner confirms it.',
      'Weeks later, the owner knows the drill battery is on this shelf somewhere, and cannot see it.',
      'Which proposals are right, and where is the battery?',
    ]);
    await expect(active.locator('.sk__name')).toHaveText([
      'Paint cans',
      'Work gloves',
      'Extension cord',
    ]);
    expect(await visibleParts(active, 'draft-')).toEqual(['draft-0', 'draft-1', 'draft-2']);
    expect(await visibleParts(active, 'saved-')).toEqual([]);
    expect(await visibleParts(active, 'pick-')).toEqual([]);
    await expect(active.locator('.sk__results')).toBeHidden();
    await expect(active.locator('.sk__after .sk__locked')).toHaveText(
      'Pick something to find and review the proposals to see more.',
    );
  });

  test('a confirmed proposal turns solid, a discarded one goes, and the results wait for both steps', async ({
    page,
  }) => {
    await openStill(page);
    const active = scene(page);
    await row(active, 'Paint cans').getByRole('radio', { name: 'Confirm' }).check();
    expect(await visibleParts(active, 'saved-')).toEqual(['saved-0']);
    expect(await visibleParts(active, 'draft-')).toEqual(['draft-1', 'draft-2']);
    // The rag Claude took for work gloves: discarded, its box goes and nothing is saved.
    await row(active, 'Work gloves').getByRole('radio', { name: 'Discard' }).check();
    expect(await visibleParts(active, 'draft-')).toEqual(['draft-2']);
    expect(await visibleParts(active, 'saved-')).toEqual(['saved-0']);
    await row(active, 'Extension cord').getByRole('radio', { name: 'Confirm' }).check();
    expect(await visibleParts(active, 'saved-')).toEqual(['saved-0', 'saved-2']);
    expect(await visibleParts(active, 'draft-')).toEqual([]);
    // Reviewed, but nothing picked yet: the results still wait.
    await expect(active.locator('[data-tally]')).toHaveText('You saved 2 of 3 proposals.');
    await expect(active.locator('.sk__results')).toBeHidden();
    await active.getByRole('radio', { name: 'Spare light bulbs', exact: true }).check();
    expect(await visibleParts(active, 'pick-')).toEqual(['pick-bulbs']);
    await expect(active.locator('.sk__status .sk__when:visible')).toHaveText(
      'Spare light bulbs: in the blue bin on the top tier, where the shelf’s newest photo shows them.',
    );
    await expect(active.locator('.sk__results')).toBeVisible();
    await expect(active.locator('.sk__big')).toHaveText([
      'Saved only on confirm',
      'No study yet',
      '10 photos an hour',
    ]);
    await active.getByRole('radio', { name: 'Drill battery', exact: true }).check();
    expect(await visibleParts(active, 'pick-')).toEqual(['pick-battery']);
    await active.getByRole('radio', { name: 'Bike pump', exact: true }).check();
    expect(await visibleParts(active, 'pick-')).toEqual(['pick-pump']);
    await expect(active.locator('.sk__status .sk__when:visible')).toContainText(
      'Bike pump: missing.',
    );
  });

  test('without JavaScript it is finished with the samples, and links the build to try', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/scenes/');
    const active = scene(page);
    // Confirm, discard, confirm; the drill battery found behind the orange box.
    expect(await visibleParts(active, 'saved-')).toEqual(['saved-0', 'saved-2']);
    expect(await visibleParts(active, 'draft-')).toEqual([]);
    expect(await visibleParts(active, 'pick-')).toEqual(['pick-battery']);
    await expect(active.locator('.sk__status .sk__when:visible')).toContainText(
      'Drill battery: on the middle tier, behind the orange box.',
    );
    await expect(active.locator('.sk__results')).toBeVisible();
    const tryIt = active.locator('[data-scene-build]');
    await expect(tryIt).toHaveText(
      'Try it: LociVision, with a public demo where Claude reads the photos you send.',
    );
    await expect(tryIt.getByRole('link', { name: 'LociVision' })).toHaveAttribute(
      'href',
      '/builds/locivision/',
    );
    await context.close();
  });
});
test.describe('teacher scenes, on /scenes/ since D109 (D73, D76)', () => {
  const PATH = '/scenes/';
  const TEACHER_PAGE = '/research/teacher-support/';
  const SK = '#scenes .sk';
  const SCENES = ['views', 'pris', 'zoom', 'context'];
  /** The teacher scenes with a pick; the staff room asks for a sorting since Dec 11, 2026
   *  (tests/e2e/scenes.spec.ts). */
  const PICKS = ['views', 'pris', 'zoom'];
  const scene = (page: Page, id: string) => page.locator(`${SK} [data-scene="${id}"]`);
  const tab = (page: Page, id: string) => page.locator(`${SK} [data-scene-button="${id}"]`);
  const shown = (scope: Locator) => scope.locator('.sk__when:visible');
  const undrawn = (scope: Locator) =>
    scope
      .locator('.sk__ink')
      .evaluateAll(
        (paths) => paths.filter((p) => parseFloat(getComputedStyle(p).strokeDashoffset) > 0).length,
      );
  /** The options whose parts the drawing shows, by what the browser renders. */
  const pictured = (scope: Locator) =>
    scope.locator('svg [data-part^="pick-"]').evaluateAll((parts) => [
      ...new Set(
        parts
          .filter((part) => {
            const style = getComputedStyle(part);
            return style.visibility !== 'hidden' && style.opacity !== '0';
          })
          .map((part) => part.getAttribute('data-part')),
      ),
    ]);
  /** Every option of a scene: its value, the radio's name and the outcome it shows. */
  const options = (scope: Locator) =>
    scope.locator('.sk__pick input').evaluateAll((inputs) =>
      inputs.map((input) => ({
        value: (input as HTMLInputElement).value,
        name: input.nextElementSibling!.textContent!.trim(),
        sample: input.hasAttribute('data-sample'),
        outcome: input
          .closest('[data-scene]')!
          .querySelector(`.sk__status [data-when="${(input as HTMLInputElement).value}"]`)!
          .textContent!.trim(),
      })),
    );

  async function openStill(page: Page) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    await page.goto(PATH);
    await page.locator(SK).scrollIntoViewIfNeeded();
  }

  test('sit on /scenes/ in a group of their own; the teacher page lists them, and old links still land', async ({
    page,
    browser,
  }) => {
    // On /scenes/, after the learner, hand, city and home scenes (D76, D109).
    await openStill(page);
    await expect(
      page.getByRole('group', { name: 'Teachers', exact: true }).getByRole('button'),
    ).toHaveText([
      'Classroom, tablet',
      'Classroom, Kinect pilot',
      'Zoom class, laptop',
      'Staff room, focus group',
    ]);
    for (const id of SCENES) {
      await tab(page, id).click();
      await expect(tab(page, id)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator(`${SK} .sk__scene:visible`)).toHaveCount(1);
      await expect(scene(page, id).locator('.sk__badge')).toHaveText('Synthetic sample');
      await expect(scene(page, id).locator('.sk__summary dt')).toHaveText([
        'Data from',
        'It builds',
        'Checked by',
      ]);
      await expect(scene(page, id).locator('.sk__source')).toContainText('made up');
    }
    // The teacher support page keeps its section, after the text and before the publications:
    // a line per scene, each linking to the scene on /scenes/, with no scenes of its own.
    await page.goto(TEACHER_PAGE);
    await expect(page.locator('main h2')).toHaveText([
      'One scene per paper, and a pilot',
      'Publications',
    ]);
    expect(
      await page.evaluate(() => {
        const text = document.querySelector('main .prose')!;
        const scenes = document.querySelector('#scenes')!;
        return Boolean(text.compareDocumentPosition(scenes) & Node.DOCUMENT_POSITION_FOLLOWING);
      }),
    ).toBe(true);
    await expect(page.locator('#scenes .sk')).toHaveCount(0);
    await expect(page.locator('#scenes p')).toContainText('on the scenes page');
    const lines = page.locator('#scenes li');
    await expect(lines).toHaveCount(4);
    for (const [index, id] of SCENES.entries()) {
      await expect(lines.nth(index)).toHaveAttribute('id', `sk-${id}`);
      await expect(lines.nth(index).getByRole('link')).toHaveAttribute('href', `/scenes/#sk-${id}`);
    }
    await lines.first().getByRole('link').click();
    await expect(page).toHaveURL(/\/scenes\/#sk-views$/);
    await expect(tab(page, 'views')).toHaveAttribute('aria-pressed', 'true');
    // An old link to a scene on the teacher page opens that scene on /scenes/.
    await page.goto(`${TEACHER_PAGE}#sk-zoom`);
    await expect(page).toHaveURL(/\/scenes\/#sk-zoom$/);
    await expect(tab(page, 'zoom')).toHaveAttribute('aria-pressed', 'true');
    await expect(scene(page, 'zoom')).toBeVisible();
    // Without JavaScript it lands on the scene's line, which links to it.
    const context = await browser.newContext({ javaScriptEnabled: false });
    const still = await context.newPage();
    await still.goto(`${TEACHER_PAGE}#sk-zoom`);
    await expect(still).toHaveURL(/\/research\/teacher-support\/#sk-zoom$/);
    await expect(still.locator('#sk-zoom')).toBeInViewport();
    await expect(still.locator('#sk-zoom a')).toHaveAttribute('href', '/scenes/#sk-zoom');
    await context.close();
  });

  test('cites each scene’s paper with its DOI, and ICALT 2021’s recognition in Jimmy’s wording (D77)', async ({
    page,
  }) => {
    await openStill(page);
    const dois: Record<string, string> = {
      views: 'https://doi.org/10.1109/ICALT52272.2021.00011',
      zoom: 'https://doi.org/10.1007/978-3-031-19682-9_25',
      context: 'https://doi.org/10.1109/ICALT58122.2023.00027',
    };
    for (const [id, url] of Object.entries(dois)) {
      await tab(page, id).click();
      const reference = scene(page, id).locator('.sk__paper');
      await expect(reference).toHaveText(/^Paper: Rao, N\., .*\(20\d\d\)\. .+\./);
      await expect(reference.getByRole('link')).toHaveAttribute('href', url);
    }
    // Only ICALT 2021's paper has one, under the tablet scene (facts.md §5.5, §10).
    await expect(scene(page, 'views').locator('.sk__award')).toHaveText(
      'Best Short Paper nomination',
    );
    for (const id of ['zoom', 'context'])
      await expect(scene(page, id).locator('.sk__award'), id).toHaveCount(0);
    // The Kinect scene is the in-person pilot, which the paper does not report (D75): no
    // reference under it.
    await tab(page, 'pris').click();
    await expect(scene(page, 'pris').locator('.sk__paper')).toHaveCount(0);
    // Every teacher scene's text, the closed ones included, names no other award. (The city
    // scene beside them on /scenes/ shows DTRUE 2026's Best Paper Mention, D72.)
    for (const id of SCENES) {
      const text = (await scene(page, id).allTextContents()).join(' ');
      expect(
        id === 'views' ? text.replace('Best Short Paper nomination', '') : text,
        id,
      ).not.toMatch(/best paper|award|nominat/i);
    }
    // The pages that show the recognition (D77) have it in his wording, never in the one he held
    // back: since D109 the research overview's teacher papers, where the home page's were, and
    // /scenes/ (above, under the tablet scene). /research/experiments/ cites the paper too, for
    // its design only, without it.
    for (const path of ['/research/', TEACHER_PAGE, '/publications/', '/cv/']) {
      await page.goto(path);
      const body = await page.locator('body').innerText();
      expect(body, path).toContain('Best Short Paper nomination');
      expect(body, path).not.toContain('Short Paper Nomination');
    }
  });

  test('each pick changes the drawing and the outcome, and the first one opens the results', async ({
    page,
  }) => {
    await openStill(page);
    for (const id of PICKS) {
      await tab(page, id).click();
      const active = scene(page, id);
      await expect(active).toHaveAttribute('data-state', 'ready');
      // Nothing picked yet: no option in the drawing, no outcome, results waiting.
      await expect(active.locator('.sk__pick input:checked')).toHaveCount(0);
      expect(await pictured(active), id).toEqual([]);
      await expect(shown(active.locator('.sk__status'))).toHaveCount(0);
      await expect(active.locator('.sk__results')).toBeHidden();
      await expect(active.locator('.sk__after .sk__locked')).toBeVisible();
      const all = await options(active);
      expect(all.length, id).toBe(3);
      for (const [index, option] of all.entries()) {
        const radio = active.getByRole('radio', { name: option.name, exact: true });
        if (index === 0) {
          // With the keyboard: focus the option and press Space. Where the scene asks for a guess
          // first (the tablet, Dec 11, 2026), Enter makes the pick the guess; elsewhere it does
          // nothing.
          await radio.focus();
          await page.keyboard.press('Space');
          await page.keyboard.press('Enter');
        } else await radio.check();
        await expect(radio).toBeChecked();
        await expect(active).toHaveAttribute('data-state', 'done');
        expect(await pictured(active), `${id}: ${option.value}`).toEqual([`pick-${option.value}`]);
        await expect(shown(active.locator('.sk__status'))).toHaveText(option.outcome);
        await expect(active.locator('.sk__results')).toBeVisible();
        if (index === 0) {
          // Said once: the outcome, then the results it released.
          const live = page.locator(`${SK} [data-live]`);
          await expect(live).toContainText(option.outcome);
          await expect(live).toContainText(await active.locator('.sk__result').first().innerText());
        }
      }
    }
  });

  test('"Show all" picks the sample and says so; Replay clears the pick', async ({ page }) => {
    await openStill(page);
    for (const id of PICKS) {
      await tab(page, id).click();
      const active = scene(page, id);
      const sample = (await options(active)).find((option) => option.sample)!;
      await page.getByRole('button', { name: 'Show all' }).click();
      await expect(active).toHaveAttribute('data-state', 'done');
      await expect(active.getByRole('radio', { name: sample.name, exact: true })).toBeChecked();
      expect(await pictured(active), id).toEqual([`pick-${sample.value}`]);
      await expect(shown(active.locator('.sk__status'))).toHaveText(sample.outcome);
      await expect(active.locator('.sk__sample-note')).toBeVisible();
      await page.getByRole('button', { name: 'Replay' }).click();
      await expect(active).toHaveAttribute('data-state', 'ready');
      await expect(active.locator('input:checked')).toHaveCount(0);
      expect(await pictured(active), id).toEqual([]);
      await expect(active.locator('.sk__sample-note')).toBeHidden();
    }
  });

  test('the Kinect scene follows the teacher: its words, and a ring where the teacher stands', async ({
    page,
  }) => {
    // Jimmy, Nov 25, 2026: the Kinect tracked the teacher's position (facts.md §5.5).
    await openStill(page);
    await tab(page, 'pris').click();
    const active = scene(page, 'pris');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(active).toHaveAttribute('data-state', 'done');
    const svg = active.locator('svg.sk__svg');
    await expect(svg).toHaveAttribute(
      'aria-label',
      /follows where the teacher stands, marked by a ring on the floor/,
    );
    await expect(active.locator('.sk__steps li')).toContainText([
      'A Kinect sensor picks up what the teacher says and where the teacher stands.',
    ]);
    await expect(active.locator('.sk__why')).toContainText([
      'where the teacher stands in the classroom, from the Kinect',
    ]);
    await expect(active.locator('.sk__summary dd').first()).toHaveText(
      'The teacher’s speech and position in the classroom, from a Kinect',
    );
    // The ring is drawn with the Kinect, on the floor under the teacher.
    const teacherX = await svg.evaluate(
      (el) =>
        (JSON.parse((el as SVGElement).dataset.anchors!) as Record<string, number[]>).teacher![0]!,
    );
    const step = await active
      .locator('.sk__steps li', { hasText: 'A Kinect sensor' })
      .getAttribute('data-draw');
    const rings = await active
      .locator(`[data-region="${step}"] path.sk__ink:not([data-part])`)
      .evaluateAll(
        (paths, x) =>
          paths
            .map((path) => {
              const box = (path as SVGPathElement).getBBox();
              const style = getComputedStyle(path);
              return {
                closed: /Z\s*$/.test(path.getAttribute('d') ?? ''),
                centerX: box.x + box.width / 2,
                top: box.y,
                drawn: !(parseFloat(style.strokeDashoffset) > 0),
                shown: style.visibility !== 'hidden' && style.opacity !== '0',
              };
            })
            .filter((ring) => ring.closed && Math.abs(ring.centerX - x) <= 20 && ring.top >= 365),
        teacherX,
      );
    expect(rings).toHaveLength(1);
    expect(rings[0]).toMatchObject({ drawn: true, shown: true });
  });

  test('PRIS in two settings: the Kinect pilot, then the Zoom study with its results (D75)', async ({
    page,
  }) => {
    await openStill(page);
    // Side by side, the pilot first.
    const ids = await page
      .locator(`${SK} [data-scene-button]`)
      .evaluateAll((buttons) => buttons.map((b) => b.getAttribute('data-scene-button')));
    expect(ids.indexOf('zoom')).toBe(ids.indexOf('pris') + 1);
    // The Kinect scene: the in-person version, pilot-tested; no study, no participants.
    await tab(page, 'pris').click();
    const pilot = scene(page, 'pris');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(pilot.locator('.sk__results')).toBeVisible();
    await expect(pilot.locator('.sk__results')).toContainText('built and pilot-tested');
    await expect(pilot.locator('.sk__results')).toContainText('COVID');
    await expect(pilot.locator('.sk__summary dd').nth(2)).toHaveText(
      'A pilot test, before COVID stopped the experiment',
    );
    expect(await pilot.innerText()).not.toMatch(
      /notecards|usability|cognitive load|participants|\b8\b/i,
    );
    // The Zoom scene: the study the paper reports, with its 8 participants and its results.
    await tab(page, 'zoom').click();
    const study = scene(page, 'zoom');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(study.locator('.sk__steps li').first()).toHaveText(
      'Later, after an in-person pilot, PRIS on Zoom: a simulated online class, with researchers as the students.',
    );
    await expect(study.locator('.sk__result').first()).toContainText(
      '8 participants each taught as the teacher in simulated online classes on Zoom, and four researchers played the students.',
    );
    await expect(study.locator('.sk__results')).toContainText('PRIS was compared with notecards.');
    await expect(study.locator('.sk__summary dd').first()).toHaveText(
      'The teacher’s speech, from the laptop’s microphone',
    );
    expect(await study.innerText()).not.toMatch(/Kinect/);
  });

  test('draws each scene without the options, then shows only the one picked', async ({ page }) => {
    test.slow();
    await isolate(page);
    await page.goto(PATH);
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '100'));
    // The page opens on its first scene, the tracker's: let it finish drawing first.
    await scene(page, 'tracker')
      .locator('svg[data-svg]')
      .evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(scene(page, 'tracker')).toHaveAttribute('data-state', 'ready', {
      timeout: 20_000,
    });
    for (const id of PICKS) {
      await tab(page, id).click();
      const active = scene(page, id);
      await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '4'));
      if (id === 'views') await page.getByRole('button', { name: 'Replay' }).click();
      await expect(active).toHaveAttribute('data-state', 'playing');
      // While it draws, the pencil never traces an option, none being picked: no option's line
      // is ever partly drawn (its dash offset below its length), and none shows.
      const seen = await active.evaluate(
        (el) =>
          new Promise<string[]>((resolve) => {
            const found = new Set<string>();
            const sample = () => {
              for (const part of el.querySelectorAll<SVGPathElement>('svg [data-part^="pick-"]')) {
                const style = getComputedStyle(part);
                const offset = parseFloat(part.style.strokeDashoffset);
                const traced =
                  part.classList.contains('sk__ink') &&
                  !Number.isNaN(offset) &&
                  offset < part.getTotalLength() - 1;
                if (traced || (style.visibility !== 'hidden' && style.opacity !== '0'))
                  found.add(part.getAttribute('data-part')!);
              }
              if ((el as HTMLElement).dataset.state === 'playing') requestAnimationFrame(sample);
              else resolve([...found]);
            };
            sample();
          }),
      );
      expect(seen, id).toEqual([]);
      await expect(active).toHaveAttribute('data-state', 'ready');
      expect(await undrawn(active), id).toBe(0);
      const last = (await options(active)).at(-1)!;
      await active.getByRole('radio', { name: last.name, exact: true }).check();
      await expect.poll(() => pictured(active), { message: id }).toEqual([`pick-${last.value}`]);
    }
  });

  test('keeps the page still while each scene draws and when its results appear', async ({
    page,
  }) => {
    test.slow();
    await isolate(page);
    await page.goto(PATH);
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '100'));
    // The page opens on its first scene, the tracker's: let it finish drawing first.
    await scene(page, 'tracker')
      .locator('svg[data-svg]')
      .evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(scene(page, 'tracker')).toHaveAttribute('data-state', 'ready', {
      timeout: 20_000,
    });
    await page.locator(SK).evaluate((el) => ((el as HTMLElement).dataset.speed = '8'));
    for (const id of SCENES) {
      await tab(page, id).click();
      if (id === 'views') await page.getByRole('button', { name: 'Replay' }).click();
      const active = scene(page, id);
      const heights = await active.evaluate(
        (el) =>
          new Promise<number[]>((resolve) => {
            const seen = new Set<number>();
            const sample = () => {
              seen.add(Math.round(el.getBoundingClientRect().height * 10) / 10);
              if ((el as HTMLElement).dataset.state === 'playing') requestAnimationFrame(sample);
              else resolve([...seen]);
            };
            sample();
          }),
      );
      expect(heights, id).toHaveLength(1);
      for (const option of await options(active)) {
        await active.getByRole('radio', { name: option.name, exact: true }).check();
        // A scene that asks for a guess takes it from "Check my guess" (Dec 11, 2026).
        if (await active.locator('[data-check]').isVisible())
          await active.getByRole('button', { name: 'Check my guess' }).click();
        await expect(active).toHaveAttribute('data-state', 'done');
        expect(
          Math.round((await active.evaluate((el) => el.getBoundingClientRect().height)) * 10) / 10,
          `${id}: ${option.value}`,
        ).toBe(heights[0]);
      }
    }
  });

  test('shows the option picked in line as well as color, also in forced colors', async ({
    page,
  }) => {
    await openStill(page);
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    for (const id of PICKS) {
      await tab(page, id).click();
      const active = scene(page, id);
      for (const option of await options(active)) {
        await active.getByRole('radio', { name: option.name, exact: true }).check();
        const lines = active.locator(`svg .sk__ink[data-part="pick-${option.value}"]`);
        expect(await lines.count(), `${id}: ${option.value}`).toBeGreaterThan(0);
        for (const line of await lines.all()) await expect(line).toBeVisible();
      }
    }
  });

  test('a control that takes the focus is never hidden under the drawing (WCAG 2.4.11)', async ({
    page,
  }) => {
    // An upright tablet: the drawing stays at the top of the window while the panel scrolls.
    await page.setViewportSize({ width: 768, height: 1024 });
    const coveredByDrawing = () =>
      page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return Boolean(hit?.closest('.sk__board'));
      });
    await openStill(page);
    await tab(page, 'context').click();
    const context = scene(page, 'context');
    // The staff room's last row to sort (Dec 11, 2026); its pick is the last control before the
    // "Next scene" button and the reference.
    const lastRow = context.getByRole('group', { name: 'The river on the way to school' });
    await lastRow.getByRole('radio', { name: 'Activity', exact: true }).check();
    await context.locator('.sk__paper a').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(lastRow.getByRole('radio', { name: 'Activity', exact: true })).toBeFocused();
    expect(await coveredByDrawing()).toBe(false);
    // The same for the dorm scene, whose marks sit under its drawing.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/scenes/');
    await page.locator('#scenes .sk [data-scene-button="dorm"]').click();
    const dorm = page.locator('#scenes .sk [data-scene="dorm"]');
    await dorm.locator('.sk__paper a').focus();
    // Back over the "Next scene" button, then the marks.
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await coveredByDrawing(), `Shift+Tab ${i + 1}`).toBe(false);
    }
  });

  test('without JavaScript, the four scenes are there, finished, with the sample picked', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(PATH);
    // All eleven scenes of the home page, the four teacher scenes among them (D76). The staff
    // room's sorting is checked in tests/e2e/scenes.spec.ts.
    await expect(page.locator(`${SK} .sk__scene:visible`)).toHaveCount(11);
    await expect(page.locator(`${SK} [data-scene-button]:visible`)).toHaveCount(0);
    for (const id of PICKS) {
      const active = scene(page, id);
      expect(await undrawn(active), id).toBe(0);
      const sample = (await options(active)).find((option) => option.sample)!;
      await expect(active.getByRole('radio', { name: sample.name, exact: true })).toBeChecked();
      await expect(active.locator('input:enabled')).toHaveCount(0);
      expect(await pictured(active), id).toEqual([`pick-${sample.value}`]);
      await expect(shown(active.locator('.sk__status'))).toHaveText(sample.outcome);
      await expect(active.locator('.sk__sample-note')).toBeVisible();
      await expect(active.locator('.sk__after > .sk__results')).toBeVisible();
      // Every scene from a paper cites it; the Kinect pilot is in no paper (D75).
      if (id === 'pris') await expect(active.locator('.sk__paper')).toHaveCount(0);
      else await expect(active.locator('.sk__paper')).toBeVisible();
    }
    await context.close();
  });

  test('has no accessibility violations in any scene, light or dark, before and after a pick', async ({
    page,
  }) => {
    test.slow();
    for (const colorScheme of ['light', 'dark'] as const) {
      await openStill(page);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      for (const id of SCENES) {
        await tab(page, id).click();
        for (const finished of [false, true]) {
          if (finished) await page.getByRole('button', { name: 'Show all' }).click();
          await expect(scene(page, id)).toHaveAttribute('data-state', finished ? 'done' : 'ready');
          const results = await new AxeBuilder({ page })
            .include(SK)
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect(
            results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`),
            `${id}, ${colorScheme}, ${finished ? 'finished' : 'ready'}`,
          ).toEqual([]);
        }
      }
    }
  });

  test('every control is a target of at least 24 px, at every width, with no sideways scroll', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await isolate(page);
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(PATH);
      for (const id of SCENES) {
        await tab(page, id).click();
        const controls = page.locator(
          `${SK} .sk__bar :is(button, a):visible, ${SK} [data-scene="${id}"] :is(button, input):visible`,
        );
        for (const control of await controls.all()) {
          const box = (await control.boundingBox())!;
          expect(
            Math.min(box.width, box.height),
            `${id} at ${width}px: ${await control.evaluate((el) => el.outerHTML.slice(0, 80))}`,
          ).toBeGreaterThanOrEqual(24);
        }
        await page.getByRole('button', { name: 'Show all' }).click();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${id} at ${width}px`,
        ).toBeLessThanOrEqual(width);
      }
    }
  });

  test('loads under 50 KB of JavaScript, and no framework runtime', async ({ page }) => {
    await isolate(page);
    // /scenes/, with all eleven scenes, and the teacher page, whose only script of its own
    // forwards an old link to a scene (D76).
    for (const path of [PATH, TEACHER_PAGE]) {
      await page.goto(path);
      const sources = await page
        .locator('script[src]')
        .evaluateAll((scripts) => scripts.map((script) => script.getAttribute('src')!));
      let total = 0;
      for (const src of sources) {
        const file = readFileSync(new URL(`../../dist${src}`, import.meta.url));
        total += gzipSync(file).length;
        for (const [, name] of file.toString().matchAll(/from\s*"\.\/([^"]+\.js)"/g))
          total += gzipSync(
            readFileSync(new URL(`../../dist/_astro/${name}`, import.meta.url)),
          ).length;
      }
      // Scripts inside the page count too.
      for (const body of await page
        .locator('script:not([src]):not([type="application/ld+json"])')
        .allTextContents())
        total += gzipSync(body).length;
      // Something was counted: the home page's scene script, the teacher page's inline lines.
      expect(total, path).toBeGreaterThan(0);
      expect(total, path).toBeLessThan(50_000);
      expect(sources.join(' '), path).not.toMatch(/client\.[\w-]+\.js/);
    }
    // /scenes/ loads its scenes' script from a file.
    await page.goto(PATH);
    await expect(page.locator('script[src*="SketchScenes"]')).toHaveCount(1);
  });
});

test.describe('the Experiments page (D74)', () => {
  const PATH = '/research/experiments/';

  test('opens in the first person, then one captioned table with a row per study, in order', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(PATH);
    await expect(page.locator('h1')).toHaveText('Experiments');
    await expect(page.locator('main .prose p').first()).toHaveText(
      /^I design and run controlled experiments\./,
    );
    const table = page.getByRole('table');
    await expect(table).toHaveCount(1);
    await expect(table.locator('caption')).toHaveText(
      'Controlled experiments: first-author studies, then co-authored ones, newest first in each group.',
    );
    await expect(table.locator('thead th[scope="col"]')).toHaveText([
      'Study',
      'My role',
      'Design',
      'Participants',
      'Comparison',
      'Analysis',
    ]);
    await expect(table.locator('th[scope="rowgroup"]')).toHaveText([
      'First-author studies',
      'Co-authored studies',
    ]);
    const studies = table.locator('tbody th[scope="row"]');
    await expect(studies).toHaveCount(10);
    // First-author studies first, then co-authored ones; newest first within each group.
    const years = await studies.evaluateAll((cells) =>
      cells.map((cell) => Number(/\((\d{4})\)/.exec(cell.textContent ?? '')?.[1])),
    );
    expect(years).toEqual([2026, 2026, 2022, 2021, 2021, 2020, 2019, 2023, 2020, 2020]);
    await expect(studies.nth(1)).toContainText('Dissertation Study 1, a secondary analysis');
    const roles = await table
      .locator('tbody tr.exp__row')
      .evaluateAll((rows) =>
        rows.map((row) => row.querySelector('td')!.textContent!.replace('My role', '').trim()),
      );
    expect(roles).toEqual([
      'First author',
      'Secondary analysis',
      'First author',
      'First author',
      'First author',
      'First author',
      'First author',
      'Fourth author',
      'Third author',
      'Fourth author',
    ]);
    // Each paper links its DOI where facts.md has one; the scene rows link their scenes.
    for (const doi of [
      '10.1109/ICALT68022.2026.00023',
      '10.1007/978-3-031-19682-9_25',
      '10.1109/ICALT52272.2021.00011',
      '10.1007/978-3-030-77599-5_46',
      '10.1007/978-3-031-42286-7_9',
      // D78: the DOI the CHI 2020 paper prints, and two found by web search.
      '10.1145/3313831.3376331',
      '10.1609/hcomp.v8i1.7466',
      '10.1007/978-3-030-33894-7_42',
    ])
      await expect(table.locator(`a[href="https://doi.org/${doi}"]`)).toHaveCount(1);
    // The publication list links them too, and ICIDS 2026 as its author's copy prints it (D78).
    await page.goto('/publications/');
    for (const [id, doi] of [
      ['icids-2026-hands-as-narrators', '10.1007/978-3-032-46125-4_11'],
      ['chi-2020-self-avatars', '10.1145/3313831.3376331'],
      ['hcomp-2020-explanation-types', '10.1609/hcomp.v8i1.7466'],
      ['icids-2019-emotional-priming', '10.1007/978-3-030-33894-7_42'],
    ] as const)
      // ICIDS 2026 also links its video (D85): the DOI is its link to doi.org.
      await expect(page.locator(`li[id="${id}"] a[href^="https://doi.org/"]`)).toHaveAttribute(
        'href',
        `https://doi.org/${doi}`,
      );
    await expect(page.locator('li[id="icids-2026-hands-as-narrators"]')).toContainText(
      '19th International Conference on Interactive Digital Storytelling (ICIDS 2026), Springer LNCS vol. 17343, pp. 144–163. Full paper.',
    );
    // No copy of a paper is hosted yet.
    await expect(page.locator('a[href^="/papers/"]')).toHaveCount(0);
    await page.goto(PATH);
    // Each sketch scene drawn from a paper is linked by name and opens on its own.
    for (const [href, name] of [
      ['/scenes/#sk-dorm', 'Dorm, laptop'],
      ['/scenes/#sk-dining', 'Dining hall, phone'],
      ['/scenes/#sk-puppet', 'Classroom, puppet'],
      ['/scenes/#sk-views', 'Classroom, tablet'],
      ['/scenes/#sk-zoom', 'Zoom class, laptop'],
    ])
      await expect(table.locator(`a[href="${href}"]`)).toHaveText(name);
    // The Kinect pilot is not in the paper (D75), so the table does not link it.
    await expect(table.locator('a[href$="#sk-pris"]')).toHaveCount(0);
    // The notes come after the table.
    expect(
      await page.evaluate(() =>
        Boolean(
          document
            .querySelector('main table')!
            .compareDocumentPosition(document.querySelector('main h2')!) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ),
    ).toBe(true);
    // The two notes under the table.
    await expect(page.locator('main h2')).toHaveText([
      'What I claim from these designs',
      'Mentoring and reviewing',
    ]);
    const text = await page.locator('main').innerText();
    expect(text).toContain('reports an association, not an effect');
    // The AR glasses study shows its analysis method only (facts.md §5.10, TODO(jimmy)).
    expect(text).not.toMatch(/52\.9|38\.9|t\(24\)|17 of 25/);
    expect(text).not.toMatch(
      /randomi[sz]ed controlled trial|\bRCT\b|difference-in-differences|meta-analys|\bIRT\b/i,
    );
  });

  test('on a phone each study is a block of labeled lines, with no sideways scrolling', async ({
    page,
  }) => {
    await isolate(page);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(PATH);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${width}px`,
      ).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({ width: 390, height: 800 });
    // The caption spans the width, like the studies under it.
    const caption = await page.locator('caption').boundingBox();
    expect(caption!.width).toBeGreaterThan(300);
    const row = page.locator('tr.exp__row').first();
    await expect(row.locator('.exp__label')).toHaveText([
      'My role',
      'Design',
      'Participants',
      'Comparison',
      'Analysis',
    ]);
    for (const label of await row.locator('.exp__label').all()) await expect(label).toBeVisible();
    // Still a table for screen readers: the rows keep their header cells.
    await expect(page.getByRole('row')).toHaveCount(13);
    // Playwright reads roles from tags as well, so check that the roles are written out: they
    // are what keeps the stacked table a table in Safari.
    for (const [selector, count] of [
      ['table[role="table"]', 1],
      ['[role="rowgroup"]', 3],
      ['tr[role="row"]', 13],
      ['th[role="columnheader"]', 6],
      ['th[role="rowheader"]', 12],
      ['td[role="cell"]', 50],
    ] as const)
      await expect(page.locator(selector), selector).toHaveCount(count);
    await expect(page.getByRole('rowheader').first()).toHaveText('First-author studies');
    await expect(page.getByRole('columnheader')).toHaveCount(6);
    // On a wide screen the labels give way to the column headers.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(row.locator('.exp__label').first()).toBeHidden();
  });

  test('is linked from the home page and the research overview, with the counts', async ({
    page,
  }) => {
    await isolate(page);
    for (const path of ['/', '/research/']) {
      await page.goto(path);
      const link = page.locator(`main a[href="${PATH}"]`);
      await expect(link, path).toHaveCount(1);
      await expect(link.locator('xpath=..'), path).toHaveText(
        'I have run six controlled experiments as first author and three more as co-author. How each one was controlled',
      );
    }
  });

  test('gives the mentoring and reviewing lines on About and the CV', async ({ page }) => {
    await isolate(page);
    const lines = [
      'I mentor undergraduate, master’s, and PhD students and review their research projects from study design to analysis.',
      'I have reviewed papers for the journal Computers & Education and for the IDC, ICIDS, and TEI conferences.',
    ];
    await page.goto('/about/');
    for (const line of lines)
      await expect(page.locator('section[aria-labelledby="about-mentoring"]')).toContainText(line);
    await page.goto('/cv/');
    for (const line of lines)
      await expect(page.locator('section[aria-labelledby="cv-mentoring"]')).toContainText(line);
  });

  test('describes the dissertation as two evaluations of AI in learning', async ({ page }) => {
    await isolate(page);
    await page.goto('/research/interest-identification/');
    await expect(page.locator('main')).toContainText(
      'My dissertation is two evaluations of AI in learning. Study 1 asks what an LLM tutor finds out by asking students about their interests. Study 2, the study behind my IEEE ICALT 2026 paper, asks how accurately an LLM reads those interests from the browsing history and social media posts of 32 students.',
    );
    await page.goto('/research/');
    await expect(page.locator('main')).toContainText(
      'My dissertation’s two evaluations of AI in learning:',
    );
    await page.goto('/research/');
    await expect(page.locator('#learners-and-teachers .study h4').first()).toHaveText(
      'The dissertation: two evaluations of AI in learning',
    );
  });
  test('a link to one scene opens that scene, on the home page and the teacher page', async ({
    page,
  }) => {
    await isolate(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [path, id, at] of [
      ['/scenes/#sk-puppet', 'puppet', '/scenes/'],
      ['/scenes/#sk-dining', 'dining', '/scenes/'],
      // Since D111 every scene is on the home page again, so its links open it there.
      ['/#sk-zoom', 'zoom', '/'],
      ['/#sk-home', 'home', '/'],
      // Links from before D76, when the teacher scenes had a page of their own, open them on
      // /scenes/.
      ['/research/teacher-support/#sk-pris', 'pris', '/scenes/'],
      ['/research/teacher-support/#sk-zoom', 'zoom', '/scenes/'],
    ]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(new RegExp(`^https?://[^/]+${at}#sk-${id}$`));
      await expect(page.locator(`[data-scene-button="${id}"]`), path).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.locator(`[data-scene="${id}"]`), path).toBeVisible();
      await expect(page.locator(`#sk-${id}`), path).toBeInViewport();
      // The tiles stay in view too, with this scene's tile pressed, so the visitor sees that
      // there are more scenes (D79): in these windows the tiles and the drawing fit together.
      await expect(page.locator(`[data-scene-button="${id}"]`), path).toBeInViewport({
        ratio: 1,
      });
      await expect(page.locator(`[data-scene="${id}"] svg[data-svg]`), path).toBeInViewport({
        ratio: 1,
      });
    }
    // Following a link within the page works too.
    await page.goto('/scenes/');
    await page.evaluate(() => (window.location.hash = '#sk-city'));
    await expect(page.locator('[data-scene-button="city"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('the CV fits a 320 px phone, its per-year list wrapping', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/cv/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await expect(page.locator('#cv-mentoring')).toHaveText('Mentoring, reviewing and leadership');
  });
});

test.describe('the publication timeline marks 2024 and 2025 "Full-time dad" (D83)', () => {
  const entry = (page: Page, year: string) =>
    page.locator('.pubtl__year', { has: page.locator('.pubtl__label', { hasText: year }) });
  /** The timeline's animations: when each started, and when it ends, counted from its start
   *  (its delay plus every iteration). */
  const animations = (page: Page) =>
    page.evaluate(() =>
      document
        .querySelector('.pubtl')!
        .getAnimations({ subtree: true })
        .map((animation) => ({
          state: animation.playState,
          start: animation.startTime,
          end: Number(animation.effect!.getComputedTiming().endTime),
        })),
    );

  test('shows the label in both years, as text, with drawings that are decoration', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/publications/');
    for (const year of ['2024', '2025']) {
      const label = entry(page, year).locator('.pubtl__mark-label');
      await expect(label).toHaveText('Full-time dad');
      await expect(label).toBeVisible();
      // The label is all the year says: no other words, no "no papers", no links.
      expect((await entry(page, year).innerText()).replace(/\s+/g, ' ').trim()).toBe(
        `${year} Full-time dad`,
      );
      await expect(entry(page, year).locator('a, img, button')).toHaveCount(0);
    }
    await expect(entry(page, '2024').locator('svg')).toHaveCount(1);
    await expect(entry(page, '2025').locator('svg')).toHaveCount(2);
    const drawings = page.locator('.pubtl svg');
    await expect(drawings).toHaveCount(3);
    for (const svg of await drawings.all()) {
      await expect(svg).toHaveAttribute('aria-hidden', 'true');
      await expect(svg).toHaveAttribute('focusable', 'false');
      await expect(svg).toBeVisible();
      await expect(svg.locator('text, title, desc, image, foreignObject')).toHaveCount(0);
    }
    // What a screen reader gets from the two years: the year and the label, nothing drawn.
    const tree = await page.locator('.pubtl__years').ariaSnapshot();
    expect(tree).toContain('- listitem: 2024 Full-time dad');
    expect(tree).toContain('- listitem: 2025 Full-time dad');
    expect(tree).not.toMatch(/\bimg\b/);
    // The rest of the timeline is as it was: twelve chips, the key, and the span of years.
    await expect(page.locator('.pubtl a.pubtl__chip')).toHaveCount(12);
    // D112: the key names the circles (tests/e2e/publications.spec.ts tests them).
    await expect(page.locator('.pubtl__key')).toHaveText(
      /^Filled circle: first author\s*Hollow circle: co-author$/,
    );
    await expect(page.locator('.stats__item', { hasText: 'years' })).toHaveText(/2019–2026/);
  });

  test('leave every chip and the key where they were, with room around the drawings and no sideways scrolling', async ({
    page,
  }) => {
    await isolate(page);
    for (const width of [320, 390, 700, 736, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/publications/');
      const layout = await page.evaluate(() => {
        const figure = document.querySelector('.pubtl')!;
        const box = (el: Element) => el.getBoundingClientRect();
        /** Where each chip and the key sit inside the figure, and the figure's own size. */
        const places = () => {
          const f = box(figure);
          return [...figure.querySelectorAll('.pubtl__chip, .pubtl__key'), figure].map((el) => {
            const r = box(el);
            return [r.left - f.left, r.top - f.top, r.width, r.height];
          });
        };
        const chips = [...figure.querySelectorAll('a.pubtl__chip')].map(box);
        const overlaps = (a: DOMRect, b: DOMRect) =>
          a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const drawings = [...figure.querySelectorAll('svg')]
          .filter((svg) => box(svg).width > 0)
          .map((svg) => {
            const year = svg.closest('.pubtl__year')!;
            const [d, y] = [box(svg), box(year)];
            return {
              overChip: chips.some((chip) => overlaps(d, chip)),
              // Room to the year's edges, and to the rules above and below its row on a phone.
              left: d.left - y.left,
              right: y.right - d.right,
              above: d.top - box(year.previousElementSibling!).bottom,
              below: y.bottom - parseFloat(getComputedStyle(year).borderBottomWidth) - d.bottom,
            };
          });
        const withMarks = places();
        // The same timeline as a year with no paper shows it: label, drawings and all gone.
        const marks = [...figure.querySelectorAll<HTMLElement>('.pubtl__mark')];
        for (const mark of marks) mark.style.display = 'none';
        const withoutMarks = places();
        for (const mark of marks) mark.style.display = '';
        return {
          scrollWidth: document.documentElement.scrollWidth,
          wide: matchMedia('(min-width: 40rem)').matches,
          withMarks,
          withoutMarks,
          drawings,
        };
      });
      expect(layout.scrollWidth, `${width}px`).toBeLessThanOrEqual(width);
      // The marks take no room of their own: every chip, the key and the figure's size are what
      // they would be with no mark at all.
      layout.withMarks.forEach((place, i) =>
        place.forEach((value, j) =>
          expect(value, `${width}px, box ${i}`).toBeCloseTo(layout.withoutMarks[i]![j]!, 1),
        ),
      );
      // Columns narrower than 4.25rem (here at 700px) show the label alone.
      expect(layout.drawings.length, `${width}px`).toBe(width === 700 ? 0 : 3);
      for (const drawing of layout.drawings) {
        expect(drawing.overChip, `${width}px: a drawing over a chip`).toBe(false);
        if (layout.wide) {
          // A margin (8px) inside the year's column on each side, clear of the next column.
          expect(drawing.left, `${width}px`).toBeGreaterThanOrEqual(7.5);
          expect(drawing.right, `${width}px`).toBeGreaterThanOrEqual(7.5);
        } else {
          // Clear of the rules above and below its row, which keeps an empty year's height.
          expect(drawing.above, `${width}px`).toBeGreaterThanOrEqual(4);
          expect(drawing.below, `${width}px`).toBeGreaterThanOrEqual(4);
        }
      }
    }
  });

  test('draw themselves, move a few times and rest within 5 seconds', async ({ page }) => {
    await isolate(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/publications/');
    const started = await animations(page);
    expect(started.length).toBeGreaterThan(0);
    // They all start together, so each one's end, counted from that start, is how long the
    // drawings move: under 5 s, which WCAG 2.2.2 asks of motion that has no pause control.
    expect(new Set(started.map(({ start }) => start)).size).toBe(1);
    for (const { end } of started) {
      expect(Number.isFinite(end)).toBe(true);
      expect(end).toBeLessThanOrEqual(5000);
    }
    await expect
      .poll(async () => (await animations(page)).filter((a) => a.state === 'running').length, {
        timeout: 10_000,
      })
      .toBe(0);
    // At rest, the drawing is the finished one: every line whole, the top block back on top.
    const rest = await page.evaluate(() => ({
      lines: [...document.querySelectorAll('.pubtl svg path[pathLength]')].map(
        (path) => getComputedStyle(path).strokeDashoffset,
      ),
      moved: [...document.querySelectorAll('.pubtl svg g')].map(
        (group) => getComputedStyle(group).transform,
      ),
    }));
    expect(new Set(rest.lines)).toEqual(new Set(['0px']));
    for (const transform of rest.moved)
      expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(transform);
  });

  test('let the falling block fade out in the air, never through the floor or past an edge', async ({
    page,
  }) => {
    await isolate(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/publications/');
    const fall = await page.evaluate(() => {
      const block = document.querySelector<SVGGElement>('.care__topple')!;
      const svg = block.ownerSVGElement!;
      const { width, height } = svg.viewBox.baseVal;
      /** The points a path's data names: its corners and control points, which bound it. */
      const points = (path: Element) => {
        const n = path
          .getAttribute('d')!
          .match(/-?\d*\.?\d+/g)!
          .map(Number);
        return Array.from({ length: n.length / 2 }, (_, i) => new DOMPoint(n[2 * i], n[2 * i + 1]));
      };
      const corners = [...block.querySelectorAll('path')].flatMap(points);
      const floor = Math.min(...points(svg.querySelector('g path')!).map((p) => p.y));
      const all = document.querySelector('.pubtl')!.getAnimations({ subtree: true });
      const topple = block
        .getAnimations()
        .find((animation) => (animation as CSSAnimation).animationName === 'care-topple')!;
      const { delay, endTime } = topple.effect!.getComputedTiming();
      // Step through the topple 10 ms at a time, every animation held at the same moment.
      const frames: Array<Record<'t' | 'opacity' | 'left' | 'right' | 'top' | 'bottom', number>> =
        [];
      for (let t = Number(delay); t <= Number(endTime); t += 10) {
        for (const animation of all) {
          animation.pause();
          animation.currentTime = t;
        }
        const style = getComputedStyle(block);
        const [x, y] = style.transformOrigin.split(' ').map(parseFloat);
        const turned = new DOMMatrix(style.transform === 'none' ? undefined : style.transform);
        const matrix = new DOMMatrix().translate(x, y).multiply(turned).translate(-x, -y);
        const moved = corners.map((p) => matrix.transformPoint(p));
        frames.push({
          t,
          opacity: Number(style.opacity),
          left: Math.min(...moved.map((p) => p.x)),
          right: Math.max(...moved.map((p) => p.x)),
          top: Math.min(...moved.map((p) => p.y)),
          bottom: Math.max(...moved.map((p) => p.y)),
        });
      }
      return { width, height, floor, frames };
    });
    const { width, height, floor, frames } = fall;
    expect(frames.length).toBeGreaterThan(100);
    // It falls well clear of the stack, and is gone for a moment before it comes back.
    expect(Math.max(...frames.map((frame) => frame.bottom))).toBeGreaterThan(55);
    expect(Math.min(...frames.map((frame) => frame.opacity))).toBe(0);
    // While it shows, it is above the floor and inside the drawing; it never leaves the bottom.
    const shown = frames.filter((frame) => frame.opacity > 0.1);
    expect(
      shown
        .filter(
          ({ left, right, top, bottom }) => bottom > floor || top < 0 || left < 0 || right > width,
        )
        .map(({ t }) => t),
    ).toEqual([]);
    expect(frames.filter(({ bottom }) => bottom > height).map(({ t }) => t)).toEqual([]);
  });

  test('stand still, finished, under reduced motion', async ({ page }) => {
    await isolate(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/publications/');
    expect(await animations(page)).toEqual([]);
    const dashes = await page.evaluate(() =>
      [...document.querySelectorAll('.pubtl svg path[pathLength]')].map(
        (path) => getComputedStyle(path).strokeDasharray,
      ),
    );
    expect(dashes.length).toBeGreaterThan(0);
    expect(new Set(dashes)).toEqual(new Set(['none']));
  });
});

test.describe('the ongoing class study (D69)', () => {
  const PATH = '/research/data-analysis-through-ai/';
  const TITLE =
    'Analyzing data through an AI assistant without a programming background: a first-person study of one course';

  test('is a research page marked ongoing, with Jimmy’s sections and no card sentence on top', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(PATH);
    // D111: the trail, then "Ongoing" where the page fits.
    await expect(page.locator('.crumbs li')).toHaveText(['Home', 'Research', TITLE]);
    await expect(page.locator('.where__context')).toHaveText('Ongoing ·');
    await expect(page.locator('h1')).toHaveText(TITLE);
    await expect(page.locator('main .lede')).toHaveCount(0);
    await expect(page.locator('main .prose > p').first()).toHaveText(
      'Status: ongoing since November 2026. This page describes the design of the study. It holds no data and no results, and it does not say who takes part.',
    );
    await expect(page.locator('main .prose h2')).toHaveText([
      'In short',
      'Why I started it',
      'The course',
      'What I ask',
      'How the study works',
      'How the students are protected',
      'What this study can and cannot show',
      'What may be new',
      'Work I build on (selected)',
      'Timeline',
      'How this connects to my other work',
      'How AI is used in this research',
      'Team',
      'Contact',
    ]);
    // Every reference links to its DOI or its arXiv page.
    const references = page.locator('main .prose a[href^="https://"]');
    await expect(references).toHaveCount(14);
    for (const href of await references.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')!),
    ))
      expect(href).toMatch(/^https:\/\/(?:doi\.org\/10\.\d{4}\/|arxiv\.org\/abs\/\d{4}\.\d{5}$)/);
  });

  test('names nobody and no course in what a visitor reads', async ({ page }) => {
    await isolate(page);
    for (const path of [PATH, '/', '/research/', '/cv/']) {
      await page.goto(path);
      // The Daily notes card repeats Jimmy's newest note: notes.test.ts checks each of its lines,
      // and a line he cleared there (CLEARED_LINES) must not fail here (D71).
      await page
        .locator('section[aria-labelledby="daily-notes"]')
        .evaluateAll((cards) => cards.forEach((card) => card.remove()));
      const text = await page.locator('main').innerText();
      if (path === PATH) {
        // Three letters and four digits, however written, are a course number; a venue with
        // its year ("CHI 2025") is not. The unit tests hold the sources to the same patterns.
        const prose = text.replace(/\b(?:CHI|ICER) 20\d{2}\b/g, '');
        expect(prose).not.toMatch(
          /(?<![A-Za-z])[A-Za-z]{3}[\s-]*(?!(?:19|20)\d{2}(?!\d))\d{4}[A-Za-z]?(?![A-Za-z\d])/,
        );
        expect(prose).not.toMatch(/(?<![A-Za-z])[A-Z]{3}[\s-]*\d{4}[A-Za-z]?(?![A-Za-z\d])/);
        expect(text).not.toMatch(/\b(?:Dr|Prof|Professor|Mr|Mrs|Ms|Mx)\.?\s+\p{Lu}/u);
        expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
        expect(text).not.toMatch(/\bIRB/);
        expect(text).toContain('it does not say who takes part');
      }
      // A review-board or protocol number, on any page that lists the study. (The CV page
      // names "IRB protocols" as a skill, without a number.)
      expect(text, path).not.toMatch(/\bIRB[\s#:-]*\d|\bprotocol\s+\S*\d/);
    }
  });

  test('is listed under "Ongoing" on the research overview, the home page and the CV page', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/research/');
    await expect(page.locator('main h2')).toHaveText([
      'Research map',
      'Keyword index',
      'Personal',
      'Embodied',
      'Civic',
      'Ongoing',
      'Experiments',
      'Modeling learners and teachers',
      'How to read this site',
    ]);
    const card = page.locator('section[aria-labelledby="context-ongoing"] .card');
    await expect(card).toHaveCount(1);
    await expect(card.locator('a')).toHaveText(TITLE);
    await expect(card.locator('a')).toHaveAttribute('href', PATH);
    await expect(card.locator('p')).toHaveText(
      'An ongoing first-person study of one university course in which students without programming experience do data mining through an AI assistant.',
    );

    await page.goto('/');
    const research = page.locator('section[aria-labelledby="research-heading"]');
    await expect(research.locator('h3')).toHaveText([
      'Personal',
      'Embodied',
      'Civic',
      'Ongoing',
      'Experiments',
    ]);
    await expect(research.locator('section[aria-labelledby="context-ongoing"] a')).toHaveAttribute(
      'href',
      PATH,
    );
    // Recent shows the three newest news items, ordered as getNews orders them: the study's
    // start (Nov 2026) is there exactly when it is among them. Its news item and its words stay
    // as they were.
    await expect(page.locator('.news__item')).toHaveCount(3);
    const newest = (
      parseYaml(readFileSync(new URL('../../src/content/news.yaml', import.meta.url), 'utf8')) as {
        id: string;
        date: string;
      }[]
    )
      .sort((a, b) => comparePartialDatesDesc(a.date, b.date) || a.id.localeCompare(b.id))
      .slice(0, 3)
      .map((item) => item.id);
    await expect(page.locator(`.news__item a[href="${PATH}"]`)).toHaveCount(
      newest.includes('class-study') ? 1 : 0,
    );

    await page.goto('/cv/');
    await expect(
      page.locator('section[aria-labelledby="cv-research"] li', { hasText: TITLE }),
    ).toHaveText(`${TITLE} (ongoing)`);
  });

  test('keeps its four-column table inside a frame that scrolls, shows it and takes focus', async ({
    page,
  }) => {
    await isolate(page);
    for (const width of [320, 360, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(PATH);
      const frame = page.getByRole('region', {
        name: 'What each position sees, does not see and writes',
      });
      await expect(frame.locator('thead th[scope="col"]')).toHaveText([
        'Position',
        'Sees',
        'Does not see',
        'Writes',
      ]);
      // Each position is the header of its row.
      await expect(frame.locator('tbody th[scope="row"]')).toHaveText([
        'Student now (those who choose to join)',
        'Former student, now analyst (I)',
        'Teaching assistant',
        'Designer and instructor',
      ]);
      await expect(frame.locator('tbody td')).toHaveCount(12);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${width}px`,
      ).toBeLessThanOrEqual(width);
      const shade = await frame.evaluate((el) => getComputedStyle(el).backgroundImage);
      if (width < 700) {
        // Narrower than the table: the frame scrolls, an edge shadow says so, and the keyboard
        // can reach it.
        expect(await frame.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
        expect(shade, `${width}px`).toContain('linear-gradient');
        await frame.focus();
        await expect(frame).toBeFocused();
        expect(await frame.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
      } else {
        expect(await frame.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(false);
        expect(shade).toBe('none');
      }
    }
  });

  test('prints its table whole', async ({ page }) => {
    await isolate(page);
    // A Letter page with one-inch margins leaves 6.5 inches: 624 px, narrower than the table's
    // width on a screen. Paper cannot scroll, so the table has to fit there.
    await page.setViewportSize({ width: 624, height: 900 });
    await page.goto(PATH);
    const frame = page.getByRole('region', {
      name: 'What each position sees, does not see and writes',
    });
    const fits = () =>
      frame.locator('table').evaluate((el) => {
        const frame = el.parentElement!;
        return el.getBoundingClientRect().right <= frame.getBoundingClientRect().right + 1;
      });
    expect(await fits(), 'on a screen this narrow the frame scrolls').toBe(false);
    await page.emulateMedia({ media: 'print' });
    expect(await fits(), 'on paper').toBe(true);
    expect(await frame.evaluate((el) => getComputedStyle(el).overflowX)).toBe('visible');
    expect(await frame.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');
  });
});

test.describe('who and where in the intro strip (D64)', () => {
  test('shows the Chinese name as text marked zh-CN on the homepage, /about and /cv', async ({
    page,
  }) => {
    await isolate(page);
    for (const path of ['/', '/about/', '/cv/']) {
      await page.goto(path);
      await expect(page.locator('main span[lang="zh-CN"]', { hasText: '饶楠杰' })).toHaveCount(1);
    }
    await page.goto('/');
    // The display heading carries the credential (D117).
    await expect(page.locator('h1')).toHaveText('Nanjie (Jimmy) Rao, Ph.D. 饶楠杰');
    // The spacing around the name is checked as text: the link checks don't look at <span>.
    await page.goto('/cv/');
    await expect(page.locator('.cv-header .lede')).toHaveText('Nanjie (Jimmy) Rao, Ph.D. 饶楠杰');
    await page.goto('/about/');
    const sentence = page.locator('.about .prose p').first();
    await expect(sentence).toContainText('Nanjie (Jimmy) Rao, Ph.D. (饶楠杰); my papers');
    // In running text the name keeps the size of the text around it.
    const sizes = await sentence.evaluate((p) => [
      getComputedStyle(p).fontSize,
      getComputedStyle(p.querySelector('span[lang="zh-CN"]')!).fontSize,
    ]);
    expect(sizes[1]).toBe(sizes[0]);
  });

  test('puts the photo beside the name on a phone and beside the text on a desktop', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    await expect(page.locator('.intro__photo')).toHaveAttribute('alt', /^Nanjie \(Jimmy\) Rao, /);
    await expect(page.locator('.intro__role a')).toHaveCount(2);
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const photo = await box('.intro__photo');
    const name = await box('#intro-name');
    const role = await box('.intro__role');
    const width = page.viewportSize()!.width;
    if (width < 768) {
      expect(photo.x + photo.width).toBeLessThanOrEqual(name.x);
      expect(role.y).toBeGreaterThanOrEqual(photo.y + photo.height);
    } else {
      expect(photo.x).toBeGreaterThanOrEqual(role.x + role.width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    // The first screen holds the core claim and the evidence, with the key above it (D109).
    expect((await box('.intro__claim')).y).toBeLessThan(page.viewportSize()!.height);
    const evidence = await box('.evidence');
    expect(evidence.y + evidence.height).toBeLessThan(page.viewportSize()!.height);
  });

  test('says what I study once, as the intro strip’s core claim (D82, D109)', async ({ page }) => {
    await isolate(page);
    await page.goto('/');
    const line =
      'I study where an AI’s knowledge of a person should come from, and how anyone can check it.';
    // The sentence follows the role line and comes before the buttons, larger than the role.
    const claim = page.locator('.intro .intro__claim');
    await expect(claim).toHaveText(line);
    const [role, said, actions] = await Promise.all(
      ['.intro__role', '.intro__claim', '.intro__actions'].map(
        async (selector) => (await page.locator(selector).boundingBox())!,
      ),
    );
    expect(said.y).toBeGreaterThanOrEqual(role!.y + role!.height);
    expect(actions!.y).toBeGreaterThanOrEqual(said.y + said.height);
    const sizes = await page.evaluate(() =>
      ['.intro__role', '.intro__claim'].map((selector) =>
        parseFloat(getComputedStyle(document.querySelector(selector)!).fontSize),
      ),
    );
    expect(sizes[1]).toBeGreaterThan(sizes[0]!);
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toBe(line);
    await expect(page.getByText(line, { exact: true })).toHaveCount(1);
    // /scenes/ keeps it under the scenes' title.
    await page.goto('/scenes/');
    await expect(page.locator('#scenes > .scenes__line')).toHaveText(line);
  });
});

test.describe('the research map and the keyword index on the research overview (D111)', () => {
  const words = (
    parseYaml(readFileSync(new URL('../../content/wordcloud.yaml', import.meta.url), 'utf8')) as {
      words: Array<{ text: string; link: string; portal: string; blurb?: string; cell?: string }>;
    }
  ).words;
  /** The keywords in the index's order: one list per group, each in the file's order. */
  const ORDERED = ['ask', 'hands', 'life'].flatMap((group) =>
    words.filter((word) => word.portal === group),
  );
  const TOTAL = MAP_NODES.length;
  const CONTEXT_WORDS = { personal: 'Personal', embodied: 'Embodied', civic: 'Civic' } as const;
  /** The status line for the items that pass a filter. */
  const shown = (keep: (node: (typeof MAP_NODES)[number]) => boolean) => {
    const count = MAP_NODES.filter(keep).length;
    return count === TOTAL ? `Showing all ${TOTAL} items.` : `Showing ${count} of ${TOTAL} items.`;
  };
  /** The width of a cell's name: about 1 px while it is only for screen readers. */
  const labelWidth = (page: Page, cell: string) =>
    page
      .locator(`#map-${cell} .rmap__cell-label`)
      .evaluate((el) => el.getBoundingClientRect().width);

  test('is a table with its headers on a wide screen, each item saying its type and context', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/research/');
    const map = page.locator('#research-map');
    await expect(map.locator('h2')).toHaveText('Research map');
    await expect(map.locator('thead')).toBeVisible();
    await expect(map.locator('th[scope="col"]')).toHaveText(MAP_COLUMNS.map((c) => c.label));
    await expect(map.locator('th[scope="row"]')).toHaveText(MAP_ROWS.map((r) => r.label));
    await expect(map.locator('caption')).toHaveText(/^Research map: rows are/);
    // Every item is a link whose name gives its type, its context and its year in words.
    const items = await map.locator('[data-node]').evaluateAll((els) =>
      els.map((el) => ({
        id: (el as HTMLElement).dataset.node!,
        context: (el as HTMLElement).dataset.context!,
        cell: el.closest('td')!.id,
        name: el.querySelector('a')!.textContent!.replace(/\s+/g, ' ').trim(),
        shapeHidden: el.querySelector('svg')!.getAttribute('aria-hidden') === 'true',
      })),
    );
    expect(new Set(items.map((item) => item.id)).size).toBe(TOTAL);
    expect(items).toHaveLength(MAP_NODES.reduce((sum, node) => sum + node.cells.length, 0));
    for (const item of items) {
      const node = MAP_NODES.find((entry) => entry.id === item.id)!;
      expect(
        node.cells.map((cell) => `map-${cell}`),
        item.id,
      ).toContain(item.cell);
      expect(item.name, item.id).toMatch(
        new RegExp(
          `: (?:Paper|Study|Project|Demo), ${CONTEXT_WORDS[node.context]}, ${node.year}(?:, on its own site)?$`,
        ),
      );
      expect(item.context, item.id).toBe(node.context);
      expect(item.shapeHidden, item.id).toBe(true);
    }
    // Every item is at least 28 px high, and an empty cell says so in words.
    for (const box of await map
      .locator('.rmap__link')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height)))
      expect(box).toBeGreaterThanOrEqual(28);
    await expect(map.locator('#map-ask-privacy')).toContainText('No items');
    // The work with no cell is listed under the map.
    await expect(map.locator('.rmap__also h3')).toHaveText('Also in this research');
    expect(await map.locator('.rmap__also-list a').count()).toBeGreaterThan(3);
  });

  /**
   * The map's cells and the index's links as drawn once the page has settled, to the half pixel:
   * read until two readings a quarter second apart agree, since on a busy machine a late font can
   * still move the lines under the map after `document.fonts.ready`.
   */
  async function mapBoxes(page: Page): Promise<string[]> {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== 'running'),
    );
    const read = () =>
      page
        .locator('#research-map th, #research-map td, #keyword-index .kw__list a')
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const r = node.getBoundingClientRect();
            const half = (n: number) => Math.round(n * 2) / 2;
            return `${node.id || node.textContent?.trim().slice(0, 24)}: ${half(r.x)} ${half(r.y)} ${half(r.width)}×${half(r.height)}`;
          }),
        );
    let last = await read();
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(250);
      const next = await read();
      if (next.join('\n') === last.join('\n')) return next;
      last = next;
    }
    return last;
  }

  // D110's lesson, kept when the word cloud went (D111): under reduced motion the site gives
  // every element a 0.01 ms transition (global.css), so a page that lays itself out with a
  // script is checked with axe under reduced motion too, and must draw the same as with motion.
  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 800, height: 900 },
  ]) {
    test(`has no axe violations under reduced motion at ${viewport.width} px, laid out as with motion`, async ({
      page,
    }) => {
      await isolate(page);
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/research/');
      const reduced = await mapBoxes(page);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(
        results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.failureSummary ?? n.target).join(' / ')}`,
        ),
      ).toEqual([]);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.reload();
      expect(await mapBoxes(page)).toEqual(reduced);
    });
  }

  test('turns into a list of named cells on a phone', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/research/');
    const map = page.locator('#research-map');
    await expect(map.locator('thead')).toBeHidden();
    expect(await labelWidth(page, 'records-accuracy')).toBeGreaterThan(100);
    await expect(map.locator('#map-records-accuracy .rmap__cell-label')).toContainText(
      'Reading their records',
    );
    await expect(map.locator('#map-records-accuracy .rmap__cell-label')).toContainText(
      'How accurate and well grounded?',
    );
    // Empty cells drop out of the list.
    await expect(map.locator('#map-ask-privacy')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });

  test('filters by context, type and year, and says how many items are shown', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/research/');
    const map = page.locator('#research-map');
    await expect(map).toHaveAttribute('data-enhanced', '');
    const count = map.locator('[data-count]');
    await expect(count).toHaveText(`Showing all ${TOTAL} items.`);
    // The key without scripts gives way to the buttons.
    await expect(map.locator('[data-static-key]').first()).toBeHidden();
    const button = (name: string) => map.getByRole('button', { name, exact: true });
    const check = (name: string) =>
      button(name).evaluate(
        (el) => getComputedStyle(el.querySelector('.rmap__check')!, '::before').content,
      );
    // Every toggle is a target of 28 px or more, and its state shows as a check mark.
    for (const box of await map
      .locator('button')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect()))) {
      expect(box.height).toBeGreaterThanOrEqual(28);
      expect(box.width).toBeGreaterThanOrEqual(28);
    }
    expect(await check('Civic')).toBe('"✓"');

    await button('Civic').click();
    await expect(button('Civic')).toHaveAttribute('aria-pressed', 'false');
    expect(await check('Civic')).toBe('none');
    await expect(count).toHaveText(shown((node) => node.context !== 'civic'));
    await expect(map.locator('[data-context="civic"][data-node]').first()).toBeHidden();
    // A cell whose items are all filtered out says so.
    await expect(map.locator('#map-places-rely [data-none]')).toBeVisible();
    await expect(map.locator('#map-places-rely [data-none]')).toHaveText('None with these filters');
    await expect(map.locator('#map-places-privacy [data-none]')).toBeHidden();

    await button('Demo').click();
    await expect(count).toHaveText(
      shown((node) => node.context !== 'civic' && node.type !== 'demo'),
    );
    await button('2026').click();
    await expect(count).toHaveText(
      shown((node) => node.context !== 'civic' && node.type !== 'demo' && node.year !== 2026),
    );
    // By keyboard: Space and Enter press a toggle.
    await button('2026').focus();
    await page.keyboard.press('Space');
    await expect(button('2026')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
    await expect(button('2026')).toHaveAttribute('aria-pressed', 'false');

    await button('Show all').click();
    await expect(count).toHaveText(`Showing all ${TOTAL} items.`);
    for (const toggle of await map.locator('button[data-filter]').all())
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(map.locator('#map-places-rely [data-none]')).toBeHidden();
  });

  test('outlines and names the cell a link points to', async ({ page }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/research/#map-records-accuracy');
    const cell = page.locator('#map-records-accuracy');
    await expect(cell).toHaveCSS('outline-style', 'solid');
    await expect(cell).toHaveCSS('outline-width', '3px');
    await expect(cell.locator('.rmap__cell-label')).toContainText('Reading their records');
    expect(await labelWidth(page, 'records-accuracy')).toBeGreaterThan(50);
    // Other cells keep their names for screen readers only.
    await expect(page.locator('#map-ask-rely')).toHaveCSS('outline-style', 'none');
    expect(await labelWidth(page, 'ask-rely')).toBeLessThanOrEqual(1);
  });

  for (const scheme of ['light', 'dark'] as const)
    test(`has no axe violations with a cell targeted and a filter set (${scheme})`, async ({
      page,
    }) => {
      await isolate(page);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto('/research/#map-places-privacy');
      await page.locator('#research-map').getByRole('button', { name: 'Embodied' }).click();
      await page.locator('.kw__pill[data-text="eye tracking"]').focus();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    });

  test('lists every keyword as a pill of 28 px or more, under the map, also with reduced motion', async ({
    browser,
  }) => {
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      const context = await browser.newContext({
        reducedMotion,
        viewport: { width: 1280, height: 900 },
      });
      const page = await context.newPage();
      await isolate(page);
      await page.goto('/research/');
      const index = page.locator('#keyword-index');
      await expect(index.locator('h2')).toHaveText('Keyword index');
      await expect(index.locator('h2')).toHaveId('topics-heading');
      await expect(index.locator('.kw__group-title')).toHaveText([
        'Research',
        'Building and sensing',
        'Teaching and life',
      ]);
      // The index follows the map.
      expect(
        await page.evaluate(
          () =>
            document
              .querySelector('#research-map')!
              .compareDocumentPosition(document.querySelector('#keyword-index')!) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ).toBeTruthy();
      const boxes = await index.locator('.kw__pill').evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return {
            text: (el as HTMLElement).dataset.text!,
            x: r.x,
            y: r.y,
            w: r.width,
            h: r.height,
          };
        }),
      );
      expect(boxes.map((box) => box.text)).toEqual(ORDERED.map((word) => word.text));
      for (const box of boxes) {
        expect(box.h, `${reducedMotion}: ${box.text}`).toBeGreaterThanOrEqual(28);
        expect(box.w, `${reducedMotion}: ${box.text}`).toBeGreaterThanOrEqual(28);
      }
      // No two pills overlap.
      for (const [i, a] of boxes.entries())
        for (const b of boxes.slice(i + 1))
          expect(
            a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
            `${a.text} / ${b.text}`,
          ).toBe(true);
      await context.close();
    }
  });

  test('links a keyword to its map cell or its page, and describes it to screen readers', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/research/');
    for (const word of words) {
      const pill = page.locator(`.kw__pill[data-text="${word.text}"]`);
      await expect(pill, word.text).toHaveAttribute(
        'href',
        word.cell ? `#map-${word.cell}` : word.link,
      );
      if (word.blurb)
        await expect(pill, word.text).toHaveAccessibleDescription(
          word.cell
            ? `${word.blurb} On the map: ${cellLabel(word.cell as MapCell, ', ')}`
            : word.blurb,
        );
    }
    // Following a keyword with a cell lands on that cell, outlined and named.
    await page.locator('.kw__pill[data-text="browsing history"]').click();
    await expect(page).toHaveURL(/#map-records-accuracy$/);
    await expect(page.locator('#map-records-accuracy')).toHaveCSS('outline-style', 'solid');
  });

  test('shows a keyword’s sentence and outlines its cell on focus and on pointing', async ({
    page,
  }) => {
    await isolate(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/research/');
    const index = page.locator('#keyword-index');
    await expect(index).toHaveAttribute('data-enhanced', '');
    const detail = index.locator('[data-detail]');
    await expect(detail).toHaveText('Point at or focus a keyword to read about it.');
    const word = words.find((w) => w.text === 'browsing history')!;
    // By keyboard: Tab from the pill before it.
    const pills = index.locator('.kw__pill');
    const at = ORDERED.indexOf(word);
    await pills.nth(at - 1).focus();
    await page.keyboard.press('Tab');
    const pill = pills.nth(at);
    await expect(pill).toBeFocused();
    expect(await pill.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await expect(detail).toContainText(word.blurb!);
    await expect(page.locator('#map-records-accuracy')).toHaveAttribute('data-hl', '');
    await pill.blur();
    await expect(detail).toHaveText('Point at or focus a keyword to read about it.');
    await expect(page.locator('#map-records-accuracy')).not.toHaveAttribute('data-hl');
    // By pointing.
    await index.locator('.kw__pill[data-text="eye tracking"]').hover();
    await expect(page.locator('#map-body-accuracy')).toHaveAttribute('data-hl', '');
    await expect(page.locator('#map-body-accuracy')).toHaveCSS('outline-style', 'solid');
    await expect(detail).toContainText('eye tracking');
    await page.mouse.move(1, 1);
    await expect(page.locator('#map-body-accuracy')).not.toHaveAttribute('data-hl');
  });

  test('lists every keyword with its sentence and its page, for any visitor', async ({ page }) => {
    await isolate(page);
    await page.goto('/research/');
    const all = page.locator('#keyword-index details.kw__all');
    await all.locator('summary').click();
    const rows = await all.locator('.kw__all-list li').evaluateAll((els) =>
      els.map((el) => ({
        text: el.querySelector('a')!.textContent!,
        href: el.querySelector('a')!.getAttribute('href')!,
        line: el.textContent!.replace(/\s+/g, ' ').trim(),
      })),
    );
    expect(rows.map((row) => row.text)).toEqual(ORDERED.map((word) => word.text));
    for (const row of rows) {
      const word = words.find((w) => w.text === row.text)!;
      expect(row.href, row.text).toBe(word.link);
      expect(row.line, row.text).toBe(word.blurb ? `${word.text}: ${word.blurb}` : word.text);
    }
  });

  test('is all there without JavaScript: the key, the map and the index', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await isolate(page);
    await page.goto('/research/');
    const map = page.locator('#research-map');
    for (const key of await map.locator('[data-static-key]').all()) await expect(key).toBeVisible();
    await expect(map.locator('[data-static-key]').first()).toContainText('Personal');
    await expect(map.locator('[data-static-key]').nth(1)).toContainText('Circle: Paper or study');
    for (const button of await map.locator('button').all()) await expect(button).toBeHidden();
    await expect(map.locator('[data-count]')).toBeHidden();
    for (const item of await map.locator('[data-node]').all()) await expect(item).toBeVisible();
    await expect(page.locator('#keyword-index .kw__group-title')).toHaveText([
      'Research',
      'Building and sensing',
      'Teaching and life',
    ]);
    await expect(page.locator('#keyword-index .kw__pill')).toHaveCount(words.length);
    await expect(page.locator('#keyword-index [data-detail]')).toBeHidden();
    await context.close();
  });

  // Text at twice its size (WCAG 1.4.4) and the text-spacing overrides (WCAG 1.4.12) on the
  // narrowest phone the page is made for: the map is a list, a keyword longer than the column
  // wraps inside its pill, and the page never scrolls sideways.
  const TEXT_SETTINGS = [
    ['default text', ''],
    ['text at 200%', 'html { font-size: 200% !important; }'],
    [
      'WCAG text spacing',
      '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; ' +
        'word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
    ],
  ] as const;
  for (const javaScriptEnabled of [true, false]) {
    test(`fits a 320 px phone with enlarged or spaced text, ${javaScriptEnabled ? 'with' : 'without'} JavaScript`, async ({
      browser,
    }) => {
      for (const [setting, css] of TEXT_SETTINGS) {
        const context = await browser.newContext({
          javaScriptEnabled,
          reducedMotion: 'reduce',
          viewport: { width: 320, height: 900 },
        });
        const page = await context.newPage();
        await isolate(page);
        await page.goto('/research/');
        // A style element, not addStyleTag, which waits for a load event that needs scripts.
        await page.evaluate((rules) => {
          const style = document.createElement('style');
          style.textContent = rules;
          document.head.append(style);
        }, css);
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('#research-map thead'), setting).toBeHidden();
        const boxes = await page
          .locator('#keyword-index .kw__pill, #research-map .rmap__link, #research-map button')
          .evaluateAll((els) =>
            els
              .map((el) => {
                const box = el.getBoundingClientRect();
                return {
                  text: el.textContent ?? '',
                  left: box.left,
                  right: box.right,
                  w: box.width,
                };
              })
              .filter((box) => box.w > 0),
          );
        expect(boxes.length).toBeGreaterThan(words.length);
        for (const box of boxes) {
          expect(box.left, `${setting}: ${box.text}`).toBeGreaterThanOrEqual(0);
          expect(box.right, `${setting}: ${box.text}`).toBeLessThanOrEqual(320);
        }
        // The studies' facts keep room to read: with enlarged text each label goes over its text.
        const facts = await page
          .locator('.study__facts dd')
          .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
        expect(facts.length).toBeGreaterThan(0);
        expect(Math.min(...facts), `${setting}: narrowest fact`).toBeGreaterThanOrEqual(150);
        // The page as a whole; the message names any text past the edge that no box clips.
        const { scrollWidth, spills } = await page.evaluate(() => {
          const edge = document.documentElement.clientWidth + 0.5;
          const clipped = (el: Element | null) => {
            for (let box = el; box && box !== document.body; box = box.parentElement)
              if (
                getComputedStyle(box).overflowX !== 'visible' &&
                box.getBoundingClientRect().right <= edge
              )
                return true;
            return false;
          };
          const found: string[] = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const text = node.textContent?.trim();
            if (!text) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            const right = Math.max(0, ...[...range.getClientRects()].map((rect) => rect.right));
            if (right > edge && !clipped(node.parentElement))
              found.push(`"${text.slice(0, 30)}" in .${node.parentElement?.className}`);
          }
          return { scrollWidth: document.documentElement.scrollWidth, spills: found };
        });
        expect(scrollWidth, `${setting}: ${spills.join('; ')}`).toBeLessThanOrEqual(320);
        await context.close();
      }
    });
  }
});

test.describe('the Teaching page (D88)', () => {
  /** Jimmy's rows of Nov 29, 2026 (facts.md §8): term, course, instructor ('' = blank), notes. */
  const ROWS = [
    ['Fall 2026', 'COP 3530 Data Structures and Algorithms', '', 'Led weekly discussion sections'],
    [
      'Fall 2026',
      'CIS 4360 Computer and Info Security',
      'Dr. Resch',
      'Sole TA from Sept; graded in-person section',
    ],
    [
      'Summer 2026',
      'CIS 4362 Intro to Cryptology',
      'Dr. Resch',
      'Co-TA, in-person and online sections',
    ],
    [
      'Spring 2026',
      'CIS 4360 Computer and Info Security',
      'Dr. Rampazzi',
      'Graded quizzes and midterm, designed partial credit, wrote the midterm review',
    ],
    ['Fall 2025', 'CIS 4930 Enterprise Software Engineering', 'Simonne', '20 hrs/week'],
    ['Summer 2025', 'CIS 4362 Intro to Cryptology', 'Dr. Resch', '20 hrs/week'],
    ['Spring 2025', 'CAP 5771 Intro to Data Science (graduate)', 'Dr. Grant', '20 hrs/week'],
    ['Spring 2024', 'CIS 4930 Enterprise Software Engineering', 'Wright', '20 hrs/week'],
    [
      'Fall 2023',
      'CGS 3065 Legal and Social Issues',
      'Dr. McNealy',
      'Graded pitches and discussion posts',
    ],
    ['Spring 2023', 'CAP 4770 Intro to Data Science', 'Dr. Jiang', '10 hrs/week'],
    ['Spring 2023', 'CIS 4930 Enterprise Software Engineering', '', '10 hrs/week'],
    ['Fall 2022', 'CGS 3065 Legal and Social Issues', '', 'Online course; graded discussion posts'],
    ['Fall 2021', 'CGS 3065 Legal and Social Issues', 'Dr. McNealy', '10 hrs/week'],
    ['Fall 2021', 'CIS 4930 Intro to Machine Learning', 'Dr. Rangarajan', '10 hrs/week'],
  ];

  test('gives the intro, the table, the line below it and the sections in order', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/teaching/');
    await expect(page.locator('main .lede')).toHaveText(
      'Teaching Assistant, CISE, University of Florida, Fall 2021 to Fall 2026. Eight courses over eleven semesters.',
    );
    await expect(page.locator('main h2')).toHaveText([
      'University of Florida',
      'Mentoring',
      'Before UF',
      'Teaching interests',
    ]);
    // The figures above the table are gone.
    await expect(page.locator('main .stats')).toHaveCount(0);
    const table = page.getByRole('table', { name: 'University of Florida' });
    await expect(table.locator('thead th[scope="col"]')).toHaveText([
      'Term',
      'Course',
      'Instructor',
      'Notes',
    ]);
    await expect(table.locator('tbody tr')).toHaveCount(14);
    // Each cell's text without the labels that only the narrow layout shows.
    const cells = await table.locator('tbody tr').evaluateAll((rows) =>
      rows.map((row) =>
        [...row.children].map((cell) => {
          const copy = cell.cloneNode(true) as Element;
          for (const label of copy.querySelectorAll('.ta__label')) label.remove();
          return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
        }),
      ),
    );
    expect(cells).toEqual(ROWS);
    // Each row's course is its header; a blank instructor is an empty cell, not a dash.
    await expect(table.locator('tbody th[scope="row"]')).toHaveCount(14);
    expect(cells.flat()).not.toContain('-');
    const uf = page.locator('section[aria-labelledby="uf-heading"]');
    await expect(uf.locator('table + p')).toHaveText(
      'Across these courses: grading, office hours, discussion sections, exam review.',
    );
    await expect(
      page.locator('section[aria-labelledby="mentoring-heading"] li').allTextContents(),
    ).resolves.toEqual([
      'Mentor undergraduate, master’s and PhD students on research projects, from study design to analysis.',
      'Spring 2022: graduate mentor, UF CURE undergraduate research course (EGN 4912, “Understanding Learning on the Web”).',
    ]);
    // Before UF and Teaching interests as they were.
    await expect(page.locator('section[aria-labelledby="earlier-heading"] li')).toHaveText([
      'English teacher (part-time) in an after-school program during my undergraduate studies: a class of six elementary-school students for a year and a half.',
      'Tutor in English, mathematics, and science for elementary, middle, and high school students (2012–2016).',
    ]);
    await expect(page.locator('section[aria-labelledby="interests-heading"] li')).toHaveText([
      'Programming and data structures',
      'HCI and human-centered design',
      'Research methods',
      'Prototyping and physical computing (Arduino, 3D printing, Fusion 360)',
      'AI literacy and checking what AI tools assert',
    ]);
    for (const dropped of ['Aug 2018', 'about 150', 'co-taught', 'CAP 5100', 'CAP 5108', 'Canvas'])
      await expect(page.locator('main')).not.toContainText(dropped);
  });

  test('has no em dash anywhere, its title and description included', async ({ page }) => {
    await isolate(page);
    const response = await page.goto('/teaching/');
    const html = (await response!.text()) + (await page.content());
    expect(html).not.toContain('—');
    expect(html).not.toContain('&mdash;');
    expect(html).not.toContain('&#8212;');
    expect(html.toLowerCase()).not.toContain('&#x2014;');
    await expect(page).toHaveTitle('Teaching · Nanjie (Jimmy) Rao, Ph.D.');
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBe(
      'Teaching by Nanjie (Jimmy) Rao: teaching assistant for eight courses in CISE at the University of Florida, Fall 2021 to Fall 2026, plus mentoring, earlier teaching and tutoring.',
    );
    // Other pages keep their titles.
    await page.goto('/cv/');
    await expect(page).toHaveTitle('CV — Nanjie (Jimmy) Rao, Ph.D.');
  });

  test('keeps the table a table on a desktop and turns each row into lines on a phone', async ({
    page,
  }) => {
    await isolate(page);
    for (const width of [320, 390, 640, 641, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/teaching/');
      // The page never scrolls sideways, and neither does the table.
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${width}px`,
      ).toBeLessThanOrEqual(width);
      const table = page.getByRole('table', { name: 'University of Florida' });
      expect(await table.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      // Screen readers get a table at any width: 14 rows under four column headers, and four
      // cells in every row, a blank one included, so each cell stays under its own header.
      await expect(table.getByRole('columnheader')).toHaveCount(4);
      await expect(table.getByRole('rowheader')).toHaveCount(14);
      await expect(table.getByRole('row')).toHaveCount(15);
      for (const [i, r] of (await table.locator('tbody tr').all()).entries()) {
        await expect(r.getByRole('rowheader'), `${width}px, row ${i + 1}`).toHaveCount(1);
        await expect(r.getByRole('cell'), `${width}px, row ${i + 1}`).toHaveCount(3);
      }
      const row = table.locator('tbody tr').nth(1);
      const display = await row.evaluate((el) => getComputedStyle(el).display);
      const label = row.locator('.ta__label').first();
      if (width <= 640) {
        // 40rem and narrower: each row is a block of lines, each line with its label; a cell
        // Jimmy left blank takes no space.
        expect(display, `${width}px`).toBe('block');
        await expect(label).toBeVisible();
        await expect(row).toContainText('Instructor: Dr. Resch');
        // The column headers shrink to a point that only screen readers use.
        expect((await table.locator('thead').boundingBox())!.width).toBeLessThanOrEqual(1);
        const blanks = await table
          .locator('tbody td.ta__instructor')
          .evaluateAll((cells) =>
            cells
              .filter((cell) => cell.textContent?.trim() === '')
              .map((cell) => cell.getBoundingClientRect().height),
          );
        expect(blanks, `${width}px`).toEqual([0, 0, 0]);
      } else {
        expect(display, `${width}px`).toBe('table-row');
        await expect(label).toBeHidden();
        await expect(table.locator('thead th').first()).toBeVisible();
      }
    }
  });

  test('is matched on the CV: the role line and each course once, with its terms', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/cv/');
    const teaching = page.locator('section[aria-labelledby="cv-teaching"]');
    // The UF courses under the role line; the teaching before UF in a list of its own.
    await expect(teaching.locator('ul').first().locator('li')).toHaveText([
      'COP 3530 Data Structures and Algorithms: Fall 2026',
      'CIS 4360 Computer and Info Security: Fall 2026, Spring 2026',
      'CIS 4362 Intro to Cryptology: Summer 2026, Summer 2025',
      'CIS 4930 Enterprise Software Engineering: Fall 2025, Spring 2024, Spring 2023',
      'CAP 5771 Intro to Data Science (graduate): Spring 2025',
      'CGS 3065 Legal and Social Issues: Fall 2023, Fall 2022, Fall 2021',
      'CAP 4770 Intro to Data Science: Spring 2023',
      'CIS 4930 Intro to Machine Learning: Fall 2021',
    ]);
    await expect(teaching.locator(':scope > p')).toHaveText([
      'Teaching Assistant, CISE, University of Florida (Fall 2021 to Fall 2026)',
      'Before UF',
    ]);
    await expect(teaching.locator('p:has-text("Before UF") + ul li')).toHaveText([
      'English teacher (part-time) in an after-school program during my undergraduate studies: a class of six elementary-school students for a year and a half.',
      'Tutor in English, mathematics, and science for elementary, middle, and high school students (2012–2016).',
    ]);
    await expect(teaching).not.toContainText('Aug 2018');
    for (const dropped of ['Aug 2018 – present', 'co-taught', 'CAP 5100', 'CAP 5108', 'Canvas'])
      await expect(page.locator('main')).not.toContainText(dropped);
    await expect(page.locator('.cvtl__label', { hasText: 'Teaching assistant' })).toHaveText(
      'Teaching assistant, UF CISE 2021–2026',
    );
  });
});
