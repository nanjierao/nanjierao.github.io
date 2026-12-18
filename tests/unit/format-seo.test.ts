import { describe, expect, it } from 'vitest';
import {
  authorParts,
  formatDayRange,
  formatPartialDate,
  isSelf,
  joinAuthors,
} from '../../src/lib/format.ts';
import { canonicalUrl, jsonLdString, personJsonLd } from '../../src/lib/seo.ts';
import { ELSEWHERE } from '../../src/data/site.ts';

describe('author lists match facts.md §6', () => {
  it('joins two, many, and "et al." lists', () => {
    expect(joinAuthors(['Rao, N.', 'Chu, S. L.'])).toBe('Rao, N., & Chu, S. L.');
    expect(joinAuthors(['Rao, N.', 'Chu, S. L.', 'Chenore, R.'])).toBe(
      'Rao, N., Chu, S. L., & Chenore, R.',
    );
    expect(joinAuthors(['Rao, N.', 'et al.'])).toBe('Rao, N., et al.');
    expect(joinAuthors(['Rao, N.'])).toBe('Rao, N.');
    expect(authorParts(['A', 'B'])).toEqual([
      { before: '', name: 'A' },
      { before: ', & ', name: 'B' },
    ]);
  });

  it("recognizes Jimmy's name in both forms", () => {
    expect(isSelf('Rao, N.')).toBe(true);
    expect(isSelf('Rao, N. J.')).toBe(true);
    expect(isSelf('Rao, Z.')).toBe(false);
  });
});

describe('dates', () => {
  it('formats partial dates only as precisely as given', () => {
    expect(formatPartialDate('2026')).toBe('2026');
    expect(formatPartialDate('2026-10')).toBe('October 2026');
    expect(formatPartialDate('2026-11-19')).toBe('Nov 19, 2026');
  });

  it('formats day ranges', () => {
    expect(formatDayRange('2026-11-19', '2026-11-20')).toBe('Nov 19–20, 2026');
    expect(formatDayRange('2026-11-30', '2026-12-01')).toBe('Nov 30 – Dec 1, 2026');
    expect(formatDayRange('2026-11-19')).toBe('Nov 19, 2026');
  });
});

describe('SEO', () => {
  it('builds canonical URLs on nanjierao.github.io with trailing slashes', () => {
    expect(canonicalUrl('/')).toBe('https://nanjierao.github.io/');
    expect(canonicalUrl('/research/grounding')).toBe(
      'https://nanjierao.github.io/research/grounding/',
    );
    expect(canonicalUrl('/rss.xml')).toBe('https://nanjierao.github.io/rss.xml');
  });

  it('describes the Person with sameAs Scholar, LinkedIn, GitHub, ORCID, dblp, YouTube and Zhihu (D50, D117, D118)', () => {
    const person = personJsonLd();
    expect(person['@type']).toBe('Person');
    expect(person.name).toBe('Nanjie Rao');
    expect(person.alternateName).toEqual(['Nanjie (Jimmy) Rao', 'Jimmy Rao', '饶楠杰']);
    expect(person.sameAs).toEqual([
      'https://scholar.google.com/citations?user=EBetHqQAAAAJ',
      'https://www.linkedin.com/in/njraophd',
      'https://github.com/JimmyRaoUF',
      'https://orcid.org/0000-0002-6038-8807',
      'https://dblp.org/pid/252/6401.html',
      'https://www.youtube.com/@drluckydadredl',
      'https://www.zhihu.com/people/daozhu',
    ]);
    expect(ELSEWHERE.map((link) => link.id)).toEqual([
      'scholar',
      'linkedin',
      'github',
      'orcid',
      'dblp',
      'youtube',
      'zhihu',
    ]);
    // D70: the one public email address.
    expect(person.email).toBe('mailto:raon@ufl.edu');
    // facts.md §2 (Jimmy, Dec 15, 2026): the Ph.D. is conferred; the name itself carries no "Dr.".
    expect(person.honorificSuffix).toBe('Ph.D.');
    expect(person).not.toHaveProperty('honorificPrefix');
    const uf = {
      '@type': 'CollegeOrUniversity',
      name: 'University of Florida',
      url: 'https://www.ufl.edu/',
    };
    expect(person.alumniOf).toEqual(uf);
    expect(person.affiliation).toEqual(uf);
  });

  it('cannot close its script element', () => {
    expect(jsonLdString({ x: '</script><script>alert(1)</script>' })).not.toContain('</script>');
  });
});
