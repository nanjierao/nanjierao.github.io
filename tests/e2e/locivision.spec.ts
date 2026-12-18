// LociVision (D92, D93, D101, D104): its build page, the spatial reading's build page, their two
// demos, and the old demo address. The demos are the ones Jimmy runs on a Cloudflare Worker, at
// two paths of one host since D104; the static build this site served is retired, and
// /demos/locivision/ only sends visitors on to LociVision's. The tests never reach the Worker: a
// stand-in answers for it.
import { expect, test, type Locator, type Page } from '@playwright/test';

/** The Cloudflare Worker Jimmy runs both demos on (D93, D101, D104). */
const WORKER = 'https://locivision-demo.raon-3fc.workers.dev';
/** LociVision's public demo, on its own path of the Worker (D104). */
const LIVE = `${WORKER}/demos/locivision/`;
/** The spatial reading's public demo, on the same Worker (D104). */
const FENGSHUI = `${WORKER}/demos/fengshui/`;
/** His public repository of the AWS backend (D100). The app's main source stays private. */
const AWS_BACKEND = 'https://github.com/JimmyRaoUF/locivision-aws-bedrock';

/** A stand-in for the Worker: the tests see where a visitor would land, and never reach it. */
async function standIn(page: Page): Promise<string[]> {
  const reached: string[] = [];
  await page.route(`${WORKER}/**`, async (route) => {
    reached.push(route.request().url());
    await route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="en"><title>Stand-in</title><p>Stand-in for the demo</p></html>',
    });
  });
  return reached;
}

/**
 * A build page's tables at 375 px, light and dark (D103): the page never scrolls sideways, each
 * table sits in a frame that scrolls on its own inside the page's margins, and every caption,
 * header and cell stands at 4.5:1 or more against the page behind it. (axe cannot judge the cells
 * of a frame that paints its edge shadows with gradients.) Calls `more` with the frames, in each
 * scheme.
 */
async function tablesOnAPhone(
  page: Page,
  path: string,
  count: number,
  more: (frames: Locator, colorScheme: string) => Promise<void>,
) {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), colorScheme).toBe(375);
    const frames = page.locator('main .table-wrap');
    await expect(frames).toHaveCount(count);
    for (const frame of await frames.all()) {
      const box = await frame.evaluate((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right, overflowX: getComputedStyle(el).overflowX };
      });
      expect(box.left, colorScheme).toBeGreaterThanOrEqual(16);
      expect(box.right, colorScheme).toBeLessThanOrEqual(375 - 16);
      expect(box.overflowX, colorScheme).toBe('auto');
    }
    const low = await frames.evaluateAll((all) => {
      const rgb = (color: string) => color.match(/[\d.]+/g)!.map(Number);
      const luminance = ([r, g, b]: number[]) => {
        const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
      };
      const behind = (el: Element) => {
        for (let e: Element | null = el; e; e = e.parentElement) {
          const color = rgb(getComputedStyle(e).backgroundColor);
          if ((color[3] ?? 1) === 1) return color;
        }
        return [255, 255, 255];
      };
      return all
        .flatMap((frame) => [...frame.querySelectorAll('caption, th, td')])
        .filter((cell) => cell.textContent!.trim())
        .map((cell) => {
          const [a, b] = [rgb(getComputedStyle(cell).color), behind(cell)].map(luminance);
          return {
            text: cell.textContent!.trim().slice(0, 40),
            ratio: (Math.max(a!, b!) + 0.05) / (Math.min(a!, b!) + 0.05),
          };
        })
        .filter(({ ratio }) => ratio < 4.5);
    });
    expect(low, colorScheme).toEqual([]);
    await more(frames, colorScheme);
  }
}

/** The /builds matrix's marks for one build, by area name (the Table view since D112). */
async function marks(page: Page, name: string): Promise<string[]> {
  await page.goto('/builds/?view=table');
  const areas = (await page.locator('.matrix thead th.matrix__area').allTextContents()).map(
    (text) => text.trim(),
  );
  const row = page
    .locator('.matrix tbody tr')
    .filter({ has: page.getByRole('link', { name, exact: true }) });
  await expect(row).toHaveCount(1);
  const marked: string[] = [];
  for (const [index, area] of areas.entries()) {
    if ((await row.locator('td').nth(index).innerText()).trim() === 'yes') marked.push(area);
  }
  return marked;
}

/** Every link's address on the page, resolved. */
const hrefsOf = (page: Page) =>
  page.locator('a').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));

test.describe('the LociVision build page (D92)', () => {
  test('says what it is, with one "Try it" to its own demo and what the demo does (D101, D104)', async ({
    page,
  }) => {
    await page.goto('/builds/locivision/');
    await expect(page.locator('h1')).toHaveText('LociVision');
    await expect(page.locator('.lede')).toHaveText(
      'You know it’s somewhere at home. LociVision remembers where. Pins on a floor plan keep dated photo layers, Claude proposes what each photo shows, and nothing is saved until you confirm.',
    );
    // D101: one entry, the public demo on the Worker, in plain words from Jimmy's messages of
    // Dec 4, 2026 (facts.md §7): a made-up household and floor plan, with some real photos. D104:
    // LociVision's own path there, with the photo reading and no spatial reading.
    // The footer links the hub as "Try it" too (Dec 11, 2026): the page's own is in main.
    const tryIt = page.locator('main').getByRole('link', { name: 'Try it', exact: true });
    await expect(tryIt).toHaveAttribute('href', LIVE);
    // Dec 11, 2026: what the first load costs, before the click (measured that day; facts.md §7).
    await expect(tryIt).toHaveAccessibleDescription(
      'Opens the public demo: a made-up household and floor plan, preloaded with sample photos and records that Claude made in advance, ready to browse. The first visit downloads about 17 MB (Python running in your browser). On home broadband that takes about 10 to 25 seconds. Later visits take about 9 seconds. Send a photo of your own and Claude reads it through a Cloudflare Worker: up to 10 per hour per IP address. In English and Chinese.',
    );
    // A newcomer's first steps, right under the button and its note (Jimmy, Dec 11, 2026).
    const start = page.getByRole('list', { name: 'First time? Start here:' });
    await expect(start.locator('li')).toHaveText([
      'Wait for the first load: about 17 MB. On home broadband it takes about 10 to 25 seconds.',
      'On the Ground floor, open the pin “Garage metal shelf”, the one with a photo layer, and switch to “Z-Stack”: its photo and its notes by date, newest first.',
      'Open “To review”, choose “Resume” on one of Claude’s proposals, keep the rows you want and press “Save”. The counts and the search change with it.',
    ]);
    expect(
      await page.evaluate(() => {
        const demo = document.querySelector('#build-try-it')!;
        return demo.nextElementSibling?.classList.contains('build-start');
      }),
    ).toBe(true);
    // D111: the passport has the question (facts.md §5.8), the year Jimmy gave on Dec 1, 2026
    // (§7) and the status; its Demo and Code lead to the two buttons, so the Worker and the AWS
    // repository stay linked once.
    const passport = page.getByRole('region', { name: 'Project passport' });
    await expect(passport.locator('dt')).toHaveText(['Question', 'Years', 'Status', 'Evidence']);
    await expect(passport.locator('dd').nth(0)).toHaveText(
      'How do you find something you know you have at home?',
    );
    await expect(passport.locator('dd').nth(1)).toHaveText('2026');
    await expect(passport.locator('dd').nth(2)).toHaveText('System built; no user study yet');
    await expect(passport.locator('.passport__evidence a')).toHaveText(['Demo', 'Code']);
    await expect(passport.getByRole('link', { name: 'Demo', exact: true })).toHaveAttribute(
      'href',
      '#build-try-it',
    );
    await expect(passport.getByRole('link', { name: 'Code', exact: true })).toHaveAttribute(
      'href',
      '#build-code',
    );
    const rows = page.locator('.datasheet');
    await expect(rows.locator('dt')).toHaveText([
      'Built with',
      'Stack',
      'Model',
      'Demo',
      'Privacy',
    ]);
    await expect(rows.locator('dd')).toHaveText([
      'Claude Code',
      'FastAPI and React. In the public demo, the FastAPI and SQLite backend runs in your browser via Pyodide; only a photo you choose to send goes through a Cloudflare Worker to Claude, and its reading comes back in one piece, not streamed',
      'claude-sonnet-5-5, for the live photo readings and for the sample photo records made in advance. The sample notes import made in advance names claude-opus-5-5 in its own header',
      'The household and its floor plan are made up. Its ten sample pictures are four real photos of everyday spaces, with their metadata removed, and six images made from three of them: three with the 4 × 4 grid drawn on and three thumbnails. Its records, in Chinese and English, are real model output made in advance. Photo readings are limited to 10 per hour per IP address, a limit shared with the spatial reading\'s demo; past the limit, or if you choose "Not now" instead of sending a photo, the demo shows a sample result. It follows your browser\'s language: Chinese, or else English',
      "Before a photo is sent, the demo asks whether to send it; once you agree, it does not ask again in that tab. A photo you send goes through the Cloudflare Worker to Claude's API. The Worker and its store (Cloudflare KV) keep no photos and no readings, only a hashed count per IP address for the hourly limit, which expires after an hour. Anthropic then handles the photos under its API terms: it does not train its models on them, and by default it deletes them within 30 days",
    ]);
    // Nothing of the retired static demo: no link to this site's old address, no word of it.
    await expect(page.locator('a[href^="/demos/"]')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(/mock|live version|on this site/i);
    // Some of the demo's sample pictures are real photos (Jimmy, Dec 4, 2026): what is made up
    // is the household and its floor plan, and the page says so.
    await expect(page.locator('main')).toContainText('four real photos of everyday spaces');
    await expect(page.locator('main')).toContainText(
      'The household and its floor plan are made up.',
    );
    // D100: his public repository of the AWS backend, second, with one sentence from his words.
    const code = page.getByRole('link', { name: 'AWS Enterprise Backend (Code & Kiro Specs)' });
    await expect(code).toHaveAttribute('href', AWS_BACKEND);
    await expect(code).toHaveAccessibleDescription(
      'Beside the browser and edge demos, LociVision has an enterprise backend built with Python FastAPI, Amazon Bedrock (Claude Sonnet 4.6), Bedrock Guardrails for personal data (PII), CloudWatch observability and Qdrant vector search, on synthetic demo data only.',
    );
    const buttons = page.locator('.build-demo a');
    await expect(buttons).toHaveText(['Try it', 'AWS Enterprise Backend (Code & Kiro Specs)']);
    await expect(buttons.first()).toHaveClass(/button--primary/);
    await expect(buttons.nth(1)).not.toHaveClass(/button--primary/);
    // The Worker's address once on the page: no second entry, and not the spatial reading's.
    expect(
      await page.locator(`a[href^="${WORKER}"]`).count(),
      'links to the Worker on the build page',
    ).toBe(1);
    // Plain words: no em dash in what the page says about the demo.
    await expect(page.locator('main')).not.toContainText('\u2014');
    // Nothing points at the private source: of the account's repositories, only the public AWS
    // backend (D100) is linked, once.
    const hrefs = await hrefsOf(page);
    for (const href of hrefs) {
      if (href === AWS_BACKEND) continue;
      expect(href).not.toMatch(/github\.com\/JimmyRaoUF\/(?!$)/i);
    }
    expect(hrefs.filter((href) => href === AWS_BACKEND)).toHaveLength(1);
  });

  test('keeps to the home inventory, the photo reading and the AWS variant (D102, D104)', async ({
    page,
  }) => {
    await page.goto('/builds/locivision/');
    const body = page.locator('main .prose');
    await expect(body.locator('h2')).toHaveText([
      'How it works',
      'What the Worker accepts for a photo',
      'The AWS Bedrock variant',
      'Limits',
    ]);
    await expect(body.locator('h3')).toHaveCount(0);
    await expect(body.locator('li').first()).toHaveText(
      'Pins on a floor plan mark where things are kept, and each pin keeps dated photo layers.',
    );
    await expect(body).toContainText(
      'a 4 × 4 grid drawn over the photo (columns A to D, rows 1 to 4), and what is stacked on what',
    );
    // Markdown sets the quotation marks as curly ones.
    await expect(body).toContainText('The demo marks it \u201cBuried\u201d.');
    await expect(body).toContainText('Nothing is saved until you confirm a draft.');
    // The spatial reading has its own page now: one short link to it, and none of its sections.
    const spatial = body.getByRole('link', { name: 'Feng Shui × HCI: Spatial Reading' });
    await expect(spatial).toHaveAttribute('href', '/builds/fengshui-hci/');
    await expect(body).not.toContainText(/BM25|Recall@5|FastMCP|situating sentence/);
    // The two versions side by side, in a frame that takes focus where it scrolls.
    const compare = page.getByRole('region', {
      name: 'The public demo and the AWS Bedrock variant, side by side',
    });
    await expect(compare).toHaveAttribute('tabindex', '0');
    await expect(compare.locator('thead th')).toHaveText([
      'Aspect',
      'Public demo (Cloudflare Worker and Pyodide)',
      'AWS Bedrock variant',
    ]);
    await expect(compare.locator('tbody th')).toHaveText([
      'Where it runs',
      'Model',
      'Structured output',
      'Personal data',
      'What it keeps and measures',
      'Search',
      'Data',
      'Spec and tests',
    ]);
    const aws = compare.locator('tbody td:nth-child(3)');
    await expect(aws.nth(1)).toContainText('Claude Sonnet 4.6');
    await expect(aws.nth(5)).toHaveText(
      'Qdrant top-K cosine search over sentence-transformers embeddings, with category filters',
    );
    await expect(aws.nth(7)).toContainText('12 tests, 10 offline and 2 that need live AWS');
    const demo = compare.locator('tbody td:nth-child(2)');
    // The real photos are never called made up (D101).
    await expect(demo.nth(6)).toHaveText(
      'A made-up household and floor plan; four of its ten sample pictures are real photos, with their metadata removed, and the other six are made from three of them',
    );
    // The tests table moved with the spatial reading; the row points at it.
    await expect(demo.nth(7).getByRole('link')).toHaveAttribute(
      'href',
      '/builds/fengshui-hci/#tests',
    );
    // What the code shows, not what was hoped: no hybrid search, no tool outside the Fact Sheet,
    // no hash or version id. (No other repository is linked: the test above checks the links.)
    await expect(page.locator('main')).not.toContainText(/hybrid|voyage|5fecd4b6098e|98ef7e1a/i);
    // Code names stay code, for readers and for the translation widget.
    await expect(body.locator('code')).toHaveText(['/api/vision', 'toolConfig', 'toolChoice']);
  });

  test('keeps its table inside a 375 px phone, light and dark, and readable (D103)', async ({
    page,
  }) => {
    await tablesOnAPhone(page, '/builds/locivision/', 1, async (frames, colorScheme) => {
      // The comparison is wider than a phone; it scrolls inside its frame.
      expect(
        await frames.first().evaluate((el) => el.scrollWidth > el.clientWidth),
        colorScheme,
      ).toBe(true);
    });
  });

  test('carries the AI, sensing and web marks on /builds, and no other (D93)', async ({ page }) => {
    expect(await marks(page, 'LociVision')).toEqual([
      'AI and LLMs',
      'Sensing and tracking',
      'Web and dashboards',
    ]);
  });

  test('leads /builds as its featured build, with the demo as its first button', async ({
    page,
  }) => {
    await page.goto('/builds/');
    const featured = page.getByRole('region', { name: 'LociVision', exact: true });
    await expect(featured).toContainText('New, 2026');
    const demo = featured.getByRole('link', { name: 'Try it' });
    await expect(demo).toHaveAttribute('href', LIVE);
    await expect(demo).toHaveClass(/button--primary/);
    await expect(demo).toHaveAccessibleDescription(/^Opens the public demo/);
    await expect(featured.getByRole('link', { name: 'Read the build page' })).toHaveAttribute(
      'href',
      '/builds/locivision/',
    );
    // The one featured build on the page.
    await expect(page.locator('.featured-build')).toHaveCount(1);
  });

  test('comes after CS-UDT in the list on /builds, with the spatial reading next (D104)', async ({
    page,
  }) => {
    await page.goto('/builds/');
    const links = page.locator('main .card-grid a[href^="/builds/"]');
    const hrefs = await links.evaluateAll((all) =>
      all.map((link) => link.getAttribute('href')).filter((href) => href !== '/builds/'),
    );
    const firstSeen = [...new Set(hrefs)];
    // The Dec 8 video pipeline leads the list, as facts.md §7 does (D118); the three after it
    // keep D104's order.
    expect(firstSeen.slice(0, 4)).toEqual([
      '/builds/local-ai-video-pipeline/',
      '/builds/cs-udt/',
      '/builds/locivision/',
      '/builds/fengshui-hci/',
    ]);
  });

  test('opens Recent on the home page, with its page and the demo, loading nothing from it (D93, D101)', async ({
    page,
  }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(new URL(request.url()).href));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Found by its date and its name, wherever newer items put it (ICIDS 2026 shares its date).
    const first = page
      .locator('.news__item')
      .filter({ has: page.locator('time[datetime="2026-11-30"]') })
      .filter({ hasText: 'Put LociVision online' });
    await expect(first).toHaveCount(1);
    await expect(first.locator('time')).toHaveAttribute('datetime', '2026-11-30');
    await expect(first.locator('.news__text')).toHaveText(
      'Put LociVision online, a home memory for where things are. Browse a made-up household with sample photos and readings Claude made in advance, or send a photo of your own for Claude to read. LociVision · Try the demo',
    );
    await expect(first.getByRole('link', { name: 'LociVision' })).toHaveAttribute(
      'href',
      '/builds/locivision/',
    );
    await expect(first.getByRole('link', { name: 'Try the demo' })).toHaveAttribute('href', LIVE);
    await expect(first).not.toContainText('\u2014');
    // The home page links the demo but loads nothing from it, and never names this site's old
    // address.
    const origin = new URL(page.url()).origin;
    expect(requested.filter((url) => url.startsWith(`${origin}/demos/locivision`))).toEqual([]);
    expect(requested.filter((url) => url.startsWith(WORKER))).toEqual([]);
    expect(await page.content()).not.toContain('href="/demos/locivision');
  });
});

test.describe("the spatial reading's build page (D104)", () => {
  test('says what it is, with one "Try it" to its own demo on the same Worker', async ({
    page,
  }) => {
    await page.goto('/builds/fengshui-hci/');
    await expect(page.locator('h1')).toHaveText('Feng Shui × HCI: Spatial Reading');
    // D104, D111: the passport says it is part of LociVision, with the year and the status.
    const passport = page.getByRole('region', { name: 'Project passport' });
    await expect(passport.locator('dt')).toHaveText(['Years', 'Status', 'Part of', 'Evidence']);
    await expect(passport.locator('dd').nth(0)).toHaveText('2026');
    await expect(passport.locator('dd').nth(1)).toHaveText('System built; no user study yet');
    await expect(passport.getByRole('link', { name: 'LociVision' })).toHaveAttribute(
      'href',
      '/builds/locivision/',
    );
    // Dec 11, 2026 (Jimmy: "应该tldr说人话先，再加上那些专业注脚"): the subtitle is the plain TL;DR,
    // and the specialist words open the text.
    await expect(page.locator('.lede')).toHaveText(
      'Claude looks at a room photo and writes cards about parts of it. Each leads with a plain takeaway, then cites feng shui classics and current research; none tells fortunes. Open a sample reading or send your own photo.',
    );
    await expect(page.locator('main .prose > p').first()).toContainText(
      'In more detail: the spatial reading is a controlled reading of one photo of a room, which cites only a checked knowledge base.',
    );
    const tryIt = page.locator('main').getByRole('link', { name: 'Try it', exact: true });
    await expect(tryIt).toHaveAttribute('href', FENGSHUI);
    await expect(tryIt).toHaveAccessibleDescription(
      'Opens the spatial reading on its own page of the public demo: a sample photo and a reading that Claude made in advance, ready to read. The first visit downloads about 17 MB (Python running in your browser). On home broadband that takes about 10 to 25 seconds. Later visits take about 9 seconds. Send a photo of your own room for a live reading through a Cloudflare Worker, within the limit it shares with LociVision: 10 per hour per IP address. In English and Chinese.',
    );
    await expect(page.locator('.build-demo a')).toHaveText(['Try it']);
    await expect(page.locator('.build-demo a').first()).toHaveClass(/button--primary/);
    const rows = page.locator('.datasheet');
    await expect(rows.locator('dt')).toHaveText(['Stack', 'Model', 'Demo', 'Privacy']);
    // It shares LociVision's code, Worker and hourly limit, and says so.
    await expect(rows.locator('dd').first()).toContainText(
      "the same Cloudflare Worker as LociVision's photo readings",
    );
    await expect(rows.locator('dd').nth(2)).toContainText(
      "Live readings share LociVision's limit of 10 Claude calls per hour per IP address",
    );
    await expect(rows.locator('dd').nth(2)).toContainText(
      'the reading makes no predictions about luck, wealth, health or fate',
    );
    // The second sample photo has no reading made in advance (observed Dec 11, 2026).
    await expect(rows.locator('dd').nth(2)).not.toContainText(/switch sample photos/i);
    await expect(rows.locator('dd').nth(2)).toContainText(
      'A second sample photo has no reading made in advance: reading it, like reading a photo of your own room, is a live send.',
    );
    // No first steps on this page: the plain summary at its top is the way in.
    await expect(page.locator('.build-start')).toHaveCount(0);
    const intro = page.locator('main .prose > p').first();
    await expect(intro).toContainText(
      'the two demos run on the same code and the same Cloudflare Worker, and share its hourly limit',
    );
    await expect(intro.getByRole('link', { name: 'LociVision' })).toHaveAttribute(
      'href',
      '/builds/locivision/',
    );
    // The Worker once, at the spatial reading's path; no repository of the account at all.
    expect(await page.locator(`a[href^="${WORKER}"]`).count()).toBe(1);
    await expect(page.locator('a[href^="/demos/"]')).toHaveCount(0);
    for (const href of await hrefsOf(page))
      expect(href).not.toMatch(/github\.com\/JimmyRaoUF\/(?!$)/i);
    await expect(page.locator('main')).not.toContainText('—');
  });

  test('explains how the spatial reading is built and tested (D102)', async ({ page }) => {
    await page.goto('/builds/fengshui-hci/');
    const body = page.locator('main .prose');
    await expect(body.locator('h2')).toHaveText([
      'How the spatial reading works',
      'Checking quotations: a local MCP server',
      'The public demo: what the Worker accepts',
      'Tests',
      'Limits',
    ]);
    await expect(body.locator('h3')).toHaveText([
      'Built once, on my machine',
      'Tested offline',
      'At run time: one cached prompt',
    ]);
    // LociVision's comparison table links here.
    await expect(page.locator('h2#tests')).toHaveText('Tests');
    // The retrieval test (facts.md §7): held-out, with and without the situating sentences.
    const recall = page.getByRole('table', {
      name: 'The held-out queries with an answer (24), with and without the situating sentences',
    });
    await expect(recall.locator('tbody tr')).toHaveText([
      /^With the situating sentences\s*0\.96\s*0\.75$/,
      /^Without them\s*0\.71\s*0\.56$/,
    ]);
    // The counts Jimmy gave on Dec 17, 2026, with his total.
    const tests = page.getByRole('table', { name: "LociVision's automated tests, Dec 17, 2026" });
    await expect(tests.locator('tbody td')).toHaveText([
      '411 tests',
      '192 tests',
      '555 assertions',
      '19 tests',
    ]);
    await expect(tests.locator('tfoot')).toHaveText(/^Total\s*1,177$/);
    // The total spans the app's CI, the public demo's branch and the Worker (Jimmy, Dec 17).
    await expect(body).toContainText(
      '1,177 automated tests across LociVision and its Worker, which span the app’s CI checks, the public demo’s branch and the Cloudflare Worker’s own tests.',
    );
    // What the code shows, not what was hoped: no hybrid search, no tool outside the Fact Sheet,
    // no hash or version id.
    await expect(page.locator('main')).not.toContainText(/hybrid|voyage|5fecd4b6098e|98ef7e1a/i);
    // Code names stay code, for readers and for the translation widget.
    await expect(body.locator('code')).toContainText([
      'not_assessable',
      'search_corpus',
      'read_chunk',
      'verify_quote',
      'lookup_hci_evidence',
      '/api/reading',
      '/api/vision',
    ]);
  });

  test('keeps its two tables inside a 375 px phone, light and dark, and readable (D103)', async ({
    page,
  }) => {
    await tablesOnAPhone(page, '/builds/fengshui-hci/', 2, async (frames, colorScheme) => {
      // The tests table (Jimmy's counts of Dec 17, 2026): every "What" header starts at the same
      // place, in the same weight, and the total sits in its own footer row.
      const what = await frames
        .nth(1)
        .locator('tbody th')
        .evaluateAll((cells) =>
          cells.map((th) => [
            Math.round(th.getBoundingClientRect().left),
            getComputedStyle(th).fontWeight,
          ]),
        );
      expect(what).toHaveLength(4);
      await expect(frames.nth(1).locator('tfoot')).toHaveText(/^Total\s*1,177$/);
      expect(new Set(what.map(([left, weight]) => `${left} ${weight}`)).size, colorScheme).toBe(1);
    });
  });

  test('carries the AI, sensing and web marks on /builds, and no other (D105)', async ({
    page,
  }) => {
    expect(await marks(page, 'Feng Shui × HCI: Spatial Reading')).toEqual([
      'AI and LLMs',
      'Sensing and tracking',
      'Web and dashboards',
    ]);
  });
});

test.describe('the old demo address (D101)', () => {
  for (const javaScriptEnabled of [true, false]) {
    test(`lands on the demo on the Worker, ${javaScriptEnabled ? 'by script' : 'by refresh, without JavaScript'}`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled });
      const page = await context.newPage();
      const reached = await standIn(page);
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      // The page leaves for the demo while it loads: wait for the response, then for the URL.
      await page.goto('/demos/locivision/', { waitUntil: 'commit' });
      await page.waitForURL(LIVE);
      await expect(page.getByText('Stand-in for the demo')).toBeVisible();
      // The script and the refresh may both start; either way the visitor lands on LociVision's
      // demo, not the spatial reading's (D104).
      expect([...new Set(reached)]).toEqual([LIVE]);
      expect(errors).toEqual([]);
      await context.close();
    });
  }
});
