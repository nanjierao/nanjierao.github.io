// How long each part of a sketch scene's drawing takes at its normal speed (D68), in
// milliseconds. The scenes' script (sketch-scenes.ts) draws with these; the unit test of the
// scenes adds them up for every scene to check the line over the scene buttons, which says that
// each draws itself in under half a minute (Dec 11, 2026).
export const TIMING = {
  /** A region's lines and colors, where the drawing sets no time of its own. */
  region: 2600,
  /** The shortest stroke. */
  stroke: 40,
  /** The wire from a point of the drawing toward the panel. */
  wire: 700,
  /** The cards that travel along the wire; longer where one of them is held back. */
  cards: 1200,
  cardsHeld: 1700,
  /** Each row of the panel as it appears. */
  row: 380,
  /** The pause after each caption. */
  step: 450,
} as const;
