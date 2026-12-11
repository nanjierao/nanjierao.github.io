// The Q&A library behind /ask (content/qa-library.yaml), read at build time. Only items with
// status `ready` are shown; an item with a `date` tells a dated event in the past tense, so it
// shows only once that day has passed (content rule 9: the date is in the content, the page
// works out the tense; a day that has passed stays past, so no check in the browser is needed).
// The unit tests (tests/unit/ask.test.ts) import this module too.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';

export const AUDIENCES = ['general', 'faculty', 'industry', 'students'] as const;
export type Audience = (typeof AUDIENCES)[number];

export const STATUSES = ['ready', 'needs-jimmy', 'hidden'] as const;
export type Status = (typeof STATUSES)[number];

export interface AskItem {
  id: string;
  /** The question. */
  q: string;
  /** The stored answer: plain text, third person, at most 110 words. */
  a: string;
  /** Pages of this site the answer comes from, as paths ("/research/grounding/"). */
  sources: string[];
  audience: Audience[];
  status: Status;
  /** Other words a visitor might type: used by the search, never shown. */
  keywords: string;
  /** The dated event the answer tells in the past tense (YYYY-MM-DD). */
  date?: string;
}

export const MAX_ANSWER_WORDS = 110;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function fail(message: string): never {
  throw new Error(`content/qa-library.yaml: ${message}`);
}

/** Checks one raw item and returns it typed; the build stops on anything malformed. */
export function parseItem(raw: unknown, index: number): AskItem {
  if (!raw || typeof raw !== 'object') fail(`item ${index + 1} is not a mapping`);
  const item = raw as Record<string, unknown>;
  const id = item.id;
  if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) fail(`item ${index + 1} has no id`);
  for (const key of Object.keys(item))
    if (!['id', 'q', 'a', 'sources', 'audience', 'status', 'keywords', 'date'].includes(key))
      fail(`${id}: unknown field "${key}"`);
  const text = (key: string): string => {
    const value = item[key];
    if (typeof value !== 'string' || !value.trim()) fail(`${id}: "${key}" must be text`);
    return value.replace(/\s+/g, ' ').trim();
  };
  const list = (key: string): string[] => {
    const value = item[key];
    if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string'))
      fail(`${id}: "${key}" must be a list`);
    return value as string[];
  };
  const audience = list('audience');
  for (const who of audience)
    if (!(AUDIENCES as readonly string[]).includes(who)) fail(`${id}: unknown audience "${who}"`);
  const status = item.status;
  if (typeof status !== 'string' || !(STATUSES as readonly string[]).includes(status))
    fail(`${id}: unknown status "${String(status)}"`);
  // YAML reads an unquoted 2026-11-20 as a date; keep the day as written.
  const rawDate = item.date instanceof Date ? item.date.toISOString().slice(0, 10) : item.date;
  if (rawDate !== undefined && (typeof rawDate !== 'string' || !DATE.test(rawDate)))
    fail(`${id}: "date" must be YYYY-MM-DD`);
  return {
    id,
    q: text('q'),
    a: text('a'),
    sources: list('sources'),
    audience: audience as Audience[],
    status: status as Status,
    keywords: item.keywords === undefined ? '' : text('keywords'),
    ...(rawDate ? { date: rawDate as string } : {}),
  };
}

/** Every item in the library, in its order. */
export function readAskLibrary(root = process.cwd()): AskItem[] {
  const raw = parseYaml(readFileSync(join(root, 'content', 'qa-library.yaml'), 'utf8')) as {
    items?: unknown;
  };
  if (!Array.isArray(raw?.items)) fail('no items');
  const items = raw.items.map(parseItem);
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) fail(`${item.id} appears twice`);
    ids.add(item.id);
  }
  return items;
}

/** The day, in UTC, as YYYY-MM-DD. */
const dayOf = (when: Date): string => when.toISOString().slice(0, 10);

/** Whether /ask shows the item when built at `now`. */
export function isShown(item: AskItem, now: Date = new Date()): boolean {
  if (item.status !== 'ready') return false;
  // Past tense is right from the day after the event (UTC), wherever it was held.
  return !item.date || item.date < dayOf(now);
}

/** The items /ask shows, in the library's order. */
export function shownAskItems(now: Date = new Date(), root = process.cwd()): AskItem[] {
  return readAskLibrary(root).filter((item) => isShown(item, now));
}

/** Words as a reader counts them. */
export const wordCount = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

/** The page and the fragment of a source ("/scenes/#sk-puppet" → "/scenes/", "sk-puppet"). */
export function splitSource(source: string): { path: string; fragment: string } {
  const [path = '', fragment = ''] = source.split('#');
  return { path, fragment };
}

export interface SourceLink {
  href: string;
  title: string;
}

/**
 * An answer's sources as links named after their pages. `pages` maps each page of this site an
 * answer may cite to its title; `fragments` names the parts of a page a source may point to
 * (a scene on /scenes/). Anything else stops the build: an answer never links a missing page.
 */
export function sourceLinks(
  item: AskItem,
  pages: ReadonlyMap<string, string>,
  fragments: ReadonlyMap<string, string>,
): SourceLink[] {
  if (item.sources.length === 0) fail(`${item.id} has no sources`);
  return item.sources.map((source) => {
    const { path, fragment } = splitSource(source);
    const title = fragment ? fragments.get(source) : pages.get(path);
    if (!title) fail(`${item.id} cites ${source}, which is not a page /ask knows`);
    return { href: source, title };
  });
}
