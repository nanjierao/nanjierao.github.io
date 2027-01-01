// Site-wide constants. Every fact here comes from content/facts.md (section noted).
// Plain data only: build scripts import this file directly with Node.

export const SITE_URL = 'https://nanjierao.github.io';

export const PERSON = {
  /** facts.md §1: display name, used on first mention in running text and in the site header. */
  displayName: 'Nanjie (Jimmy) Rao',
  /**
   * facts.md §1 (Jimmy, Dec 17, 2026; D117): the primary display heading, with the post-nominal
   * credential: the home page's name, /cv's name line, /about's opening, page titles and Open
   * Graph. Never "Dr." before the name.
   */
  credentialName: 'Nanjie (Jimmy) Rao, Ph.D.',
  /** facts.md §1: scholarly name, matches Google Scholar and the papers. */
  scholarlyName: 'Nanjie Rao',
  givenName: 'Nanjie',
  familyName: 'Rao',
  alternateName: 'Jimmy Rao',
  /** facts.md §1: shown beside the display name as live text with lang="zh-CN" (D64). */
  chineseName: '饶楠杰',
  /** facts.md §1: city level only. */
  city: 'Gainesville, Florida',
  /**
   * facts.md §1 (Jimmy, Nov 24, 2026; D70): the one public email address. The intro strip, /about,
   * /cv, /privacy, the footer and the JSON-LD show it, and check:privacy allows it and no other.
   */
  email: 'raon@ufl.edu' as string | null,
} as const;

/** Alt text of the headshot (homepage intro strip and /about). */
export const HEADSHOT_ALT =
  'Nanjie (Jimmy) Rao, smiling, in a dark suit jacket, leaning on a railing beside a tall window.';

/**
 * The positioning line: facts.md §3 option 2 as a statement, Jimmy's choice (Nov 29, 2026; D82).
 * It sits under the heading of the sketch scenes and is the home page's description; the intro
 * strip has no line of its own.
 */
export const POSITIONING =
  'I study where an AI’s knowledge of a person should come from, and how anyone can check it.';

/**
 * Research umbrella line: the default from facts.md §5 (Jimmy's Sept 2026 research statement),
 * in first person and spoken to the reader (content rule 7, Dec 15, 2026). TODO(jimmy): confirm
 * or replace (D27, D45).
 */
export const UMBRELLA =
  'Before an AI system can adapt to you, it has to know something about you. It can ask, or it can read records you already produced. My research asks which to rely on, how accurate and well grounded the result is, and what it costs in privacy.';

/**
 * "What I'm building next" (facts.md §3): Jimmy's own sentence of Dec 15, 2026, word for word, for
 * /about only; "Right now" became "Now" on Dec 17, 2026 (Jimmy), so it does not repeat the label.
 */
export const BUILDING_NEXT =
  'Now I’m building local-first tools for auditing how people and AI assistants work together over time, spatial AI interfaces (LociVision), and human-in-the-loop qualitative research workflows.';

/** The description of a page that gives none: the degree as facts.md §2 has it (Dec 15, 2026). */
export const DEFAULT_DESCRIPTION =
  'Nanjie (Jimmy) Rao, Ph.D. (University of Florida, 2026), human-computer interaction researcher: where an AI tutor’s knowledge of a student should come from, and how well grounded it is.';

export interface ElsewhereLink {
  id: 'scholar' | 'linkedin' | 'github' | 'orcid' | 'dblp' | 'youtube' | 'zhihu';
  label: string;
  href: string;
  /** Extra words for screen readers and tooltips (English only: a title attribute can't carry lang). */
  description: string;
  /** Native-language name, shown with its own lang attribute in the /about list. */
  nativeName?: { text: string; lang: string };
}

/**
 * facts.md §13 (D50): Google Scholar, LinkedIn (beside Scholar and GitHub since Jimmy's word of
 * Dec 17, 2026; D117), GitHub (JimmyRaoUF), ORCID and dblp (checked by Jimmy on Dec 18, 2026;
 * D118), YouTube, Zhihu.
 */
export const ELSEWHERE: readonly ElsewhereLink[] = [
  {
    id: 'scholar',
    label: 'Google Scholar',
    href: 'https://scholar.google.com/citations?user=EBetHqQAAAAJ',
    description: 'Publications and citations on Google Scholar',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/njraophd',
    description: 'Professional profile on LinkedIn',
  },
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/JimmyRaoUF',
    description: 'Code on GitHub (JimmyRaoUF)',
  },
  {
    id: 'orcid',
    label: 'ORCID',
    href: 'https://orcid.org/0000-0002-6038-8807',
    description: 'ORCID iD 0000-0002-6038-8807',
  },
  {
    id: 'dblp',
    label: 'dblp',
    href: 'https://dblp.org/pid/252/6401.html',
    description: 'Publications in the dblp computer science bibliography',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/@drluckydadredl',
    description: 'YouTube channel “Dr. Lucky Dad - Research and Engineer the Dad Life”',
  },
  {
    id: 'zhihu',
    label: 'Zhihu',
    href: 'https://www.zhihu.com/people/daozhu',
    description: 'Writing in Chinese on Zhihu',
    nativeName: { text: '知乎', lang: 'zh-CN' },
  },
];

export interface NavItem {
  href: string;
  label: string;
  /** Pages outside the tab's own address that belong to its section, marked current there. */
  also?: readonly string[];
}

/**
 * The tabs (D111, brief 01): six, with the CV as a button beside them (CV_LINK). "Writing" holds
 * the blog and the daily notes, whose archive is /notes/ (D90 named the tab "Blog & notes").
 * /scenes/ and /try/ belong to Research and Builds, the capability map (D122) to About.
 */
export const NAV: readonly NavItem[] = [
  { href: '/research/', label: 'Research', also: ['/scenes/'] },
  { href: '/builds/', label: 'Builds', also: ['/try/'] },
  { href: '/publications/', label: 'Publications' },
  { href: '/teaching/', label: 'Teaching' },
  { href: '/blog/', label: 'Writing', also: ['/notes/'] },
  { href: '/about/', label: 'About', also: ['/capabilities/'] },
];

/** The header's CV button (D111). */
export const CV_LINK: NavItem = { href: '/cv/', label: 'CV' };

/** Switches for content that waits on Jimmy's approval. */
export const FLAGS = {
  /** D28: list the in-preparation manuscripts ("Working papers") only once Jimmy approves. */
  showWorkingPapers: false,
  /**
   * D54 (Jimmy, 2026-10-27): the latest-video card shows the channel's thumbnail, downloaded and
   * re-encoded at build time (no hot-linking).
   */
  showLatestVideoThumbnail: true,
  /**
   * D54 (Jimmy, 2026-10-27): the card shows the video's title. Titles still pass the facts.md §15
   * rules and the strict family filter, so the card shows the newest video whose title passes.
   */
  showLatestVideoTitle: true,
} as const;
