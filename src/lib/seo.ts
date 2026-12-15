import { ELSEWHERE, PERSON, SITE_URL } from '../data/site.ts';

/** Canonical URL on https://nanjierao.github.io, with the trailing slash GitHub Pages serves. */
export function canonicalUrl(pathname: string): string {
  let path = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const last = path.split('/').at(-1) ?? '';
  if (!last.includes('.') && !path.endsWith('/')) path = `${path}/`;
  return new URL(path, SITE_URL).href;
}

/** The University of Florida, as schema.org names a university. */
const UF = {
  '@type': 'CollegeOrUniversity',
  name: 'University of Florida',
  url: 'https://www.ufl.edu/',
} as const;

/**
 * JSON-LD `Person` (SITE_PLAN §12, D50, D70): sameAs Google Scholar, GitHub, YouTube, Zhihu, and
 * the public email address. The Ph.D. was conferred in December 2026 (facts.md §2), so the
 * person carries it as a suffix and the university as the school he graduated from.
 */
export function personJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: PERSON.scholarlyName,
    alternateName: [PERSON.displayName, PERSON.alternateName, PERSON.chineseName],
    givenName: PERSON.givenName,
    familyName: PERSON.familyName,
    honorificSuffix: 'Ph.D.',
    url: `${SITE_URL}/`,
    ...(PERSON.email ? { email: `mailto:${PERSON.email}` } : {}),
    jobTitle: 'Human-computer interaction researcher',
    affiliation: UF,
    alumniOf: UF,
    sameAs: ELSEWHERE.map((link) => link.href),
  };
}

/** Serialize JSON-LD for a <script> element without letting content close the tag. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** A page's trail (D111), as search engines read breadcrumbs: Home, the section, the page. */
export function breadcrumbJsonLd(
  trail: readonly { href: string; label: string }[],
  current: { href: string; label: string },
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [...trail, current].map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: canonicalUrl(item.href),
    })),
  };
}
