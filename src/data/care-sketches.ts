// Line drawings for the publication timeline's marked years (D83): SVG path data on a canvas 84
// units tall, drawn for the site in the spirit of the home page's sketch scenes. Only objects
// and an adult's hands are drawn. Nothing in a drawing is text.
//
// Each drawing is a list of groups. A group that moves names its motion (`move`, a class the
// component's CSS animates) and the point it turns about (`origin`). Lines draw themselves in the
// order they are listed; pale fills fade in after the lines.

export type CareSketchId = 'stroller' | 'book' | 'blocks';

export interface CareShape {
  d: string;
  /** Line weight; left out for a fill. */
  stroke?: 'ink' | 'thin';
  /** A pale fill under the lines, a lamp's light (the warm fill, half mixed into the page), or
   *  the page's own background (a page that turns over). */
  fill?: 'warm' | 'light' | 'rose' | 'screen' | 'page';
}

export interface CareGroup {
  /** The motion this group plays once the lines are drawn. A road is drawn dashed. */
  move?: 'wheel' | 'road' | 'ride' | 'leaf' | 'thumb' | 'topple';
  /** The point it turns or scales about, in drawing units. */
  origin?: [x: number, y: number];
  shapes: CareShape[];
}

export interface CareSketch {
  width: number;
  groups: CareGroup[];
}

export const CARE_SKETCH_HEIGHT = 84;

/** A wheel at (x, y): rim, two spokes and the hub. */
function wheel(x: number, y: number): CareShape[] {
  return [
    {
      d: `M${x + 10} ${y} C ${x + 10} ${y + 5.6}, ${x + 5.6} ${y + 10}, ${x} ${y + 10} C ${x - 5.6} ${y + 10}, ${x - 10} ${y + 5.6}, ${x - 10} ${y} C ${x - 10} ${y - 5.6}, ${x - 5.6} ${y - 10}, ${x} ${y - 10} C ${x + 5.8} ${y - 10}, ${x + 10.2} ${y - 5.4}, ${x + 9.8} ${y + 0.8}`,
      stroke: 'ink',
    },
    {
      d: `M${x} ${y - 7.5} L${x} ${y + 7.5} M${x - 7.5} ${y} L${x + 7.5} ${y}`,
      stroke: 'thin',
    },
  ];
}

export const CARE_SKETCHES: Record<CareSketchId, CareSketch> = {
  // A stroller on a walk, its hood up, pushed by an adult's hand. The wheels turn and the road
  // slides past; the stroller rides gently on its springs.
  stroller: {
    width: 124,
    groups: [
      {
        shapes: [{ d: 'M22 80.6 C 46 80, 86 81.2, 122 80.4', stroke: 'thin' }],
      },
      // Dashes along the road, a quarter of a wheel's rim apart, that slide past as it turns.
      { move: 'road', shapes: [{ d: 'M22 83 L122 83', stroke: 'thin' }] },
      { move: 'wheel', origin: [46, 70], shapes: wheel(46, 70) },
      { move: 'wheel', origin: [98, 70], shapes: wheel(98, 70) },
      {
        move: 'ride',
        shapes: [
          // The hood, up, folded in three.
          { d: 'M34.6 35 C 34.2 20, 47 8.4, 62.4 8 L 62 35 Z', fill: 'warm' },
          // The body: a deep tub with a rim.
          { d: 'M32 35 C 32 47, 40 55, 54 55 L 96 55 C 108 55, 115 47, 114 35', stroke: 'ink' },
          { d: 'M30 35 C 58 34, 88 35.6, 116 34.4', stroke: 'ink' },
          { d: 'M34.6 35 C 34.2 20, 47 8.4, 62.4 8 L 62 35', stroke: 'ink' },
          { d: 'M61 34 L39.6 22 M61 34 L49.4 12.6', stroke: 'thin' },
          // Crossed springs down to the wheels.
          { d: 'M52 55 C 64 60, 82 64, 98 70 M92 55 C 80 60, 62 64, 46 70', stroke: 'thin' },
          // The handle, and the hand on it.
          { d: 'M33 42 C 29 35, 25 28, 21 21', stroke: 'ink' },
          {
            d: 'M-2 6 C 4 9, 9 12, 13 14.4 C 16.4 11.4, 22.6 11.8, 25 15.4 C 27 18.4, 26 23, 22 24.8 C 18.4 26.2, 13.6 25.4, 10.6 23.2 C 6.6 21, 1 18.4, -3 16.6 Z',
            fill: 'page',
          },
          { d: 'M13 14.4 C 9 12, 4 9, -2 6 M10.6 23.2 C 6.6 21, 1 18.4, -3 16.6', stroke: 'ink' },
          {
            d: 'M13 14.4 C 16.4 11.4, 22.6 11.8, 25 15.4 C 27 18.4, 26 23, 22 24.8 C 18.4 26.2, 13.6 25.4, 10.6 23.2',
            stroke: 'ink',
          },
          { d: 'M19.6 15.8 C 22.2 16.8, 23 19.4, 22 21.8 M6.4 10.4 L3.6 18.6', stroke: 'thin' },
        ],
      },
    ],
  },

  // A picture book at bedtime, held open in two hands under a small lamp, the moon outside. A
  // page turns over.
  book: {
    width: 100,
    groups: [
      {
        shapes: [
          // The lamp's light, inside the drawing's edge, then the lamp on its table.
          { d: 'M6 31 L25.6 31 L36 58 L0.6 58 Z', fill: 'light' },
          { d: 'M9 15 L22.5 14.6 L28 30.6 L3.6 31 Z', stroke: 'ink' },
          { d: 'M15.8 31 L15.6 59.5 M8 62 C 9 59, 22 59, 23.6 62', stroke: 'ink' },
          { d: 'M1 62.6 C 8 62.2, 16 62.8, 24 62.4', stroke: 'thin' },
          // The moon and a star: a four-point twinkle, up and to the left of the moon.
          {
            d: 'M90 6 C 84 7.5, 82.4 15.5, 88 19 C 82 20.4, 77.4 15, 79.4 10 C 81 6.4, 85.6 4.6, 90 6 Z',
            stroke: 'thin',
          },
          {
            d: 'M70 3.5 C 70.35 6, 71 6.65, 73.5 7 C 71 7.35, 70.35 8, 70 10.5 C 69.65 8, 69 7.35, 66.5 7 C 69 6.65, 69.65 6, 70 3.5 Z',
            stroke: 'thin',
          },
        ],
      },
      {
        shapes: [
          // The open book: two pages, the spine, and the cover under them.
          { d: 'M62 37 C 55 33, 46 33, 39 36 L37 62 C 45 59.5, 55 59.5, 62 63', stroke: 'ink' },
          { d: 'M62 37 C 69 33, 78 33, 85 36 L87 62 C 79 59.5, 69 59.5, 62 63 Z', stroke: 'ink' },
          { d: 'M62 37 L62 63', stroke: 'thin' },
          {
            d: 'M37 62 L36 65 C 46 62.6, 55 62.6, 62 66.4 C 69 62.6, 78 62.6, 88 65 L87 62',
            stroke: 'thin',
          },
          // A picture on the left page: a house on a hill.
          {
            d: 'M44 53 L44 45.6 L50 40.4 L56 45.6 L56 53 M49 53 L49 49 L51.6 49 L51.6 53',
            stroke: 'thin',
          },
          { d: 'M40.6 55.4 C 46 52.6, 54 52.4, 59.4 54.8', stroke: 'thin' },
        ],
      },
      {
        move: 'leaf',
        origin: [62, 50],
        shapes: [
          { d: 'M62 37 C 69 33, 78 33, 85 36 L87 62 C 79 59.5, 69 59.5, 62 63 Z', fill: 'page' },
          { d: 'M62 37 C 69 33, 78 33, 85 36 L87 62 C 79 59.5, 69 59.5, 62 63', stroke: 'ink' },
          { d: 'M66 42.5 L82 41.6 M66 47.5 L81.4 47 M66 52.5 L77 52', stroke: 'thin' },
        ],
      },
      {
        // The left hand, its thumb on the page, and its cuff.
        shapes: [
          {
            d: 'M26 86 C 27.5 77, 30 68, 33 62 C 34.6 58.6, 37.4 56.4, 40.6 56.6 C 43.6 56.79, 44.6 59.6, 42.6 61.2 C 40.8 62.6, 39 63.4, 38.4 65.4 C 37.6 70, 38 78, 39 86 Z',
            fill: 'page',
          },
          {
            d: 'M26 86 C 27.5 77, 30 68, 33 62 C 34.6 58.6, 37.4 56.4, 40.6 56.6 C 43.6 56.79, 44.6 59.6, 42.6 61.2 C 40.8 62.6, 39 63.4, 38.4 65.4 C 37.6 70, 38 78, 39 86',
            stroke: 'ink',
          },
          { d: 'M26.8 78.6 C 30.5 79.6, 35 79.6, 38.6 78.6', stroke: 'thin' },
        ],
      },
      {
        // The right hand, which lifts the page's corner.
        move: 'thumb',
        shapes: [
          {
            d: 'M98 86 C 96.5 77, 94 68, 91 62 C 89.4 58.6, 86.6 56.4, 83.4 56.6 C 80.4 56.79, 79.4 59.6, 81.4 61.2 C 83.2 62.6, 85 63.4, 85.6 65.4 C 86.4 70, 86 78, 85 86 Z',
            fill: 'page',
          },
          {
            d: 'M98 86 C 96.5 77, 94 68, 91 62 C 89.4 58.6, 86.6 56.4, 83.4 56.6 C 80.4 56.79, 79.4 59.6, 81.4 61.2 C 83.2 62.6, 85 63.4, 85.6 65.4 C 86.4 70, 86 78, 85 86',
            stroke: 'ink',
          },
          { d: 'M97.2 78.6 C 93.5 79.6, 89 79.6, 85.4 78.6', stroke: 'thin' },
        ],
      },
    ],
  },

  // Building blocks: three stacked. The top one rocks, tips off and fades as it falls, then
  // drops back onto the stack. The floor ends just past the stack; the room to its right is
  // where the block falls.
  blocks: {
    width: 66,
    groups: [
      { shapes: [{ d: 'M3 80.6 C 18 80.2, 34 80.9, 47 80.5', stroke: 'thin' }] },
      {
        shapes: [
          { d: 'M12.2 80.2 L12 60 L17 56 L37 55.6 L37.4 76 L32.4 80 Z', fill: 'warm' },
          { d: 'M12 60 L32 59.6 L32.4 80 L12.2 80.2 Z', stroke: 'ink' },
          { d: 'M12 60 L17 56 L37 55.6 L32 59.6 M37 55.6 L37.4 76 L32.4 80', stroke: 'ink' },
          { d: 'M17 76 L22 64 L27 76 M19 71.6 L25 71.6', stroke: 'thin' },
        ],
      },
      {
        shapes: [
          { d: 'M14 60 L14 40 L19 36 L39 35.8 L39 56 L34 59.7 Z', fill: 'screen' },
          { d: 'M14 40 L34 39.8 L34 59.7 L14 60 Z', stroke: 'ink' },
          { d: 'M14 40 L19 36 L39 35.8 L34 39.8 M39 35.8 L39 56 L34 59.7', stroke: 'ink' },
          {
            d: 'M20 44 L20 56 M20 44 C 26.5 44, 26.5 50, 20 50 C 27.5 50, 27.5 56, 20 56',
            stroke: 'thin',
          },
        ],
      },
      {
        move: 'topple',
        origin: [31, 40],
        shapes: [
          { d: 'M11 40 L11 20.2 L16 16.2 L36 16 L36 36 L31 40 Z', fill: 'rose' },
          { d: 'M11 20.2 L31 20 L31 40 L11 40 Z', stroke: 'ink' },
          { d: 'M11 20.2 L16 16.2 L36 16 L31 20 M36 16 L36 36 L31 40', stroke: 'ink' },
          { d: 'M26 25.5 C 22 22.5, 16 25, 16 30 C 16 35, 22 37.5, 26 34.5', stroke: 'thin' },
        ],
      },
    ],
  },
};
