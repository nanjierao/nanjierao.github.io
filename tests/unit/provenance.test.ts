// Where two of the dissertation's figures are printed (facts.md §5.1, §5.2; Jimmy, Jan 1, 2027;
// D123). The 44.7% of inferred units and the 38.2% of interests missing from the self-report form
// are in the dissertation, pp. 123 and 122; the IEEE ICALT 2026 paper from the same study prints
// neither. So every place on the site that shows one gives the dissertation's page, and no
// sentence hands it to the paper.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { FINDINGS } from '../../src/data/ambience.ts';
import matrix from '../../src/data/capabilityMatrix.json';
import { GROUNDING, STUDY2_STATS } from '../../src/data/figures.ts';
import { GROUNDING_NOTE } from '../../src/data/learners-teachers.ts';
import { MAP_NODES } from '../../src/data/research-map.ts';
import { CARRIED, SCENES } from '../../src/data/sketch-scenes.ts';
import { STUDY_CARDS } from '../../src/data/study-cards.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const oneLine = (text: string) => text.replace(/\s+/g, ' ');
const FACTS = oneLine(read('content', 'facts.md').replace(/\*\*/g, ''));

/** The share, its count where it has one, and the page that prints it. */
const INFERRED = { share: /44\.7%/, page: /\bp\. 123\b/ };
const MISSING = { share: /38\.2%/, page: /\bp\. 122\b/ };

/** Every string in a value, however deeply nested. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

const answers = parseYaml(read('content', 'qa-library.yaml')) as {
  items: Array<{ id: string; a: string }>;
};
const answer = (id: string) => oneLine(answers.items.find((item) => item.id === id)!.a);
const card = matrix.evidence.find((piece) => piece.id === 'dissertation-icalt-2026')!;

/** What a visitor reads in one place, as one text. */
const PLACES: Record<string, string> = {
  '/research/interest-identification/': oneLine(
    [
      read('src', 'content', 'themes', 'interest-identification.mdx'),
      ...strings(STUDY_CARDS.study2),
      ...strings(STUDY2_STATS),
    ].join(' '),
  ),
  '/research/grounding/': oneLine(
    [read('src', 'content', 'themes', 'grounding.mdx'), ...strings(GROUNDING)].join(' '),
  ),
  'the card of Study 2': strings(STUDY_CARDS.study2).join(' '),
  'the learner studies': GROUNDING_NOTE.join(' '),
  'the research map': MAP_NODES.find((node) => node.id === 'study-2')!.reason,
  'How to read this site': oneLine(read('src', 'pages', 'research', 'index.astro')),
  'the dining-hall scene': `${CARRIED.both.big} ${CARRIED.both.text}`,
  'the stored answer on sources': answer('study2'),
  'the stored answer on grounding': answer('grounding'),
  'the capability map': card.more.join(' '),
  ...Object.fromEntries(
    FINDINGS.filter((finding) => /44\.7%|38\.2%/.test(finding.text)).map((finding) => [
      `the background card “${finding.short}”`,
      `${finding.text} ${finding.note ?? ''}`,
    ]),
  ),
};

/** The site's own text files, which a visitor's pages are made of. */
const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir)).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(join(ROOT, path)).isDirectory()) return name === 'generated' ? [] : sources(path);
    return /\.(?:astro|tsx?|mdx?|ya?ml|json)$/.test(name) ? [path] : [];
  });

/** The site's files a visitor's pages are made of, each on one line, without its own comments. */
const SITE = [...sources('src'), join('content', 'qa-library.yaml')].map((file) => ({
  file,
  // A line that starts with "**" is bold text on a page, not a comment.
  text: oneLine(read(file).replace(/^\s*(?:\/\/|#|\/\*|\*(?:\s|\/|$)).*$/gm, '')),
}));

describe('the dissertation’s two figures (D123)', () => {
  it('are in facts.md with the section and page that print them', () => {
    expect(FACTS).toMatch(
      /only in the Ph\.D\. dissertation \(University of Florida, December 2026\), Chapter 6, Section 6\.6\.2 \(Depth, RQ2\.2\), p\. 123, and Appendix D, Section D\.4 \(The Inferred Units\), pp\. 203–204/,
    );
    expect(FACTS).toMatch(
      /the dissertation, Chapter 6, Section 6\.6\.1 \(Accuracy, RQ2\.1\), p\. 122: "self-report \(S\) covered 61\.8% \(SD = 15\.3\)/,
    );
    // Nothing in the file gives either to the paper any more.
    expect(FACTS).not.toMatch(/extractor \(IEEE ICALT 2026\)/);
  });

  it('come with their page wherever the site shows them', () => {
    let seen = 0;
    for (const [place, text] of Object.entries(PLACES))
      for (const { share, page } of [INFERRED, MISSING])
        if (share.test(text)) {
          seen++;
          expect(text, place).toMatch(page);
        }
    // Each place above shows at least one of them.
    expect(seen).toBeGreaterThanOrEqual(Object.keys(PLACES).length);
    // A file that shows one and is not listed here is a new place: add it to PLACES, with its page.
    expect(
      SITE.filter(({ text }) => INFERRED.share.test(text) || MISSING.share.test(text))
        .map(({ file }) => file)
        .sort(),
    ).toEqual([
      'content/qa-library.yaml',
      'src/content/themes/interest-identification.mdx',
      'src/data/capabilityMatrix.json',
      'src/data/figures.ts',
      'src/data/learners-teachers.ts',
      'src/data/research-map.ts',
      'src/data/sketch-scenes.ts',
      'src/pages/research/index.astro',
    ]);
  });

  it('name the dissertation as their source, with the right section and page', () => {
    // The right page beside the wrong source reads like the old mistake, and two pages can be
    // swapped, so the words that give each source are held as they are. The background cards'
    // are in ambience.test.ts.
    const cites: Record<string, string[]> = {
      '/research/interest-identification/': [
        'by the dissertation’s count, nearly half',
        '**Where the 38.2% comes from:** my dissertation, Section 6.6.1 (p. 122).',
        'validated interests, on average (dissertation, p. 122)',
      ],
      '/research/grounding/': [
        'In Study 2 of my dissertation, an AI read',
        'Dissertation, Study 2: 384 explanations',
        '**Where these counts come from:** my dissertation, Section 6.6.2 (p. 123) and Appendix D.4 (pp. 203–204).',
      ],
      'the card of Study 2': ['From the dissertation (Section 6.6.2, p. 123);'],
      'the learner studies': [
        'In the dissertation’s records study I also checked',
        '(dissertation, p. 123)',
      ],
      'the research map': ['(dissertation, p. 123)'],
      'How to read this site': [
        'In Study 2 of my dissertation, an LLM explained',
        'The count is on p. 123 of my dissertation.',
      ],
      'the dining-hall scene': ['(dissertation, p. 122)'],
      'the stored answer on sources': ['(dissertation, p. 122)'],
      'the stored answer on grounding': ['In Study 2 of his dissertation, nearly half', 'p. 123'],
      'the capability map': [
        'Both figures are in my dissertation: the 44.7% in Section 6.6.2 (p. 123) and Appendix D.4 (pp. 203–204), the 38.2% in Section 6.6.1 (p. 122)',
      ],
    };
    const places = Object.keys(PLACES).filter((place) => !place.startsWith('the background card'));
    expect(Object.keys(cites).sort()).toEqual(places.sort());
    for (const [place, words] of Object.entries(cites))
      for (const said of words) expect(PLACES[place], place).toContain(said);
  });

  it('say what "inferred" means as Jimmy words it, not as the site did before', () => {
    // The check looks at what each explanation showed (facts.md §5.2), so no page says that the
    // student's own material doesn't show a claim.
    for (const { file, text } of SITE)
      expect(text, file).not.toMatch(
        /student(?:’s|'s) (?:own )?(?:material|data) (?:does|did)(?:n’t|n't| not) show|not shown in the student|compares claims with what the student provided/,
      );
  });

  it('name the dissertation in the same paragraph, in words or digits', () => {
    // A figure can also be handed over by position: "Study 2, my IEEE ICALT 2026 paper, asks …",
    // then "The short answer from Study 2: … nearly half … was inferred".
    const figure = /44\.7%|38\.2%|nearly half/i;
    let seen = 0;
    for (const page of ['interest-identification.mdx', 'grounding.mdx']) {
      const body = read('src', 'content', 'themes', page).replace(/^---[\s\S]*?\n---\n/, '');
      expect(oneLine(body), page).not.toMatch(/Study 2, my IEEE ICALT 2026 paper/);
      for (const paragraph of body.split(/\n\s*\n/).filter((text) => figure.test(text))) {
        seen++;
        expect(oneLine(paragraph), page).toMatch(/dissertation/i);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(4);
    for (const id of ['study2', 'grounding']) expect(answer(id)).toMatch(/his dissertation/);
    // The line under the two learner scenes names the study, not the paper.
    for (const scene of SCENES.filter((item) => item.id === 'dorm' || item.id === 'dining')) {
      expect(scene.source, scene.id).toMatch(
        /^Sample student, synthetic\. Numbers from the dissertation/,
      );
      expect(scene.source, scene.id).not.toMatch(/ICALT/);
    }
    // On the capability map the count stands beside a link to the paper, so it says whose it is.
    for (const text of [card.key, card.chips.find((chip) => /1,130/.test(chip))!])
      expect(text).toMatch(/1,130 AI claims checked.*dissertation/);
    expect(card.skills['qualitative-coding']).toMatch(/one coder.*dissertation/);
    expect(card.skills['psychometrics-ux']).toMatch(/my dissertation/);
  });

  it('are never given to the conference paper', () => {
    let seen = 0;
    for (const { file, text } of SITE) {
      for (const sentence of text.split(/(?<=[.!?;:]['’”)]?)\s+(?=\S)/)) {
        if (!INFERRED.share.test(sentence) && !MISSING.share.test(sentence)) continue;
        seen++;
        expect(sentence, file).not.toMatch(/ICALT|conference paper/);
      }
    }
    expect(seen).toBeGreaterThan(8);
  });

  it('keep the one coder apart from the paper’s agreement figures', () => {
    expect(FACTS).toContain(
      'Who coded them: one coder, with no inter-rater reliability estimate (pp. 138–139).',
    );
    const agreement = card.more.filter((fact) => /κ/.test(fact));
    expect(agreement).toHaveLength(1);
    expect(agreement[0]).toMatch(
      /^One person sorted the 1,130 claims\. The agreement scores in my ICALT 2026 paper, κ = \.85 and \.88, are for other coding$/,
    );
    expect(strings(STUDY_CARDS.study2).join(' ')).toContain('One person sorted the units');
    expect(PLACES['/research/grounding/']).toContain('One person did the check');
    // No agreement figure anywhere else beside the two.
    for (const [place, text] of Object.entries(PLACES))
      if (place !== 'the capability map') expect(text, place).not.toMatch(/κ|kappa/i);
  });
});
