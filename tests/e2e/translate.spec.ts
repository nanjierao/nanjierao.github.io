// Translate (D95): the header's menu loads nothing from Google until a visitor picks a language.
// Then Google's page widget translates the page in place, the next pages of the visit too, and
// "Original English" ends it. Without scripts, or when the widget cannot load, each language is a
// link to the page on Google Translate's own site. These tests never reach Google: the widget is
// a stand-in served by the test, which does what Google's did on Dec 1, 2026 (it reads the
// googtrans cookie, marks <html> translated-ltr, sets its lang, adds its own bar at the top of
// the body and pushes the body down 40 px).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { LANGUAGES, proxyUrl, WIDGET_SCRIPT } from '../../src/data/translate.ts';

const SITE = 'https://nanjierao.github.io';
const GOOGLE = /(?:^|\.)(?:google\.com|googleapis\.com|gstatic\.com|translate\.goog)$/;

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

/** The stand-in widget, served where Google's loader would be. Returns the loads it served. */
async function fakeWidget(page: Page): Promise<string[]> {
  const loads: string[] = [];
  await page.route(`${WIDGET_SCRIPT}?*`, async (route) => {
    loads.push(route.request().url());
    await route.fulfill({
      contentType: 'text/javascript',
      body: `(() => {
        const callback = new URL(document.currentScript.src).searchParams.get('cb');
        window.google = { translate: { TranslateElement: function (options, id) {
          window.__widgetOptions = options;
          const combo = document.createElement('select');
          combo.className = 'goog-te-combo';
          document.getElementById(id).append(combo);
          const bar = document.createElement('div');
          bar.className = 'skiptranslate';
          bar.innerHTML = '<iframe class="skiptranslate" title="bar" style="width:100%;height:39px"></iframe>';
          document.body.prepend(bar);
          document.body.style.cssText = 'position: relative; min-height: 100%; top: 40px;';
          const to = /googtrans=\\/en\\/([^;]+)/.exec(document.cookie)?.[1];
          if (to) setTimeout(() => {
            document.documentElement.classList.add('translated-ltr');
            document.documentElement.lang = to;
          }, 50);
        } } };
        window[callback]();
      })();`,
    });
  });
  return loads;
}

const menu = (page: Page) => page.locator('[data-translate]');
const toggle = (page: Page) => menu(page).locator('summary');

/** D111: the Translate menu is in the header's Settings; this opens Settings if it is closed. */
async function openSettings(page: Page): Promise<void> {
  const settings = page.locator('[data-settings]');
  if (!(await settings.evaluate((el) => (el as HTMLDetailsElement).open)))
    await settings.locator('> summary').click();
}

test.describe('the Translate menu (D95)', () => {
  test('loads nothing from Google on any page until a language is picked', async ({ page }) => {
    const external = await isolate(page);
    for (const path of ['/', '/about/', '/publications/', '/blog/', '/privacy/', '/builds/']) {
      await page.goto(path);
      await openSettings(page);
      await expect(toggle(page), path).toBeVisible();
      await toggle(page).click();
      await expect(menu(page).getByRole('link', { name: 'Español' }), path).toBeVisible();
      await page.keyboard.press('Escape');
    }
    expect(external.filter((host) => GOOGLE.test(host))).toEqual([]);
    expect(await page.locator('script[src*="translate"]').count()).toBe(0);
    expect(await page.context().cookies()).toEqual([]);
  });

  test('lists the languages, each in its own language and a link to the page on Google Translate’s site', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/publications/');
    await openSettings(page);
    await expect(toggle(page)).toHaveAccessibleName('Translate');
    await expect(menu(page)).toHaveAttribute('translate', 'no');
    await toggle(page).click();
    const links = menu(page).locator('a[data-translate-to]');
    await expect(links).toHaveText(LANGUAGES.map(({ label }) => label));
    for (const [i, { code, lang }] of LANGUAGES.entries()) {
      await expect(links.nth(i)).toHaveAttribute('href', proxyUrl(code, `${SITE}/publications/`));
      await expect(links.nth(i)).toHaveAttribute('lang', lang);
    }
    // With scripts, the note says the page is translated here, by Google, and what is sent.
    await expect(menu(page).locator('.translate__note:visible')).toHaveText(
      'Google Translate translates the page here. Picking a language loads it from Google and sends the page’s text to Google; nothing is sent before you pick. Machine translation can be wrong, and the English is the original.',
    );
    await expect(menu(page).getByRole('link', { name: 'What Google sees' })).toHaveAttribute(
      'href',
      '/privacy/#translation',
    );
    await expect(menu(page).getByRole('button', { name: 'Original English' })).toBeHidden();
    await expect(menu(page)).not.toContainText('—');
  });

  test('closes on Escape, back to its button, and on a click elsewhere', async ({ page }) => {
    await isolate(page);
    await page.goto('/about/');
    await openSettings(page);
    await toggle(page).focus();
    await page.keyboard.press('Enter');
    await expect(menu(page)).toHaveAttribute('open', '');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(menu(page)).not.toHaveAttribute('open');
    await expect(toggle(page)).toBeFocused();
    await toggle(page).click();
    // Somewhere the open panel does not cover, on a phone too.
    await page.locator('.site-footer .legend').click();
    await expect(menu(page)).not.toHaveAttribute('open');
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`has no axe violations, open (${scheme})`, async ({ page }) => {
      await isolate(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/about/');
      await openSettings(page);
      await toggle(page).click();
      await expect(menu(page).locator('.translate__panel')).toBeVisible();
      const results = await new AxeBuilder({ page })
        .include('[data-translate]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
    });
  }

  test('marks the name, the authors and the venues for Google to leave as they are', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/');
    await expect(page.locator('.site-header__name')).toHaveAttribute('translate', 'no');
    await expect(page.locator('#intro-name')).toHaveAttribute('translate', 'no');
    await expect(page.locator('.name-zh').first()).toHaveAttribute('translate', 'no');
    await page.goto('/publications/');
    const first = page.locator('.pub').first();
    await expect(first.locator('.pub__authors')).toHaveAttribute('translate', 'no');
    await expect(first.locator('.pub__venue')).toHaveAttribute('translate', 'no');
    await page.goto('/cv/');
    await expect(page.locator('.cv-header .lede')).toHaveAttribute('translate', 'no');
  });

  test('picking a language translates the page here, then the next page, until “Original English”', async ({
    page,
  }) => {
    const external = await isolate(page);
    const loads = await fakeWidget(page);
    await page.goto('/about/');
    await openSettings(page);
    await toggle(page).click();
    await menu(page).getByRole('link', { name: '中文（简体）' }).click();

    const status = menu(page).locator('[data-translate-status]');
    await expect(status).toHaveText('Translated by Google into 中文（简体）.');
    await expect(status.locator('span')).toHaveAttribute('lang', 'zh-Hans');
    await expect(menu(page)).toHaveAttribute('data-state', 'on');
    await expect(menu(page).getByRole('link', { name: '中文（简体）' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(loads).toHaveLength(1);
    expect(new URL(loads[0]!).searchParams.get('cb')).toBe('__siteTranslateReady');
    expect(
      await page.evaluate(() => (window as { __widgetOptions?: unknown }).__widgetOptions),
    ).toEqual({
      pageLanguage: 'en',
      includedLanguages: LANGUAGES.map(({ code }) => code).join(','),
      autoDisplay: false,
    });
    expect(await page.evaluate(() => sessionStorage.getItem('translate'))).toBe('zh-CN');
    expect(await page.evaluate(() => document.cookie)).toBe('googtrans=/en/zh-CN');

    // The words Google must leave alone are marked before the widget loads.
    const kept = page.locator('main span.notranslate[translate="no"]');
    // The name with its credential (D117) is kept whole.
    await expect(kept.filter({ hasText: /^Nanjie \(Jimmy\) Rao, Ph\.D\.$/ }).first()).toBeVisible();
    await expect(kept.filter({ hasText: /^Nanjie Rao\.$/ }).first()).toBeVisible();
    // Google's own bar is hidden, and the page is not pushed down for it.
    await expect(page.locator('body > .skiptranslate')).toBeHidden();
    expect(await page.evaluate(() => getComputedStyle(document.body).top)).toBe('0px');
    // The translated tabs take a row of their own, under the name and the buttons, where the
    // tabs show (on a phone they are in the Menu, D111).
    if (await page.locator('.site-nav').isVisible()) {
      const nameBox = (await page.locator('.site-header__name').boundingBox())!;
      const tabsBox = (await page.locator('.site-nav').boundingBox())!;
      expect(tabsBox.y).toBeGreaterThanOrEqual(nameBox.y + nameBox.height - 1);
    }

    // The next page is translated too, with no new pick.
    await page.goto('/publications/');
    await expect(menu(page)).toHaveAttribute('data-state', 'on');
    expect(loads).toHaveLength(2);

    // "Original English" ends it: the page reloads with nothing from Google.
    await openSettings(page);
    await toggle(page).click();
    await Promise.all([
      page.waitForEvent('load'),
      menu(page).getByRole('button', { name: 'Original English' }).click(),
    ]);
    await expect(menu(page)).not.toHaveAttribute('data-state');
    expect(await page.evaluate(() => sessionStorage.getItem('translate'))).toBeNull();
    expect(await page.evaluate(() => document.cookie)).toBe('');
    await expect(page.locator('html')).not.toHaveClass(/translated/);
    await page.goto('/about/');
    await expect(menu(page)).not.toHaveAttribute('data-state');
    expect(loads).toHaveLength(2);
    expect(external.filter((host) => GOOGLE.test(host))).toEqual([]);
  });

  test('when the widget cannot load, says so and offers the page on Google Translate’s site', async ({
    page,
  }) => {
    await isolate(page);
    await page.route(`${WIDGET_SCRIPT}?*`, (route) => route.abort());
    await page.goto('/about/');
    await openSettings(page);
    await toggle(page).click();
    await menu(page).getByRole('link', { name: 'Español' }).click();
    const status = menu(page).locator('[data-translate-status]');
    await expect(status).toHaveText(
      'Google Translate did not load here. Open this page on Google Translate’s site.',
    );
    await expect(status.getByRole('link')).toHaveAttribute(
      'href',
      proxyUrl('es', `${SITE}/about/`),
    );
    await expect(menu(page)).toHaveAttribute('open', '');
    await expect(menu(page)).toHaveAttribute('data-state', 'failed');
    expect(await page.evaluate(() => sessionStorage.getItem('translate'))).toBeNull();
    expect(await page.evaluate(() => document.cookie)).toBe('');
  });
});

test.describe('the Translate menu without JavaScript (D95)', () => {
  test.use({ javaScriptEnabled: false });

  test('opens as a list of links to the page on Google Translate’s site', async ({ page }) => {
    await isolate(page);
    await page.goto('/about/');
    await openSettings(page);
    await toggle(page).click();
    await expect(menu(page).locator('.translate__note:visible')).toHaveText(
      'Each language opens this page on Google Translate’s site, translated.',
    );
    await expect(menu(page).getByRole('link', { name: '日本語' })).toHaveAttribute(
      'href',
      proxyUrl('ja', `${SITE}/about/`),
    );
  });
});
