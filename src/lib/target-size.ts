// Target size (WCAG 2.2, 2.5.8) for pointer targets that may overlap, as in the word cloud:
// a target passes when some 24 × 24 px square of it is not covered by a target drawn over it.
// axe's `target-size` rule measures a partly covered target the same way.

/** Smallest pointer target, in CSS px (WCAG 2.2, 2.5.8). */
export const TARGET_SIZE = 24;

/** An axis-aligned box in CSS px. A DOMRect fits, but copy it first: its sides are getters. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * What is left of `box` once `cover` lies over it: the largest free box on each side of the
 * cover, overlapping one another. Applied cover by cover, this keeps every largest free box.
 */
export function uncovered(box: Box, cover: Box): Box[] {
  if (
    cover.right <= box.left ||
    cover.left >= box.right ||
    cover.bottom <= box.top ||
    cover.top >= box.bottom
  )
    return [box];
  const free: Box[] = [];
  if (cover.top > box.top) free.push({ ...box, bottom: cover.top });
  if (cover.bottom < box.bottom) free.push({ ...box, top: cover.bottom });
  if (cover.left > box.left) free.push({ ...box, right: cover.left });
  if (cover.right < box.right) free.push({ ...box, left: cover.right });
  return free;
}

/**
 * The targets, by index, that keep no free 24 px square. Targets are given in paint order: each
 * is drawn over the ones before it, as positioned siblings without a z-index are.
 */
export function coveredTargets(targets: Box[], size = TARGET_SIZE): number[] {
  const covered: number[] = [];
  targets.forEach((target, index) => {
    let free = [target];
    for (const cover of targets.slice(index + 1))
      free = free.flatMap((part) => uncovered(part, cover));
    if (!free.some((part) => part.right - part.left >= size && part.bottom - part.top >= size))
      covered.push(index);
  });
  return covered;
}
