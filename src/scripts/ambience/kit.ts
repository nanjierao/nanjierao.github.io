// What the two painters of the backgrounds (D80, D84) share: sea.ts paints Sea life and
// pieces.ts Memory pieces. They run in a worker (sea-worker.ts, pieces-worker.ts) where the
// browser can paint off the page's thread, else on it, yielding between steps (art.ts); so
// nothing here touches the document, except to make a canvas where no OffscreenCanvas exists.

/** A margin to paint: its side, its size in CSS pixels, and its works (the carriers). */
export interface Column {
  side: 'left' | 'right';
  width: number;
  height: number;
  works: Array<{ work: number; creature: string; color: string }>;
}

/** One painting: the margins, or the band's motif, in the theme's colors (the art tokens). */
export interface Job {
  kind: 'sea' | 'pieces';
  dpr: number;
  /** One rem in CSS pixels. */
  unit: number;
  dark: boolean;
  /** The art tokens of this background, as art.css gives them for the theme: lists of colors. */
  tones: Record<string, string[]>;
  columns: Column[];
  motif?: { width: number; height: number };
}

/** A cut-out standing for a work or bobbing in the band: a still image, centered at x, y. */
export interface Sprite {
  work?: number;
  x: number;
  y: number;
  box: number;
  blob: Blob;
  /** A carrier's pin in its image: center and radius, in CSS pixels. */
  pin?: number[];
}

/** A framed photograph standing for a work (Memory pieces): drawn by art.ts. */
export interface Frame {
  work: number;
  x: number;
  y: number;
  size: number;
  tilt: number;
  color: string;
}

/** Glints that flare at three places in turn, and a tile that turns (Memory pieces). */
export interface Spark {
  at: number[];
  size: number;
}

export interface Part {
  wall: Blob;
  sprites: Sprite[];
  frames: Frame[];
  sparks: Spark[];
  turn?: { x: number; y: number; size: number; faces: string[] };
}

export interface Painted {
  columns: Part[];
  motif?: Part;
}

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Surface = OffscreenCanvas | HTMLCanvasElement;
export type RGB = [number, number, number];

export const TAU = Math.PI * 2;

let seed = 1;
/** Seeded random numbers, so a margin of a given size looks the same on every page and visit. */
export const reseed = (value: number) => {
  seed = value;
};
export function random(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (a: number, b: number) => a + random() * (b - a);
export const any = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const round = (n: number) => Math.round(n * 10) / 10;

export const rgb = (value: string): RGB => {
  const n = parseInt(value.trim().slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Two colors mixed, as a CSS color with an alpha. */
export const mix = (a: RGB, b: RGB, t: number, alpha = 1) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(' ')} / ${alpha})`;
export const toRGB = (a: RGB, b: RGB, t: number): RGB =>
  a.map((v, i) => v + (b[i]! - v) * t) as RGB;
export const WHITE: RGB = [255, 255, 255];
export const BLACK: RGB = [0, 0, 0];

/** A canvas: an OffscreenCanvas in a worker or a browser that has one, else an element. */
export function canvas(width: number, height: number, scale: number): [Surface, Ctx] {
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const s: Surface =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(w, h)
      : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = s.getContext('2d') as Ctx;
  c.scale(w / width, h / height);
  return [s, c];
}

export const blobOf = (s: Surface, type: string): Promise<Blob> =>
  'convertToBlob' in s
    ? s.convertToBlob({ type, quality: 0.9 })
    : new Promise((resolve, reject) =>
        s.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), type, 0.9),
      );

/** A round glow of light. */
export function glow(c: Ctx, x: number, y: number, r: number, color: RGB, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, mix(color, color, 0, a));
  g.addColorStop(0.2, mix(color, color, 0, a * 0.7));
  g.addColorStop(0.5, mix(color, color, 0, a * 0.18));
  g.addColorStop(1, mix(color, color, 0, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** A glint: a four-pointed star with a smaller cross between its arms, in a soft halo. */
export function star(c: Ctx, x: number, y: number, r: number, halo: RGB, a = 1): void {
  glow(c, x, y, r * 0.7, halo, a * 0.8);
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    const reach = r * (i % 4 === 0 ? 1 : i % 4 === 2 ? 0.42 : 0.1);
    c.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  c.closePath();
  c.fillStyle = `rgb(255 255 255 / ${a})`;
  c.fill();
}

/** Lets a painting on the page's own thread yield between its steps (none in a worker). */
export type Pause = () => Promise<void>;

/**
 * A painter in a worker: a job in, its images out (or an error, after which art.ts paints on
 * the page's thread). A job that waits while a newer one arrives is skipped.
 */
export function serve(paint: (job: Job) => Promise<Painted>): void {
  const scope = self as unknown as {
    onmessage: (event: MessageEvent<{ id: number; job: Job }>) => void;
    postMessage(message: unknown): void;
  };
  let next: { id: number; job: Job } | undefined;
  let busy = false;
  const run = async () => {
    busy = true;
    while (next) {
      const { id, job } = next;
      next = undefined;
      try {
        scope.postMessage({ id, painted: await paint(job) });
      } catch (error) {
        scope.postMessage({ id, error: String(error) });
      }
    }
    busy = false;
  };
  scope.onmessage = (event) => {
    if (next) scope.postMessage({ id: next.id, error: 'skipped' });
    next = event.data;
    if (!busy) void run();
  };
}
