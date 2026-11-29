// The art of the backgrounds (D80), loaded after first paint for Sea life and Memory pieces.
//
// Where: only in free space. It measures, in the browser, how far the window's edges are from
// the widest content (the header, the band, main and the footer, and anything inside them that
// reaches further), again whenever their size, the fonts or the window change, and draws a
// column in a margin only where that free width holds the column plus a safety gap (rem-based,
// so larger default text or zoom simply leave less room, and at some point none). Where no
// margin is wide enough, a small motif fills the empty start of the band under the header, if
// that is wide enough; otherwise nothing is drawn. The layer is decorative: aria-hidden, no tab
// stops, and the pointer passes through it except over the carriers in the margins.
//
// What: Sea life is a column of paper cut-outs under a water line, one creature per work, all at
// one scale and at even steps down the margin. Memory pieces is a chandelier in each margin: a
// thin ring at the top with strands of small tiles, longest in the middle; one larger framed
// tile per work. A click on a creature or a framed tile opens a finding from that work.
//
// Motion: transforms and opacity only, at most about 60 animations at any width, none under
// reduced motion, all held still while the tab is hidden, the card is open, or the art is out
// of view. Nothing follows the scroll.
import css from './art.css?inline';
import { artHooks, showFinding, type Carrier } from './card.ts';
import { loadFindings } from './data.ts';
import type { Ambience, AmbiencePayload } from './types.ts';

const root = document.documentElement;

/** Each work's creature (sea) and color, in the order of the findings' works. */
const SPECIES = ['s', 'c', 'j', 'f', 't', 'o', 'w'] as const;
const COLORS = ['warm', 'rose', 'violet', 'blue', 'green', 'paper', 'sand'] as const;
const TILE_COLORS = ['paper', 'blue', 'rose', 'sand', 'warm', 'green', 'violet'] as const;

/** Each creature's drawing, in units of one shared scale: [width, height, body]. */
const SHAPES: Record<(typeof SPECIES)[number], [number, number, string]> = {
  f: [
    60,
    34,
    '<g fill="var(--b)"><path d="M3 17C9 6 27 2 40 11L55 3C52 12 52 22 55 31L40 23C27 32 9 28 3 17Z"/><path d="M21 7C25 1 33 1 37 9Z"/></g><g fill="none" stroke="var(--d)" stroke-width="1.5" stroke-linecap="round"><path d="M19 9Q23 17 19 25M27 10Q30 17 27 25M44 11L48 17L44 23"/><path d="M12 15h.01" stroke-width="3.4"/></g>',
  ],
  t: [
    60,
    58,
    '<path fill="var(--b)" d="M30 2.5C33 2.5 35 5.5 35 9S33 15 30 15 25 12.5 25 9 27 2.5 30 2.5ZM30 14.5C39 14.5 44.5 22 44.5 31S39 47.5 30 47.5 15.5 40 15.5 31 21 14.5 30 14.5ZM17 23C10 17 4 16 1 20 5 24 11 27 17 29ZM43 23C50 17 56 16 59 20 55 24 49 27 43 29ZM19 41C14 45 12 50 13 54 17 52 21 48 23 45ZM41 41C46 45 48 50 47 54 43 52 39 48 37 45ZM28 47L30 53 32 47Z"/><g fill="none" stroke="var(--d)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M24 25L30 21 36 25V33L30 37 24 33ZM30 21V16M36 25L42.5 22M36 33L42.5 37M30 37V46M24 33L17.5 37M24 25L17.5 22"/><path d="M28 7h.01M32 7h.01" stroke-width="2.4"/></g>',
  ],
  s: [
    40,
    39,
    '<path fill="var(--b)" d="M15.4 14.7Q20 -4 24.6 14.7Q43.8 13.3 27.4 23.4Q34.7 41.2 20 28.8Q5.3 41.2 12.6 23.4Q-3.8 13.3 15.4 14.7Z" transform="translate(0 3)"/><path fill="none" stroke="var(--d)" stroke-width="2.4" stroke-linecap="round" d="M20 13h.01M30.5 20.6h.01M26.5 32.9h.01M13.5 32.9h.01M9.5 20.6h.01M20 24h.01"/>',
  ],
  j: [
    34,
    54,
    '<path fill="var(--b)" d="M3 20C3 8 31 8 31 20 28 22.5 25.5 21 23 20 20 22.5 14 22.5 11 20 8.5 21 6 22.5 3 20Z"/><path fill="none" stroke="var(--b)" stroke-width="1.8" stroke-linecap="round" d="M9 22C7 29 12 34 9 41 8 44 9 47 10 49M17 22C19 31 14 37 17 47M25 22C27 29 22 35 25 42"/><path fill="none" stroke="var(--d)" stroke-width="1.4" stroke-linecap="round" d="M10.5 12Q9 16 10.5 19M17 10.5V19M23.5 12Q25 16 23.5 19"/>',
  ],
  o: [
    44,
    52,
    '<path fill="var(--b)" d="M22 3C31 3 36 10 36 18 36 23 33 26 31 28H13C11 26 8 23 8 18 8 10 13 3 22 3Z"/><path fill="none" stroke="var(--b)" stroke-width="3.4" stroke-linecap="round" d="M14 26C8 32 4 37 6 43 7 46 11 46 11 42M19 27C17 34 15 41 18 48M25 27C27 34 29 41 26 48M30 26C36 32 40 37 38 43 37 46 33 46 33 42"/><path fill="none" stroke="var(--d)" stroke-width="1.4" stroke-linecap="round" d="M17 9.5Q22 7 27 9.5"/><path fill="none" stroke="var(--d)" stroke-width="3" stroke-linecap="round" d="M17.5 17h.01M26.5 17h.01"/>',
  ],
  w: [
    64,
    30,
    '<path fill="var(--b)" d="M2 18C2 10 12 6 26 6 38 6 46 10 52 15L60 9C61 13 60 17 58 19 60 21 61 25 60 28L52 22C46 26 38 28 26 28 12 28 2 25 2 18Z"/><path fill="none" stroke="var(--d)" stroke-width="1.4" stroke-linecap="round" d="M7 21.5Q20 25.5 36 23.5M24 21Q27 26 32 25.5"/><path fill="none" stroke="var(--d)" stroke-width="2.6" stroke-linecap="round" d="M11 15h.01"/>',
  ],
  c: [
    48,
    36,
    '<path fill="var(--b)" d="M24 12C33 12 38 17 38 22S32 31 24 31 10 27 10 22 15 12 24 12ZM8 3C3 4 1 9 4 13 6 15 9 15 11 13L8 10 13 9C13 5 11 3 8 3ZM40 3C45 4 47 9 44 13 42 15 39 15 37 13L40 10 35 9C35 5 37 3 40 3Z"/><path fill="none" stroke="var(--b)" stroke-width="2.2" stroke-linecap="round" d="M11 14L15 19M37 14L33 19M12 25L5 28M12 28L7 33M36 25L43 28M36 28L41 33"/><path fill="none" stroke="var(--d)" stroke-width="1.4" stroke-linecap="round" d="M17 21Q24 25 31 21"/><path fill="none" stroke="var(--d)" stroke-width="2.6" stroke-linecap="round" d="M20.5 16h.01M27.5 16h.01"/>',
  ],
};

/** The symbols, once per page; the card's overlay reuses them for the carriers it lifts. */
function symbols(): string {
  const defs = Object.entries(SHAPES)
    .map(
      ([id, [w, h, body]]) => `<symbol id="amb-s-${id}" viewBox="0 0 ${w} ${h}">${body}</symbol>`,
    )
    .join('');
  return `<svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg>`;
}

let kind: Ambience = 'plain';
let data: AmbiencePayload | undefined;
let layer: HTMLElement | undefined;
let motif: HTMLElement | undefined;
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

function contentRoots(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>(
      '.site-header__inner, [data-amb-band], #main, .site-footer > .container',
    ),
  ];
}

/**
 * The left and right edges of the widest content: each root's content box, widened by any
 * element inside it that reaches further (clipped by the boxes that scroll it). SVG drawings
 * count as their outer box.
 */
function contentEdges(): { left: number; right: number } {
  let left = Infinity;
  let right = -Infinity;
  for (const box of contentRoots()) {
    const r = box.getBoundingClientRect();
    if (!r.width) continue;
    const style = getComputedStyle(box);
    left = Math.min(left, r.left + parseFloat(style.paddingLeft));
    right = Math.max(right, r.right - parseFloat(style.paddingRight));
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (node) =>
        (node as Element).closest('.amb-art')
          ? NodeFilter.FILTER_REJECT
          : node instanceof SVGElement && node.ownerSVGElement
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT,
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node as Element;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) continue;
      if (rect.left >= left && rect.right <= right) continue;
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
  return { left, right };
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
  motif?: { x: number; width: number };
}

function plan(): Plan {
  const unit = rem();
  const gap = 1.5 * unit;
  const min = 4 * unit;
  const max = 11 * unit;
  const width = root.clientWidth;
  const { left, right } = contentEdges();
  const columns: Column[] = [];
  const free = { left: Math.max(0, left), right: Math.max(0, width - right) };
  for (const side of ['left', 'right'] as const) {
    const room = free[side] - gap;
    if (room < min) continue;
    const w = Math.min(max, room);
    const x = side === 'left' ? (room - w) / 2 : width - free[side] + gap + (room - w) / 2;
    columns.push({ side, x: Math.round(x), width: Math.round(w) });
  }
  const bar = document.querySelector('.site-header__bar');
  const top = Math.round((bar ? bar.getBoundingClientRect().bottom + scrollY : 0) + 1.25 * unit);
  const result: Plan = { columns, top, height: window.innerHeight };
  if (columns.length) return result;
  // No margin: the empty start of the band, left of its buttons.
  const band = document.querySelector<HTMLElement>('[data-amb-band]');
  if (!band) return result;
  const style = getComputedStyle(band);
  const start = parseFloat(style.paddingLeft);
  const controls = [...band.children].filter(
    (child) => !child.classList.contains('amb-art') && (child as HTMLElement).offsetWidth > 0,
  );
  const bandBox = band.getBoundingClientRect();
  const first = Math.min(...controls.map((c) => c.getBoundingClientRect().left - bandBox.left));
  const room = first - start - 0.75 * unit;
  // One line of controls only: a wrapped band has no empty start to speak of.
  const oneLine = band.offsetHeight <= Math.ceil(2 * unit) + 1;
  if (oneLine && room >= 4.5 * unit) result.motif = { x: start, width: Math.min(16 * unit, room) };
  return result;
}

// ---- Drawing ----

function creature(
  work: number,
  scale: number,
  x: number,
  y: number,
  flip: boolean,
  motion: string,
): { html: string; w: number; h: number } {
  const species = SPECIES[work % SPECIES.length]!;
  const [sw, sh] = SHAPES[species];
  const w = Math.round(sw * scale);
  const h = Math.round(sh * scale);
  const turn = flip ? ` transform="translate(${sw} 0) scale(-1 1)"` : '';
  const html =
    `<i class="amb-c" data-work="${work}" style="left:${round(x)}px;top:${round(y)}px;width:${w}px;height:${h}px;${motion}">` +
    `<svg class="amb-cr amb-hit" viewBox="-2 -2 ${sw + 6} ${sh + 7}" style="--b:var(--amb-${COLORS[work % COLORS.length]})"><g${turn}>` +
    `<use class="amb-sh" href="#amb-s-${species}" x="1.5" y="2.5" width="${sw}" height="${sh}"/>` +
    `<use href="#amb-s-${species}" width="${sw}" height="${sh}"/></g></svg></i>`;
  return { html, w, h };
}

/** Sea life in one margin: a water line, then one creature per work at even steps. */
function seaColumn(column: Column, works: number[], top: number, height: number, index: number) {
  const unit = rem();
  const scale = Math.min(1.5, Math.max(0.7, (column.width * 0.62) / 64));
  const surface = top;
  const start = surface + 1.5 * unit;
  const room = height - start - unit;
  const step = 64 * scale * 0.9 + 2 * unit;
  const count = Math.max(0, Math.min(works.length, Math.floor(room / step)));
  const pitch = count ? room / count : 0;
  // The two margins are half a step apart, so the rhythm alternates across the page.
  const phase = index ? 0.75 : 0.25;
  // A still water line across the column, above the creatures.
  let html = `<svg class="amb-water" width="${column.width}" height="12" style="position:absolute;left:0;top:${surface - 6}px"><path class="amb-surface" d="${wave(column.width, 12)}"/></svg>`;
  for (let i = 0; i < count; i++) {
    const work = works[i]!;
    const species = SPECIES[work % SPECIES.length]!;
    const [sw, sh] = SHAPES[species];
    const w = sw * scale;
    const h = sh * scale;
    const leftSide = (i + index) % 2 === 0;
    const x = leftSide ? (column.width - w) * 0.12 : (column.width - w) * 0.88;
    const y = Math.min(start + room - h, start + (i + phase) * pitch - h / 2);
    const motion = `${timing(9, 15)}--x:${round(between(-0.12, 0.12) * (column.width - w))}px;--y:${round(-between(0.3, 0.55) * unit)}px;--r:${round(between(1.5, 3.5))}deg`;
    html += creature(work, scale, x, Math.max(start, y), !leftSide, motion).html;
  }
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

/** One strand of tiles: a thread with small tiles drawn in, and the moving parts beside it. */
function strand(
  x: number,
  y: number,
  length: number,
  tile: number,
  stepSize: number,
  carriersOn: Array<{ work: number; at: number; size: number }>,
  turning: boolean,
  glint: boolean,
): string {
  const half = tile;
  let rects = '';
  let moving = '';
  let turned = !turning;
  let glinted = !glint;
  for (
    let at = between(0.3, 1) * stepSize;
    at < length - tile / 2;
    at += stepSize * between(0.85, 1.2)
  ) {
    if (carriersOn.some((c) => Math.abs(c.at - at) < c.size * 0.8)) continue;
    const size = round(tile * between(0.75, 1.15));
    const color = TILE_COLORS[Math.floor(random() * TILE_COLORS.length)]!;
    if (!turned && at > length * 0.25 && random() < 0.25) {
      turned = true;
      moving += `<b class="amb-tt${glinted ? '' : ' amb-gl'}" style="left:${half}px;top:${round(at)}px;--z:${size}px;--c:var(--amb-${color});--a:${round(between(-30, 30))}deg;${timing(12, 22)}--g:${round(between(9, 15))}s"></b>`;
      glinted = true;
      continue;
    }
    rects += `<rect x="${round(half - size / 2)}" y="${round(at - size / 2)}" width="${size}" height="${size}" transform="rotate(${round(between(-35, 35))} ${half} ${round(at)})" fill="var(--amb-${color})"/>`;
  }
  for (const c of carriersOn)
    moving += `<b class="amb-tc" data-work="${c.work}" style="left:${half}px;top:${round(c.at)}px;--z:${round(c.size)}px"><svg class="amb-hit" viewBox="0 0 20 20" style="--b:var(--amb-${COLORS[c.work % COLORS.length]})"><path d="M10 -6V2" stroke="var(--amb-line)" stroke-width="1"/><rect x="2" y="2" width="16" height="16" fill="var(--amb-shade)" transform="translate(1 1.5)"/><rect x="2" y="2" width="16" height="16" fill="var(--b)" stroke="var(--amb-line)" stroke-width="1"/><rect x="5" y="5" width="10" height="10" fill="none" stroke="var(--amb-line)" stroke-width="0.8"/></svg></b>`;
  return `<div class="amb-st" style="left:${round(x - half)}px;top:${round(y)}px;width:${half * 2}px;height:${round(length)}px;${timing(10, 18)}--r:${round(between(0.35, 0.8))}deg"><svg width="${half * 2}" height="${round(length)}"><line x1="${half}" x2="${half}" y1="0" y2="${round(length)}"/>${rects}</svg>${moving}</div>`;
}

/** Memory pieces in one margin: a ring at the top, strands tapering below it. */
function piecesColumn(column: Column, works: number[], top: number, height: number) {
  const unit = rem();
  const cx = column.width / 2;
  const rx = column.width * 0.44;
  const ry = Math.max(4, column.width * 0.08);
  const cy = top + ry;
  const count = Math.max(5, Math.min(11, Math.round(column.width / (0.95 * unit))));
  const longest = Math.min(height - cy - 2 * unit, column.width * 3.4, 36 * unit);
  const tile = Math.max(5, Math.min(9, column.width / 18));
  let html = `<svg class="amb-ring" style="position:absolute;left:0;top:${round(cy - ry - 2)}px;width:${column.width}px;height:${round(ry * 2 + 4)}px"><path class="amb-back" d="M${cx - rx} ${ry + 2}A${rx} ${ry} 0 0 1 ${cx + rx} ${ry + 2}"/><path d="M${cx - rx} ${ry + 2}A${rx} ${ry} 0 0 0 ${cx + rx} ${ry + 2}"/></svg>`;
  if (longest < 4 * unit) return html;
  const strands = Array.from({ length: count }, (_, j) => {
    const angle = (Math.PI * (j + 0.5)) / count;
    const taper = 0.28 + 0.72 * Math.pow(Math.sin(angle), 1.6);
    return {
      x: cx - rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
      length: longest * taper * between(0.94, 1.04),
      carriers: [] as Array<{ work: number; at: number; size: number }>,
    };
  });
  // The framed tiles hang on the middle strands, at different heights.
  const middle = Math.floor(count / 2);
  const order = [0, -2, 2, -1, 1, -3, 3].map((d) => middle + d).filter((j) => j >= 0 && j < count);
  works.forEach((work, i) => {
    const s = strands[order[i % order.length]!]!;
    const at = s.length * [0.3, 0.52, 0.7, 0.42, 0.6, 0.36, 0.8][i % 7]!;
    s.carriers.push({ work, at, size: Math.max(14, tile * 2.1) });
  });
  strands.forEach((s, j) => {
    html += strand(s.x, s.y, s.length, tile, tile * 1.7, s.carriers, j % 3 === 1, j % 4 === 2);
  });
  return html;
}

function seaMotif(width: number, height: number): string {
  const scale = (height * 0.6) / 34;
  // A few creatures at one scale and even steps: as many as fit, up to four.
  const count = Math.max(1, Math.min(4, Math.floor(width / (64 * scale + 0.5 * rem()))));
  const works = [3, 4, 6, 5].slice(0, count);
  const pitch = width / works.length;
  return works
    .map((work, i) => {
      const [sw, sh] = SHAPES[SPECIES[work]!];
      const x = pitch * (i + 0.5) - (sw * scale) / 2;
      const y = (height - sh * scale) / 2;
      return creature(
        work,
        scale,
        x,
        y,
        i % 2 === 1,
        `${timing(8, 12)}--x:${round(between(-4, 4))}px;--y:-2px;--r:${round(between(2, 4))}deg`,
      ).html.replace(' data-work', ' data-motif');
    })
    .join('');
}

function piecesMotif(width: number, height: number): string {
  const unit = rem();
  const count = Math.max(5, Math.min(15, Math.floor(width / (0.6 * unit))));
  const rx = width / 2 - 2;
  const ry = 3;
  const cy = ry + 2;
  let html = `<svg class="amb-ring" style="position:absolute;left:0;top:0;width:${width}px;height:${ry * 2 + 4}px"><path class="amb-back" d="M2 ${cy}A${rx} ${ry} 0 0 1 ${width - 2} ${cy}"/><path d="M2 ${cy}A${rx} ${ry} 0 0 0 ${width - 2} ${cy}"/></svg>`;
  for (let j = 0; j < count; j++) {
    const angle = (Math.PI * (j + 0.5)) / count;
    const length = (height - cy - 3) * (0.35 + 0.65 * Math.pow(Math.sin(angle), 1.4));
    html += strand(
      width / 2 - rx * Math.cos(angle),
      cy + ry * Math.sin(angle),
      length,
      4,
      7,
      [],
      false,
      false,
    );
  }
  return html;
}

function teardown(): void {
  layer?.remove();
  motif?.remove();
  layer = undefined;
  motif = undefined;
  carriers = [];
  signature = '';
}

const io = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.classList.toggle('is-off', !entry.isIntersecting);
});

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
  const key = JSON.stringify([kind, p, data ? data.works.length : 0]);
  if (key === signature) return;
  teardown();
  signature = key;
  if (!document.getElementById('amb-art-style')) {
    const style = document.createElement('style');
    style.id = 'amb-art-style';
    style.textContent = css;
    document.head.append(style);
  }
  const works = data ? data.works.map((_, i) => i) : [];
  if (p.columns.length) {
    // Works alternate between the margins in time order; one margin takes them all.
    seed = kind === 'sea' ? 11 : 7;
    const html = p.columns
      .map((column, index) => {
        const mine = p.columns.length === 2 ? works.filter((w) => w % 2 === index) : works;
        const body =
          kind === 'sea'
            ? seaColumn(column, mine, p.top, p.height, index)
            : piecesColumn(column, mine, p.top, p.height);
        return `<div class="amb-col amb-${kind} amb-${column.side}" style="left:${column.x}px;width:${column.width}px">${body}</div>`;
      })
      .join('');
    layer = document.createElement('div');
    layer.className = 'amb-art amb-m';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = symbols() + html;
    document.body.prepend(layer);
    carriers = [...layer.querySelectorAll<HTMLElement>('[data-work]')].map((element) => ({
      work: Number(element.dataset.work),
      side: element.closest('.amb-right') ? 'right' : 'left',
      element,
    }));
    io.observe(layer);
  } else if (p.motif) {
    const band = document.querySelector<HTMLElement>('[data-amb-band]')!;
    // art.css insets the motif by 2px at the top and 4px at the bottom of the band.
    const height = band.offsetHeight - 6;
    seed = kind === 'sea' ? 5 : 3;
    motif = document.createElement('div');
    motif.className = `amb-art amb-motif amb-${kind}`;
    motif.setAttribute('aria-hidden', 'true');
    motif.style.left = `${p.motif.x}px`;
    motif.style.width = `${Math.round(p.motif.width)}px`;
    motif.innerHTML =
      kind === 'sea'
        ? symbols() + seaMotif(p.motif.width, height)
        : piecesMotif(p.motif.width, height);
    band.prepend(motif);
    io.observe(motif);
  }
  // Fade in on the next frame.
  const shown = layer ?? motif;
  if (shown) requestAnimationFrame(() => shown.classList.add('is-in'));
}

function schedule(): void {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    if (kind !== 'plain' && !data)
      loadFindings()
        .then((loaded) => {
          data = loaded;
          draw();
        })
        .catch(() => draw());
    else draw();
  });
}

artHooks.carriers = () => carriers;
artHooks.hold = (on) => root.classList.toggle('amb-hold', on);

document.addEventListener('click', (event) => {
  const carrier = (event.target as Element).closest<HTMLElement>('.amb-m [data-work]');
  if (carrier) void showFinding({ work: Number(carrier.dataset.work) });
});
document.addEventListener('visibilitychange', () =>
  root.classList.toggle('amb-paused', document.hidden),
);
const resize = new ResizeObserver(() => schedule());
for (const box of contentRoots()) resize.observe(box);
window.addEventListener('resize', schedule);
void document.fonts?.ready.then(schedule);

/** Called by the control: draws, redraws or removes the art for a background. */
export function setAmbience(next: Ambience): void {
  kind = next;
  schedule();
}
