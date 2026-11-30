// The painter of Sea life (D80, D84): in each margin a painted ocean wall (a lavender sky lit
// violet from above, far hills in the haze, a dark navy band of waves, deep blue water down to a
// teal floor) with a crowd of paper cut-outs on it, colored as visitors color them (crayon,
// scribbles, marker, stripes, dots, googly eyes), each cut a little outside its printed line and
// casting a soft shadow; the carriers, one cut-out per work, as images of their own; and the
// band's small ocean window on phones. It returns still images (a JPEG for a wall, PNGs for the
// cut-outs), painted in a worker where it can be (sea-worker.ts), else on the page's thread,
// yielding between steps (art.ts). The shapes are drawn for the site from simple curves: nothing is traced or
// copied from the photos of the wall that gave the idea (D81 credits the work).
import {
  any,
  between,
  blobOf,
  canvas,
  clamp,
  mix,
  random,
  reseed,
  rgb,
  round,
  TAU,
  toRGB,
  WHITE,
  type Ctx,
  type Job,
  type Painted,
  type Part,
  type Pause,
  type RGB,
  type Sprite,
} from './kit.ts';

type Eye = [number, number, number];
interface Shape {
  w: number;
  h: number;
  /** 0 swims level, head to the left; 1 stands upright; 2 may face any way. */
  turn: 0 | 1 | 2;
  /** Its size against the crowd's base size. */
  k: number;
  /** The outline (the printed line), its fins or limbs as a second region, and its details. */
  d: string;
  f?: string;
  eyes: Eye[];
  lines: string;
  smile?: string;
  /** Where a carrier's pin goes, away from the face. */
  pin?: [number, number];
}

/** A tapered limb along a cubic curve [x0 y0 x1 y1 x2 y2 x3 y3], from width a to width b. */
function limb(c: number[], a: number, b: number): string {
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const u = 1 - t;
    const at = (k: number) =>
      u * u * u * c[k]! +
      3 * u * u * t * c[k + 2]! +
      3 * u * t * t * c[k + 4]! +
      t * t * t * c[k + 6]!;
    const slope = (k: number) =>
      3 * u * u * (c[k + 2]! - c[k]!) +
      6 * u * t * (c[k + 4]! - c[k + 2]!) +
      3 * t * t * (c[k + 6]! - c[k + 4]!);
    const dx = slope(0);
    const dy = slope(1);
    const n = (a + (b - a) * t) / 2 / (Math.hypot(dx, dy) || 1);
    left.push(`${round(at(0) - dy * n)} ${round(at(1) + dx * n)}`);
    right.unshift(`${round(at(0) + dy * n)} ${round(at(1) - dx * n)}`);
  }
  return `M${left.join('L')}L${right.join('L')}Z`;
}

/** A five-armed star with rounded tips. */
function starShape(cx: number, cy: number, outer: number, inner: number): string {
  const s = Math.PI / 5;
  const reach = 2 * outer - inner * Math.cos(s);
  const at = (r: number, a: number) =>
    `${round(cx + r * Math.cos(a))} ${round(cy + r * Math.sin(a))}`;
  let d = `M${at(inner, -Math.PI / 2 - s)}`;
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + 2 * s * k;
    d += `Q${at(reach, a)} ${at(inner, a + s)}`;
  }
  return `${d}Z`;
}

const mirror = (points: number[]) => points.map((v, i) => (i % 2 ? v : 100 - v));
const arms = Array.from({ length: 8 }, (_, i) => {
  const x0 = 33 + i * 4.9;
  const x3 = 50 + (i - 3.5) * 12.5;
  const y3 = 93 - Math.abs(i - 3.5) * 7;
  const hook = i < 4 ? 9 : -9;
  return limb(
    [x0, 44, x0 + (x3 - x0) * 0.1, 66, x3 - hook * 1.6, y3 - 22, x3 + hook * 0.4, y3],
    8.5,
    2.2,
  );
}).join('');
const tentacles = Array.from({ length: 5 }, (_, j) => {
  const x = 16 + j * 12;
  const sway = j % 2 ? 7 : -7;
  return limb([x, 37, x + sway, 54, x - sway, 72, x + sway * 0.4, 96 - (j % 2) * 9], 5, 1.4);
}).join('');
const legs =
  [
    [27, 46, 16, 47, 9, 53, 4, 63],
    [28, 52, 18, 57, 12, 65, 11, 75],
    [33, 57, 26, 64, 22, 71, 23, 79],
  ]
    .flatMap((leg) => [limb(leg, 5, 2), limb(mirror(leg), 5, 2)])
    .join('') +
  'M31 31C22 29 14 22 14 14C14 6 22 2 28 4L24 12L32 10C34 16 35 24 36 29ZM69 31C78 29 86 22 86 14C86 6 78 2 72 4L76 12L68 10C66 16 65 24 64 29Z' +
  limb([44, 30, 43, 24, 42, 20, 41, 16], 3, 2.4) +
  limb([56, 30, 57, 24, 58, 20, 59, 16], 3, 2.4);
const fins = 'M30 8C34-1 50-2 58 8ZM38 55C40 61 47 63 52 60C50 58 48 56 46 55Z';
const flippers =
  'M5 40C5 33 10 30 16 30C21 30 25 34 28 38V42C25 46 21 50 16 50C10 50 5 47 5 40ZM37 25C39 13 49 4 63 1C61 9 57 17 51 24ZM37 55C39 67 49 76 63 79C61 71 57 63 51 56ZM71 28C77 21 84 19 89 21C85 28 80 32 75 34ZM71 52C77 59 84 61 89 59C85 52 80 48 75 46ZM78 37L93 40L78 43Z';
const horse =
  'M24 11L5 13C3 14 3 18 5 19L24 20ZM28 6L32 0L36 5ZM40 38C48 36 53 42 50 51C47 49 44 47 40 45Z';

const SHAPES: Record<string, Shape> = {
  fish: {
    pin: [54, 20],
    w: 100,
    h: 60,
    turn: 0,
    k: 1,
    d: `M4 31C9 11 31 3 53 7C65 10 72 17 76 25L92 11C96 8 99 11 97 16L91 31L97 46C99 51 96 54 92 51L76 37C72 47 64 54 52 56C30 59 9 51 4 31Z${fins}`,
    f: `M74 24L92 11C96 8 99 11 97 16L91 31L97 46C99 51 96 54 92 51L74 38Z${fins}`,
    eyes: [[17, 26, 5]],
    lines: 'M27 13Q35 31 27 49M84 23L80 31L84 39M5 32L10 33.5',
  },
  round: {
    w: 100,
    h: 64,
    turn: 0,
    k: 0.9,
    d: 'M6 32C6 13 22 3 42 3C60 3 72 14 75 26L91 14C95 12 97 14 96 18L92 32L96 46C97 50 95 52 91 50L75 38C72 50 60 61 42 61C22 61 6 51 6 32Z',
    f: 'M73 25L91 14C95 12 97 14 96 18L92 32L96 46C97 50 95 52 91 50L73 39Z',
    eyes: [[24, 24, 5.5]],
    lines: 'M38 7Q48 32 38 57M11 39Q15 42 20 40',
  },
  angel: {
    w: 90,
    h: 86,
    turn: 0,
    k: 0.95,
    d: 'M6 43C8 30 18 20 32 16C36 8 42 2 50 0C50 8 52 14 56 18C64 24 70 32 72 40L86 30C88 38 88 48 86 56L72 46C70 54 64 62 56 68C52 72 50 78 50 86C42 84 36 78 32 70C18 66 8 56 6 43Z',
    f: 'M70 41L86 30C88 38 88 48 86 56L70 45ZM32 16C36 8 42 2 50 0C50 8 52 14 56 18ZM56 68C52 72 50 78 50 86C42 84 36 78 32 70Z',
    eyes: [[20, 38, 4.5]],
    lines: 'M30 22Q37 43 30 64M8 45L14 46',
  },
  turtle: {
    pin: [54, 28],
    w: 96,
    h: 80,
    turn: 0,
    k: 1.2,
    d: `M26 40C26 25 38 18 54 18C70 18 80 27 80 40C80 53 70 62 54 62C38 62 26 55 26 40Z${flippers}`,
    f: flippers,
    eyes: [[13, 37, 3.6]],
    lines:
      'M45 40L49.5 31.5H58.5L63 40L58.5 48.5H49.5ZM49.5 31.5L46 21.5M58.5 31.5L62 21.5M63 40H79M58.5 48.5L62 58.5M49.5 48.5L46 58.5M45 40H27',
  },
  manta: {
    w: 100,
    h: 100,
    turn: 2,
    k: 1.3,
    d: 'M42 10C40 4 36 2 33 5C35 9 37 12 40 14C28 16 12 24 1 38C14 39 28 43 39 52C44 57 46 62 47 66L49 99H51L53 66C54 62 56 57 61 52C72 43 86 39 99 38C88 24 72 16 60 14C63 12 65 9 67 5C64 2 60 4 58 10C53 8 47 8 42 10Z',
    eyes: [
      [42, 16, 3],
      [58, 16, 3],
    ],
    lines: 'M43 31Q50 34 57 31M44 36Q50 39 56 36M14 33Q30 30 40 21M86 33Q70 30 60 21',
    smile: 'M45 21Q50 24 55 21',
  },
  star: {
    pin: [50, 16],
    w: 100,
    h: 96,
    turn: 2,
    k: 0.85,
    d: starShape(50, 52, 47, 19),
    eyes: [
      [44, 47, 4],
      [56, 47, 4],
    ],
    lines: '',
    smile: 'M45 57Q50 61 55 57',
  },
  octopus: {
    pin: [50, 11],
    w: 100,
    h: 100,
    turn: 1,
    k: 1,
    d: `M50 4C66 4 76 16 76 30C76 40 70 46 64 50H36C30 46 24 40 24 30C24 16 34 4 50 4Z${arms}`,
    f: arms,
    eyes: [
      [42, 27, 4.5],
      [58, 27, 4.5],
    ],
    lines: '',
    smile: 'M44 37Q50 41 56 37',
  },
  seahorse: {
    w: 64,
    h: 100,
    turn: 1,
    k: 0.95,
    d: `M18 15C18 8 24 4 31 4C38 4 43 9 43 15C43 21 38 26 31 26C24 26 18 21 18 15Z${horse}${limb([32, 20, 50, 32, 16, 54, 30, 70], 19, 9)}${limb([30, 68, 36, 92, 12, 96, 15, 82], 9, 2.2)}`,
    f: horse,
    eyes: [[29, 13, 3.4]],
    lines: 'M25 40L30 41M24 46H29M25 52L30 51M27 58L31 56',
  },
  dolphin: {
    w: 100,
    h: 56,
    turn: 0,
    k: 1.1,
    d: 'M2 33L14 29C22 18 38 12 56 13L63 2C66 8 67 13 67 17C77 21 85 27 89 33L98 25C99 31 97 37 93 41L99 49C93 49 89 46 87 42C77 44 64 45 52 44L45 53C43 49 41 46 40 44C27 42 17 39 11 37L2 37Z',
    f: 'M56 13L63 2C66 8 67 13 67 17ZM88 34L98 25C99 31 97 37 93 41L99 49C93 49 89 46 87 42ZM52 44L45 53C43 49 41 46 40 44Z',
    eyes: [[20, 28, 2.8]],
    lines: 'M3 35L12 34M30 42Q50 46 70 41',
  },
  whale: {
    pin: [54, 15],
    w: 100,
    h: 54,
    turn: 0,
    k: 1.35,
    d: 'M3 28C3 12 18 5 40 5C60 5 72 12 81 21L93 12C97 15 98 20 94 26C98 31 97 37 93 40L81 32C72 42 58 49 40 49C18 49 3 43 3 28Z',
    f: 'M79 22L93 12C97 15 98 20 94 26C98 31 97 37 93 40L79 32Z',
    eyes: [[18, 30, 3]],
    lines: 'M6 36Q22 42 42 40M14 43Q28 47 44 45',
  },
  jelly: {
    pin: [40, 10],
    w: 80,
    h: 100,
    turn: 1,
    k: 0.95,
    d: `M6 38C6 16 22 3 40 3C58 3 74 16 74 38C71 42 66 42 63 38C60 42 54 42 51 38C48 42 42 42 39 38C36 42 30 42 27 38C24 42 18 42 15 38C12 42 8 42 6 38Z${tentacles}`,
    f: tentacles,
    eyes: [
      [32, 24, 3.6],
      [48, 24, 3.6],
    ],
    lines: 'M12 30Q40 21 68 30',
  },
  crab: {
    pin: [22, 11],
    w: 100,
    h: 80,
    turn: 1,
    k: 0.9,
    d: `M22 46C22 32 34 26 50 26C66 26 78 32 78 46C78 58 66 64 50 64C34 64 22 58 22 46Z${legs}`,
    f: legs,
    eyes: [
      [41, 15, 3.6],
      [59, 15, 3.6],
    ],
    lines: '',
    smile: 'M42 50Q50 55 58 50',
  },
};

/** The crowd's species and how often each comes, about as on the wall that gave the idea. */
const CROWD = Object.entries({
  round: 20,
  fish: 15,
  angel: 6,
  turtle: 18,
  manta: 13,
  star: 14,
  octopus: 3,
  seahorse: 2,
  dolphin: 3,
  whale: 2,
  jelly: 2,
  crab: 2,
}).flatMap(([name, n]) => Array<string>(n).fill(name));

/** The carriers' creatures, named as the findings name them. */
const SPECIES: Record<string, string> = { jellyfish: 'jelly', starfish: 'star' };

const paths = new Map<string, Path2D>();
const path = (d: string) => paths.get(d) ?? paths.set(d, new Path2D(d)).get(d)!;

/** Crayons and markers, as children use them; the paper comes in a few whites. */
const CRAYONS = [
  '#8a5cc7',
  '#b07fe0',
  '#4f7fe0',
  '#6fb0ee',
  '#3fb3a6',
  '#6cbf5a',
  '#b9d84a',
  '#f5d64c',
  '#f39b3f',
  '#e4573f',
  '#f07fb0',
  '#cc4fae',
  '#a06a3c',
];
const RAINBOW = ['#f0789a', '#f5a35a', '#f6dc5a', '#8fd36a', '#6fb3ef', '#a68ae8'];
const PAPERS: RGB[] = [WHITE, [255, 243, 234], [246, 240, 255], [255, 241, 247], [242, 246, 255]];

type Tones = Record<string, RGB[]>;

/** The light on the paper at a height (0 at the top of the wall, 1 at the floor). */
const litAt = (k: Tones, f: number): RGB => {
  const [a, b, c] = k.lit as [RGB, RGB, RGB];
  return f < 0.5 ? toRGB(a, b, f * 2) : toRGB(b, c, (f - 0.5) * 2);
};
const times = (a: RGB, b: RGB): RGB => a.map((v, i) => (v * b[i]!) / 255) as RGB;
/** A color as CSS, with an alpha. */
const css = (t: RGB, a = 1) => mix(t, t, 0, a);

interface Look {
  /** 0 bare, 1 crayon, 2 scribbles, 3 marker, 4 rainbow stripes, 5 dots, 6 plaid. */
  style: number;
  colors: string[];
  paper: RGB;
  googly: boolean;
  angle: number;
  /** How hard the crayon was pressed. */
  press: number;
  smile: boolean;
}

interface Item {
  shape: Shape;
  x: number;
  y: number;
  size: number;
  angle: number;
  flip: boolean;
  /** A little wider or narrower than its drawing, so no two of a kind are the same. */
  wide: number;
  /** 1.1 near the eye, 0.9 far: its size and the length of its shadow. */
  near: number;
  look: Look;
}

/** A coat as visitors color the cut-outs: mostly bare paper and light crayon (D84). */
function look(turtle = false): Look {
  const r = random();
  return {
    style: turtle && r < 0.3 ? 6 : [0.3, 0.64, 0.79, 0.87, 0.92, 0.97, 2].findIndex((v) => r < v),
    colors: [any(CRAYONS), any(CRAYONS), any(CRAYONS)],
    paper: any(PAPERS),
    googly: random() < 0.2,
    angle: between(0, Math.PI),
    press: between(0.5, 0.95),
    smile: random() < 0.3,
  };
}

/** Crayon strokes across a box at an angle, uneven in length, gap and pressure, as a hand colors. */
function hatch(
  c: Ctx,
  w: number,
  h: number,
  angle: number,
  gap: number,
  color: string,
  alpha: number,
  width: number,
): void {
  const r = Math.hypot(w, h) / 2;
  const strokes = [new Path2D(), new Path2D()];
  for (let o = -r; o < r; o += gap * between(0.6, 1.6)) {
    const a = angle + between(-0.09, 0.09);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const s = r * between(0.3, 1);
    const e = r * between(0.3, 1);
    const ox = w / 2 - Math.sin(angle) * o;
    const oy = h / 2 + Math.cos(angle) * o;
    const p = strokes[random() < 0.4 ? 1 : 0]!;
    p.moveTo(ox - dx * s, oy - dy * s);
    p.lineTo(ox + dx * e, oy + dy * e);
  }
  c.strokeStyle = color;
  c.lineWidth = width;
  strokes.forEach((p, i) => {
    c.globalAlpha = alpha * (i ? 0.55 : 1);
    c.stroke(p);
  });
  c.globalAlpha = 1;
}

/** Children often color a part only: the top, the bottom, the head end or a patch. */
function part(c: Ctx, w: number, h: number, draw: () => void): void {
  c.save();
  c.beginPath();
  const r = random();
  if (r < 0.4) c.rect(0, 0, w, h);
  else if (r < 0.58) c.rect(0, 0, w, h * between(0.4, 0.65));
  else if (r < 0.76) c.rect(0, h * between(0.35, 0.6), w, h);
  else if (r < 0.9) c.rect(0, 0, w * between(0.35, 0.6), h);
  else
    c.ellipse(
      between(0.3, 0.7) * w,
      between(0.3, 0.7) * h,
      w * between(0.2, 0.4),
      h * between(0.2, 0.4),
      0,
      0,
      TAU,
    );
  c.clip();
  draw();
  c.restore();
}

function colour(c: Ctx, shape: Shape, look: Look, px: number): void {
  const { w, h } = shape;
  const [a, b, d] = look.colors as [string, string, string];
  const gap = between(1, 1.5) * px;
  const width = 1.05 * px;
  const p = look.press;
  // The fins or limbs, colored apart from the body now and then.
  const limbs = () => {
    if (!shape.f || random() < 0.45) return;
    c.save();
    c.clip(path(shape.f));
    hatch(c, w, h, look.angle + 0.6, gap * 0.9, b, p, width);
    c.restore();
  };
  switch (look.style) {
    case 1:
      part(c, w, h, () => hatch(c, w, h, look.angle, gap, a, p, width));
      limbs();
      break;
    case 2:
      for (const color of random() < 0.5 ? [a] : [a, b]) {
        let x = between(0.25, 0.75) * w;
        let y = between(0.25, 0.75) * h;
        c.beginPath();
        c.moveTo(x, y);
        for (let i = 0; i < 18; i++) {
          const nx = clamp(x + between(-0.35, 0.35) * w, 0.05 * w, 0.95 * w);
          const ny = clamp(y + between(-0.5, 0.5) * h, 0.05 * h, 0.95 * h);
          c.quadraticCurveTo(x + between(-0.2, 0.2) * w, y + between(-0.3, 0.3) * h, nx, ny);
          x = nx;
          y = ny;
        }
        c.globalAlpha = 0.85;
        c.strokeStyle = color;
        c.lineWidth = between(0.7, 1.1) * px;
        c.stroke();
      }
      break;
    case 3:
      c.globalAlpha = 0.86;
      c.fillStyle = a;
      c.fillRect(0, 0, w, h);
      hatch(c, w, h, look.angle, gap, b, 0.3, width);
      limbs();
      break;
    case 4: {
      const across = shape.turn === 1;
      const n = 4 + Math.floor(random() * 4);
      const start = Math.floor(random() * RAINBOW.length);
      const length = across ? h : w;
      c.globalAlpha = 0.76;
      for (let i = 0; i < n; i++) {
        c.fillStyle = RAINBOW[(start + i) % RAINBOW.length]!;
        const at = (length * i) / n;
        if (across) c.fillRect(0, at, w, length / n + 0.6);
        else c.fillRect(at, 0, length / n + 0.6, h);
      }
      hatch(c, w, h, look.angle, 1.3 * px, '#ffffff', 0.3, 0.7 * px);
      break;
    }
    case 5: {
      hatch(c, w, h, look.angle, gap * 1.7, a, 0.3, width);
      const count = Math.round((w * h) / (34 * px * px));
      c.globalAlpha = 0.88;
      for (const color of [b, d]) {
        c.beginPath();
        for (let i = 0; i < count / 2; i++) {
          const x = random() * w;
          const y = random() * h;
          const r = between(0.9, 1.6) * px;
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
        c.fillStyle = color;
        c.fill();
      }
      break;
    }
    case 6:
      hatch(c, w, h, look.angle, gap * 2.6, a, 0.8, width * 1.3);
      hatch(c, w, h, look.angle + Math.PI / 2, gap * 2.6, b, 0.7, width * 1.3);
      break;
    default:
      // Bare paper, now and then with a few pencil marks.
      if (random() < 0.35)
        part(c, w, h, () => hatch(c, w, h, look.angle, gap * 2.4, a, 0.35, width * 0.8));
  }
  c.globalAlpha = 1;
}

function eyes(c: Ctx, shape: Shape, googly: boolean, px: number, big = 1): void {
  for (const [x, y, r] of shape.eyes) {
    c.beginPath();
    if (googly) {
      const R = Math.max(r * 1.3 * big, 1.7 * px);
      c.arc(x, y, R, 0, TAU);
      c.fillStyle = '#fbfbff';
      c.fill();
      c.lineWidth = 0.45 * px;
      c.strokeStyle = 'rgb(40 30 70 / 0.55)';
      c.stroke();
      const a = between(0, TAU);
      c.beginPath();
      c.arc(x + Math.cos(a) * R * 0.38, y + Math.sin(a) * R * 0.38, R * 0.52, 0, TAU);
      c.fillStyle = '#15121f';
    } else {
      c.arc(x, y, Math.max(r * 0.42, 0.7 * px), 0, TAU);
      c.fillStyle = '#2a2342';
    }
    c.fill();
  }
}

/**
 * One paper cut-out: its shadow on the wall, the paper cut a little outside the printed line, its
 * coloring, the room's light on it, the printed line and pencil details, its eyes. `lift`
 * deepens the shadow (the carriers); `big` enlarges googly eyes.
 */
function cutout(c: Ctx, item: Item, k: Tones, light: RGB, dpr: number, lift = 1, big = 1): void {
  const { shape, look: l } = item;
  const outline = path(shape.d);
  const s = (item.size * item.near) / Math.max(shape.w, shape.h);
  const px = 1 / s;
  c.save();
  c.translate(item.x, item.y);
  c.rotate(item.angle);
  c.scale((item.flip ? -s : s) * item.wide, s);
  c.translate(-shape.w / 2, -shape.h / 2);
  // The shadow falls the same way for all: down and right, away from the light, longer for the
  // cut-outs nearer the eye. Its offset is in the canvas's own pixels, so it does not turn.
  c.shadowColor = css(k.shade[0]!, 0.55);
  const off = (0.4 + item.size * 0.03) * lift * item.near * item.near * dpr;
  c.shadowBlur = off * 1.6;
  c.shadowOffsetX = off * 0.55;
  c.shadowOffsetY = off;
  // The paper: cut by hand around the printed line, a margin of a pixel or two, with corners.
  c.fillStyle = c.strokeStyle = css(times(l.paper, light));
  c.lineJoin = 'miter';
  c.lineWidth = between(1.6, 3.4) * px;
  c.fill(outline);
  c.stroke(outline);
  c.shadowColor = 'transparent';
  c.save();
  c.clip(outline);
  // Inside the printed line the paper is laid again unlit (it also covers the margin's own
  // shadow), so that the light below falls on the whole sheet once, as on its cut margin.
  c.fillStyle = css(l.paper);
  c.fillRect(0, 0, shape.w, shape.h);
  colour(c, shape, l, px);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = css(light);
  c.fillRect(0, 0, shape.w, shape.h);
  c.globalCompositeOperation = 'source-over';
  const shine = c.createLinearGradient(0, 0, shape.w * 0.4, shape.h);
  shine.addColorStop(0, 'rgb(255 255 255 / 0.2)');
  shine.addColorStop(0.5, 'rgb(255 255 255 / 0)');
  shine.addColorStop(1, 'rgb(20 10 60 / 0.12)');
  c.fillStyle = shine;
  c.fillRect(0, 0, shape.w, shape.h);
  c.restore();
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = css(k.ink[0]!);
  c.globalAlpha = 0.3;
  c.lineWidth = 0.7 * px;
  c.stroke(outline);
  c.globalAlpha = 0.4;
  c.lineWidth = 0.6 * px;
  if (shape.lines) c.stroke(path(shape.lines));
  if (shape.smile && l.smile) c.stroke(path(shape.smile));
  c.globalAlpha = 1;
  eyes(c, shape, l.googly, px, big);
  c.restore();
}

// ---- The wall ----

/** A row of hills or waves: its top edge from beyond the left side to beyond the right. */
function ridge(
  width: number,
  base: number,
  lo: number,
  hi: number,
  narrow: number,
  wide: number,
  sharp: number,
): Path2D {
  const d = new Path2D();
  let x = -12 - between(0, wide);
  d.moveTo(x, base);
  while (x < width + 12) {
    const w = between(narrow, wide);
    const h = between(lo, hi);
    const p = x + w * between(0.35, 0.65);
    const n = x + w;
    d.bezierCurveTo(x + (p - x) * 0.3, base, p - (p - x) * sharp, base - h * 0.92, p, base - h);
    d.bezierCurveTo(
      p + (n - p) * sharp,
      base - h * 0.92,
      n - (n - p) * 0.3,
      base,
      n,
      base + between(-1.5, 1.5),
    );
    x = n;
  }
  return d;
}

/** Rounded swells, each rising and curling over to the right. */
function swell(width: number, base: number, b: number): Path2D {
  const d = new Path2D();
  let x = -12 - between(0, b);
  d.moveTo(x, base);
  while (x < width + 12) {
    const w = between(0.9, 2.2) * b;
    const h = between(0.12, 0.3) * b;
    d.bezierCurveTo(
      x + w * 0.22,
      base - h,
      x + w * 0.6,
      base - h * 1.12,
      x + w * 0.8,
      base - h * 0.3,
    );
    d.quadraticCurveTo(x + w * 0.88, base + 1, x + w, base + 1);
    x += w;
  }
  return d;
}

/** A path closed down to a depth: the edge's fill. */
function down(edge: Path2D, width: number, depth: number): Path2D {
  const d = new Path2D(edge);
  d.lineTo(width + 12, depth);
  d.lineTo(-12, depth);
  d.closePath();
  return d;
}

/**
 * Dry-brush strokes: each a few bristle lines side by side, some broad and faint (a wash), some
 * thin and bright (the light caught by the paint's ridges).
 */
function brush(
  c: Ctx,
  width: number,
  y0: number,
  y1: number,
  count: number,
  colors: string[],
  strength: number,
  broadShare = 0.4,
): void {
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const y = between(y0, y1);
    const x = between(-0.5, 0.7) * width;
    const length = between(0.35, 1.2) * width + 24;
    const bend = between(-4, 4);
    const slope = between(-0.05, 0.05) * length;
    const broad = random() < broadShare;
    const a = between(0.3, 1) * strength * (broad ? 0.55 : 1);
    c.strokeStyle = any(colors);
    for (let j = 0; j < (broad ? 2 : 4); j++) {
      const o = (j - 1.5) * between(0.8, 2);
      c.globalAlpha = a * between(0.35, 1);
      c.lineWidth = broad ? between(8, 22) : between(0.8, 2.6);
      c.beginPath();
      c.moveTo(x, y + o);
      c.quadraticCurveTo(x + length / 2, y + o + bend + slope / 2, x + length, y + o + slope);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}

/** Fine grain over the paint, like a painted wall's surface. */
function grain(c: Ctx, width: number, height: number): void {
  const [tile, g] = canvas(64, 64, 1);
  const image = g.createImageData(64, 64);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i + 1] = image.data[i + 2] = random() * 255;
    image.data[i + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  c.globalCompositeOperation = 'overlay';
  c.globalAlpha = 0.07;
  c.fillStyle = c.createPattern(tile, 'repeat')!;
  c.fillRect(0, 0, width, height);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
}

interface Wall {
  width: number;
  height: number;
  /** The horizon and the height of the dark band of waves. */
  sky: number;
  band: number;
}

/**
 * The wall, in steps (a painting on the page's thread yields between them): the sky,
 * the far hills, the dark band of waves in three layers with light on some crests, the swell,
 * the deep water to a teal floor, brush strokes, grain, and the light: violet from above, the
 * edge toward the window and the floor in shadow. `outer` is that edge.
 */
function wallSteps(c: Ctx, wall: Wall, k: Tones, dark: boolean, outer: number): Array<() => void> {
  const { width: W, height: H, sky, band: b } = wall;
  const all = (list: RGB[]) => list.map((t) => css(t));
  const stops = (g: CanvasGradient, tones: RGB[]) =>
    all(tones).forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone));
  return [
    () => {
      let g = c.createLinearGradient(0, sky, 0, H);
      stops(g, k.sea!);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      g = c.createLinearGradient(0, 0, 0, sky + b * 0.4);
      stops(g, k.sky!);
      c.fillStyle = g;
      c.fillRect(0, 0, W, sky + b * 0.4);
      const pale = [WHITE, [255, 236, 226] as RGB, [236, 240, 255] as RGB, k.sky![0]!, k.haze![0]!];
      brush(c, W, 0, sky + b * 0.2, Math.round(10 + W / 12), all(pale), dark ? 0.16 : 0.3);
    },
    () => {
      // Far hills in the haze, then the band of waves: three layers, the nearest the darkest.
      c.globalAlpha = 0.85;
      c.fillStyle = all(k.haze!)[0]!;
      c.fill(down(ridge(W, sky + b * 0.05, b * 0.08, b * 0.3, b * 0.9, b * 2.2, 0.3), W, sky + b));
      c.globalAlpha = 1;
      // The band is one dark painted shape; the light on its crests is brushed on below.
      k.band!.forEach((tone, i) => {
        const crests = ridge(
          W,
          sky + b * (0.2 + 0.18 * i),
          b * 0.1,
          b * (0.42 - 0.08 * i),
          b * 0.8,
          b * 2,
          0.26,
        );
        c.fillStyle = css(tone);
        c.fill(down(crests, W, sky + b * 1.4));
      });
      brush(
        c,
        W,
        sky + b * 0.2,
        sky + b,
        Math.round(4 + W / 30),
        all([k.crest![0]!, k.band![0]!]),
        0.25,
      );
      const top = swell(W, sky + b * 1.05, b);
      c.fillStyle = all(k.swell!)[0]!;
      c.fill(down(top, W, H));
      c.save();
      c.translate(0, clamp(b * 0.015, 0.3, 1.2));
      c.strokeStyle = all(k.crest!)[0]!;
      c.lineWidth = clamp(b * 0.02, 0.4, 1.6);
      c.globalAlpha = 0.6;
      c.stroke(top);
      c.restore();
    },
    () => {
      // The swell gives way to the deep water, blue to teal down to the floor, brushed.
      let g = c.createLinearGradient(0, sky + b * 1.2, 0, sky + b * 2.6);
      g.addColorStop(0, css(k.sea![0]!, 0));
      g.addColorStop(1, css(k.sea![0]!, 1));
      c.fillStyle = g;
      c.fillRect(0, sky + b * 1.2, W, b * 1.4);
      g = c.createLinearGradient(0, sky + b * 2.6, 0, H);
      stops(g, k.sea!);
      c.fillStyle = g;
      c.fillRect(0, sky + b * 2.6 - 0.5, W, H);
      brush(
        c,
        W,
        sky + b * 1.2,
        H,
        Math.round(H / 22 + W / 14),
        all([k.sea![2]!, k.swell![0]!, k.band![1]!]),
        0.14,
        0.6,
      );
    },
    () => {
      grain(c, W, H);
      // The light: violet from above, strongest on the window's side; warm light on the sky.
      const top = k.top![0]!;
      c.globalCompositeOperation = 'screen';
      let g = c.createRadialGradient(
        outer,
        -sky * 0.3,
        0,
        outer,
        -sky * 0.3,
        Math.max(W * 1.1, sky * 2.2),
      );
      g.addColorStop(0, css(top, dark ? 0.42 : 0.55));
      g.addColorStop(0.4, css(top, 0.1));
      g.addColorStop(1, css(top, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      g = c.createLinearGradient(0, 0, 0, sky * 0.75);
      g.addColorStop(0, css(top, dark ? 0.4 : 0.5));
      g.addColorStop(1, css(top, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, W, sky * 0.9);
      const x = W * between(0.45, 0.75);
      g = c.createRadialGradient(x, sky * 0.45, 0, x, sky * 0.45, Math.max(W * 0.55, sky));
      g.addColorStop(0, `rgb(255 214 196 / ${dark ? 0.14 : 0.26})`);
      g.addColorStop(1, 'rgb(255 214 196 / 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, sky + b);
      c.globalCompositeOperation = 'source-over';
      // The edge toward the window and the floor fall into shadow.
      const edge = k.edge![0]!;
      const a = dark ? 0.5 : 0.38;
      const reach = Math.min(W * 0.45, 160);
      g = c.createLinearGradient(outer, 0, outer ? W - reach : reach, 0);
      g.addColorStop(0, css(edge, a));
      g.addColorStop(1, css(edge, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      g = c.createLinearGradient(0, H * 0.72, 0, H);
      g.addColorStop(0, css(edge, 0));
      g.addColorStop(1, css(edge, a));
      c.fillStyle = g;
      c.fillRect(0, H * 0.72, W, H * 0.28);
    },
  ];
}

/**
 * The crowd: as many cut-outs as fit without covering each other much, few in the sky and fewer
 * over the band of waves; none of a carrier's own kind near it, so that the carrier is the one
 * to find.
 */
function crowd(
  wall: Wall,
  base: number,
  keep: Array<{ x: number; y: number; r: number; kind?: string }>,
): Item[] {
  const { width: W, height: H, sky, band } = wall;
  const items: Item[] = [];
  const cell = base * 1.4;
  const grid = new Map<number, Array<{ x: number; y: number; r: number }>>();
  const key = (i: number, j: number) => i * 4096 + j;
  const target = (W * H) / (base * base * 0.95);
  for (let tries = 0; tries < target * 40 && items.length < target; tries++) {
    const x = between(-0.03, 1.03) * W;
    const y = between(0.01, 1.02) * H;
    const high = y < sky + band * 0.1;
    if (high && random() > 0.12) continue;
    const kind = any(CROWD);
    const shape = SHAPES[kind]!;
    const near = any([0.9, 1, 1, 1.1]);
    const size = base * shape.k * between(0.78, 1.22) * (random() < 0.08 ? 1.3 : 1);
    // Room around each: wide in the sky, more over the band of waves than in the water, where
    // they are pinned mostly apart, with the wall between them, and now and then overlap.
    const r = size * near * (high ? 1.25 : y < sky + band * 1.2 ? 0.58 : 0.43);
    const i = Math.floor(x / cell);
    const j = Math.floor(y / cell);
    let free = keep.every((p) => {
      const d = Math.hypot(p.x - x, p.y - y);
      return d > p.r + r * 0.8 && (p.kind !== kind || d > p.r * 6);
    });
    for (let a = i - 2; free && a <= i + 2; a++)
      for (let b = j - 2; free && b <= j + 2; b++)
        for (const p of grid.get(key(a, b)) ?? [])
          if (Math.hypot(p.x - x, p.y - y) < (p.r + r) * 0.9) {
            free = false;
            break;
          }
    if (!free) continue;
    grid.set(key(i, j), [...(grid.get(key(i, j)) ?? []), { x, y, r }]);
    let angle: number;
    if (shape.turn === 2) angle = between(-Math.PI, Math.PI);
    else {
      angle = (random() + random() + random() - 1.5) * (shape.turn ? 0.3 : 0.55);
      if (!shape.turn && random() < 0.08) angle += any([-1.1, 1.1]);
    }
    items.push({
      shape,
      x,
      y,
      size,
      angle,
      flip: random() < 0.5,
      wide: shape.turn === 2 ? 1 : between(0.88, 1.12),
      near,
      look: look(kind === 'turtle'),
    });
  }
  return items;
}

/** A carrier's colors: its work's color (an art token) and two that go with it. */
const WITH: Record<string, string[]> = {
  warm: ['#f5d64c', '#e4573f'],
  rose: ['#f07fb0', '#f39b3f'],
  violet: ['#f07fb0', '#6fb0ee'],
  blue: ['#6fb0ee', '#3fb3a6'],
  green: ['#3fb3a6', '#b9d84a'],
  paper: ['#cc4fae', '#f5a35a'],
  sand: ['#a68ae8', '#6fb3ef'],
};

/** The carriers' coats: full marker or crayon in their work's colors. */
const CARRIER_STYLE: Record<string, number> = {
  star: 3,
  crab: 3,
  jelly: 4,
  fish: 4,
  turtle: 6,
  octopus: 5,
  whale: 1,
};

/**
 * Paints a job: each margin's wall with its crowd and its carriers, or the band's ocean window.
 * `pause` lets the page's own thread breathe between steps (a worker passes none).
 */
export async function paint(job: Job, pause?: Pause): Promise<Painted> {
  const { unit, dark } = job;
  const k: Tones = Object.fromEntries(
    Object.entries(job.tones).map(([name, list]) => [name, list.map(rgb)]),
  );
  const sharp = Math.min(job.dpr, 3);

  /** A cut-out alone, with room for its shadow, and for a carrier a pin through it. */
  const sprite = async (item: Item, light: RGB, lift: number, pin: boolean) => {
    const box = Math.ceil(item.size * item.near * 1.36);
    const [s, c] = canvas(box, box, sharp);
    cutout(c, { ...item, x: box / 2, y: box / 2 }, k, light, sharp, lift, pin ? 1.35 : 1);
    let at: number[] | undefined;
    if (pin) {
      // Through the body, away from the face, in the link color: the pin says "this one opens".
      const { shape } = item;
      const [px, py] = shape.pin ?? [shape.w / 2, shape.h * 0.3];
      const f = (item.size * item.near) / Math.max(shape.w, shape.h);
      const lx = (px - shape.w / 2) * f * (item.flip ? -1 : 1);
      const ly = (py - shape.h / 2) * f;
      const r = Math.max(3.4, item.size * 0.075);
      const x = box / 2 + lx * Math.cos(item.angle) - ly * Math.sin(item.angle);
      const y = box / 2 + lx * Math.sin(item.angle) + ly * Math.cos(item.angle);
      const [head, rim] = k.pin as [RGB, RGB];
      c.shadowColor = css(k.shade[0]!, 0.6);
      c.shadowBlur = r * sharp;
      c.shadowOffsetX = r * 0.3 * sharp;
      c.shadowOffsetY = r * 0.6 * sharp;
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, css(head));
      g.addColorStop(1, mix(head, rim, 0.45));
      c.fillStyle = g;
      c.strokeStyle = css(rim);
      c.lineWidth = Math.max(1, r * 0.22);
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      c.shadowColor = 'transparent';
      c.stroke();
      at = [x, y, r].map(round);
    }
    return { box, blob: await blobOf(s, 'image/png'), pin: at };
  };

  const out: Painted = { columns: [] };
  for (const [index, column] of job.columns.entries()) {
    reseed(column.side === 'left' ? 11 : 23);
    const W = column.width;
    const H = column.height;
    const wall: Wall = {
      width: W,
      height: H,
      sky: clamp(H * 0.15, 64, 200),
      band: clamp(H * 0.1, 44, 120),
    };
    // The crowd is about the same size at every width: a narrow wall holds fewer, not smaller
    // (one or two across), and a very wide one larger ones rather than more (at most 300).
    const base = Math.max(clamp(27 + 0.085 * W, 28, 72), Math.sqrt((W * H) / (300 * 0.95)));
    // The carriers: larger than the crowd, at even steps from the band of waves down, in two
    // lanes where the wall is wide; the crowd keeps clear of them.
    const size = clamp(base * 1.35, 2.75 * unit, 6.5 * unit);
    const first = wall.sky + wall.band * 0.35;
    const pitch = (H - first - size * 0.75) / Math.max(1, column.works.length);
    const narrow = W < size * 2.6;
    const spots = column.works.map((w, i) => {
      const lane = (i + index) % 2 ? 0.68 : 0.32;
      const x = narrow ? W / 2 : W * (lane + between(-0.05, 0.05));
      const kind = SPECIES[w.creature] ?? w.creature;
      return { ...w, kind, x, y: first + (i + 0.5) * pitch, r: size * 0.56 + 3 };
    });
    const items = crowd(wall, base, spots);
    // At most 2 device pixels to a pixel (as the cascades), and about two million pixels.
    const scale = Math.min(job.dpr, 2, Math.sqrt(2e6 / (W * H)));
    const [s, c] = canvas(W, H, scale);
    for (const step of wallSteps(c, wall, k, dark, column.side === 'left' ? 0 : W)) {
      step();
      await pause?.();
    }
    for (let i = 0; i < items.length; i++) {
      cutout(c, items[i]!, k, litAt(k, items[i]!.y / H), scale);
      await pause?.();
    }
    const part: Part = { wall: await blobOf(s, 'image/jpeg'), sprites: [], frames: [], sparks: [] };
    for (const spot of spots) {
      const shape = SHAPES[spot.kind]!;
      const colors = [...(job.tones[`w-${spot.color}`] ?? []), ...(WITH[spot.color] ?? [])];
      const item: Item = {
        shape,
        x: 0,
        y: 0,
        size,
        angle: between(-0.15, 0.15),
        // Facing the page: right in the left margin, left in the right one.
        flip: shape.turn !== 1 && column.side === 'left',
        wide: 1,
        near: 1,
        look: {
          style: CARRIER_STYLE[spot.kind] ?? 3,
          colors,
          paper: WHITE,
          googly: true,
          angle: between(0.4, 1.2),
          press: 0.85,
          smile: false,
        },
      };
      const { box, blob, pin } = await sprite(item, litAt(k, (spot.y / H) * 0.4), 2.3, true);
      part.sprites.push({ work: spot.work, x: spot.x, y: spot.y, box, blob, pin } satisfies Sprite);
      await pause?.();
    }
    out.columns.push(part);
  }
  if (job.motif) {
    // The band's ocean window: a strip of the wall with one to four cut-outs, each bobbing.
    reseed(5);
    const { width: W, height: H } = job.motif;
    const wall: Wall = { width: W, height: H, sky: H * 0.34, band: H * 0.2 };
    const [s, c] = canvas(W, H, sharp);
    for (const step of wallSteps(c, wall, k, dark, 0)) step();
    const part: Part = { wall: await blobOf(s, 'image/jpeg'), sprites: [], frames: [], sparks: [] };
    const count = Math.max(1, Math.min(4, Math.floor(W / (H * 1.05 + 0.25 * unit))));
    const kinds = ['fish', 'star', 'turtle', 'round'];
    const styles = [4, 3, 6, 1];
    for (let i = 0; i < count; i++) {
      const shape = SHAPES[kinds[i]!]!;
      const item: Item = {
        shape,
        x: 0,
        y: 0,
        size: H * 0.96,
        angle: between(-0.12, 0.12),
        flip: i % 2 === 1,
        wide: 1,
        near: 1,
        look: { ...look(), style: styles[i]!, googly: true },
      };
      const { box, blob } = await sprite(item, litAt(k, 0.3), 0.6, false);
      part.sprites.push({ x: (W / count) * (i + 0.5), y: H * 0.52, box, blob });
    }
    out.motif = part;
  }
  return out;
}
