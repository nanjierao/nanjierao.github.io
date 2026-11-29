// The Teaching page (D88): every row, the intro, the line below the table and the Mentoring
// lines are content/facts.md §8 and §9 as Jimmy gave them on Nov 29, 2026; the intro's counts
// follow the rows; nothing on the page uses an em dash; and the facts he dropped stay off the
// teaching data, the CV's list and the draft Q&A answer.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import {
  EARLIER_TEACHING,
  TEACHING_ASSISTANT,
  TEACHING_INTERESTS,
  TEACHING_MENTORING,
  TIMELINE,
  teachingCourses,
} from '../../src/data/cv.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (...parts: string[]) => readFileSync(join(ROOT, ...parts), 'utf8');
const FACTS = read('content', 'facts.md');
const TEACHING = FACTS.slice(FACTS.indexOf('## 8. Teaching'), FACTS.indexOf('## 9. Mentoring'));
const MENTORING = FACTS.slice(FACTS.indexOf('## 9. Mentoring'), FACTS.indexOf('## 10. Honors'));
/** A section on one line, for sentences that wrap in facts.md. */
const oneLine = (text: string) => text.replace(/\s+/g, ' ');
/** The site uses typographic quotes and apostrophes; facts.md uses straight ones. */
const plain = (text: string) => text.replace(/’/g, "'").replace(/[“”]/g, '"');

const ta = TEACHING_ASSISTANT;
const LEDE = `${ta.role}, ${ta.where}, ${ta.when}. ${ta.summary}`;

/** The rows of the table in facts.md §8, cell by cell. */
function factsRows(): Array<Record<string, string>> {
  const lines = TEACHING.split('\n').filter((line) => line.startsWith('|'));
  const cells = (line: string) =>
    line
      .slice(1, -1)
      .split('|')
      .map((cell) => cell.trim());
  const [header, , ...rows] = lines;
  const names = cells(header!);
  return rows.map((row) => Object.fromEntries(cells(row).map((cell, i) => [names[i], cell])));
}

/** "Fall 2026" → a number that grows with time: Spring, Summer and Fall of each year. */
function termOrder(term: string): number {
  const match = /^(Spring|Summer|Fall) (\d{4})$/.exec(term);
  expect(match, term).not.toBeNull();
  return Number(match![2]) * 3 + ['Spring', 'Summer', 'Fall'].indexOf(match![1]!);
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
NUMBER_WORDS.push('nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen');

describe('the Teaching page (D88)', () => {
  it('takes its intro, rows, line below the table and Mentoring lines from facts.md', () => {
    expect(LEDE).toBe(
      'Teaching Assistant, CISE, University of Florida, Fall 2021 to Fall 2026. Eight courses over eleven semesters.',
    );
    expect(oneLine(TEACHING)).toContain(`"${LEDE}"`);
    expect(oneLine(TEACHING)).toContain(`"${ta.across}"`);
    expect(ta.across).toBe(
      'Across these courses: grading, office hours, discussion sections, exam review.',
    );
    expect(TEACHING).toContain('(Jimmy, Nov 29, 2026; D88)');
    expect(
      ta.rows.map((row) => ({
        Term: row.term,
        Course: `${row.code} ${row.title}`,
        Instructor: row.instructor ?? '',
        Notes: row.notes,
      })),
    ).toEqual(factsRows());
    for (const line of TEACHING_MENTORING) expect(oneLine(MENTORING)).toContain(plain(line));
    expect(MENTORING).toContain('(Jimmy, Nov 29, 2026; D88)');
    expect(TEACHING_MENTORING.map(plain)).toEqual([
      "Mentor undergraduate, master's and PhD students on research projects, from study design to analysis.",
      'Spring 2022: graduate mentor, UF CURE undergraduate research course (EGN 4912, "Understanding Learning on the Web").',
    ]);
  });

  it('counts in the intro what the rows hold: 14 rows, 8 courses, 11 terms', () => {
    const courses = new Set(ta.rows.map((row) => `${row.code} ${row.title}`));
    const terms = new Set(ta.rows.map((row) => row.term));
    expect(ta.rows).toHaveLength(14);
    expect(courses.size).toBe(8);
    expect(terms.size).toBe(11);
    const [, courseWord, termWord] = /^(\w+) courses over (\w+) semesters\.$/.exec(ta.summary)!;
    expect(NUMBER_WORDS.indexOf(courseWord!.toLowerCase())).toBe(courses.size);
    expect(NUMBER_WORDS.indexOf(termWord!.toLowerCase())).toBe(terms.size);
    // CIS 4930 is a number for several courses: two of them here.
    expect(new Set(ta.rows.map((row) => row.code)).size).toBe(7);
  });

  it('lists the rows newest first, from the first term to the last the intro names', () => {
    const order = ta.rows.map((row) => termOrder(row.term));
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeLessThanOrEqual(order[i - 1]!);
    expect(ta.when).toBe(`${ta.rows.at(-1)!.term} to ${ta.rows[0]!.term}`);
    // Three cells Jimmy left blank stay blank: no dash, no placeholder.
    expect(ta.rows.filter((row) => row.instructor === undefined)).toHaveLength(3);
    for (const row of ta.rows) expect(row.instructor ?? 'x').not.toMatch(/^[-–—\s]*$/);
  });

  it('keeps Before UF and Teaching interests as they were', () => {
    expect(EARLIER_TEACHING).toEqual([
      'English teacher (part-time) in an after-school program during my undergraduate studies: a class of six elementary-school students for a year and a half.',
      'Tutor in English, mathematics, and science for elementary, middle, and high school students (2012–2016).',
    ]);
    expect(TEACHING_INTERESTS).toEqual([
      'Programming and data structures',
      'HCI and human-centered design',
      'Research methods',
      'Prototyping and physical computing (Arduino, 3D printing, Fusion 360)',
      'AI literacy and checking what AI tools assert',
    ]);
  });

  it('uses no em dash in its data or its template', () => {
    const data = JSON.stringify([ta, TEACHING_MENTORING, EARLIER_TEACHING, TEACHING_INTERESTS]);
    expect(data).not.toContain('—');
    const page = read('src', 'pages', 'teaching.astro');
    expect(page).not.toContain('—');
    expect(page).not.toMatch(/co-taught|TODO|VERIFY|DRAFT/);
    expect(page).toMatch(/^\s*noEmDash$/m);
  });
});

describe('the teaching facts Jimmy dropped (D88)', () => {
  const DROPPED = /CAP 5100|CAP 5108|Canvas|co-taught|Aug 2018|since 2018|2018–present/i;

  it('are off the teaching data, the CV timeline and the draft Q&A answer', () => {
    expect(JSON.stringify([ta, TEACHING_MENTORING, teachingCourses()])).not.toMatch(DROPPED);
    const timeline = TIMELINE.find((group) => group.group === 'Teaching')!.items.find((item) =>
      item.label.startsWith('Teaching assistant'),
    )!;
    expect(timeline).toEqual({
      label: 'Teaching assistant, UF CISE',
      start: '2021',
      end: '2026',
      when: '2021–2026',
    });
    const qa = (
      parseYaml(read('content', 'qa-library.yaml')) as { items: Array<{ id: string; a: string }> }
    ).items.find((item) => item.id === 'teaching')!;
    expect(qa.a).not.toMatch(DROPPED);
    expect(qa.a).toContain('Fall 2021 to Fall 2026');
    expect(read('docs', 'SITE_PLAN.md')).not.toMatch(/co-taught/);
  });

  it('are recorded in facts.md as dropped, with what this file said before', () => {
    expect(oneLine(TEACHING)).toContain(
      'this file said "Teaching Assistant, UF CISE, Aug 2018 – present" until then.',
    );
    expect(oneLine(TEACHING)).toMatch(
      /CAP 5100 .+ CAP 5108 .+ Canvas API .+ dropped from the site/,
    );
    // The word cloud's COP 3530 blurb still rests on these.
    expect(oneLine(TEACHING)).toContain('about 150 students in total');
    expect(oneLine(TEACHING)).toContain('office hours in person and on Zoom at the same time');
  });
});

describe('the CV’s teaching list (D88)', () => {
  it('gives each course once, with its terms newest first', () => {
    expect(
      teachingCourses().map(
        (course) => `${course.code} ${course.title}: ${course.terms.join(', ')}`,
      ),
    ).toEqual([
      'COP 3530 Data Structures and Algorithms: Fall 2026',
      'CIS 4360 Computer and Info Security: Fall 2026, Spring 2026',
      'CIS 4362 Intro to Cryptology: Summer 2026, Summer 2025',
      'CIS 4930 Enterprise Software Engineering: Fall 2025, Spring 2024, Spring 2023',
      'CAP 5771 Intro to Data Science (graduate): Spring 2025',
      'CGS 3065 Legal and Social Issues: Fall 2023, Fall 2022, Fall 2021',
      'CAP 4770 Intro to Data Science: Spring 2023',
      'CIS 4930 Intro to Machine Learning: Fall 2021',
    ]);
  });
});
