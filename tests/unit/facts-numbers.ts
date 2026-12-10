// "Every number the site shows is in content/facts.md" (CLAUDE.md content rule 1): the two
// helpers the copy checks share. A number is matched as written, so "69.8" needs "69.8" in
// facts.md and "1,130" needs "1,130", never a longer number that happens to contain it.

/**
 * Numbers as written: "69.8", ".34", "1,130", "12". A lone digit is left out unless `digits` is
 * set: in most copy it is a count on screen ("three", "4 × 4"), not a claim.
 */
export function numbersIn(text: string, { digits = false } = {}): string[] {
  return (text.match(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?|\.\d+)/g) ?? []).filter(
    (number) => digits || !/^\d$/.test(number),
  );
}

/** Whether facts.md has the number as written, not as part of a longer one. */
export function inFacts(number: string, facts: string): boolean {
  return new RegExp(`(?<![\\d.,])${number.replace(/[.]/g, '\\.')}(?![\\d])`).test(facts);
}
