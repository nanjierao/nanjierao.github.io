// The publications page (D112, redesign brief 07): the 2019 → 2026 timeline with its filled and
// hollow circles, the four filters and their address, each entry's actions (DOI · Video · Project
// · Copy citation) and BibTeX, and the working papers apart. tests/unit/publications-page.test.ts
// holds every entry's fields, the BibTeX records and the working paper's status to facts.md;
// here the built page is checked in a browser, with and without scripts.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PATH = '/publications/';

/** Keep every test offline: only the local preview server answers. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

/** The ids of the entries that show, in the order of the page. */
const shownIds = (page: Page) =>
  page
    .locator('[data-pub]')
    .evaluateAll((els) => els.filter((el) => !(el as HTMLElement).hidden).map((el) => el.id));

const facet = (page: Page, name: string) =>
  page.locator('[data-pubs-filter]').getByRole('group', { name, exact: true });

const count = (page: Page) => page.locator('[data-pubs-count]');

/** An entry's actions as they show, the dots included: the words screen readers alone hear, the
 *  empty status line and whatever is not displayed are left out. */
const actionsText = (page: Page, id: string) =>
  page.locator(`li[id="${id}"] .pub__actions`).evaluate((row) =>
    [...row.querySelectorAll('.pub__act')]
      .filter((act) => act.getClientRects().length > 0)
      .map((act) => {
        let text = '';
        const walker = document.createTreeWalker(act, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const parent = node.parentElement!;
          if (parent.closest('.visually-hidden') || parent.getClientRects().length === 0) continue;
          text += node.textContent ?? '';
        }
        return text.replace(/\s+/g, ' ').trim();
      })
      .join(' '),
  );

const ALL_IDS = [
  'icids-2026-hands-as-narrators',
  'icalt-2026-interest-extraction',
  'interact-2023-everyday-inspired-movies',
  'icalt-2023-context-for-contextualizing',
  'icalt-2021-visual-efficiency',
  'hcii-2021-puppet-system',
  'hcomp-2020-explanation-types',
  'chi-2020-self-avatars',
  'icids-2019-emotional-priming',
  'dtrue-2026-csudt-framework',
  'hcii-2022-information-retrieval',
  'ieeevr-2020-ar-smart-glasses',
];
const CO_AUTHORED = [
  'interact-2023-everyday-inspired-movies',
  'hcomp-2020-explanation-types',
  'chi-2020-self-avatars',
];

const ICIDS_2026_CITATION =
  'Rao, N., Lanzino, A., Chenore, R., Adhikari, I., Brown, S. A., Quek, F., & Chu, S. L. (2026). ' +
  'Hands as Narrators: Characterizing Idea Reuptake from Hand Enactment in Story Writing. ' +
  'International Conference on Interactive Digital Storytelling (ICIDS 2026), Springer LNCS vol. 17343, pp. 144–163. ' +
  'https://doi.org/10.1007/978-3-032-46125-4_11';

test.describe('the timeline (D112)', () => {
  test('marks first-author papers with a filled circle and co-authored ones with a hollow one, and says so in words', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(PATH);
    const chips = page.locator('.pubtl a.pubtl__chip');
    await expect(chips).toHaveCount(12);
    await expect(page.locator('.pubtl a.pubtl__chip .pubtl__dot--first')).toHaveCount(9);
    await expect(
      page.locator('.pubtl a.pubtl__chip .pubtl__dot:not(.pubtl__dot--first)'),
    ).toHaveCount(3);
    // Each chip links to its entry, and its name says which circle it has.
    for (const id of ALL_IDS) {
      const chip = page.locator(`[data-pub-chip="${id}"] a`);
      await expect(chip).toHaveAttribute('href', `#${id}`);
      const role = CO_AUTHORED.includes(id) ? 'co-author' : 'first author';
      await expect(chip).toHaveAccessibleName(new RegExp(`\\(${role}\\)$`));
      await expect(chip.locator('.pubtl__dot--first')).toHaveCount(role === 'co-author' ? 0 : 1);
    }
    // Filled is the circle's own color inside; hollow is the page showing through.
    const fills = await page.locator('.pubtl a.pubtl__chip .pubtl__dot').evaluateAll((dots) =>
      dots.map((dot) => {
        const style = getComputedStyle(dot);
        return {
          first: dot.classList.contains('pubtl__dot--first'),
          filled: style.backgroundColor === style.borderTopColor,
          clear: style.backgroundColor === 'rgba(0, 0, 0, 0)',
        };
      }),
    );
    for (const fill of fills)
      expect(fill).toEqual({ ...fill, filled: fill.first, clear: !fill.first });
    // The key: a circle of each kind, with its words.
    await expect(page.locator('.pubtl__key-item')).toHaveText([
      'Filled circle: first author',
      'Hollow circle: co-author',
    ]);
    await expect(
      page.locator('.pubtl__key-item').first().locator('.pubtl__dot--first'),
    ).toHaveCount(1);
    // D83's marks are as they were: the label in 2024 and 2025, and three drawings.
    await expect(page.locator('.pubtl__mark-label')).toHaveText(['Full-time dad', 'Full-time dad']);
    await expect(page.locator('.pubtl svg')).toHaveCount(3);
  });

  test('keeps filled and hollow apart in forced colors', async ({ page }) => {
    await isolate(page);
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto(PATH);
    // Both circles are drawn in the system's link color (their own currentColor); only the
    // filled one has it inside too.
    const dots = await page.evaluate(() => {
      const of = (selector: string) => {
        const style = getComputedStyle(document.querySelector(selector)!);
        return { inside: style.backgroundColor, rim: style.borderTopColor };
      };
      return {
        filled: of('.pubtl a.pubtl__chip .pubtl__dot--first'),
        hollow: of('.pubtl a.pubtl__chip .pubtl__dot:not(.pubtl__dot--first)'),
      };
    });
    expect(dots.filled.inside).toBe(dots.filled.rim);
    expect(dots.hollow.rim).toBe(dots.filled.rim);
    expect(dots.hollow.inside).not.toBe(dots.hollow.rim);
  });
});

test.describe('the filters (D112)', () => {
  test('work by keyboard, show their state without color, follow on the timeline and say how many show', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(PATH);
    await expect(page.locator('html')).toHaveAttribute('data-pubs-ready', '');
    await expect(count(page)).toHaveText('Showing all 12 publications.');
    await expect(count(page)).toHaveAttribute('role', 'status');
    await expect(facet(page, 'Theme').getByRole('button')).toHaveText([
      'All',
      'Interest identification',
      'Grounding',
      'Teacher support',
      'Explanation and recommendation',
      'Embodied and creative learning',
      'Civic digital twins',
    ]);
    await expect(facet(page, 'My role').getByRole('button')).toHaveText([
      'All',
      'First author',
      'Co-author',
    ]);
    await expect(facet(page, 'Type').getByRole('button')).toHaveText([
      'All',
      'Conference papers',
      'Extended abstracts, posters, workshop papers',
    ]);
    await expect(facet(page, 'Year').getByRole('button')).toHaveText([
      'All',
      '2019',
      '2020',
      '2021',
      '2022',
      '2023',
      '2026',
    ]);

    // Tab from Theme's "All" to "Teacher support", and press Enter.
    await facet(page, 'Theme').getByRole('button', { name: 'All' }).focus();
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('Tab');
    const teachers = facet(page, 'Theme').getByRole('button', { name: 'Teacher support' });
    await expect(teachers).toBeFocused();
    expect(await teachers.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(teachers).toHaveAttribute('aria-pressed', 'true');
    await expect(facet(page, 'Theme').getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    // Pressed: a check mark and bold words, besides any color.
    const looks = (name: string) =>
      facet(page, 'Theme')
        .getByRole('button', { name })
        .evaluate((el) => ({
          check: getComputedStyle(el.querySelector('.pubf__check')!, '::before').content,
          weight: Number(getComputedStyle(el).fontWeight),
        }));
    const pressed = await looks('Teacher support');
    expect(pressed.check).toMatch(/✓/);
    expect(pressed.weight).toBeGreaterThanOrEqual(600);
    const unpressed = await looks('Grounding');
    expect(unpressed.check).toBe('none');
    expect(unpressed.weight).toBeLessThan(600);
    await expect(count(page)).toHaveText('Showing 3 of 12 publications.');
    expect(await shownIds(page)).toEqual([
      'icalt-2023-context-for-contextualizing',
      'icalt-2021-visual-efficiency',
      'hcii-2022-information-retrieval',
    ]);

    // Space on a second facet narrows it further.
    const extended = facet(page, 'Type').getByRole('button', {
      name: 'Extended abstracts, posters, workshop papers',
    });
    await extended.focus();
    await page.keyboard.press('Space');
    await expect(extended).toHaveAttribute('aria-pressed', 'true');
    await expect(count(page)).toHaveText('Showing 1 of 12 publications.');
    expect(await shownIds(page)).toEqual(['hcii-2022-information-retrieval']);
    expect(new URL(page.url()).search).toBe('?theme=teacher-support&type=extended-abstract');
    // The group with none left says so; the other one shows its paper.
    await expect(page.locator('[data-pub-none]:visible')).toHaveCount(1);

    // The timeline follows: eleven chips give way to dashed outlines, which keep their places.
    const out = page.locator('[data-pub-chip][data-out]');
    await expect(out).toHaveCount(11);
    await expect(page.locator('[data-pub-chip]:not([data-out])')).toHaveAttribute(
      'data-pub-chip',
      'hcii-2022-information-retrieval',
    );
    for (const chip of await out.all()) {
      await expect(chip.locator('a')).toBeHidden();
      expect(await chip.evaluate((el) => getComputedStyle(el, '::after').borderTopStyle)).toBe(
        'dashed',
      );
    }
    await expect(page.locator('[data-pubs-out]')).toHaveText(
      'A dashed outline keeps the place of a paper the filters leave out.',
    );
    await expect(page.locator('[data-pubs-out]')).toBeVisible();

    // Pressing a chosen value again lets its facet go back to all.
    await extended.press('Enter');
    await expect(facet(page, 'Type').getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(count(page)).toHaveText('Showing 3 of 12 publications.');

    // Clear filters, by keyboard too.
    await page.getByRole('button', { name: 'Clear filters' }).press('Enter');
    await expect(count(page)).toHaveText('Showing all 12 publications.');
    expect(await shownIds(page)).toEqual(ALL_IDS);
    await expect(out).toHaveCount(0);
    await expect(page.locator('[data-pubs-out]')).toBeHidden();
    expect(new URL(page.url()).search).toBe('');
  });

  test('read a shared address on arrival, write each change into it without adding to the history, and go back to all', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(`${PATH}?role=co-author&year=2020`);
    await expect(count(page)).toHaveText('Showing 2 of 12 publications.');
    expect(await shownIds(page)).toEqual(['hcomp-2020-explanation-types', 'chi-2020-self-avatars']);
    await expect(facet(page, 'My role').getByRole('button', { name: 'Co-author' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(facet(page, 'Year').getByRole('button', { name: '2020' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const before = await page.evaluate(() => history.length);

    await facet(page, 'Year').getByRole('button', { name: 'All' }).click();
    await expect(count(page)).toHaveText('Showing 3 of 12 publications.');
    expect(await shownIds(page)).toEqual(CO_AUTHORED);
    expect(new URL(page.url()).search).toBe('?role=co-author');

    await facet(page, 'Theme')
      .getByRole('button', { name: 'Explanation and recommendation' })
      .click();
    expect(new URL(page.url()).search).toBe('?theme=explanation-recommendation&role=co-author');
    await expect(count(page)).toHaveText('Showing 2 of 12 publications.');

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(count(page)).toHaveText('Showing all 12 publications.');
    expect(new URL(page.url()).search).toBe('');
    expect(new URL(page.url()).pathname).toBe(PATH);
    // Replaced, never added: Back leaves the page rather than stepping through the filters.
    expect(await page.evaluate(() => history.length)).toBe(before);

    // The address, reloaded, is the list it named.
    await facet(page, 'Year').getByRole('button', { name: '2026' }).click();
    await page.reload();
    await expect(count(page)).toHaveText('Showing 3 of 12 publications.');
    expect(await shownIds(page)).toEqual([
      'icids-2026-hands-as-narrators',
      'icalt-2026-interest-extraction',
      'dtrue-2026-csudt-framework',
    ]);
  });

  test('drop values no button offers, and say when a group has no paper left', async ({ page }) => {
    await isolate(page);
    await page.goto(`${PATH}?theme=nope&year=1999&role=co-author&from=cv`);
    await expect(count(page)).toHaveText('Showing 3 of 12 publications.');
    // The rest of the address stays, before the filters.
    expect(new URL(page.url()).search).toBe('?from=cv&role=co-author');

    await page.goto(`${PATH}?theme=civic-digital-twins&role=co-author`);
    await expect(count(page)).toHaveText('Showing 0 of 12 publications.');
    expect(await shownIds(page)).toEqual([]);
    await expect(page.locator('[data-pub-none]')).toHaveText([
      'None of these papers match the filters.',
      'None of these papers match the filters.',
    ]);
    for (const none of await page.locator('[data-pub-none]').all())
      await expect(none).toBeVisible();
    // The working papers are not filtered: they stay, apart.
    await expect(page.locator('#working-paper-pair-audit')).toBeVisible();
  });

  test('let a link to one paper through: filters that would hide it are cleared', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(`${PATH}?role=co-author#icids-2026-hands-as-narrators`);
    await expect(count(page)).toHaveText('Showing all 12 publications.');
    await expect(page.locator('li[id="icids-2026-hands-as-narrators"]')).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
    // A chip on the timeline is such a link: with the filters set against it, it clears them.
    await facet(page, 'My role').getByRole('button', { name: 'Co-author' }).click();
    await expect(count(page)).toHaveText('Showing 3 of 12 publications.');
    await page.evaluate(() => {
      location.hash = 'icalt-2021-visual-efficiency';
    });
    await expect(count(page)).toHaveText('Showing all 12 publications.');
    await expect(page.locator('li[id="icalt-2021-visual-efficiency"]')).toBeInViewport();
  });
});

test.describe('each entry (D112)', () => {
  test('has its actions where it has them, and no TL;DR line marked DRAFT', async ({ page }) => {
    const external = await isolate(page);
    await page.goto(PATH);
    expect(await actionsText(page, 'icids-2026-hands-as-narrators')).toBe(
      'DOI · Video (4:19) · Project · Copy citation',
    );
    expect(await actionsText(page, 'dtrue-2026-csudt-framework')).toBe(
      'Video (0:50) · Project · Copy citation',
    );
    // HCOMP 2020 and INTERACT 2023 have no page of their own on this site.
    expect(await actionsText(page, 'hcomp-2020-explanation-types')).toBe('DOI · Copy citation');
    // IEEE VR 2020 has no DOI in facts.md, so no DOI link.
    expect(await actionsText(page, 'ieeevr-2020-ar-smart-glasses')).toBe('Project · Copy citation');
    const icids = page.locator('li[id="icids-2026-hands-as-narrators"]');
    await expect(icids.getByRole('link', { name: 'DOI', exact: true })).toHaveAttribute(
      'href',
      'https://doi.org/10.1007/978-3-032-46125-4_11',
    );
    await expect(icids.getByRole('link', { name: /^Project\s?: / })).toHaveAttribute(
      'href',
      /^\/builds\/[a-z0-9-]+\/$/,
    );
    // Every DOI link goes to doi.org; no entry links code (facts.md names no paper's repository).
    for (const link of await page.locator('.pub__actions a', { hasText: 'DOI' }).all())
      await expect(link).toHaveAttribute('href', /^https:\/\/doi\.org\/10\.\d{4,9}\//);
    await expect(page.locator('.pub__actions a', { hasText: /^Code/ })).toHaveCount(0);
    // Each Project link leads to a page of this site that exists.
    const projects = await page
      .locator('.pub__actions a', { hasText: /^Project/ })
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    expect(projects.length).toBe(10);
    for (const href of new Set(projects)) {
      const response = await page.request.get(href);
      expect(response.status(), href).toBe(200);
    }
    // D28: a TL;DR line shows only where facts.md §6 has it without DRAFT: the three published
    // 2026 papers since Dec 15, 2026.
    await expect(page.locator('.pub__tldr')).toHaveCount(3);
    for (const id of [
      'icids-2026-hands-as-narrators',
      'icalt-2026-interest-extraction',
      'dtrue-2026-csudt-framework',
    ])
      await expect(page.locator(`li[id="${id}"] .pub__tldr`), id).toHaveCount(1);
    await expect(page.locator('li[id="icids-2026-hands-as-narrators"] .pub__tldr')).toHaveText(
      'TL;DR: Writers who acted out story ideas with their hands spent, on average, about a quarter of their writing time revisiting those recordings.',
    );
    await expect(page.locator('main')).not.toContainText('DRAFT');
    // IEEE ICALT 2026 as Jimmy cited it (Dec 15, 2026), here and on /cv.
    const icalt =
      '2026 IEEE International Conference on Advanced Learning Technologies (ICALT), IEEE, pp. 59–63.';
    await expect(page.locator('li[id="icalt-2026-interest-extraction"] .pub__venue')).toHaveText(
      icalt,
    );
    await page.goto('/cv/');
    await expect(page.locator('li[id="icalt-2026-interest-extraction"] .pub__venue')).toHaveText(
      icalt,
    );
    expect(external).toEqual([]);
  });

  test('copies its citation with “Copy citation” and says so', async ({ page }) => {
    await isolate(page);
    await page.addInitScript(() => {
      const copied: string[] = [];
      (window as { __copied?: string[] }).__copied = copied;
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (text: string) => {
            copied.push(text);
            return Promise.resolve();
          },
        },
      });
    });
    await page.goto(PATH);
    const icids = page.locator('li[id="icids-2026-hands-as-narrators"]');
    const button = icids.getByRole('button', { name: /^Copy citation\s?: ICIDS 2026$/ });
    const status = icids.locator('[data-copied]');
    await expect(status).toHaveAttribute('role', 'status');
    await expect(status).toHaveText('');
    await button.press('Enter');
    await expect(status).toHaveText('Citation copied.');
    expect(await page.evaluate(() => (window as { __copied?: string[] }).__copied)).toEqual([
      ICIDS_2026_CITATION,
    ]);
    // The text copied is the citation the entry shows, with its DOI's address.
    const shown = (await icids.locator('[data-cite]').innerText()).replace(/\s+/g, ' ').trim();
    expect(`${shown} https://doi.org/10.1007/978-3-032-46125-4_11`).toBe(ICIDS_2026_CITATION);
  });

  test('selects the citation for the visitor when the clipboard refuses', async ({ page }) => {
    await isolate(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('denied')) },
      });
    });
    await page.goto(PATH);
    const chi = page.locator('li[id="chi-2020-self-avatars"]');
    await chi.getByRole('button', { name: /^Copy citation\s?: CHI 2020$/ }).click();
    await expect(chi.locator('[data-copied]')).toHaveText(
      'Not copied: the citation is selected, so press Ctrl+C (⌘C on a Mac).',
    );
    const selected = await page.evaluate(() => window.getSelection()!.toString());
    const cite = await chi.locator('[data-cite]').evaluate((el) => el.textContent ?? '');
    expect(selected.replace(/\s+/g, ' ').trim()).toBe(cite.replace(/\s+/g, ' ').trim());
    expect(selected).toContain('Rao, N.');
  });

  test('shows its BibTeX in a closed box that opens by keyboard', async ({ page }) => {
    await isolate(page);
    await page.goto(PATH);
    const icids = page.locator('li[id="icids-2026-hands-as-narrators"]');
    const details = icids.locator('details.pub__bib');
    await expect(details).not.toHaveAttribute('open', '');
    await expect(details.locator('pre')).toBeHidden();
    const summary = details.locator('summary');
    await expect(summary).toHaveAccessibleName(/^BibTeX\s?: ICIDS 2026$/);
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(details).toHaveAttribute('open', '');
    const record = await details.locator('pre').innerText();
    expect(record).toMatch(/^@inproceedings\{rao2026hands,\n/);
    expect(record).toMatch(/^ {2}title\s+= \{\{Hands as Narrators: /m);
    expect(record).toMatch(
      /^ {2}author\s+= \{Rao, N\. and Lanzino, A\. and .* and Chu, S\. L\.\},$/m,
    );
    expect(record).toMatch(
      /^ {2}booktitle\s+= \{International Conference on Interactive Digital Storytelling \(ICIDS 2026\)\},$/m,
    );
    expect(record).toMatch(/^ {2}pages\s+= \{144--163\}/m);
    expect(record).toMatch(/^ {2}doi\s+= \{10\.1007\/978-3-032-46125-4_11\}/m);
    expect(record.trim().endsWith('}')).toBe(true);
    await expect(details.locator('pre')).toHaveAttribute('translate', 'no');
    // A record with no DOI in facts.md has no doi field.
    const vr = await page
      .locator('li[id="ieeevr-2020-ar-smart-glasses"] details.pub__bib pre')
      .evaluate((el) => el.textContent ?? '');
    expect(vr).not.toMatch(/^\s*doi\s*=/m);
    await page.keyboard.press('Enter');
    await expect(details).not.toHaveAttribute('open', '');
  });
});

test.describe('the working papers (D112)', () => {
  test('list PairAudit apart, with its status exactly as facts.md §5.11 has it', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(PATH);
    const section = page.locator('#pubs-working');
    await expect(section).toHaveText('Working papers');
    const items = page.locator('.wp-list > li');
    await expect(items).toHaveCount(1);
    await expect(items.first()).toHaveAttribute('id', 'working-paper-pair-audit');
    await expect(items.first().locator('.wp__status')).toHaveText(
      'Working paper and local evaluation suite, Dec 2026.',
    );
    await expect(items.first().getByRole('link')).toHaveAttribute('href', '/builds/pair-audit/');
    const text = (await page.locator('.wp-list').innerText()).toLowerCase();
    for (const word of [
      'open source',
      'open-source',
      'submitted',
      'under review',
      'journal',
      'conference',
      'preprint',
    ])
      expect(text, word).not.toContain(word);
    // Not one of the filtered papers, and not on the timeline.
    await expect(page.locator('.wp [data-pub], .wp[data-pub]')).toHaveCount(0);
    await expect(page.locator('[data-pub-chip="working-paper-pair-audit"]')).toHaveCount(0);
  });
});

test.describe('without scripts (D112)', () => {
  test('the whole list and timeline show, and the filters and “Copy citation” do not', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await isolate(page);
    // An address with filters changes nothing without scripts.
    await page.goto(`${PATH}?role=co-author`);
    const papers = page.locator('[data-pub]');
    await expect(papers).toHaveCount(12);
    for (const paper of await papers.all()) await expect(paper).toBeVisible();
    await expect(page.locator('.pubtl a.pubtl__chip:visible')).toHaveCount(12);
    await expect(page.locator('[data-pubs-filter]')).toBeHidden();
    await expect(page.locator('[data-pubs-out]')).toBeHidden();
    await expect(page.locator('[data-pub-none]:visible')).toHaveCount(0);
    await expect(page.locator('.pub__copy:visible')).toHaveCount(0);
    expect(await actionsText(page, 'icids-2026-hands-as-narrators')).toBe(
      'DOI · Video (4:19) · Project',
    );
    expect(await actionsText(page, 'hcomp-2020-explanation-types')).toBe('DOI');
    // The key and the BibTeX need no script.
    await expect(page.locator('.pubtl__key-item')).toHaveText([
      'Filled circle: first author',
      'Hollow circle: co-author',
    ]);
    const details = page.locator('li[id="icids-2026-hands-as-narrators"] details.pub__bib');
    await details.locator('summary').click();
    await expect(details.locator('pre')).toBeVisible();
    await expect(details.locator('pre')).toContainText('@inproceedings{rao2026hands,');
    await context.close();
  });
});

test.describe('accessibility (D112)', () => {
  for (const colorScheme of ['light', 'dark'] as const)
    for (const width of [390, 1280])
      test(`axe finds nothing at ${width} px in ${colorScheme}, with and without motion, filtered or not`, async ({
        page,
      }) => {
        await isolate(page);
        await page.setViewportSize({ width, height: 900 });
        for (const reducedMotion of ['no-preference', 'reduce'] as const) {
          await page.emulateMedia({ colorScheme, reducedMotion });
          // Filtered under reduced motion: pressed buttons, dashed outlines, a BibTeX open.
          const filtered = reducedMotion === 'reduce';
          await page.goto(filtered ? `${PATH}?role=co-author` : PATH);
          await expect(page.locator('html')).toHaveAttribute('data-pubs-ready', '');
          if (filtered) {
            await expect(count(page)).toHaveText('Showing 3 of 12 publications.');
            await page.locator('li[id="chi-2020-self-avatars"] details.pub__bib summary').click();
          }
          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
            .analyze();
          expect(
            results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`),
            `${reducedMotion}${filtered ? ', filtered' : ''}`,
          ).toEqual([]);
        }
      });

  test('every control is at least 24 px tall and wide', async ({ page }) => {
    await isolate(page);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PATH);
      const small = await page
        .locator(
          '[data-pubs-filter] button, .pub__actions a, .pub__actions button, .pub__bib summary, .pubtl a, .wp a',
        )
        .evaluateAll((els) =>
          els
            .map((el) => {
              const box = el.getBoundingClientRect();
              return { text: el.textContent!.trim().slice(0, 30), w: box.width, h: box.height };
            })
            .filter(({ w, h }) => w > 0 && (w < 23.9 || h < 23.9)),
        );
      expect(small, `${width} px`).toEqual([]);
    }
  });

  // Text at twice its size (WCAG 1.4.4) on the narrowest phone the site is made for: the timeline's
  // chips and the filters wrap, and the page never scrolls sideways.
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
      for (const query of ['', '?theme=explanation-recommendation']) {
        await page.goto(`${PATH}${query}`);
        // A style element, not addStyleTag, which waits for a load event that needs scripts.
        await page.evaluate(() => {
          const style = document.createElement('style');
          style.textContent = 'html { font-size: 200% !important; }';
          document.head.append(style);
        });
        await page.evaluate(() => document.fonts.ready);
        // A paper both lists show, with its BibTeX open.
        await page
          .locator('li[id="hcomp-2020-explanation-types"] details.pub__bib summary')
          .click();
        const { scrollWidth, spills } = await page.evaluate(() => {
          const edge = document.documentElement.clientWidth + 0.5;
          const found: string[] = [];
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const text = node.textContent?.trim();
            if (!text || node.parentElement?.closest('.visually-hidden')) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            const right = Math.max(0, ...[...range.getClientRects()].map((rect) => rect.right));
            if (right > edge)
              found.push(`"${text.slice(0, 30)}" in .${node.parentElement?.className}`);
          }
          return { scrollWidth: document.documentElement.scrollWidth, spills: found };
        });
        expect(spills, query).toEqual([]);
        expect(scrollWidth, query).toBeLessThanOrEqual(320);
      }
      await context.close();
    });
});
