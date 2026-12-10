// PairAudit (D107, D108): the sandbox this site serves at /demos/pair-audit/ (one self-contained
// page in public/demos/pair-audit/: four labs and a fifth tab of six measured figures), its build
// page with the same six figures, and its places on /builds and in Recent. Everything runs in the
// browser and nothing is requested from another site; the sandbox switches between English and
// Chinese and follows the site's light or dark theme; axe checks both pages at 390 px (phone
// project) and 1280 px (desktop project), light and dark, and the sandbox in English and Chinese
// with each of its five tabs open.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const DEMO = '/demos/pair-audit/';
const BUILD = '/builds/pair-audit/';
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Only the local preview server answers; every other host is refused and recorded. */
async function isolate(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route(/^https?:\/\/(?!localhost[:/])/, async (route) => {
    external.push(new URL(route.request().url()).host);
    await route.abort();
  });
  return external;
}

const tab = (page: Page, n: number) => page.locator(`#tab-btn-${n}`);
const panel = (page: Page, n: number) => page.locator(`#tab-panel-${n}`);

test.describe('the PairAudit sandbox (D107)', () => {
  test('says the personas are synthetic, shows the six findings, the pipeline and four labs, and asks nothing of another site', async ({
    page,
  }) => {
    const external = await isolate(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(DEMO);
    await expect(page).toHaveTitle(/^PairAudit/);
    const banner = page.getByRole('region', { name: /provenance notice/ });
    await expect(banner).toContainText('Interactive Traces: 100% Synthetic Personas');
    await expect(banner).toContainText('Working Paper & Local Evaluation Suite (Dec 2026)');
    await expect(banner).toContainText('Nothing you type or click leaves your browser.');
    await expect(page.locator('.pa-metric-val')).toHaveText([
      '285,991 Events · 18 Streams',
      '44.7% & 59.6% Inferred',
      '4.99% (56.8x Placebo)',
      '9.15x In-Flight Wait Rise',
      '-44.6% Search · 4.26x Inference',
      '11.01% (47.3x) · 3.38 MB',
    ]);
    await expect(page.locator('.pa-metric-card').nth(1)).toContainText(
      "Inferred means the student's material doesn't show it, not that it is false.",
    );
    await expect(page.locator('.pa-pipe-step')).toHaveCount(4);
    await expect(page.getByRole('tab')).toHaveText([
      '1. Lock-Before-Reveal Trial',
      '2. Silo vs. Multi-Stream Inspector',
      '3. Shorthand & Drift Simulator',
      '4. Audit Any AI Reply (Local)',
      '5. Empirical Benchmark Figures',
    ]);
    await expect(panel(page, 1)).toBeVisible();
    for (const n of [2, 3, 4, 5]) await expect(panel(page, n)).toBeHidden();
    // Every lab keeps its box of measured numbers.
    await expect(page.locator('.pa-anchor-callout')).toHaveCount(5);
    await expect(
      page.getByRole('link', { name: 'Back to the PairAudit build page' }),
    ).toHaveAttribute('href', BUILD);
    await expect(page.locator('body')).not.toContainText('—');
    await expect(page.locator('body')).not.toContainText(/\bLaw\b|ICALT|Open-Source/);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('runs Lab 1 from blind lock to the records', async ({ page }) => {
    await isolate(page);
    await page.goto(DEMO);
    await expect(page.locator('#l1-phase-pill')).toHaveText('STAGE 1: BLIND LOCK (0/6)');
    await page.getByRole('button', { name: 'Auto-Fill All 6 Sample Picks' }).click();
    await expect(page.locator('#l1-phase-pill')).toHaveText('STAGE 1: BLIND LOCK (6/6)');
    await page.getByRole('button', { name: 'Step 2: Show AI Explanations' }).click();
    await expect(page.locator('#l1-claims-list')).toContainText(
      'Assistant Chain-of-Reasoning Justification:',
    );
    await page.getByRole('button', { name: 'Step 3: Unseal Ground-Truth Logs' }).click();
    await expect(page.locator('#l1-score-box')).toContainText(
      'False-Acceptance Rate on Ungrounded/Decoy Claims: 1 / 4 (25%; lower is better)',
    );
    await expect(page.locator('#l1-claims-list .pa-tag-g')).toHaveCount(2);
    await expect(page.locator('#l1-claims-list')).toContainText('[BARNUM DECOY]');
    // The judge it compares you with is an assumption, and says so.
    await expect(page.locator('#l1-svg-wrap')).toContainText('75% (illustrative)');
    await expect(panel(page, 1)).toContainText(
      "The chat-only judge's 75% is an illustrative assumption for comparison, not a measured result.",
    );
  });

  test('moves between labs from the pipeline and with the arrow keys, and Lab 2 shows measured rates', async ({
    page,
  }) => {
    await isolate(page);
    await page.goto(DEMO);
    await page.locator('.pa-pipe-step[data-pipe="2"]').click();
    await expect(tab(page, 2)).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, 2)).toBeVisible();
    await expect(panel(page, 1)).toBeHidden();
    // Only the selected tab is in the tab order.
    await expect(tab(page, 2)).toHaveAttribute('tabindex', '0');
    await expect(tab(page, 1)).toHaveAttribute('tabindex', '-1');

    await page.getByRole('button', { name: '5. Agent Latency Spillover' }).click();
    await expect(page.locator('#l2-wait-slider')).toHaveValue('340');
    await expect(page.locator('#l2-wait-readout')).toHaveText(
      't_reply_done = 340s (10+ agent tools)',
    );
    await expect(page.locator('#l2-wait-svg')).toContainText(
      'Measured in-flight rate, 10+ agent tools: 5.19% (all buckets: 0.57% -> 5.19%, 9.15x)',
    );
    await page.locator('#l2-wait-slider').fill('20');
    await expect(page.locator('#l2-wait-svg')).toContainText(
      'Measured in-flight rate, 0 tools: 0.57%',
    );
    await page.getByRole('button', { name: 'Assistant A Log Only' }).click();
    await expect(page.locator('#l2-verdict-box')).toContainText(
      '[SINGLE-SILO OBSERVABILITY ILLUSION]',
    );
    await page.getByRole('button', { name: 'Joined Multi-Stream Ledger' }).click();
    await expect(page.locator('#l2-verdict-box')).toContainText(
      '(measured: a monotonic 9.15x rise)',
    );

    await tab(page, 2).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 3)).toBeFocused();
    await expect(panel(page, 3)).toBeVisible();
    await expect(panel(page, 3)).toContainText(
      'Illustrative 18-Month Simulation (Not Measured Data, % Scale)',
    );
    await page.getByRole('button', { name: 'Preset C: Out-of-Band Record Audit Loop' }).click();
    await expect(page.locator('#v3-audit')).toHaveText('62%');
    await expect(page.locator('#l3-readout-cards')).toContainText(
      'Simulated unrepaired drift at month 18:',
    );
    await tab(page, 3).focus();
    await page.keyboard.press('End');
    await expect(tab(page, 5)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tab(page, 1)).toBeFocused();
    await expect(panel(page, 1)).toBeVisible();
  });

  test('audits a reply in the browser, and offers the prompt to copy by hand when copying is blocked', async ({
    page,
  }) => {
    const external = await isolate(page);
    // The clipboard refuses, as it does in some browsers and embedded views.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('blocked')) },
      });
    });
    await page.goto(DEMO);
    await tab(page, 4).click();
    await expect(panel(page, 4)).toContainText('keyword-overlap heuristic');
    await page.getByRole('button', { name: 'Sample 2: Incident Triage Reassurance' }).click();
    const output = page.locator('#l4-annotated-output');
    await expect(output).toContainText('[TOKEN-0 PRAISE]');
    await expect(output).toContainText('[GROUNDED:');
    await expect(output).toContainText('[INFERRED / UNVERIFIED]');
    // A visitor's own text is shown as text, never as markup.
    await page.locator('#l4-reply').fill('<b>bold</b> claim about payments-worker latency.');
    await expect(output).toContainText('<b>bold</b>');
    await expect(output.locator('b')).toHaveCount(0);

    await page.getByRole('button', { name: 'Copy Self-Audit Prompt (For Your Own AI)' }).click();
    const fallback = page.getByRole('textbox', { name: 'Self-audit prompt' });
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveValue(/^Audit your stored profile or answer about me/);
    await expect(page.locator('#l4-copy-status')).toHaveText(
      'Copying is blocked here. The prompt is in the box below; select it and copy.',
    );
    expect(external).toEqual([]);
  });

  test('says when the prompt was copied', async ({ page }) => {
    await isolate(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.resolve() },
      });
    });
    await page.goto(DEMO);
    await tab(page, 4).click();
    await page.getByRole('button', { name: 'Copy Self-Audit Prompt (For Your Own AI)' }).click();
    await expect(page.locator('#l4-copy-status')).toHaveText('Copied the self-audit prompt.');
    await expect(page.getByRole('textbox', { name: 'Self-audit prompt' })).toBeHidden();
  });

  test('shows the six measured figures in its fifth tab, in English and Chinese', async ({
    page,
  }) => {
    const external = await isolate(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(DEMO);
    await tab(page, 5).click();
    const figures = panel(page, 5);
    await expect(figures).toBeVisible();
    await expect(figures.locator('h2')).toHaveText(
      'Six Figures from the 18-Stream Archive (Measured)',
    );
    await expect(figures).toContainText('Measured, not synthetic');
    await expect(figures.locator('figure')).toHaveCount(6);
    await expect(figures.locator('figcaption').first()).toHaveText(
      'Figure 1. Ten years of my Google searches, 2016–2026',
    );
    // Each figure's numbers are also in a table, under "Figure data".
    const first = figures.locator('details').first();
    await first.locator('summary').click();
    await expect(first.getByRole('region', { name: 'Figure 1 data' })).toBeVisible();
    await expect(first.locator('tbody tr').first()).toContainText('3,306');
    await expect(figures.locator('details')).toHaveCount(6);
    // In Chinese the same figures, with the open table still open.
    await page.locator('#btn-lang').click();
    await expect(tab(page, 5)).toHaveText('5. 真实基准统计图集');
    await expect(figures.locator('h2')).toHaveText('18 流归档的六张统计图（实测）');
    await expect(figures.locator('figcaption').first()).toHaveText(
      '图 1：十年 Google 搜索记录（2016–2026）',
    );
    await expect(figures.locator('details').first()).toHaveAttribute('open', '');
    await expect(figures.getByRole('region', { name: '图 1 数据' })).toBeVisible();
    await expect(figures.locator('summary').first()).toHaveText('图表数据');
    await expect(figures).not.toContainText(/—|证明|定律/);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('switches to Chinese and back', async ({ page }) => {
    await isolate(page);
    await page.goto(DEMO);
    const toggle = page.locator('#btn-lang');
    await expect(toggle).toHaveText('中文');
    await expect(toggle).toHaveAttribute('lang', 'zh-CN');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(toggle).toHaveText('EN');
    await expect(toggle).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText('PairAudit：多源行为锚定与 AI 纵深评测实验室');
    await expect(page.locator('.pa-badge-work')).toHaveText(
      '工作论文与本地评测套件 (Working Paper, Dec 2026)',
    );
    await expect(page.locator('.pa-metric-val')).toHaveText([
      '285,991 条事件 · 18 个数据流',
      '44.7% 与 59.6% 为推断',
      '4.99%（安慰剂的 56.8 倍）',
      '运行中等待上升 9.15 倍',
      '搜索 -44.6% · 推断 4.26 倍',
      '11.01%（47.3 倍）· 3.38 MB',
    ]);
    await expect(page.getByRole('tab').first()).toHaveText('1. 先锁后揭盲抗诱导测试');
    await expect(page.locator('#l1-phase-pill')).toHaveText('第 1 阶段：盲锁初判 (0/6)');
    await expect(page.locator('body')).not.toContainText(/定律|证明|开源/);
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText(
      'PairAudit: Multi-Stream AI Grounding & Behavioral Evaluation Lab',
    );
  });

  test('follows the theme chosen on the site, and the site keeps a theme chosen here', async ({
    page,
  }) => {
    await isolate(page);
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem('theme', 'dark');
        sessionStorage.setItem('seeded', '1');
      }
    });
    await page.goto(DEMO);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#btn-theme')).toHaveText('Light Theme');
    await page.locator('#btn-theme').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
    await page.getByRole('link', { name: 'Back to the PairAudit build page' }).click();
    await expect(page).toHaveURL(new RegExp(`${BUILD}$`));
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('follows the system theme when nothing is stored', async ({ page }) => {
    await isolate(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(DEMO);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(DEMO);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  for (const scheme of ['light', 'dark'] as const) {
    for (const lang of ['en', 'zh'] as const) {
      test(`has no axe violations with each lab open, ${scheme}, ${lang}`, async ({
        page,
      }, testInfo) => {
        await isolate(page);
        const width = testInfo.project.name === 'phone' ? 390 : 1280;
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(DEMO);
        await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
        if (lang === 'zh') await page.locator('#btn-lang').click();
        // The page never scrolls sideways.
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        ).toBeLessThanOrEqual(0);
        for (const n of [1, 2, 3, 4, 5]) {
          await tab(page, n).click();
          await expect(panel(page, n)).toBeVisible();
          if (n === 1) {
            await page.locator('#btn-l1-autofill').click();
            await page.locator('#btn-l1-step2').click();
            await page.locator('#btn-l1-step3').click();
          }
          // The fifth tab's figure data, open, so axe reads its tables too.
          if (n === 5)
            for (const data of await panel(page, 5).locator('details').all())
              await data.locator('summary').click();
          const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
          expect(results.violations, `tab ${n}`).toEqual([]);
        }
      });
    }
  }
});

test.describe('PairAudit on the site (D107)', () => {
  test('leads /builds with the sandbox as its first button', async ({ page }) => {
    const external = await isolate(page);
    await page.goto('/builds/');
    const featured = page.getByRole('region', {
      name: 'PairAudit: multi-stream AI grounding and evaluation lab',
    });
    await expect(featured).toContainText('New, Dec 2026');
    const sandbox = featured.getByRole('link', { name: 'Try the interactive sandbox' });
    await expect(sandbox).toHaveAttribute('href', DEMO);
    await expect(sandbox).toHaveClass(/button--primary/);
    await expect(sandbox).toHaveAccessibleDescription(/^Opens the four labs on this site/);
    await expect(featured.getByRole('link', { name: 'Read the build page' })).toHaveAttribute(
      'href',
      BUILD,
    );
    await expect(page.locator('.card-grid > li').first()).toContainText('PairAudit');
    await sandbox.click();
    await expect(page).toHaveURL(new RegExp(`${DEMO}$`));
    await expect(page.locator('h1')).toHaveText(
      'PairAudit: Multi-Stream AI Grounding & Behavioral Evaluation Lab',
    );
    expect(external).toEqual([]);
  });

  test('has a build page with the datasheet, the findings table and the hardest bug', async ({
    page,
  }) => {
    const external = await isolate(page);
    await page.goto(BUILD);
    await expect(page.locator('h1')).toHaveText(
      'PairAudit: multi-stream AI grounding and evaluation lab',
    );
    const sandbox = page.getByRole('link', { name: 'Try the interactive sandbox' });
    await expect(sandbox).toHaveAttribute('href', DEMO);
    await expect(sandbox).toHaveClass(/button--primary/);
    // D111: the passport has the year and the status, and the datasheet the rest of its lines.
    const passport = page.getByRole('region', { name: 'Project passport' });
    await expect(passport.locator('dt')).toHaveText(['Years', 'Status', 'Evidence']);
    await expect(passport.locator('dd').nth(0)).toHaveText('Dec 2026');
    await expect(passport.locator('dd').nth(1)).toHaveText(
      'Working paper and local evaluation suite, Dec 2026',
    );
    // The sandbox is its one item of evidence, and leads to the button above.
    await expect(passport.locator('.passport__evidence a')).toHaveText(['Demo']);
    await expect(passport.getByRole('link', { name: 'Demo', exact: true })).toHaveAttribute(
      'href',
      '#build-try-it',
    );
    const rows = page.locator('.datasheet');
    await expect(rows.locator('dt')).toHaveText([
      'Stack',
      'Data',
      'Coding',
      'Comparisons',
      'Sandbox',
    ]);
    // The findings table; the figures' data tables are counted in their own test, and the
    // "at a glance" card's in tests/e2e/study-cards.spec.ts (D112).
    await expect(
      page.locator('main table:not(figure table, [data-glance] table) tbody tr'),
    ).toHaveCount(8);
    await expect(passport.getByRole('heading', { name: /Hardest bug/ })).toBeVisible();
    await expect(passport).toContainText('2,145 JSON turns');
    await expect(page.locator('main')).toContainText(
      '“Inferred” means the student’s material doesn’t show it, not that it is false',
    );
    await expect(page.getByRole('link', { name: 'Grounding' }).first()).toHaveAttribute(
      'href',
      '/research/grounding/',
    );
    await expect(page.locator('main')).not.toContainText(/—|\bLaw\b|ICALT|open source/i);
    expect(external).toEqual([]);
  });

  test('draws the six figures on the build page, each with its data table', async ({
    page,
  }, testInfo) => {
    const external = await isolate(page);
    const width = testInfo.project.name === 'phone' ? 390 : 1280;
    await page.setViewportSize({ width, height: 900 });
    await page.goto(BUILD);
    await expect(page.getByRole('heading', { name: 'The archive in six figures' })).toBeVisible();
    const figures = page.locator('main figure.paf');
    await expect(figures).toHaveCount(6);
    await expect(figures.locator('figcaption')).toHaveText([
      /^Figure 1\. Ten years of my Google searches/,
      /^Figure 2\. What I did in the 30 minutes after an answer/,
      /^Figure 3\. Switching away while a reply runs/,
      /^Figure 4\. Two vendors. logs of the same person/,
      /^Figure 5\. Polite openers/,
      /^Figure 6\. Semantic searches in the hour around each prompt/,
    ]);
    // The column charts carry a one-sentence summary for screen readers.
    await expect(figures.first().getByRole('img')).toHaveAttribute(
      'aria-label',
      /Searches per active day rose from 22\.6 in 2016/,
    );
    const last = figures.last().locator('details');
    await last.locator('summary').click();
    await expect(last.locator('tbody tr')).toHaveCount(24);
    await expect(last.locator('tbody tr').nth(11)).toContainText('2.34%');
    // Nothing scrolls the page sideways; a wide table scrolls inside its own box.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(external).toEqual([]);
  });

  test('opens Recent on the home page, with the build page and the sandbox', async ({ page }) => {
    await isolate(page);
    await page.goto('/');
    const first = page.locator('.news__item').first();
    await expect(first.locator('time')).toHaveAttribute('datetime', '2026-12');
    await expect(first).toContainText(
      'Put PairAudit online, a working paper and local evaluation suite that joins AI chat logs with my own records across 18 data streams.',
    );
    await expect(first.getByRole('link', { name: 'PairAudit' })).toHaveAttribute('href', BUILD);
    await expect(first.getByRole('link', { name: 'Try the interactive sandbox' })).toHaveAttribute(
      'href',
      DEMO,
    );
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`has no axe violations on the build page and /builds, ${scheme}`, async ({
      page,
    }, testInfo) => {
      await isolate(page);
      const width = testInfo.project.name === 'phone' ? 390 : 1280;
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      for (const path of [BUILD, '/builds/']) {
        await page.goto(path);
        for (const data of await page.locator('main figure.paf details').all())
          await data.locator('summary').click();
        const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        expect(results.violations, path).toEqual([]);
      }
    });
  }
});
