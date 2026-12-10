// Target size for overlapping targets (WCAG 2.5.8), as the word cloud checks its links as drawn.
import { describe, expect, it } from 'vitest';
import { coveredTargets, TARGET_SIZE, uncovered, type Box } from '../../src/lib/target-size.ts';

const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe('target size for overlapping targets (WCAG 2.5.8)', () => {
  it('asks for 24 px', () => {
    expect(TARGET_SIZE).toBe(24);
  });

  it('keeps a box no cover touches, and a box a cover only touches', () => {
    const target = box(0, 0, 100, 24);
    expect(uncovered(target, box(0, 30, 100, 24))).toEqual([target]);
    expect(uncovered(target, box(0, 24, 100, 24))).toEqual([target]);
    expect(uncovered(target, box(100, 0, 50, 24))).toEqual([target]);
  });

  it('leaves the largest free box on each side of a cover', () => {
    expect(uncovered(box(0, 0, 100, 40), box(40, 10, 20, 20))).toEqual([
      box(0, 0, 100, 10),
      box(0, 30, 100, 10),
      box(0, 0, 40, 40),
      box(60, 0, 40, 40),
    ]);
  });

  it('passes targets that only touch, and a 24 px target under a word drawn before it', () => {
    // The later target is drawn over the earlier one, so only the earlier one can be covered.
    expect(coveredTargets([box(0, 0, 80, 24), box(0, 24, 80, 24), box(80, 0, 30, 24)])).toEqual([]);
    expect(coveredTargets([box(0, 10, 80, 24), box(0, 0, 80, 24)])).toEqual([0]);
    expect(coveredTargets([box(0, 0, 80, 24), box(0, 10, 80, 24)])).toEqual([0]);
  });

  it('fails a 24 px target covered by half a pixel, as axe does', () => {
    // "teacher support tools" under "telepresence robot" before the fix: 23.6 px left.
    expect(coveredTargets([box(616, 2788.7, 235.9, 24), box(627, 2812.3, 324, 30)])).toEqual([0]);
    expect(coveredTargets([box(616, 2788.7, 235.9, 24), box(627, 2812.7, 324, 30)])).toEqual([]);
  });

  it('passes a tall word covered at its top and bottom while 24 px of it stay free', () => {
    // "HCI" (45 px type) with "LLM tutors" over its top corner and a phrase over its foot.
    const hci = box(640.6, 2542.5, 82.8, 45);
    const atop = box(600, 2508.5, 56.3, 38);
    const below = box(515.1, 2576.5, 479.9, 38);
    expect(coveredTargets([hci, atop, below])).toEqual([]);
    // A third word over its middle leaves no 24 px square.
    expect(coveredTargets([hci, atop, below, box(660, 2546.5, 40, 24)])).toEqual([0]);
  });

  it('finds the free square between two covers on the same side', () => {
    // Covers at the left and right ends leave the 40 px between them; then only 20 px.
    const target = box(0, 0, 100, 24);
    expect(coveredTargets([target, box(-10, 0, 40, 24), box(70, 0, 40, 24)])).toEqual([]);
    expect(coveredTargets([target, box(-10, 0, 50, 24), box(60, 0, 40, 24)])).toEqual([0]);
  });
});
