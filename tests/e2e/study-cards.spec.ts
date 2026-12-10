// "Study at a glance" cards (D112, wave 3 brief 06): one card at the top of each empirical
// study's section, with its rows, its small multiples, its "Figure data" table and its links.
// tests/unit/study-cards.test.ts checks every number and sentence against facts.md; this file
// checks what a visitor gets on the built pages.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { CARD_PAGES, SCALE_CAVEAT, figureData } from '../../src/data/study-cards.ts';

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<void> {
  await page.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.abort());
}

/** The browser's default text size, as a visitor sets it (16 px is 100%). */
async function defaultFontSize(page: Page, size: number): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setFontSizes', {
    fontSizes: { standard: size, fixed: Math.round(size * 0.8125) },
  });
}

/** Opens every card's table, as a visitor who wants the numbers would. */
async function openTables(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const details of document.querySelectorAll<HTMLDetailsElement>(
      'details[data-glance-data]',
    ))
      details.open = true;
  });
}

const ROWS = ['Question', 'Design', 'Measured', 'Found', 'Caveat', 'Links'];

test.describe('study at a glance (D112)', () => {
  for (const [path, cards] of Object.entries(CARD_PAGES)) {
    test(`${path}: each study opens with its card, rows in order`, async ({ page }) => {
      await isolate(page);
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.locator('[data-glance]')).toHaveCount(cards.length);
      expect(
        await page.locator('[data-glance]').evaluateAll((els) => els.map((el) => el.id)),
      ).toEqual(cards.map((card) => `glance-${card.id}`));
      for (const card of cards) {
        const section = page.locator(`#glance-${card.id}`);
        await expect(section).toBeVisible();
        // The card is the first thing under its study's heading, so the heading's anchor (the
        // research map's links) still lands on the study.
        expect(await section.evaluate((el) => el.previousElementSibling?.tagName), card.id).toBe(
          'H2',
        );
        await expect(section.getByRole('heading', { level: 3 })).toHaveText(card.title);
        await expect(section).toHaveAccessibleName(card.title);
        await expect(section.locator('.glance__where')).toHaveText(card.where);
        await expect(section.locator('.glance__rows > dt')).toHaveText(ROWS);
        const values = section.locator('.glance__rows > dd');
        await expect(values.nth(0)).toHaveText(card.question);
        await expect(values.nth(1)).toHaveText(card.design);
        await expect(values.nth(2)).toHaveText(card.measured);
        await expect(section.locator('.glance__caveat')).toHaveText([...card.caveats]);
        const panels = card.found.panels;
        await expect(section.locator('.glance__panel')).toHaveCount(panels.length);
        if (panels.length > 0) expect(card.caveats[0]).toBe(SCALE_CAVEAT);
        // Each bar prints its own value; the drawn marks are hidden from assistive technology,
        // which reads the labels and values instead.
        for (const [index, panel] of panels.entries()) {
          const shown = section.locator('.glance__panel').nth(index);
          await expect(shown.locator('.glance__ptitle')).toHaveText(panel.title);
          if (panel.kind === 'bars')
            await expect(shown.locator('.glance__value')).toHaveText(
              panel.bars.map((bar) => bar.display),
            );
          else
            await expect(shown.locator('.glance__part strong')).toHaveText(
              panel.row.segments.map((part) => part.display ?? ''),
            );
        }
        for (const mark of await section
          .locator('.glance__track, .glance__split, .glance__swatch')
          .all())
          await expect(mark).toHaveAttribute('aria-hidden', 'true');
        if (card.found.text)
          await expect(section.locator('.glance__said li')).toHaveText([...card.found.text]);
        // No word runs into a link or a bold value (Astro's whitespace rules, as site.spec.ts).
        const html = await section.evaluate((el) =>
          el.outerHTML.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ''),
        );
        expect(html).not.toMatch(/[A-Za-z0-9.,;:)](?=<(a|strong|em|cite|time)\b)/);
        expect(html).not.toMatch(/<\/(a|strong|em|cite|time)>(?=[A-Za-z0-9(])/);
      }
    });

    test(`${path}: the "Figure data" table holds every number the card draws`, async ({ page }) => {
      await isolate(page);
      await page.goto(path);
      for (const card of cards) {
        const details = page.locator(`#glance-${card.id}-data`);
        if (card.found.panels.length === 0) {
          await expect(details).toHaveCount(0);
          continue;
        }
        // Closed until asked for.
        await expect(details).not.toHaveAttribute('open', /.*/);
        await expect(details.locator('summary')).toHaveText('Figure data');
        const data = figureData(card);
        const table = details.locator('table');
        await expect(table.locator('thead th')).toHaveText([...data.head]);
        const groups = await table
          .locator('tbody')
          .evaluateAll((bodies) =>
            bodies.map((body) =>
              [...body.querySelectorAll('tr')].map((row) =>
                [...row.querySelectorAll('th, td')].map((cell) =>
                  (cell.textContent ?? '').replace(/\s+/g, ' ').trim(),
                ),
              ),
            ),
          );
        expect(groups, card.id).toEqual(
          data.groups.map((group) => [
            [group.title],
            ...group.rows.map((row) => [...row]),
            ...(group.note ? [[`Note: ${group.note}`]] : []),
          ]),
        );
        // A panel's title heads its rows, each bar heads its own row.
        await expect(table.locator('tbody th[scope="rowgroup"]')).toHaveCount(data.groups.length);
        await expect(table.locator('tbody th[scope="row"]')).toHaveCount(
          data.groups.reduce((sum, group) => sum + group.rows.length, 0),
        );
        // Opened, the table sits in a named frame that scrolls sideways and takes focus.
        await details.locator('summary').click();
        const frame = details.getByRole('region');
        await expect(frame).toHaveAccessibleName(`Figure data: ${card.title}`);
        await expect(frame).toHaveAttribute('tabindex', '0');
      }
    });

    test(`${path}: every link goes somewhere; a missing one says "none yet"`, async ({ page }) => {
      await isolate(page);
      await page.goto(path);
      for (const card of cards) {
        const links = page.locator(`#glance-${card.id} .glance__links`).first();
        await expect(links.locator(':scope > li')).toHaveText([
          card.paper ? 'Paper' : 'Paper none yet',
          card.found.panels.length > 0 ? 'Figure data' : 'Figure data none yet',
          card.related ? `Related project: ${card.related.label}` : 'Related project none yet',
        ]);
        // A missing link is plain text, never a link that leads nowhere.
        await expect(links.locator('.glance__link--off a')).toHaveCount(0);
        for (const off of await links.locator('.glance__link--off').all())
          await expect(off.locator('.glance__none')).toHaveText('none yet');
        const paper = links.getByRole('link', { name: 'Paper' });
        if (card.paper) await expect(paper).toHaveAttribute('href', /^https:\/\/doi\.org\/10\./);
        else await expect(paper).toHaveCount(0);
        if (card.found.panels.length > 0)
          await expect(links.getByRole('link', { name: 'Figure data' })).toHaveAttribute(
            'href',
            `#glance-${card.id}-data`,
          );
        if (card.related) {
          const related = links.getByRole('link', { name: /^Related project/ });
          await expect(related).toHaveAttribute('href', card.related.href);
          expect((await page.request.get(card.related.href)).status(), card.related.href).toBe(200);
        }
        // Every in-page link lands on something on this page.
        const anchors = await page
          .locator(`#glance-${card.id} a[href^="#"]`)
          .evaluateAll((els) => els.map((el) => el.getAttribute('href')!));
        for (const href of anchors)
          await expect(page.locator(href), `${card.id} ${href}`).toHaveCount(1);
        if (card.figures) {
          const pills = page.locator(`#glance-${card.id} .glance__figures a`);
          await expect(pills).toHaveCount(card.figures.length);
          for (const [index, figure] of card.figures.entries()) {
            await expect(pills.nth(index)).toHaveAttribute('href', figure.href);
            await expect(pills.nth(index)).toHaveAccessibleName(figure.label);
          }
        }
      }
    });
  }

  test('"Figure data" opens the card’s table, also when the page opens at its address', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto('/research/interest-identification/');
    const details = page.locator('#glance-study-2-data');
    await page
      .locator('#glance-study-2')
      .getByRole('link', { name: 'Figure data', exact: true })
      .click();
    await expect(details).toHaveAttribute('open', '');
    await expect(details.locator('table')).toBeVisible();
    await expect(page).toHaveURL(/#glance-study-2-data$/);
    await page.goto('/builds/pair-audit/#glance-pair-audit-data');
    await expect(page.locator('#glance-pair-audit-data')).toHaveAttribute('open', '');
    await expect(page.locator('#glance-pair-audit-data table')).toBeInViewport({ ratio: 0.01 });
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('"Figure data" still lands on the table, which opens from its summary', async ({
      page,
    }) => {
      await isolate(page);
      await page.goto('/research/embodied-learning/');
      const details = page.locator('#glance-hands-data');
      await page
        .locator('#glance-hands')
        .getByRole('link', { name: 'Figure data', exact: true })
        .click();
      await expect(page).toHaveURL(/#glance-hands-data$/);
      await expect(details.locator('summary')).toBeInViewport();
      await details.locator('summary').click();
      await expect(details).toHaveAttribute('open', '');
      await expect(details.locator('table')).toBeVisible();
    });
  });

  for (const [path, cards] of Object.entries(CARD_PAGES)) {
    for (const colorScheme of ['light', 'dark'] as const) {
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        test(`${path}: no axe violations with the tables open (${colorScheme}, motion ${reducedMotion})`, async ({
          page,
        }, testInfo) => {
          await isolate(page);
          const width = testInfo.project.name === 'phone' ? 390 : 1280;
          await page.setViewportSize({ width, height: 900 });
          await page.emulateMedia({ colorScheme, reducedMotion });
          await page.goto(path);
          await openTables(page);
          await page.waitForFunction(() =>
            document.getAnimations().every((a) => a.playState !== 'running'),
          );
          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
            .analyze();
          expect(
            results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`),
            `${width} px`,
          ).toEqual([]);
          // The cards themselves were in the check.
          await expect(page.locator('[data-glance]')).toHaveCount(cards.length);
        });
      }
    }
  }

  // The cards' own share of "no sideways scroll": every part of a card stays in the window, and
  // nothing in a card is wider than the card. (Other figures on these pages are not this test's.)
  test('at 320 px with 200% text the cards wrap and stay inside the window', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'sets its own window size and text size');
    await isolate(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await defaultFontSize(page, 32);
    for (const path of Object.keys(CARD_PAGES)) {
      await page.goto(path);
      await openTables(page);
      const fits = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const cards = [...document.querySelectorAll<HTMLElement>('[data-glance]')];
        // A table may scroll sideways inside its own frame; everything else stays in the window.
        const outside = cards
          .flatMap((card) => [card, ...card.querySelectorAll('*')])
          .filter((el) => !el.closest('.glance__scroll') || el.matches('.glance__scroll'))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.left < -0.5 || r.right > width + 0.5);
          })
          .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
        return {
          wider: cards.filter((card) => card.scrollWidth > card.clientWidth).map((card) => card.id),
          outside: outside.slice(0, 5),
        };
      });
      expect(fits, path).toEqual({ wider: [], outside: [] });
      // Each printed value sits inside its panel, after its bar.
      const clipped = await page.locator('.glance__bar').evaluateAll((bars) =>
        bars
          .filter((bar) => {
            const value = bar.querySelector('.glance__value')!.getBoundingClientRect();
            const fill = bar.querySelector('.glance__fill')!.getBoundingClientRect();
            const panel = bar.closest('.glance__panel')!.getBoundingClientRect();
            return value.left < fill.right - 0.5 || value.right > panel.right + 0.5;
          })
          .map((bar) => (bar.textContent ?? '').replace(/\s+/g, ' ').trim()),
      );
      expect(clipped, path).toEqual([]);
    }
  });
});
