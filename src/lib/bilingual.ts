// Chinese and English side by side (D98): helpers for the paired paragraphs of a daily note and
// a blog post. No Astro imports, so the unit tests can use them.
import { CHINESE_RUN } from './notes.ts';

const EVERY_RUN = new RegExp(CHINESE_RUN.source, 'gu');
/** Elements with no closing tag. */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'wbr']);
const TAG = /<(\/?)([A-Za-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;

/**
 * Rendered HTML with each run of Chinese in its text wrapped in `<span lang="zh-CN">` (WCAG
 * 2.2, 3.1.2), as noteLine does for a note's line. For the English column of a pair and for what
 * spans both columns (tables, lists): there the page's English is the surrounding language, and
 * the Chinese words it quotes ("命令行界面") are marked one by one. Text inside an element that
 * already names its language is left alone, and so are tags and their attributes.
 */
export function markChinese(html: string): string {
  let out = '';
  let at = 0;
  /** Open elements, each with whether it (or an ancestor) names a language. */
  const stack: Array<{ tag: string; hasLang: boolean }> = [];
  const insideLang = () => stack.at(-1)?.hasLang ?? false;
  const text = (chunk: string) =>
    insideLang() ? chunk : chunk.replace(EVERY_RUN, '<span lang="zh-CN">$1</span>');

  for (const match of html.matchAll(TAG)) {
    out += text(html.slice(at, match.index)) + match[0];
    at = match.index + match[0].length;
    const [, closing, name = '', attributes = ''] = match;
    const tag = name.toLowerCase();
    if (closing) {
      const open = stack.findLastIndex((entry) => entry.tag === tag);
      if (open >= 0) stack.length = open;
    } else if (!VOID.has(tag) && !attributes.trimEnd().endsWith('/')) {
      stack.push({ tag, hasLang: insideLang() || /(?:^|\s)lang\s*=/.test(attributes) });
    }
  }
  return out + text(html.slice(at));
}

/**
 * The scrollable frame a wide table sits in (global.css, .table-wrap): on a narrow screen the
 * table scrolls sideways inside it, and the frame takes keyboard focus and has a name, so the
 * page itself never scrolls sideways (WCAG 2.2, 1.4.10 and 2.1.1).
 */
export function frameTables(html: string, label: string): string {
  const name = label.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return html
    .replace(
      /<table\b/g,
      `<div class="table-wrap table-wrap--wide" role="region" tabindex="0" aria-label="${name}"><table`,
    )
    .replace(/<\/table>/g, '</table></div>');
}
