// Translate (D95): the header's "Translate" menu. Nothing from Google loads until a visitor picks
// a language. With scripts, picking one loads Google Translate's page widget, which translates the
// page in place; without them, or when the widget cannot load, each language is a link that opens
// the page on Google Translate's own site. The menu, its script (src/scripts/translate.ts) and the
// tests read this file.

export interface Language {
  /** Google Translate's code for the language. */
  code: string;
  /** The language's name in itself, marked with its own `lang`. */
  label: string;
  /** The BCP 47 tag for `lang` and `hreflang`. */
  lang: string;
}

/** Left-to-right languages only: Google's widget does not turn the layout around for others. */
export const LANGUAGES: readonly Language[] = [
  { code: 'zh-CN', label: '中文（简体）', lang: 'zh-Hans' },
  { code: 'zh-TW', label: '中文（繁體）', lang: 'zh-Hant' },
  { code: 'es', label: 'Español', lang: 'es' },
  { code: 'ja', label: '日本語', lang: 'ja' },
  { code: 'ko', label: '한국어', lang: 'ko' },
  { code: 'fr', label: 'Français', lang: 'fr' },
  { code: 'de', label: 'Deutsch', lang: 'de' },
  { code: 'pt', label: 'Português', lang: 'pt' },
];

/** The page widget's loader; `cb` names the function it calls once it is ready. */
export const WIDGET_SCRIPT = 'https://translate.google.com/translate_a/element.js';

/** Where the menu's links go: the page itself, opened on Google Translate's site. */
export const proxyUrl = (code: string, page: string): string =>
  `https://translate.google.com/translate?sl=en&tl=${encodeURIComponent(code)}&u=${encodeURIComponent(page)}`;

/**
 * Words Google Translate must leave as they are: Jimmy's name, his systems, the tools named on
 * the site, and the venues of facts.md §6 and §11 (the unit test checks that every venue's
 * acronym is here). The script marks them `translate="no"` just before it loads the widget, so
 * nothing changes for a visitor who never picks a language. The name is marked in the HTML too
 * (header, intro strip, /about, /cv, footer), as are author lists, venues and code.
 */
export const KEEP_TERMS: readonly string[] = [
  // The display heading with its credential (D117), kept whole.
  'Nanjie (Jimmy) Rao, Ph.D.',
  'Nanjie (Jimmy) Rao',
  'Nanjie Rao',
  'Jimmy',
  'LociVision',
  'PRIS',
  'CS-UDT',
  'Tracker Toolbox',
  'WebGazer.js',
  'Claude Code',
  'Claude',
  'Pyodide',
  'MediaPipe',
  'ACM',
  'AAAI',
  'CHI',
  'DTRUE',
  'HCI International',
  'HCII',
  'HCOMP',
  'ICALT',
  'ICIDS',
  'IEEE',
  'IFIP',
  'INTERACT',
  'UF',
  'VR',
];

/** Statistics: a Greek-letter statistic or a p-value with its number ("κ = .87", "p < .001"). */
const STATISTIC = String.raw`(?:[κα]|\bp)\s*[=<>≤≥]\s*[−-]?\d*\.?\d+`;

const escape = (term: string) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * One pattern for the terms and the statistics, longest term first so that "Claude Code" wins
 * over "Claude". A term matches only as a whole word: "VR" in "IEEE VR", never inside "VRML".
 * Punctuation right after a match goes with it: Google drops a period or comma that starts the
 * text it translates ("Nanjie Rao. My Ph.D." came back as "Nanjie RaoMi" on Dec 1, 2026).
 */
export const keepPattern = (): RegExp =>
  new RegExp(
    String.raw`(?:${[
      STATISTIC,
      ...[...KEEP_TERMS]
        .sort((a, b) => b.length - a.length)
        .map((term) => String.raw`(?<![\p{L}\p{N}])${escape(term)}(?![\p{L}\p{N}])`),
    ].join('|')})[.,;:!?)\]]*`,
    'gu',
  );
