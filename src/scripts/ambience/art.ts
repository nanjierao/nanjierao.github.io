// The art of the backgrounds (D80), loaded after first paint for Sea life and Memory pieces.
//
// Where: only in free space. It measures, in the browser, how far the window's edges are from
// the widest content (the boxes marked data-amb-content: the header, the band, main and the
// footer, and anything inside them that reaches further), again whenever their size, the fonts
// or the window change, and draws a column in a margin only where that free width holds the
// column, a safety gap to the content and an inset from the window's edge (rem-based, so larger
// default text or zoom simply leave less room, and at some point none). Where no margin is wide
// enough, a small motif fills the empty start of the band under the header, if that is wide
// enough; otherwise nothing is drawn. The layer is decorative: aria-hidden, no tab stops, and the
// pointer passes through it except over the carriers in the margins.
//
// What: Sea life is a column of paper cut-outs under a water line, one creature per work, all at
// one scale and at even steps down the margin. Memory pieces is a chandelier in each margin: a
// thin ring at the top with strands of small tiles, longest in the middle; one larger framed
// tile per work. Which creature and color stand for which work comes with the findings
// (src/data/ambience.ts). Works that share a thread sit in the same margin, so that the card can
// join them with curves; the margins are balanced as far as the threads allow. A click on a
// creature or a framed tile loads the card, the first time, and opens a finding from that work.
// The band's motif has no carriers and stands for no work: it draws without the findings.
//
// Motion: transforms and opacity only, on a few groups per margin (each animated element is
// restyled on every frame the page draws, so they are few), none under reduced motion, all held
// still while the tab is hidden, the card is open, the art is out of view or the visitor
// scrolls (it moves again a moment after the scrolling stops). Nothing follows the scroll, and
// a toolbar that hides or shows while a phone or tablet scrolls changes nothing that is drawn.
import css from './art.css?inline';
import { loadFindings, onFindings } from './data.ts';
import { artHooks, type Carrier } from './hooks.ts';
import { loadCard, openFinding } from './open.ts';
import type { Ambience, AmbiencePayload, Creature } from './types.ts';

const root = document.documentElement;

/** The small tiles of Memory pieces and the band's creatures: decoration, standing for no work. */
const TILE_COLORS = ['blue', 'rose', 'sand', 'warm', 'green', 'violet', 'paper'] as const;

/** An outline of about 1.3 px at any size: --k is the inverse of the creature's scale. */
const EDGE = 'style="stroke:var(--e);stroke-width:calc(1.3px * var(--k, 1));stroke-linejoin:round"';
const body = (d: string, more = '') => `<path fill="var(--b)" ${EDGE} d="${d}"${more}/>`;
/** Limbs drawn as strokes: the outline under them, then the limb in the body's color. */
const limbs = (width: number, d: string) =>
  `<path fill="none" stroke-linecap="round" style="stroke:var(--e);stroke-width:calc(${width}px + 2.6px * var(--k, 1))" d="${d}"/>` +
  `<path fill="none" stroke="var(--b)" stroke-width="${width}" stroke-linecap="round" d="${d}"/>`;
const lines = (width: number, d: string) =>
  `<path fill="none" stroke="var(--d)" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;

/**
 * Each creature's drawing, in units of one shared scale: [width, height, body]. The band's motif
 * takes the first of them, so the long, low ones come first.
 */
const SHAPES: Record<Creature, [number, number, string]> = {
  fish: [
    60,
    34,
    body('M21 7C25 1 33 1 37 9Z') +
      body('M3 17C9 6 27 2 40 11L55 3C52 12 52 22 55 31L40 23C27 32 9 28 3 17Z') +
      lines(1.5, 'M19 9Q23 17 19 25M27 10Q30 17 27 25M44 11L48 17L44 23') +
      lines(3.4, 'M12 15h.01'),
  ],
  whale: [
    64,
    30,
    body(
      'M2 18C2 10 12 6 26 6 38 6 46 10 52 15L60 9C61 13 60 17 58 19 60 21 61 25 60 28L52 22C46 26 38 28 26 28 12 28 2 25 2 18Z',
    ) +
      lines(1.4, 'M7 21.5Q20 25.5 36 23.5M24 21Q27 26 32 25.5') +
      lines(2.6, 'M11 15h.01'),
  ],
  turtle: [
    60,
    58,
    body(
      'M30 2.5C33 2.5 35 5.5 35 9S33 15 30 15 25 12.5 25 9 27 2.5 30 2.5ZM17 23C10 17 4 16 1 20 5 24 11 27 17 29ZM43 23C50 17 56 16 59 20 55 24 49 27 43 29ZM19 41C14 45 12 50 13 54 17 52 21 48 23 45ZM41 41C46 45 48 50 47 54 43 52 39 48 37 45ZM28 47L30 53 32 47Z',
    ) +
      body('M30 14.5C39 14.5 44.5 22 44.5 31S39 47.5 30 47.5 15.5 40 15.5 31 21 14.5 30 14.5Z') +
      lines(
        1.4,
        'M24 25L30 21 36 25V33L30 37 24 33ZM30 21V16M36 25L42.5 22M36 33L42.5 37M30 37V46M24 33L17.5 37M24 25L17.5 22',
      ) +
      lines(2.4, 'M28 7h.01M32 7h.01'),
  ],
  octopus: [
    44,
    52,
    limbs(
      3.4,
      'M14 26C8 32 4 37 6 43 7 46 11 46 11 42M19 27C17 34 15 41 18 48M25 27C27 34 29 41 26 48M30 26C36 32 40 37 38 43 37 46 33 46 33 42',
    ) +
      body('M22 3C31 3 36 10 36 18 36 23 33 26 31 28H13C11 26 8 23 8 18 8 10 13 3 22 3Z') +
      lines(1.4, 'M17 9.5Q22 7 27 9.5') +
      lines(3, 'M17.5 17h.01M26.5 17h.01'),
  ],
  jellyfish: [
    34,
    54,
    limbs(
      1.8,
      'M9 22C7 29 12 34 9 41 8 44 9 47 10 49M17 22C19 31 14 37 17 47M25 22C27 29 22 35 25 42',
    ) +
      body('M3 20C3 8 31 8 31 20 28 22.5 25.5 21 23 20 20 22.5 14 22.5 11 20 8.5 21 6 22.5 3 20Z') +
      lines(1.4, 'M10.5 12Q9 16 10.5 19M17 10.5V19M23.5 12Q25 16 23.5 19'),
  ],
  crab: [
    48,
    36,
    limbs(2.2, 'M11 14L15 19M37 14L33 19M12 25L5 28M12 28L7 33M36 25L43 28M36 28L41 33') +
      body(
        'M24 12C33 12 38 17 38 22S32 31 24 31 10 27 10 22 15 12 24 12ZM8 3C3 4 1 9 4 13 6 15 9 15 11 13L8 10 13 9C13 5 11 3 8 3ZM40 3C45 4 47 9 44 13 42 15 39 15 37 13L40 10 35 9C35 5 37 3 40 3Z',
      ) +
      lines(1.4, 'M17 21Q24 25 31 21') +
      lines(2.6, 'M20.5 16h.01M27.5 16h.01'),
  ],
  starfish: [
    40,
    39,
    body(
      'M15.4 14.7Q20 -4 24.6 14.7Q43.8 13.3 27.4 23.4Q34.7 41.2 20 28.8Q5.3 41.2 12.6 23.4Q-3.8 13.3 15.4 14.7Z',
      ' transform="translate(0 3)"',
    ) + lines(2.4, 'M20 13h.01M30.5 20.6h.01M26.5 32.9h.01M13.5 32.9h.01M9.5 20.6h.01M20 24h.01'),
  ],
};

const CREATURES = Object.keys(SHAPES) as Creature[];

/** The symbols, once per layer; the card's overlay reuses them for the carriers it lifts. */
function symbols(): string {
  const defs = Object.entries(SHAPES)
    .map(
      ([id, [w, h, shape]]) => `<symbol id="amb-s-${id}" viewBox="0 0 ${w} ${h}">${shape}</symbol>`,
    )
    .join('');
  return `<svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg>`;
}

let kind: Ambience = 'plain';
let data: AmbiencePayload | undefined;
/** When the findings last failed to load: the margins wait a while before they try again. */
let failedAt = 0;
const RETRY = 30_000;
let layer: HTMLElement | undefined;
let motif: HTMLElement | undefined;
/** The background whose art is on the page now: a redraw of it does not fade in again. */
let shown: Ambience | undefined;
let carriers: Carrier[] = [];
let signature = '';
let frame = 0;
let seed = 1;

/** A seeded random number, so the art is the same on every page and every rebuild. */
function random(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const between = (a: number, b: number) => a + random() * (b - a);
const round = (n: number) => Math.round(n * 10) / 10;
/** An animation's duration and a negative delay, so nothing moves in step. */
const timing = (a: number, b: number) => {
  const t = between(a, b);
  return `--t:${round(t)}s;--o:-${round(between(0, t))}s;`;
};

// ---- Where the art may go ----

const rem = () => parseFloat(getComputedStyle(root).fontSize) || 16;

const contentRoots = () => [...document.querySelectorAll<HTMLElement>('[data-amb-content]')];

/** Everything inside a content box except the art and the inside of SVG drawings. */
const INSIDE = '*:not(.amb-art, .amb-art *, svg *)';

let measured: { key: string; left: number; right: number } | undefined;

/**
 * The left and right edges of the widest content: each root's content box, widened by any
 * element inside it that reaches further (clipped by the boxes that scroll it). SVG drawings
 * count as their outer box. When only a height changed (a phone's toolbar, a taller window),
 * the roots' boxes are the same and the last edges stand.
 */
function contentEdges(): { left: number; right: number } {
  const roots = contentRoots().map((box) => ({ box, r: box.getBoundingClientRect() }));
  const key = JSON.stringify([
    root.clientWidth,
    rem(),
    roots.map(({ r }) => [r.left, r.width, r.height].map(Math.round)),
  ]);
  if (measured?.key === key) return measured;
  let left = Infinity;
  let right = -Infinity;
  for (const { box, r } of roots) {
    if (!r.width) continue;
    const style = getComputedStyle(box);
    left = Math.min(left, r.left + parseFloat(style.paddingLeft));
    right = Math.max(right, r.right - parseFloat(style.paddingRight));
  }
  for (const { box, r } of roots) {
    if (!r.width) continue;
    for (const el of box.querySelectorAll(INSIDE)) {
      const rect = el.getBoundingClientRect();
      if (rect.left >= left && rect.right <= right) continue;
      if (rect.width <= 1 || rect.height <= 1) continue;
      if (getComputedStyle(el).position === 'fixed') continue;
      let l = rect.left;
      let rr = rect.right;
      for (let a = el.parentElement; a && a !== box; a = a.parentElement) {
        if (getComputedStyle(a).overflowX === 'visible') continue;
        const ar = a.getBoundingClientRect();
        l = Math.max(l, ar.left);
        rr = Math.min(rr, ar.right);
      }
      if (rr - l <= 1) continue;
      left = Math.min(left, l);
      right = Math.max(right, rr);
    }
  }
  measured = { key, left, right };
  return measured;
}

/**
 * The window's height as it is with a phone's or tablet's toolbar shown (100svh): it stays the
 * same while the toolbar hides and shows during a scroll, so the margins are not laid out again
 * then, and their lowest carrier is never under the toolbar. The window's inner height where the
 * unit is not known.
 */
function steadyHeight(): number {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;width:0;height:100svh;visibility:hidden';
  document.body.append(probe);
  const height = probe.offsetHeight;
  probe.remove();
  return height || window.innerHeight;
}

interface Column {
  side: 'left' | 'right';
  x: number;
  width: number;
}

interface Plan {
  columns: Column[];
  top: number;
  height: number;
  /** The band motif: its start and width inside the band, when no margin has art. */
  motif?: { x: number; width: number; band: number };
}

function plan(): Plan {
  const unit = rem();
  const gap = 1.5 * unit;
  const edge = 0.5 * unit;
  const min = 4 * unit;
  const max = 11 * unit;
  const width = root.clientWidth;
  const { left, right } = contentEdges();
  const columns: Column[] = [];
  const free = { left: Math.max(0, left), right: Math.max(0, width - right) };
  for (const side of ['left', 'right'] as const) {
    // The gap to the content and the inset from the window's edge come off the free width.
    const room = free[side] - gap - edge;
    if (room < min) continue;
    const w = Math.min(max, room);
    const x = side === 'left' ? edge + (room - w) / 2 : right + gap + (room - w) / 2;
    columns.push({ side, x: Math.round(x), width: Math.round(w) });
  }
  const band = document.querySelector<HTMLElement>('[data-amb-band]');
  if (columns.length) {
    const top = band ? band.getBoundingClientRect().top + scrollY : 0;
    return { columns, top: Math.round(top + 1.25 * unit), height: steadyHeight() };
  }
  // No margin: the empty start of the band, left of its buttons. The window's height plays no
  // part in it, so a phone's toolbar coming and going changes nothing.
  const result: Plan = { columns, top: 0, height: 0 };
  if (!band) return result;
  const style = getComputedStyle(band);
  const start = parseFloat(style.paddingLeft);
  const controls = [...band.children].filter(
    (child) =>
      !child.matches('.amb-art, [data-amb-note]') && (child as HTMLElement).offsetWidth > 0,
  );
  const bandBox = band.getBoundingClientRect();
  const first = Math.min(...controls.map((c) => c.getBoundingClientRect().left - bandBox.left));
  const room = first - start - 0.75 * unit;
  // One line of controls only: a wrapped band has no empty start to speak of. 3rem holds one
  // creature or a chandelier of five strands (a 360 px phone has 52 px, a 375 px phone 67 px).
  const oneLine = band.offsetHeight <= (parseFloat(style.minHeight) || 2 * unit) + 1;
  if (oneLine && room >= 3 * unit)
    result.motif = { x: start, width: Math.min(16 * unit, room), band: band.offsetHeight };
  return result;
}

/**
 * The works in each margin: works that share a thread go to the same margin (so the card can
 * join them), and the groups go, largest first, to the margin with fewer works. Each margin
 * keeps its works in time order.
 */
function sides(payload: AmbiencePayload): [number[], number[]] {
  const parent = payload.works.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  payload.threads.forEach((_, t) => {
    const on = payload.findings.filter((f) => f.t.includes(t)).map((f) => f.w);
    for (const w of on) parent[find(w)] = find(on[0]!);
  });
  const groups = new Map<number, number[]>();
  payload.works.forEach((_, w) => groups.set(find(w), [...(groups.get(find(w)) ?? []), w]));
  const out: [number[], number[]] = [[], []];
  for (const group of [...groups.values()].sort((a, b) => b.length - a.length || a[0]! - b[0]!))
    out[out[0].length <= out[1].length ? 0 : 1].push(...group);
  return [out[0].sort((a, b) => a - b), out[1].sort((a, b) => a - b)];
}

// ---- Drawing ----

function creature(
  species: Creature,
  color: string,
  scale: number,
  x: number,
  y: number,
  flip: boolean,
  attributes: string,
  motion = '',
): string {
  const [sw, sh] = SHAPES[species];
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);
  const turn = flip ? ` transform="translate(${sw} 0) scale(-1 1)"` : '';
  return (
    `<i class="amb-c${motion ? ' amb-bob amb-a' : ''}"${attributes} style="left:${round(x)}px;top:${round(y)}px;width:${w}px;height:${h}px;${motion}">` +
    `<svg class="amb-cr amb-hit" viewBox="-2 -2 ${sw + 6} ${sh + 7}" style="--b:var(--amb-${color});--k:${Math.round(100 / scale) / 100}"><g${turn}>` +
    `<use class="amb-sh" href="#amb-s-${species}" x="1.5" y="2.5" width="${sw}" height="${sh}"/>` +
    `<use href="#amb-s-${species}" width="${sw}" height="${sh}"/></g></svg></i>`
  );
}

/** A drifting group: one animation moves everything in it a little, as one. */
const drift = (x: number, y: number) =>
  `<div class="amb-g amb-dr amb-a" style="${timing(9, 15)}--x:${round(x)}px;--y:${round(y)}px">`;

/**
 * Sea life in one margin: a still water line, then one creature per work at even steps. The
 * creatures on the column's two sides drift as two groups.
 */
function seaColumn(
  column: Column,
  works: AmbiencePayload['works'],
  mine: number[],
  top: number,
  height: number,
  index: number,
): string {
  const unit = rem();
  const scale = Math.min(1.5, Math.max(0.7, (column.width * 0.62) / 64));
  const start = top + 1.5 * unit;
  const room = height - start - unit;
  const step = 64 * scale * 0.9 + 2 * unit;
  const count = Math.max(0, Math.min(mine.length, Math.floor(room / step)));
  const pitch = count ? room / count : 0;
  // The two margins are half a step apart, so the rhythm alternates across the page.
  const phase = index ? 0.75 : 0.25;
  let html = `<svg class="amb-water" width="${column.width}" height="12" style="position:absolute;left:0;top:${top - 6}px"><path class="amb-surface" d="${wave(column.width, 12)}"/></svg>`;
  const groups = ['', ''];
  for (let i = 0; i < count; i++) {
    const work = mine[i]!;
    const { creature: species, color } = works[work]!;
    const [sw, sh] = SHAPES[species];
    const w = sw * scale;
    const h = sh * scale;
    const leftSide = (i + index) % 2 === 0;
    const x = leftSide ? (column.width - w) * 0.12 : (column.width - w) * 0.88;
    const y = Math.min(start + room - h, start + (i + phase) * pitch - h / 2);
    groups[leftSide ? 0 : 1] += creature(
      species,
      color,
      scale,
      x,
      Math.max(start, y),
      !leftSide,
      ` data-work="${work}"`,
    );
  }
  for (const group of groups)
    if (group)
      html += `${drift(between(-0.2, 0.2) * unit, -between(0.3, 0.5) * unit)}${group}</div>`;
  return html;
}

/** A wave line that ends inside the given width. */
function wave(width: number, height: number): string {
  const mid = height / 2;
  const count = Math.max(1, Math.floor((width - 2) / 28));
  const step = (width - 2) / count;
  let d = `M1 ${mid}`;
  for (let i = 0; i < count; i++) d += ` q${step / 4} -3 ${step / 2} 0 t${step / 2} 0`;
  return d;
}

/** A tile turned by an angle, drawn by its corners, so it needs no transform of its own. */
function square(cx: number, cy: number, size: number, angle: number): string {
  const a = (angle * Math.PI) / 180;
  const c = (Math.cos(a) * size) / 2;
  const s = (Math.sin(a) * size) / 2;
  const corners = [
    [-c + s, -s - c],
    [c + s, s - c],
    [c - s, s + c],
    [-c - s, -s + c],
  ].map(([x, y]) => `${round(cx + x!)} ${round(cy + y!)}`);
  return `M${corners.join('L')}Z`;
}

interface Strand {
  x: number;
  y: number;
  length: number;
  carriers: Array<{ work: number; color: string; at: number; size: number }>;
}

/**
 * Strands of tiles as one drawing: their threads in one path and their tiles in one path per
 * color, with no transform or motion of their own; the carriers beside them, and, when asked,
 * one tile that turns: the first past a quarter of the middle strand.
 */
function hang(
  strands: Strand[],
  tile: number,
  stepSize: number,
  size: { width: number; height: number },
  turn: boolean,
  line: string,
): { drawing: string; moving: string } {
  let threads = '';
  const tiles = new Map<string, string>();
  let moving = '';
  const turner = turn ? strands[Math.floor(strands.length / 2)] : undefined;
  let turned = false;
  for (const s of strands) {
    threads += `M${round(s.x)} ${round(s.y)}v${round(s.length)}`;
    for (
      let at = between(0.3, 1) * stepSize;
      at < s.length - tile / 2;
      at += stepSize * between(0.85, 1.2)
    ) {
      if (s.carriers.some((c) => Math.abs(c.at - at) < c.size * 0.8)) continue;
      const z = round(tile * between(0.75, 1.15));
      const color = TILE_COLORS[Math.floor(random() * TILE_COLORS.length)]!;
      const angle = between(-35, 35);
      if (s === turner && !turned && at > s.length * 0.25) {
        turned = true;
        moving += `<b class="amb-tt amb-a" style="left:${round(s.x)}px;top:${round(s.y + at)}px;--z:${z}px;--c:var(--amb-${color});--a:${round(angle)}deg;${timing(12, 22)}"></b>`;
        continue;
      }
      tiles.set(color, (tiles.get(color) ?? '') + square(s.x, s.y + at, z, angle));
    }
    for (const c of s.carriers)
      moving += `<b class="amb-tc" data-work="${c.work}" style="left:${round(s.x)}px;top:${round(s.y + c.at)}px;--z:${round(c.size)}px"><svg class="amb-hit" viewBox="0 0 20 20" style="--b:var(--amb-${c.color})"><path d="M10 -6V2" stroke="var(--amb-line)" stroke-width="1"/><rect x="2" y="2" width="16" height="16" fill="var(--amb-shade)" transform="translate(1 1.5)"/><rect x="2" y="2" width="16" height="16" fill="var(--b)" stroke="var(--amb-edge)" stroke-width="1.4"/><rect x="5" y="5" width="10" height="10" fill="none" stroke="var(--amb-edge)" stroke-width="0.9"/></svg></b>`;
  }
  const fills = [...tiles]
    .map(([color, d]) => `<path fill="var(--amb-${color})" d="${d}"/>`)
    .join('');
  return {
    drawing: `<svg class="amb-hang" width="${round(size.width)}" height="${round(size.height)}"><path class="${line}" d="${threads}"/>${fills}</svg>`,
    moving,
  };
}

/** The ring the strands hang from: its back arc dashed. */
function ring(width: number, cx: number, rx: number, ry: number, top: number): string {
  return `<svg class="amb-ring" style="position:absolute;left:0;top:${round(top)}px;width:${round(width)}px;height:${round(ry * 2 + 4)}px"><path class="amb-back" d="M${round(cx - rx)} ${round(ry + 2)}A${round(rx)} ${round(ry)} 0 0 1 ${round(cx + rx)} ${round(ry + 2)}"/><path d="M${round(cx - rx)} ${round(ry + 2)}A${round(rx)} ${round(ry)} 0 0 0 ${round(cx + rx)} ${round(ry + 2)}"/></svg>`;
}

/**
 * Memory pieces in one margin: a ring at the top, strands tapering below it. The strands sway
 * from the ring in two groups, every other strand in each; one tile turns.
 */
function piecesColumn(
  column: Column,
  works: AmbiencePayload['works'],
  mine: number[],
  top: number,
  height: number,
): string {
  const unit = rem();
  const cx = column.width / 2;
  const rx = column.width * 0.44;
  const ry = Math.max(4, column.width * 0.08);
  const cy = top + ry;
  const count = Math.max(5, Math.min(11, Math.round(column.width / (0.95 * unit))));
  const longest = Math.min(height - cy - 2 * unit, column.width * 3.4, 36 * unit);
  const tile = Math.max(5, Math.min(9, column.width / 18));
  let html = ring(column.width, cx, rx, ry, cy - ry - 2);
  if (longest < 4 * unit) return html;
  const strands: Strand[] = Array.from({ length: count }, (_, j) => {
    const angle = (Math.PI * (j + 0.5)) / count;
    const taper = 0.28 + 0.72 * Math.pow(Math.sin(angle), 1.6);
    return {
      x: cx - rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
      length: longest * taper * between(0.94, 1.04),
      carriers: [],
    };
  });
  // The framed tiles hang on the middle strands, spread across them, at heights that step by
  // the golden ratio so that neighbours differ; with more works than strands, a strand takes
  // more than one.
  const lo = Math.floor(count * 0.2);
  const usable = Math.ceil(count * 0.8) - lo;
  const n = mine.length;
  mine.forEach((work, k) => {
    const j = lo + (n <= usable ? Math.floor(((k + 0.5) * usable) / n) : k % usable);
    const s = strands[j]!;
    const at = s.length * (0.3 + 0.5 * ((k * 0.618 + 0.1) % 1));
    s.carriers.push({ work, color: works[work]!.color, at, size: Math.max(14, tile * 2.1) });
  });
  const size = { width: column.width, height: cy + longest * 1.05 + unit };
  for (const g of [0, 1]) {
    const { drawing, moving } = hang(
      strands.filter((_, j) => j % 2 === g),
      tile,
      tile * 1.7,
      size,
      g === 0,
      'amb-ln',
    );
    html += `<div class="amb-g amb-sw amb-a" style="transform-origin:${round(cx)}px ${round(cy)}px;${timing(12, 20)}--r:${round(between(0.3, 0.5))}deg">${drawing}${moving}</div>`;
  }
  return html;
}

/** The band's Sea life: a few creatures, as many as fit up to four, each bobbing in its place. */
function seaMotif(width: number, height: number): string {
  const scale = (height * 0.6) / 34;
  const count = Math.max(
    1,
    Math.min(4, CREATURES.length, Math.floor(width / (64 * scale + 0.5 * rem()))),
  );
  const pitch = width / count;
  return CREATURES.slice(0, count)
    .map((species, i) => {
      const [sw, sh] = SHAPES[species];
      const x = pitch * (i + 0.5) - (sw * scale) / 2;
      const y = (height - sh * scale) / 2;
      const motion = `${timing(8, 12)}--x:${round(between(-4, 4))}px;--y:-2px;--r:${round(between(2, 4))}deg`;
      return creature(
        species,
        TILE_COLORS[i % TILE_COLORS.length]!,
        scale,
        x,
        y,
        i % 2 === 1,
        ' data-motif',
        motion,
      );
    })
    .join('');
}

/** The band's Memory pieces: a small ring and strands, still; two tiles turn. */
function piecesMotif(width: number, height: number): string {
  const unit = rem();
  const count = Math.max(5, Math.min(15, Math.floor(width / (0.6 * unit))));
  const rx = width / 2 - 2;
  const ry = 3;
  const cy = ry + 2;
  const strands: Strand[] = Array.from({ length: count }, (_, j) => {
    const angle = (Math.PI * (j + 0.5)) / count;
    return {
      x: width / 2 - rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
      length: (height - cy - 3) * (0.35 + 0.65 * Math.pow(Math.sin(angle), 1.4)),
      carriers: [],
    };
  });
  let html = ring(width, width / 2, rx, ry, 0);
  // Two tiles turn: one in each half of the chandelier.
  const half = Math.ceil(count / 2);
  for (const part of [strands.slice(0, half), strands.slice(half)]) {
    const { drawing, moving } = hang(part, 4, 7, { width, height }, true, 'amb-ln amb-edge');
    html += `<div class="amb-g">${drawing}${moving}</div>`;
  }
  return html;
}

/**
 * Brings what is drawn up to date with new markup and keeps the nodes that stay, so a redraw of
 * the same art neither flashes nor restarts its motion.
 */
function morph(into: Element, html: string): void {
  const template = document.createElement('template');
  template.innerHTML = html;
  sync(into, template.content);
}

function sync(into: Node, from: Node): void {
  const old = [...into.childNodes];
  const next = [...from.childNodes];
  next.forEach((node, i) => {
    const have = old[i];
    if (have instanceof Element && node instanceof Element && have.nodeName === node.nodeName) {
      // A moving group keeps the pose and the point of its motion that hush() gave it, so that a
      // redraw, even one in the middle of a scroll, never makes it jump.
      const moving = have instanceof HTMLElement && have.classList.contains('amb-a') ? have : null;
      const pose = moving?.style.transform ?? '';
      const phase = moving?.style.getPropertyValue('--o') ?? '';
      const period = moving?.style.getPropertyValue('--t');
      for (const { name } of [...have.attributes])
        if (!node.hasAttribute(name)) have.removeAttribute(name);
      for (const { name, value } of [...node.attributes])
        if (have.getAttribute(name) !== value) have.setAttribute(name, value);
      if (moving) {
        if (pose) moving.style.transform = pose;
        if (phase && moving.style.getPropertyValue('--t') === period)
          moving.style.setProperty('--o', phase);
      }
      sync(have, node);
    } else if (have) into.replaceChild(node, have);
    else into.appendChild(node);
  });
  for (const extra of old.slice(next.length)) extra.parentNode?.removeChild(extra);
}

function teardown(): void {
  layer?.remove();
  motif?.remove();
  layer = undefined;
  motif = undefined;
  shown = undefined;
  carriers = [];
  signature = '';
}

const io = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.classList.toggle('is-off', !entry.isIntersecting);
});

function injectStyle(): void {
  if (document.getElementById('amb-art-style')) return;
  const style = document.createElement('style');
  style.id = 'amb-art-style';
  style.textContent = css;
  document.head.append(style);
}

function draw(): void {
  if (
    kind === 'plain' ||
    root.classList.contains('amb-lock') ||
    matchMedia('(forced-colors: active)').matches
  ) {
    teardown();
    return;
  }
  const p = plan();
  // The carriers in the margins need the findings; the band's motif does not. After a failed
  // request the margins are drawn without carriers, and the next redraw after a while asks
  // again; the carriers also come as soon as the card loads the findings.
  if (p.columns.length && !data && (!failedAt || performance.now() - failedAt > RETRY)) {
    failedAt = 0;
    loadFindings()
      .then((loaded) => (data = loaded))
      .catch(() => (failedAt = performance.now()))
      .finally(schedule);
    return;
  }
  const works = p.columns.length && data ? data.works : [];
  const key = JSON.stringify([kind, p, works.length]);
  if (key === signature) return;
  signature = key;
  injectStyle();
  const again = shown === kind;
  if (p.columns.length) {
    motif?.remove();
    motif = undefined;
    seed = kind === 'sea' ? 11 : 7;
    // One margin takes all the works; two share them by their threads.
    const split = data
      ? p.columns.length === 2
        ? sides(data)
        : [works.map((_, i) => i)]
      : [[], []];
    const html =
      symbols() +
      p.columns
        .map((column, index) => {
          const mine = split[index] ?? [];
          const inner =
            kind === 'sea'
              ? seaColumn(column, works, mine, p.top, p.height, index)
              : piecesColumn(column, works, mine, p.top, p.height);
          return `<div class="amb-col amb-${kind} amb-${column.side}" style="left:${column.x}px;width:${column.width}px">${inner}</div>`;
        })
        .join('');
    if (!layer || !again) {
      layer?.remove();
      layer = document.createElement('div');
      layer.className = 'amb-art amb-m';
      layer.setAttribute('aria-hidden', 'true');
      document.body.prepend(layer);
    }
    morph(layer, html);
    carriers = [...layer.querySelectorAll<HTMLElement>('[data-work]')].map((element) => ({
      work: Number(element.dataset.work),
      side: element.closest('.amb-right') ? 'right' : 'left',
      element,
    }));
  } else if (p.motif) {
    layer?.remove();
    layer = undefined;
    carriers = [];
    const band = document.querySelector<HTMLElement>('[data-amb-band]')!;
    if (!motif || !again) {
      motif?.remove();
      motif = document.createElement('div');
      motif.className = `amb-art amb-motif amb-${kind}`;
      motif.setAttribute('aria-hidden', 'true');
      band.prepend(motif);
      io.observe(motif);
    }
    motif.style.left = `${p.motif.x}px`;
    motif.style.width = `${Math.round(p.motif.width)}px`;
    // Its box inside the band, as art.css places it.
    const height = motif.clientHeight;
    seed = kind === 'sea' ? 5 : 3;
    morph(
      motif,
      kind === 'sea'
        ? symbols() + seaMotif(p.motif.width, height)
        : piecesMotif(p.motif.width, height),
    );
  } else {
    teardown();
    return;
  }
  const art = layer ?? motif;
  // A newly chosen background fades in on the next frame; a redraw of the same one shows at once.
  if (art && !again) requestAnimationFrame(() => art.classList.add('is-in'));
  else art?.classList.add('is-in');
  shown = kind;
}

function schedule(): void {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
}

artHooks.carriers = () => carriers;
artHooks.hold = (on) => root.classList.toggle('amb-hold', on);

// Findings that a later request brings (the card's, after the art's own failed): the carriers.
onFindings((loaded) => {
  data = loaded;
  failedAt = 0;
  schedule();
});

// The card loads on the first click on a carrier; pointing at one starts the download early.
const carrierAt = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>('.amb-m [data-work]') : null;
document.addEventListener('pointerover', (event) => {
  if (carrierAt(event.target)) void loadCard().catch(() => {});
});
document.addEventListener('click', (event) => {
  const carrier = carrierAt(event.target);
  if (carrier) openFinding(carrier, { work: Number(carrier.dataset.work) });
});

document.addEventListener('visibilitychange', () =>
  root.classList.toggle('amb-paused', document.hidden),
);

/**
 * While the visitor scrolls (or turns the wheel at the page's end), the art rests: a moving
 * group, even a paused one, is restyled on every frame the page draws, and scrolling draws many.
 * Each group keeps its pose with no animation at all, and goes on from the same point of its
 * motion a moment after the scrolling stops.
 */
function hush(on: boolean): void {
  const art = layer ?? motif;
  if (art)
    for (const el of art.querySelectorAll<HTMLElement>('.amb-a')) {
      if (!on) {
        el.style.removeProperty('transform');
        continue;
      }
      const effect = el.getAnimations()[0]?.effect;
      if (!effect) continue;
      const delay = Number(effect.getTiming().delay ?? 0);
      const elapsed = Number(effect.getComputedTiming().localTime ?? 0);
      el.style.transform = getComputedStyle(el).transform;
      el.style.setProperty('--o', `${Math.round(delay - elapsed)}ms`);
    }
  root.classList.toggle('amb-rest', on);
}

let rest = 0;
const settle = () => {
  if (!layer && !motif) return;
  if (!rest) hush(true);
  clearTimeout(rest);
  rest = window.setTimeout(() => {
    rest = 0;
    hush(false);
  }, 300);
};
for (const type of ['scroll', 'wheel', 'touchmove'])
  window.addEventListener(type, settle, { passive: true });

const resize = new ResizeObserver(() => schedule());
for (const box of contentRoots()) resize.observe(box);
window.addEventListener('resize', schedule);
// New fonts can move text sideways without changing a box's size: measure everything again.
void document.fonts?.ready.then(() => {
  measured = undefined;
  schedule();
});

/** Called by the control: draws, redraws or removes the art for a background. */
export function setAmbience(next: Ambience): void {
  kind = next;
  schedule();
}
