// LociVision (D92, D93, D101): its build page, its one demo, and its old demo address. The demo
// is the one Jimmy runs on a Cloudflare Worker; the static build this site served is retired,
// and /demos/locivision/ only sends visitors on to the Worker. The tests never reach the Worker:
// a stand-in answers for it.
import { expect, test, type Page } from '@playwright/test';

/** The public demo Jimmy runs on a Cloudflare Worker (D93, D101). */
const LIVE = 'https://locivision-demo.raon-3fc.workers.dev';
/** His public repository of the AWS backend (D100). The app's main source stays private. */
const AWS_BACKEND = 'https://github.com/JimmyRaoUF/locivision-aws-bedrock';

/** A stand-in for the Worker: the tests see where a visitor would land, and never reach it. */
async function standIn(page: Page): Promise<string[]> {
  const reached: string[] = [];
  await page.route(`${LIVE}/**`, async (route) => {
    reached.push(route.request().url());
    await route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="en"><title>Stand-in</title><p>Stand-in for the demo</p></html>',
    });
  });
  return reached;
}

test.describe('the LociVision build page (D92)', () => {
  test('says what it is, with one "Try it" to the demo and what the demo does (D101)', async ({
    page,
  }) => {
    await page.goto('/builds/locivision/');
    await expect(page.locator('h1')).toHaveText('LociVision');
    // The year Jimmy gave on Dec 1, 2026 (facts.md §7).
    await expect(page.locator('h1 + p.muted')).toHaveText('2026');
    await expect(page.locator('.lede')).toHaveText(
      'LociVision is a home memory for where things are. Pins on a floor plan keep dated photo layers; Claude reads each photo and proposes what is there, and nothing is saved until the owner confirms.',
    );
    // D101: one entry, the public demo on the Worker, in plain words from Jimmy's messages of
    // Dec 4, 2026 (facts.md §7): a made-up household and floor plan, with some real photos.
    const tryIt = page.getByRole('link', { name: 'Try it' });
    await expect(tryIt).toHaveAttribute('href', LIVE);
    await expect(tryIt).toHaveAccessibleDescription(
      'Opens the public demo: a made-up household and floor plan, preloaded with sample pictures (four real photos of everyday spaces and six illustrations) and records and readings that Claude made in advance, ready to browse. Send a photo of your own and Claude reads it, or gives a controlled spatial reading, through a Cloudflare Worker: up to 10 per hour per IP address. In English and Chinese.',
    );
    const rows = page.locator('.datasheet');
    await expect(rows.locator('dt')).toHaveText([
      'Built with',
      'Stack',
      'Model',
      'Status',
      'Demo',
      'Privacy',
    ]);
    await expect(rows.locator('dd')).toHaveText([
      'Claude Code',
      'FastAPI and React. In the public demo, the FastAPI and SQLite backend runs in your browser via Pyodide; only the live photo readings and spatial readings stream through a Cloudflare Worker',
      'claude-sonnet-5-5, for the live photo readings and spatial readings, and for the sample records and readings made in advance',
      'System built; no user study yet',
      'The household and its floor plan are made up. Its sample pictures are four real photos of everyday spaces, with their metadata removed, and six illustrations or placeholders; its records and readings, in Chinese and English, are real model output made in advance. The spatial reading pairs classical Chinese texts on the home (feng shui) with environmental psychology and HCI research. Photo readings and spatial readings together are limited to 10 per hour per IP address; past the limit, or if you choose "Not now" instead of sending a photo, the demo shows a sample result. It follows your browser\'s language: Chinese, or else English',
      "Before your first photo, the demo asks once whether to send it. A photo you send goes through the Cloudflare Worker to Claude's API. The Worker and its store (Cloudflare KV) keep no photos and no readings, only a hashed count per IP address for the hourly limit, which expires after an hour. Anthropic then handles the photos under its API terms: it does not train its models on them, and by default it deletes them within 30 days",
    ]);
    // Nothing of the retired static demo: no link to its address, no word of it.
    await expect(page.locator('a[href*="/demos/locivision"]')).toHaveCount(0);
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
    // The demo's address once on the page: no second entry to the same place.
    expect(
      await page.locator(`a[href^="${LIVE}"]`).count(),
      'links to the demo on the build page',
    ).toBe(1);
    // Plain words: no em dash in what the page says about the demo.
    await expect(page.locator('main')).not.toContainText('\u2014');
    // Nothing points at the private source: of the account's repositories, only the public AWS
    // backend (D100) is linked, once.
    const hrefs = await page
      .locator('a')
      .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
    for (const href of hrefs) {
      if (href === AWS_BACKEND) continue;
      expect(href).not.toMatch(/github\.com\/JimmyRaoUF\/(?!$)/i);
    }
    expect(hrefs.filter((href) => href === AWS_BACKEND)).toHaveLength(1);
  });

  test('explains how the spatial reading is built and tested, and the AWS variant (D102)', async ({
    page,
  }) => {
    await page.goto('/builds/locivision/');
    const body = page.locator('main .prose');
    await expect(body.locator('h2')).toHaveText([
      'How the spatial reading works',
      'Checking quotations: a local MCP server',
      'The public demo: what the Worker accepts',
      'Tests',
      'The AWS Bedrock variant',
      'Limits',
    ]);
    await expect(body.locator('h3')).toHaveText([
      'Built once, on my machine',
      'Tested offline',
      'At run time: one cached prompt',
    ]);
    // The retrieval test (facts.md §7): held-out, with and without the situating sentences.
    const recall = page.getByRole('table', {
      name: 'The held-out queries with an answer (24), with and without the situating sentences',
    });
    await expect(recall.locator('tbody tr')).toHaveText([
      /^With the situating sentences\s*0\.96\s*0\.75$/,
      /^Without them\s*0\.71\s*0\.56$/,
    ]);
    // The app's CI and the demo's own tests, counted apart and never added up (Jimmy, Dec 4).
    const tests = page.getByRole('table', {
      name: "LociVision's automated tests, by where they run",
    });
    await expect(tests.locator('tbody td:last-child')).toHaveText([
      '411 tests',
      '171 tests',
      '555 checks',
      '18 tests',
      '188 tests',
      '8 page checks, 2 photo flows',
      '2 runs',
    ]);
    await expect(tests.locator('tbody th')).toHaveText([
      'The app, in GitHub Actions',
      'The public demo, on my machine',
      'The deployed demo',
    ]);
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
    // The real photos are never called made up (D101).
    await expect(compare.locator('tbody td:nth-child(2)').nth(6)).toHaveText(
      'A made-up household and floor plan; four of its ten sample pictures are real photos, with their metadata removed',
    );
    // What the code shows, not what was hoped: no hybrid search, no tool outside the Fact Sheet,
    // no hash or version id. (No other repository is linked: the test above checks the links.)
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
      'toolConfig',
      'toolChoice',
    ]);
  });

  test('keeps its three tables inside a 375 px phone, light and dark, and readable (D103)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto('/builds/locivision/');
      // The page never scrolls sideways; each table sits in a frame that scrolls on its own.
      expect(await page.evaluate(() => document.documentElement.scrollWidth), colorScheme).toBe(
        375,
      );
      const frames = page.locator('main .table-wrap');
      await expect(frames).toHaveCount(3);
      for (const frame of await frames.all()) {
        const box = await frame.evaluate((el) => {
          const { left, right } = el.getBoundingClientRect();
          return { left, right, overflowX: getComputedStyle(el).overflowX };
        });
        expect(box.left, colorScheme).toBeGreaterThanOrEqual(16);
        expect(box.right, colorScheme).toBeLessThanOrEqual(375 - 16);
        expect(box.overflowX, colorScheme).toBe('auto');
      }
      // Only the comparison is wider than a phone; it scrolls inside its frame.
      expect(await frames.nth(2).evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      // Under a header that spans rows, every "What" cell starts at the same place, in the same
      // weight: the rows that continue a group do not take the first column's style.
      const what = await frames
        .nth(1)
        .locator('tbody td:not(:last-child)')
        .evaluateAll((cells) =>
          cells.map((td) => [
            Math.round(td.getBoundingClientRect().left),
            getComputedStyle(td).fontWeight,
          ]),
        );
      expect(what).toHaveLength(7);
      expect(new Set(what.map(([left, weight]) => `${left} ${weight}`)).size, colorScheme).toBe(1);
      // Every header, caption and cell against the page behind it, at 4.5:1 or more. (axe cannot
      // judge the comparison's cells: its frame paints edge shadows with gradients.)
      const low = await frames.evaluateAll((all) => {
        const rgb = (color: string) => color.match(/[\d.]+/g)!.map(Number);
        const luminance = ([r, g, b]: number[]) => {
          const f = (v: number) =>
            (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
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
    }
  });

  test('carries the AI, sensing and web marks on /builds, and no other (D93)', async ({ page }) => {
    await page.goto('/builds/');
    const areas = (await page.locator('.matrix thead th.matrix__area').allTextContents()).map(
      (text) => text.trim(),
    );
    const row = page
      .locator('.matrix tbody tr')
      .filter({ has: page.getByRole('link', { name: 'LociVision' }) });
    await expect(row).toHaveCount(1);
    const marked: string[] = [];
    for (const [index, area] of areas.entries()) {
      if ((await row.locator('td').nth(index).innerText()).trim() === 'yes') marked.push(area);
    }
    expect(marked).toEqual(['AI and LLMs', 'Sensing and tracking', 'Web and dashboards']);
  });

  test('is second on /builds, after CS-UDT', async ({ page }) => {
    await page.goto('/builds/');
    const links = page.locator('main a[href^="/builds/"]');
    const hrefs = await links.evaluateAll((all) =>
      all.map((link) => link.getAttribute('href')).filter((href) => href !== '/builds/'),
    );
    const firstSeen = [...new Set(hrefs)];
    expect(firstSeen.slice(0, 2)).toEqual(['/builds/cs-udt/', '/builds/locivision/']);
  });

  test('opens Recent on the home page, with its page and the demo, loading nothing from it (D93, D101)', async ({
    page,
  }) => {
    const requested: string[] = [];
    page.on('request', (request) => requested.push(new URL(request.url()).href));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const first = page.locator('.news__item').first();
    await expect(first.locator('time')).toHaveAttribute('datetime', '2026-11-30');
    await expect(first.locator('.news__text')).toHaveText(
      'Put LociVision online, a home memory for where things are: browse a made-up household with sample photos and readings Claude made in advance, or send a photo for Claude to read. LociVision · Try the demo',
    );
    await expect(first.getByRole('link', { name: 'LociVision' })).toHaveAttribute(
      'href',
      '/builds/locivision/',
    );
    await expect(first.getByRole('link', { name: 'Try the demo' })).toHaveAttribute('href', LIVE);
    await expect(first).not.toContainText('\u2014');
    // The home page links the demo but loads nothing from it, and never names the old address.
    expect(requested.filter((url) => url.includes('/demos/locivision'))).toEqual([]);
    expect(requested.filter((url) => url.startsWith(LIVE))).toEqual([]);
    expect(await page.content()).not.toContain('/demos/locivision');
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
      await page.waitForURL(`${LIVE}/`);
      await expect(page.getByText('Stand-in for the demo')).toBeVisible();
      // The script and the refresh may both start; either way the visitor lands on the demo.
      expect([...new Set(reached)]).toEqual([`${LIVE}/`]);
      expect(errors).toEqual([]);
      await context.close();
    });
  }
});
