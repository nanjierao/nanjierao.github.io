// Translate (D95): the menu's languages, its links to Google Translate's site, and the words the
// script keeps from being translated.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  KEEP_TERMS,
  keepPattern,
  LANGUAGES,
  proxyUrl,
  WIDGET_SCRIPT,
} from '../../src/data/translate.ts';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const kept = (text: string) => [...text.matchAll(keepPattern())].map((match) => match[0]);

describe('the Translate menu (D95)', () => {
  it('offers eight left-to-right languages, each named in itself, once', () => {
    expect(LANGUAGES.map(({ code }) => code)).toEqual([
      'zh-CN',
      'zh-TW',
      'es',
      'ja',
      'ko',
      'fr',
      'de',
      'pt',
    ]);
    expect(LANGUAGES.map(({ label }) => label)).toEqual([
      '中文（简体）',
      '中文（繁體）',
      'Español',
      '日本語',
      '한국어',
      'Français',
      'Deutsch',
      'Português',
    ]);
    for (const { code } of LANGUAGES) expect(code).not.toMatch(/^(?:ar|fa|he|iw|ur|yi)\b/);
  });

  it('links each language to the page on Google Translate’s site, and loads Google’s widget only from Google', () => {
    expect(proxyUrl('zh-CN', 'https://nanjierao.github.io/about/')).toBe(
      'https://translate.google.com/translate?sl=en&tl=zh-CN&u=https%3A%2F%2Fnanjierao.github.io%2Fabout%2F',
    );
    expect(WIDGET_SCRIPT).toBe('https://translate.google.com/translate_a/element.js');
    // The script reaches no other address of Google's: the widget's own loader brings the rest.
    const script = read('src/scripts/translate.ts');
    expect(script.match(/https?:\/\/[^\s'"`]+/g) ?? []).toEqual([]);
  });

  it('keeps the name, the systems, the venues and the statistics as they are, with their punctuation', () => {
    expect(
      kept('I’m Nanjie (Jimmy) Rao (饶楠杰); my papers use Nanjie Rao. My Ph.D. is in HCI.'),
    ).toEqual(['Nanjie (Jimmy) Rao', 'Nanjie Rao.']);
    expect(kept('Cohen’s κ = .51, and p < .001; α = 0.8')).toEqual([
      'κ = .51,',
      'p < .001;',
      'α = 0.8',
    ]);
    expect(kept('Built with Claude Code, then Claude.')).toEqual(['Claude Code,', 'Claude.']);
    expect(kept('LociVision and PRIS at IEEE VR 2020 (CHI)')).toEqual([
      'LociVision',
      'PRIS',
      'IEEE',
      'VR',
      'CHI)',
    ]);
    // Only whole words: not inside another word.
    expect(kept('VRML, CHIP, Claudette, PRISM, superpositions')).toEqual([]);
  });

  it('keeps every acronym of every venue in facts.md’s publications and talks', () => {
    const publications = parse(read('src/content/publications.yaml')) as { venue: string }[];
    const talks = parse(read('src/content/talks.yaml')) as { event?: string; venue?: string }[];
    const venues = [
      ...publications.map(({ venue }) => venue),
      ...talks.flatMap(({ event, venue }) => [event, venue]),
    ].filter((venue): venue is string => typeof venue === 'string');
    expect(venues.length).toBeGreaterThan(10);
    for (const venue of venues) {
      const covered = kept(venue).join(' ');
      for (const acronym of venue.match(/\b[A-Z][A-Z0-9]+\b/g) ?? []) {
        expect(covered, `${acronym} in “${venue}”`).toContain(acronym);
      }
    }
    // No term is listed twice.
    expect(new Set(KEEP_TERMS).size).toBe(KEEP_TERMS.length);
  });

  it('says what the menu sends to Google, on /privacy and in the menu, with no em dash', () => {
    const menu = read('src/components/TranslateMenu.astro');
    const privacy = read('src/pages/privacy.astro');
    for (const text of [menu, privacy]) expect(text).not.toContain('—');
    expect(privacy).toContain('<li id="translation">');
    expect(privacy.replace(/\s+/g, ' ')).toContain(
      'The Translate menu at the top of each page makes no request to Google until you pick a language.',
    );
    expect(privacy.replace(/\s+/g, ' ')).toContain('googtrans');
  });
});
