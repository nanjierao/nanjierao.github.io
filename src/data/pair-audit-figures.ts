// PairAudit's six figures (D108): aggregate counts and rates from Jimmy's own records (N = 1,
// 2016–2026), transcribed from content/facts.md §5.11 ("Figure series", Jimmy, Dec 9, 2026).
// /builds/pair-audit/ draws them at build time (src/components/figures/PairAudit*.astro); the
// sandbox at /demos/pair-audit/ carries a copy of this data as JSON (id "pa-fig-data") for its
// fifth tab. tests/unit/pair-audit-figures.test.ts checks that every number here is in facts.md,
// that the parts add up, and that the sandbox's copy is identical.

/** English and Chinese, side by side: the build page shows `en`, the sandbox either. */
export interface Text {
  en: string;
  zh: string;
}

/**
 * How a mark is drawn. Every mark also carries its label as text, so color never carries the
 * meaning alone: a = series a, solid; b = series b, hatched; c = series c, dotted outline;
 * base = the comparison (a placebo, or both logs together), muted.
 */
export type Tone = 'a' | 'b' | 'c' | 'base';

export interface Bar {
  label: Text;
  value: number;
  display: string;
  tone: Tone;
}

export interface BarPanel {
  label: Text;
  /** Upper end of the scale; bars start at zero. */
  max: number;
  bars: Bar[];
  note?: Text;
}

export interface Column {
  /** The full name of the column, for the data table and screen readers ("2016"). */
  label: Text;
  value: number;
  display: string;
  tone: Tone;
  /**
   * Print the value above the column, for a few columns only so labels never collide: centered,
   * or running left or right from the column's middle (beside a taller neighbour).
   */
  showValue?: 'center' | 'left' | 'right';
}

export interface ColumnPanel {
  label: Text;
  max: number;
  columns: Column[];
  /** Labels under the axis at column boundaries: `at` 0 is the left edge, 0.5 the first column's middle. */
  axis: Array<{ at: number; label: string }>;
  axisTitle?: Text;
  /** Brackets under the axis, from boundary `from` to boundary `to`. */
  groups?: Array<{ from: number; to: number; label: Text }>;
  /** A dashed line at a column boundary, with its label. */
  marker?: { at: number; label: Text };
}

export interface DataTable {
  head: Text[];
  rows: Array<Array<string | Text>>;
}

interface FigureBase {
  id: string;
  title: Text;
  note: Text;
  table: DataTable;
}

export interface ColumnFigure extends FigureBase {
  kind: 'columns';
  /** What the columns show, in one sentence, for screen readers (the columns are drawn only). */
  summary: Text;
  panels: ColumnPanel[];
}

export interface BarFigure extends FigureBase {
  kind: 'bars';
  panels: BarPanel[];
}

export type PairAuditFigure = ColumnFigure | BarFigure;

const t = (en: string, zh: string): Text => ({ en, zh });
const pct = (value: number, digits = 2) => `${value.toFixed(digits)}%`;

// Series 1: annual Google searches.
const YEARS = [
  { year: 2016, events: 3306, days: 146, perDay: 22.6, long: 3.5, entropy: 0.71 },
  { year: 2017, events: 6595, days: 272, perDay: 24.2, long: 10.7, entropy: 0.97 },
  { year: 2018, events: 8630, days: 359, perDay: 24.0, long: 11.9, entropy: 0.93 },
  { year: 2019, events: 14457, days: 365, perDay: 39.6, long: 16.0, entropy: 1.11 },
  { year: 2020, events: 16304, days: 366, perDay: 44.5, long: 18.8, entropy: 1.17 },
  { year: 2021, events: 9919, days: 354, perDay: 28.0, long: 15.8, entropy: 1.16 },
  { year: 2022, events: 7402, days: 362, perDay: 20.4, long: 12.7, entropy: 1.17 },
  { year: 2023, events: 4805, days: 358, perDay: 13.4, long: 18.2, entropy: 1.47 },
  { year: 2024, events: 4113, days: 351, perDay: 11.7, long: 16.6, entropy: 1.39 },
  { year: 2025, events: 5643, days: 355, perDay: 15.9, long: 19.8, entropy: 1.41 },
  { year: 2026, events: 4796, days: 333, perDay: 14.4, long: 22.0, entropy: 1.46 },
] as const;
const LABELLED_YEARS: readonly number[] = [2016, 2020, 2026];
const yearAxis = YEARS.map((row, index) => ({
  at: index + 0.5,
  label: `’${String(row.year).slice(2)}`,
}));
const thousands = (value: number) => value.toLocaleString('en-US');

// Series 3: the four tool-call tiers.
const TIERS = [
  {
    tier: t('0 tools', '0 次工具'),
    turns: 529,
    median: '22.6 s',
    running: 0.57,
    runningOf: '3 of 529',
    breakAfter: 1.32,
    breakOf: '7 of 529',
    fixed: 2.46,
  },
  {
    tier: t('1–3 tools', '1–3 次工具'),
    turns: 599,
    median: '41.6 s',
    running: 0.83,
    runningOf: '5 of 599',
    breakAfter: 1.67,
    breakOf: '10 of 599',
    fixed: 2.34,
  },
  {
    tier: t('4–9 tools', '4–9 次工具'),
    turns: 501,
    median: '95.9 s',
    running: 1.4,
    runningOf: '7 of 501',
    breakAfter: 0.4,
    breakOf: '2 of 501',
    fixed: 1.0,
  },
  {
    tier: t('10+ tools', '10+ 次工具'),
    turns: 790,
    median: '368.5 s',
    running: 5.19,
    runningOf: '41 of 790',
    breakAfter: 1.14,
    breakOf: '9 of 790',
    fixed: 3.04,
  },
] as const;
const tierLabel = (row: (typeof TIERS)[number]) =>
  t(
    `${row.tier.en} (median ${row.median})`,
    `${row.tier.zh}（中位 ${row.median.replace(' s', ' 秒')}）`,
  );

// Series 6: 24 five-minute bins around the prompt.
const BINS = [
  0.09, 0.13, 0.16, 0.16, 0.07, 0.2, 0.19, 0.23, 0.29, 0.57, 0.79, 2.34, 1.57, 0.54, 0.34, 0.16,
  0.2, 0.26, 0.2, 0.11, 0.11, 0.09, 0.07, 0.04,
] as const;
const minute = (value: number) =>
  value === 0 ? '0' : `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
const binName = (index: number) => {
  const from = -60 + index * 5;
  return t(
    `${minute(from)} to ${minute(from + 5)} min`,
    `${minute(from)} 至 ${minute(from + 5)} 分钟`,
  );
};

const observed = t('Within 30 min of the answer', '回答后 30 分钟内');
const placebo = t('Same times shifted by 7 and 14 days', '平移 7 天和 14 天的同一时段');

export const PAIRAUDIT_FIGURES: readonly PairAuditFigure[] = [
  {
    id: 'searches',
    kind: 'columns',
    title: t('Ten years of my Google searches, 2016–2026', '十年 Google 搜索记录（2016–2026）'),
    summary: t(
      'Two column charts by year. Searches per active day rose from 22.6 in 2016 to 44.5 in 2020 and fell to 14.4 in 2026. The share of searches of 50 characters or more rose from 3.5% in 2016 to 22.0% in 2026. The figure data table below lists every year.',
      '两组按年份的柱状图。每个活跃日的搜索次数从 2016 年的 22.6 升到 2020 年的 44.5，2026 年降到 14.4。50 字符以上的搜索占比从 2016 年的 3.5% 升到 2026 年的 22.0%。下方的数据表列出每一年。',
    ),
    note: t(
      '85,970 search events. In matched fall semesters, I searched 33.0 times per active day before LLMs (2018–2022) and 18.3 times in the AI era (2025–2026), 44.6% less, while searches of 50 characters or more went from 15.8% to 22.6% (+43%). Each panel has its own scale, from zero.',
      '共 85,970 条搜索事件。对齐秋季学期比较：LLM 之前（2018–2022）我每个活跃日搜索 33.0 次，AI 时期（2025–2026）18.3 次，少了 44.6%；同时 50 字符以上的搜索从 15.8% 升到 22.6%（+43%）。两个分图各用自己的刻度，从 0 起算。',
    ),
    panels: [
      {
        label: t('Searches per active day', '每个活跃日的搜索次数'),
        max: 50,
        columns: YEARS.map((row) => ({
          label: t(String(row.year), `${row.year} 年`),
          value: row.perDay,
          display: row.perDay.toFixed(1),
          tone: 'a' as const,
          showValue: LABELLED_YEARS.includes(row.year) ? ('center' as const) : undefined,
        })),
        axis: yearAxis,
        groups: [
          { from: 2, to: 7, label: t('Before LLMs', 'LLM 之前') },
          { from: 9, to: 11, label: t('AI era', 'AI 时期') },
        ],
      },
      {
        label: t('Share of searches 50 characters or longer', '50 字符以上的搜索占比'),
        max: 25,
        columns: YEARS.map((row) => ({
          label: t(String(row.year), `${row.year} 年`),
          value: row.long,
          display: pct(row.long, 1),
          tone: 'b' as const,
          showValue: LABELLED_YEARS.includes(row.year) ? ('center' as const) : undefined,
        })),
        axis: yearAxis,
      },
    ],
    table: {
      head: [
        t('Year', '年份'),
        t('Search events', '搜索事件'),
        t('Active days', '活跃天数'),
        t('Per active day', '每个活跃日'),
        t('50 characters or more', '50 字符以上'),
        t('Entropy (k = 500), bits', '熵（k = 500），比特'),
      ],
      rows: YEARS.map((row) => [
        String(row.year),
        thousands(row.events),
        String(row.days),
        row.perDay.toFixed(1),
        pct(row.long, 1),
        row.entropy.toFixed(2),
      ]),
    },
  },
  {
    id: 'after-answer',
    kind: 'bars',
    title: t(
      'What I did in the 30 minutes after an answer, against the same times shifted by 7 and 14 days',
      '回答后 30 分钟内我做了什么，对比平移 7 天和 14 天的同一时段',
    ),
    note: t(
      '7,950 turns. All panels share one scale, 0 to 5%. Google Lens did not clear the pre-registered 1.5× bar (1.40×), so it is left out of the four-channel union.',
      '共 7,950 轮。所有分图刻度相同，0 到 5%。Google Lens 没有达到预注册的 1.5× 门槛（1.40×），所以不计入四个通道的并集。',
    ),
    panels: [
      {
        label: t('Any of the four channels (without Lens)', '四个通道任一（不含 Lens）'),
        max: 5,
        bars: [
          { label: observed, value: 4.99, display: '4.99%', tone: 'a' },
          { label: placebo, value: 0.088, display: '0.088%', tone: 'base' },
        ],
        note: t(
          '56.8× the shifted placebo; 397 of 7,950 turns',
          '平移安慰剂的 56.8 倍；7,950 轮中 397 轮',
        ),
      },
      {
        label: t('A search (cross-lingual semantic match)', '搜索（跨语言语义匹配）'),
        max: 5,
        bars: [
          { label: observed, value: 2.72, display: '2.72%', tone: 'a' },
          { label: placebo, value: 0.025, display: '0.025%', tone: 'base' },
        ],
        note: t('107.6×', '107.6 倍'),
      },
      {
        label: t(
          'A Chrome page: docs, Scholar, preprint sites, forums',
          'Chrome 页面：文档、Scholar、预印本网站、论坛',
        ),
        max: 5,
        bars: [
          { label: observed, value: 1.58, display: '1.58%', tone: 'a' },
          { label: placebo, value: 0.038, display: '0.038%', tone: 'base' },
        ],
        note: t('42.3×', '42.3 倍'),
      },
      {
        label: t("The other vendor's AI", '另一家厂商的 AI'),
        max: 5,
        bars: [
          { label: observed, value: 1.07, display: '1.07%', tone: 'a' },
          { label: placebo, value: 0.029, display: '0.029%', tone: 'base' },
        ],
        note: t('37.5×; 67 of 85 (78.8%) unannounced', '37.5 倍；85 次中 67 次（78.8%）没有说明'),
      },
      {
        label: t('A YouTube repair tutorial', 'YouTube 维修教程'),
        max: 5,
        bars: [
          { label: observed, value: 0.11, display: '0.11%', tone: 'a' },
          { label: placebo, value: 0, display: '0.000%', tone: 'base' },
        ],
        note: t('8 of 9 survive only in Chrome URLs', '9 次中 8 次只留在 Chrome 网址里'),
      },
      {
        label: t('Google Lens (excluded)', 'Google Lens（已排除）'),
        max: 5,
        bars: [
          { label: observed, value: 1.22, display: '1.22%', tone: 'c' },
          { label: placebo, value: 0.869, display: '0.869%', tone: 'base' },
        ],
        note: t('1.40×, below the 1.5× bar: a null result', '1.40 倍，低于 1.5× 门槛：阴性结果'),
      },
    ],
    table: {
      head: [
        t('Channel', '通道'),
        t('Hits / turns', '命中 / 轮数'),
        t('Observed', '实测'),
        t('Shifted placebo', '平移安慰剂'),
        t('Ratio', '倍数'),
      ],
      rows: [
        [
          t('Any of the four (union, without Lens)', '四个通道任一（并集，不含 Lens）'),
          '397 / 7,950',
          '4.99%',
          '0.088%',
          '56.8×',
        ],
        [
          t('Search (cross-lingual semantic)', '搜索（跨语言语义）'),
          '216 / 7,950',
          '2.72%',
          '0.025%',
          '107.6×',
        ],
        [
          t(
            'Chrome docs, Scholar, preprint sites, forums',
            'Chrome 文档、Scholar、预印本网站、论坛',
          ),
          '126 / 7,950',
          '1.58%',
          '0.038%',
          '42.3×',
        ],
        [t("The other vendor's AI", '另一家厂商的 AI'), '85 / 7,950', '1.07%', '0.029%', '37.5×'],
        [
          t('YouTube repair tutorials', 'YouTube 维修教程'),
          '9 / 7,950',
          '0.11%',
          '0.000%',
          t('8 of 9 recovered from Chrome', '9 次中 8 次靠 Chrome 找回'),
        ],
        [
          t('Google Lens (excluded)', 'Google Lens（已排除）'),
          '97 / 7,950',
          '1.22%',
          '0.869%',
          '1.40×',
        ],
      ],
    },
  },
  {
    id: 'wait-split',
    kind: 'bars',
    title: t(
      'Switching away while a reply runs, split at the moment it finished (2,419 tool-using turns)',
      '等待回复时切走，按回复完成的时刻拆开（2,419 轮带工具调用）',
    ),
    note: t(
      'A fixed 4–180 s window gives a U-curve, because it mixes breaks taken after short replies with waits. Split at t_reply_done, switching while the reply was still running rose with every step in tool calls, 0.57% → 5.19% (9.15×). All panels share one scale, 0 to 6%.',
      '固定 4–180 秒窗口得到一条 U 形曲线，因为它把短回复结束后的休息和等待混在了一起。按 t_reply_done 拆开后，回复仍在运行时切走的比率随工具调用次数逐级上升，0.57% → 5.19%（9.15 倍）。所有分图刻度相同，0 到 6%。',
    ),
    panels: [
      {
        label: t(
          'Switched while the reply was still running (t ≤ t_reply_done)',
          '回复仍在运行时切走（t ≤ t_reply_done）',
        ),
        max: 6,
        bars: TIERS.map((row) => ({
          label: tierLabel(row),
          value: row.running,
          display: pct(row.running),
          tone: 'a' as const,
        })),
      },
      {
        label: t('Took a break after the reply finished', '回复完成后去休息'),
        max: 6,
        bars: TIERS.map((row) => ({
          label: tierLabel(row),
          value: row.breakAfter,
          display: pct(row.breakAfter),
          tone: 'b' as const,
        })),
      },
      {
        label: t('A fixed 4–180 s window (both mixed)', '固定 4–180 秒窗口（两者混在一起）'),
        max: 6,
        bars: TIERS.map((row) => ({
          label: tierLabel(row),
          value: row.fixed,
          display: pct(row.fixed),
          tone: 'c' as const,
        })),
      },
    ],
    table: {
      head: [
        t('Tool calls', '工具调用'),
        t('Turns', '轮数'),
        t('Median completion', '完成时间中位数'),
        t('Still running', '仍在运行时切走'),
        t('Break after', '完成后休息'),
        t('Fixed window', '固定窗口'),
      ],
      rows: TIERS.map((row) => [
        row.tier,
        String(row.turns),
        t(row.median, row.median.replace(' s', ' 秒')),
        t(
          `${pct(row.running)} (${row.runningOf})`,
          `${pct(row.running)}（${row.runningOf.replace(' of ', ' / ')}）`,
        ),
        t(
          `${pct(row.breakAfter)} (${row.breakOf})`,
          `${pct(row.breakAfter)}（${row.breakOf.replace(' of ', ' / ')}）`,
        ),
        pct(row.fixed),
      ]),
    },
  },
  {
    id: 'vendor-logs',
    kind: 'bars',
    title: t(
      "Two vendors' logs of the same person: what each shows alone",
      '同一个人的两家厂商日志：各自单看会看到什么',
    ),
    note: t(
      "5,719 turns in ecosystem A's log and 2,476 in ecosystem B's, 8,195 together. Research and writing is 6.3% of one log and 24.8% of the other; the median prompt was 62 characters in one and 117 in the other. The first four panels share a 0–30% scale; the last runs 0–100%.",
      '生态 A 日志 5,719 轮，生态 B 日志 2,476 轮，合计 8,195 轮。学术写作与研究在一份日志里占 6.3%，在另一份里占 24.8%；提问长度中位数一份是 62 字符，另一份是 117 字符。前四个分图刻度为 0–30%，最后一个为 0–100%。',
    ),
    panels: (
      [
        [t('Academic prose and research framing', '学术写作与研究框架'), 30, 6.3, 24.8, 11.9],
        [t('Software coding and debugging', '代码开发与调试'), 30, 3.3, 4.8, 3.7],
        [t('DIY troubleshooting and shopping lookups', '日常维修与比价检索'), 30, 11.8, 3.7, 9.3],
        [t('Late-night work (00:00–05:00)', '深夜工作（00:00–05:00）'), 30, 5.2, 10.2, 6.7],
        [t('Prompts in English script', '英文提问占比'), 100, 64.7, 74.7, 67.7],
      ] as const
    ).map(([label, max, a, b, both]) => ({
      label,
      max,
      bars: [
        {
          label: t("Ecosystem A's log alone", '只看生态 A 日志'),
          value: a,
          display: pct(a, 1),
          tone: 'a' as const,
        },
        {
          label: t("Ecosystem B's log alone", '只看生态 B 日志'),
          value: b,
          display: pct(b, 1),
          tone: 'b' as const,
        },
        {
          label: t('Both logs', '两份合并'),
          value: both,
          display: pct(both, 1),
          tone: 'base' as const,
        },
      ],
    })),
    table: {
      head: [
        t('Share of turns', '占比'),
        t('Ecosystem A alone (5,719)', '只看生态 A（5,719）'),
        t('Ecosystem B alone (2,476)', '只看生态 B（2,476）'),
        t('Both logs (8,195)', '两份合并（8,195）'),
      ],
      rows: [
        [t('Academic prose and research framing', '学术写作与研究框架'), '6.3%', '24.8%', '11.9%'],
        [t('Software coding and debugging', '代码开发与调试'), '3.3%', '4.8%', '3.7%'],
        [
          t('DIY troubleshooting and shopping lookups', '日常维修与比价检索'),
          '11.8%',
          '3.7%',
          '9.3%',
        ],
        [t('Late-night work (00:00–05:00)', '深夜工作（00:00–05:00）'), '5.2%', '10.2%', '6.7%'],
        [t('Prompts in English script', '英文提问占比'), '64.7%', '74.7%', '67.7%'],
        [
          t('Median prompt length', '提问长度中位数'),
          t('62 characters', '62 字符'),
          t('117 characters', '117 字符'),
          t('72 characters', '72 字符'),
        ],
      ],
    },
  },
  {
    id: 'openers',
    kind: 'bars',
    title: t(
      'Polite openers and first-clause validation, with the hidden thinking text removed',
      '客套开场与首句认同：剥离隐藏思考文本之后',
    ),
    note: t(
      "2,145 exported turns put hidden Extended Thinking text ahead of the visible reply. Read raw, assistant B's Chinese replies matched 0 of 589; with the hidden text removed, 16 of 565 (2.83%), against 6.54% for assistant A. One scale, 0 to 8%.",
      '导出文件里有 2,145 轮把隐藏的 Extended Thinking 文本放在可见回复之前。直接读原始导出，助手 B 的中文回复命中 0 / 589；剥离隐藏文本后为 16 / 565（2.83%），助手 A 为 6.54%。刻度统一为 0 到 8%。',
    ),
    panels: [
      {
        label: t('Share of replied turns', '占已回复轮次的比例'),
        max: 8,
        bars: [
          {
            label: t('Assistant B, English: first-token polite opener', '助手 B，英文：首词客套'),
            value: 4.79,
            display: '4.79%',
            tone: 'a',
          },
          {
            label: t('Assistant A, English: first-token polite opener', '助手 A，英文：首词客套'),
            value: 2.28,
            display: '2.28%',
            tone: 'a',
          },
          {
            label: t('Assistant A, Chinese: first-clause validation', '助手 A，中文：首句认同'),
            value: 6.54,
            display: '6.54%',
            tone: 'b',
          },
          {
            label: t(
              'Assistant B, Chinese: first-clause validation (visible reply)',
              '助手 B，中文：首句认同（可见回复）',
            ),
            value: 2.83,
            display: '2.83%',
            tone: 'b',
          },
          {
            label: t(
              'Assistant B, Chinese, raw export (hidden text not removed)',
              '助手 B，中文，原始导出（未剥离隐藏文本）',
            ),
            value: 0,
            display: '0.00%',
            tone: 'c',
          },
        ],
      },
    ],
    table: {
      head: [
        t('Assistant and script', '助手与语言'),
        t('What is counted', '统计内容'),
        t('Count / replied turns', '命中 / 已回复轮次'),
        t('Rate', '比率'),
      ],
      rows: [
        [
          t('Assistant B, English', '助手 B，英文'),
          t('first-token polite opener', '首词客套'),
          '78 / 1,627',
          '4.79%',
        ],
        [
          t('Assistant A, English', '助手 A，英文'),
          t('first-token polite opener', '首词客套'),
          '72 / 3,157',
          '2.28%',
        ],
        [
          t('Assistant A, Chinese', '助手 A，中文'),
          t('first-clause validation', '首句认同'),
          '128 / 1,957',
          '6.54%',
        ],
        [
          t('Assistant B, Chinese (visible reply)', '助手 B，中文（可见回复）'),
          t('first-clause validation', '首句认同'),
          '16 / 565',
          '2.83%',
        ],
        [
          t('Assistant B, Chinese (raw export)', '助手 B，中文（原始导出）'),
          t('prefix window, hidden text not removed', '前缀窗口，未剥离隐藏文本'),
          '0 / 589',
          '0.00%',
        ],
      ],
    },
  },
  {
    id: 'around-prompt',
    kind: 'columns',
    title: t(
      'Semantic searches in the hour around each prompt (24 five-minute bins, 7,950 turns)',
      '每次提问前后一小时内的语义搜索（24 个 5 分钟区间，7,950 轮）',
    ),
    summary: t(
      'A column chart of 24 five-minute bins, from 60 minutes before the prompt to 60 minutes after. It peaks at 2.34% in the last five minutes before the prompt and drops to 1.57% in the first five minutes after. The figure data table below lists every bin.',
      '一组柱状图，24 个 5 分钟区间，从提问前 60 分钟到提问后 60 分钟。峰值是提问前最后 5 分钟的 2.34%，提问后头 5 分钟降到 1.57%。下方的数据表列出每个区间。',
    ),
    note: t(
      'More turns had a search in the 30 minutes before the prompt (3.96%) than in the 30 minutes after it (2.72%). Closeness in time alone would mix searching before asking an AI with checking its answer afterwards.',
      '提问前 30 分钟内有搜索的轮次（3.96%）多于提问后 30 分钟（2.72%）。只看时间上的接近，会把“先搜再问 AI”和“问完再核对”混在一起。',
    ),
    panels: [
      {
        label: t('Turns with a search in the bin', '该区间内有搜索的轮次'),
        max: 2.5,
        columns: BINS.map((value, index) => ({
          label: binName(index),
          value,
          display: pct(value),
          tone: index < 12 ? ('a' as const) : ('b' as const),
          // The peak and the bin after it, each running away from the marker between them.
          showValue:
            index === 11 ? ('left' as const) : index === 12 ? ('right' as const) : undefined,
        })),
        axis: [
          { at: 0, label: '−60' },
          { at: 6, label: '−30' },
          { at: 12, label: '0' },
          { at: 18, label: '+30' },
          { at: 24, label: '+60' },
        ],
        axisTitle: t('Minutes from the prompt', '距提问的分钟数'),
        groups: [
          { from: 0, to: 12, label: t('Before the prompt', '提问前') },
          { from: 12, to: 24, label: t('After the prompt', '提问后') },
        ],
        marker: { at: 12, label: t('Prompt sent', '发出提问') },
      },
    ],
    table: {
      head: [
        t('Minutes from the prompt', '距提问的分钟数'),
        t('Turns with a search', '有搜索的轮次'),
      ],
      rows: BINS.map((value, index) => [binName(index), pct(value)]),
    },
  },
];

/** Series 1 rows, for the tests (events ÷ active days = the per-day value). */
export const PAIRAUDIT_SEARCH_YEARS = YEARS;
/** Series 3 rows, for the tests (hits ÷ turns = the rates). */
export const PAIRAUDIT_TIERS = TIERS;
