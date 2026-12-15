// The long-page skeleton (D111): what LongPage.astro needs from a page, and the helpers that
// work it out from the page's own data, so no page types its trail, contents or neighbours by
// hand.

/** A link with its words. */
export interface PageLink {
  href: string;
  label: string;
}

/** One line of a page's contents: a section's heading id and its words. */
export interface TocItem {
  id: string;
  text: string;
}

/** A heading as Astro's render() reports it for Markdown and MDX. */
export interface RenderedHeading {
  depth: number;
  slug: string;
  text: string;
}

/** The contents of a page: its own sections, in page order; a section is one h2. */
export function tocItems(
  ...parts: readonly (readonly (TocItem | RenderedHeading | false | null | undefined)[])[]
): TocItem[] {
  const items: TocItem[] = [];
  for (const part of parts) {
    for (const entry of part) {
      if (!entry) continue;
      if ('depth' in entry) {
        if (entry.depth === 2) items.push({ id: entry.slug, text: entry.text });
      } else items.push(entry);
    }
  }
  return items;
}

/** The pages before and after one in its section's order, as Previous and Next. */
export function neighbours<T>(
  list: readonly T[],
  index: number,
  link: (item: T) => PageLink,
): { prev?: PageLink; next?: PageLink } {
  const before = index > 0 ? list[index - 1] : undefined;
  const after = index >= 0 && index < list.length - 1 ? list[index + 1] : undefined;
  return {
    prev: before === undefined ? undefined : link(before),
    next: after === undefined ? undefined : link(after),
  };
}

/** "December 2026" from "2026-12-09": a page's last update, by month. */
export function updatedMonth(iso: string): string {
  const [year, month] = iso.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, 1)).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
