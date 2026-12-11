// The CS-UDT demo on this site (facts.md §5.3): the explainer /demos/csudt/ and its two pages,
// the planner dashboard and the citizen client. Since Dec 11, 2026 they load their libraries from
// this site, share the visitor's reports in one browser (localStorage, no server), and label the
// keyword rules as keyword rules. Map tiles are answered here with a blank picture, so the map
// starts without reaching OpenStreetMap; every other outside request is refused and recorded.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import sharp from 'sharp';

const DASHBOARD = '/demos/csudt/csudt_dashboard.html';
const CLIENT = '/demos/csudt/csudt_mobile.html';
const TILE_HOST = 'tile.openstreetmap.org';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

let blankTile: Buffer;
test.beforeAll(async () => {
  blankTile = await sharp({
    create: { width: 256, height: 256, channels: 3, background: '#dde3ea' },
  })
    .png()
    .toBuffer();
});

/** Answers map tiles with a blank picture, refuses every other outside host, and lists them. */
async function offline(context: BrowserContext): Promise<string[]> {
  const hosts: string[] = [];
  await context.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    const host = new URL(route.request().url()).host;
    hosts.push(host);
    if (host === TILE_HOST)
      return route.fulfill({ status: 200, contentType: 'image/png', body: blankTile });
    return route.abort();
  });
  return hosts;
}

/** Console errors and uncaught exceptions of a page. */
function errorsOf(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Opens the dashboard and waits for its map (MapLibre, from this site) to finish loading. */
async function openDashboard(page: Page) {
  await page.goto(DASHBOARD);
  await expect(page.locator('.maplibregl-canvas')).toBeVisible();
  await expect
    .poll(() => page.evaluate('typeof mapReady !== "undefined" && mapReady === true'))
    .toBe(true);
  await expect(page.locator('#mapMsg')).toBeHidden();
}

async function setHour(page: Page, hour: number) {
  await page.locator('#timeSlider').fill(String(hour));
}

/** Files a report in the client's Report tab. */
async function fileReport(client: Page, hood: string, note: string) {
  await client.locator('nav button[data-v="report"]').click();
  await client.getByRole('button', { name: 'Flooded road', exact: true }).click();
  await client.locator('#hoodSel').selectOption(hood);
  await client.locator('#note').fill(note);
  await client.locator('#submitBtn').click();
}

test.describe('the CS-UDT planner dashboard', () => {
  test('computes the replay numbers facts.md §5.3 quotes, with no console errors', async ({
    page,
    context,
  }) => {
    const hosts = await offline(context);
    const errors = errorsOf(page);
    await openDashboard(page);
    // The first three-channel confirmation at hour 10.75, shown as t+10.8h.
    await setHour(page, 10.5);
    await expect(page.locator('#stConfirmed')).toHaveText('0');
    await setHour(page, 10.75);
    await expect(page.locator('#timeLabel')).toHaveText('Sep 11, 4:45 AM EDT · t+10.8h');
    await expect(page.locator('#stConfirmed')).toHaveText('1');
    // By hour 19: four confirmed cells and three open quests.
    await setHour(page, 19);
    await expect(page.locator('#timeLabel')).toHaveText('Sep 11, 1:00 PM EDT · t+19.0h');
    await expect(page.locator('#stConfirmed')).toHaveText('4');
    await expect(page.locator('#stQuests')).toHaveText('3');
    // The station and asset marks are pictures the page draws, so the style needs no fonts.
    expect(await page.evaluate('map.hasImage("mk-S") && map.hasImage("mk-A")')).toBe(true);
    expect(errors).toEqual([]);
    expect([...new Set(hosts)]).toEqual([TILE_HOST]);
  });

  test('says one state per report: the ticker and the report agree (csudt-13)', async ({
    page,
    context,
  }) => {
    await offline(context);
    await openDashboard(page);
    // Riverside's cell is confirmed from an anchor at 12.27 h; the 16.0 h report lies within
    // 4 hours of it, so it is part of that triangle too.
    await setHour(page, 16.5);
    await expect(page.locator('#ticker')).toContainText('CONFIRMED Flooded road · Riverside');
    const report = page.locator('#lists button', { hasText: 'Flooded road, Riverside' });
    await report.click();
    await expect(page.locator('#details')).toContainText('CONFIRMED · 3 of 3 channels');
    await expect(page.locator('#details')).toContainText(
      'Keyword rule: flood · matched “underwater”',
    );
    await expect(page.locator('#details')).not.toContainText('LLM');
  });

  test('plays and pauses with Space when no control has focus', async ({ page, context }) => {
    await offline(context);
    await openDashboard(page);
    await page.locator('#h-intro').click();
    await page.keyboard.press(' ');
    await expect(page.locator('#playBtn')).toHaveText('⏸ Pause');
    await expect
      .poll(async () => Number(await page.locator('#timeSlider').inputValue()))
      .toBeGreaterThan(0);
    await page.keyboard.press(' ');
    await expect(page.locator('#playBtn')).toHaveText('▶ Play');
    expect(Number(await page.locator('#timeSlider').inputValue())).toBeGreaterThan(0);
  });

  test('says so in the map area when the map cannot start, and the replay still runs', async ({
    page,
    context,
  }) => {
    await offline(context);
    await page.route('**/vendor/maplibre-gl-3.6.2/maplibre-gl.js', (route) => route.abort());
    await page.goto(DASHBOARD);
    await expect(page.locator('#mapMsg')).toBeVisible();
    await expect(page.locator('#mapMsg')).toContainText('The map could not start');
    await setHour(page, 19);
    await expect(page.locator('#stConfirmed')).toHaveText('4');
  });

  test('passes axe, with the map running and an item open', async ({ page, context }) => {
    await offline(context);
    await openDashboard(page);
    await setHour(page, 19);
    await page.locator('#lists button').first().click();
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`),
    ).toEqual([]);
  });
});

test.describe('the CS-UDT client and dashboard in one browser', () => {
  test('a report filed in the client completes a confirmation on the dashboard, and +25 reaches the client', async ({
    page,
    context,
  }) => {
    const hosts = await offline(context);
    await openDashboard(page);
    await setHour(page, 17.5);
    await expect(page.locator('#stConfirmed')).toHaveText('2');
    await expect(page.locator('#stQuests')).toHaveText('4');

    const client = await context.newPage();
    await client.goto(CLIENT);
    await expect(client.locator('#hpts')).toHaveText('120');
    await fileReport(client, 'Southbank', 'Water over the curb at the garage');
    await expect(client.locator('#feedList article').first()).toContainText(
      'Keyword rule: flood · matched “water”',
    );

    // The dashboard heard the client save: the Southbank cell is confirmed with the report.
    await expect(page.locator('#stConfirmed')).toHaveText('3');
    await expect(page.locator('#stQuests')).toHaveText('3');
    await expect(page.locator('#yourList')).toContainText('Your report: Flooded road, Southbank');
    await expect(page.locator('#yourList')).toContainText('confirmed, 3 of 3');
    await expect(page.locator('#ticker')).toContainText(
      'CONFIRMED Flooded road · Southbank · 3 channels · your report',
    );
    await expect(page.locator('#lists')).toContainText('YOU · Flooded road, Southbank');
    expect(await page.evaluate('map.hasImage("mk-you3")')).toBe(true);

    // The dashboard wrote it back; the client shows the retroactive +25 its hint promises.
    await expect(client.locator('#hpts')).toHaveText('195');
    await expect(client.locator('#feedList article').first()).toContainText(
      'Confirmed on the dashboard · 3 of 3',
    );
    await expect(client.locator('#feedList article').first()).toContainText('+50 +25');
    await expect(client.locator('#toast')).toContainText('+25');

    // Without the report, hour 19 is as facts.md gives it; with it, the Southbank cell was
    // already confirmed there, so the counts are the same.
    await setHour(page, 19);
    await expect(page.locator('#stConfirmed')).toHaveText('4');
    expect([...new Set(hosts)]).toEqual([TILE_HOST]);
  });

  test('lists a report from outside the replay area and never moves the map to it', async ({
    page,
    context,
  }) => {
    await offline(context);
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 47.6, longitude: -122.3 });
    await openDashboard(page);
    const center = await page.evaluate('map.getCenter().toArray()');
    const client = await context.newPage();
    await client.goto(CLIENT);
    await client.locator('#locBtn').click();
    await expect(client.locator('#locStatus')).toContainText('attached to your next reports');
    await client.locator('nav button[data-v="report"]').click();
    await client.getByRole('button', { name: 'Power outage', exact: true }).click();
    await client.locator('#submitBtn').click();
    await expect(page.locator('#yourList')).toContainText('Outside the replay area');
    expect(await page.evaluate('map.getCenter().toArray()')).toEqual(center);
    // With a neighbourhood picked, a far-away location falls back to it.
    await fileReport(client, 'San Marco', 'Kayaks on the street');
    await expect(page.locator('#yourList')).toContainText('Your report: Flooded road, San Marco');
    expect(await page.evaluate('map.getCenter().toArray()')).toEqual(center);
  });

  test('two tabs of the client keep each other’s newer state', async ({ page, context }) => {
    await offline(context);
    await page.goto(CLIENT);
    const other = await context.newPage();
    await other.goto(CLIENT);
    await fileReport(page, 'Riverside', 'Water in the park');
    // The other tab still shows the old page; its kudos must not drop the new report.
    await other.locator('nav button[data-v="feed"]').click();
    await other.locator('#f-s2 .kudos[data-k]').click();
    await page.reload();
    await page.locator('nav button[data-v="feed"]').click();
    await expect(page.locator('#feedList')).toContainText('Water in the park');
    await expect(page.locator('#f-s2 .kudos[data-k]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#hpts')).toHaveText(String(120 + 50 + 2));
  });

  test('Start over clears what the client stored, after an in-page confirmation', async ({
    page,
    context,
  }) => {
    await offline(context);
    await openDashboard(page);
    const client = await context.newPage();
    await client.goto(CLIENT);
    await fileReport(client, 'Southbank', 'Garage flooding');
    await expect(page.locator('#yourList')).toContainText('Your report');
    await client.locator('#resetBtn').click();
    await expect(client.locator('#resetConfirm')).toBeVisible();
    await expect(client.locator('#resetNo')).toBeFocused();
    await client.locator('#resetYes').click();
    await expect(client.locator('#hpts')).toHaveText('120');
    await expect(client.locator('#resetBtn')).toBeFocused();
    expect(await client.evaluate(() => localStorage.getItem('csudt'))).toBeNull();
    await expect(page.locator('#yourList')).toContainText('None yet');
  });
});

test.describe('the CS-UDT citizen client', () => {
  test('files a report by keyboard alone', async ({ page, context }) => {
    await offline(context);
    await page.goto(CLIENT);
    await page.locator('nav button[data-v="report"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#v-report')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#photoIn')).toBeFocused();
    await page.keyboard.press('Tab');
    const chip = page.getByRole('button', { name: 'Flooded road', exact: true });
    await expect(chip).toBeFocused();
    await page.keyboard.press('Space');
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 6; i += 1) await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#hoodSel')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#hoodSel')).toHaveValue('Southbank');
    await page.keyboard.press('Tab');
    await expect(page.locator('.sev[data-n="1"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('.sev[data-n="4"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#sevLabel')).toHaveText('4/5 · +30 bonus');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#note')).toBeFocused();
    await page.keyboard.type('Water across the road');
    await page.keyboard.press('Tab');
    await expect(page.locator('#submitBtn')).toBeFocused();
    await page.keyboard.press('Enter');
    const item = page.locator('#feedList article').first();
    await expect(item).toBeFocused();
    await expect(item).toContainText('Southbank · your report');
    await expect(page.locator('#hpts')).toHaveText('200');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('csudt') ?? '{}'));
    expect(stored.reports[0]).toMatchObject({ hood: 'Southbank', sev: 4, hour: 17.25 });
  });

  test('opens the relay QR as a dialog: focus moves in, Escape closes, focus returns', async ({
    page,
    context,
  }) => {
    await offline(context);
    await page.goto(CLIENT);
    await fileReport(page, 'Downtown', 'Water at the seawall');
    const opener = page.locator('#feedList article').first().locator('.kudos[data-r]');
    await opener.click();
    const dialog = page.getByRole('dialog', { name: '📡 Offline relay QR' });
    await expect(dialog).toBeVisible();
    await expect(page.locator('#qrClose')).toBeFocused();
    // qrcode.js from this site drew the code; the picture has a text alternative.
    await expect(dialog.locator('#qrbox img')).toHaveAttribute('alt', /QR code/);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('passes axe on each of its four sections, and with the dialog open', async ({
    page,
    context,
  }) => {
    await offline(context);
    await page.goto(CLIENT);
    await fileReport(page, 'Southbank', 'Water over the curb');
    for (const view of ['sense', 'report', 'quests', 'feed']) {
      await page.locator(`nav button[data-v="${view}"]`).click();
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`),
        view,
      ).toEqual([]);
    }
    await page.locator('#feedList .kudos[data-r]').first().click();
    const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

test.describe('the CS-UDT explainer', () => {
  test('says what this is and gives three steps in its first screen', async ({ page, context }) => {
    await offline(context);
    await page.goto('/demos/csudt/');
    const lede = page.locator('main .lede');
    await expect(lede).toContainText('A flood map that marks a problem as confirmed only when');
    const steps = page.locator('main ol.steps > li');
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(0)).toContainText('press Play');
    await expect(steps.nth(1)).toContainText('file a flooded road in Southbank');
    await expect(steps.nth(2)).toContainText('yours completes that confirmation');
    await expect(page.getByRole('link', { name: /Open the planner dashboard/ })).toHaveAttribute(
      'href',
      DASHBOARD,
    );
    await expect(page.getByRole('link', { name: /Open the citizen client/ })).toHaveAttribute(
      'href',
      CLIENT,
    );
    // The first step's button is on the first screen.
    const box = await page.getByRole('link', { name: /Open the planner dashboard/ }).boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    await expect(page.locator('main')).not.toContainText(/unpkg|cdnjs/);
    await expect(page.locator('main')).toContainText('tile.openstreetmap.org');
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`passes axe in the ${colorScheme} theme`, async ({ page, context }) => {
      await offline(context);
      await page.emulateMedia({ colorScheme });
      await page.goto('/demos/csudt/');
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    });
  }

  test('the build page has the same Try it block as the other builds', async ({
    page,
    context,
  }) => {
    await offline(context);
    await page.goto('/builds/cs-udt/');
    const tryIt = page.locator('.build-demo').first();
    await expect(tryIt.getByRole('link', { name: 'Try it' })).toHaveAttribute(
      'href',
      '/demos/csudt/',
    );
    await expect(tryIt).toContainText('All community content is synthetic');
  });
});
