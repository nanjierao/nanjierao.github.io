// The art of the backgrounds (D80, D84), loaded after first paint for Sea life and Memory pieces.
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
// What (D84): Sea life is a painted ocean wall filling each margin with a crowd of paper cut-outs
// on it (sea.ts); Memory pieces is a tall cascade of small mirrors and photographs hanging from a
// ring (pieces.ts). Both are painted as still images, in a worker where the browser can paint in
// one, else on this thread step by step, after first paint and again when the margins, the theme
// or the pixel density change (a change of size once it has settled). What a page painted is
// kept for the visit, so that the next page with the same margins shows it at once. Over them:
// one carrier per work (a larger cut-out, colored, pinned and lit, or a framed photograph among
// the tiles) and, for Memory pieces, two glints and a turning tile per margin. Which creature and color stand for which work comes with the findings
// (src/data/ambience.ts). Works that share a thread sit in the same margin, so that the card can
// join them with curves. A click on a carrier loads the card, the first time, and opens a finding
// from that work. The band's motif has no carriers and stands for no work.
//
// Motion: transforms and opacity only, on a few elements per margin (each animated element is
// restyled on every frame the page draws), none under reduced motion, all held still while the
// tab is hidden, the card is open, the art is out of view or the visitor scrolls (it moves again
// a moment after the scrolling stops). Nothing follows the scroll, and a toolbar that hides or
// shows while a phone or tablet scrolls changes nothing that is drawn.
import css from './art.css?inline';
import { loadFindings, onFindings } from './data.ts';
import { artHooks, type Carrier } from './hooks.ts';
import { at, make, type Look } from './dom.ts';
import type { Job, Painted } from './kit.ts';
import { loadCard, openFinding } from './open.ts';
import type { Ambience, AmbiencePayload } from './types.ts';

const root = document.documentElement;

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

interface Plan {
  columns: Array<{ side: 'left' | 'right'; x: number; width: number }>;
  top: number;
  height: number;
  /** The band motif: its start and width inside the band, when no margin has art. */
  motif?: { x: number; width: number };
}

/**
 * The columns: where a margin holds at least 4rem besides a 1.5rem gap to the content and a
 * 0.5rem inset from the window's edge. Sea life's wall takes the whole of it; Memory pieces'
 * cascade up to 15rem, in its middle. Both run from 0.5rem under the window's top to 0.5rem
 * above its foot: the layer is fixed to the window, so the walls sit the same at every scroll
 * position (at the top of a page they stand beside the header).
 */
function plan(): Plan {
  const unit = rem();
  const gap = 1.5 * unit;
  const edge = 0.5 * unit;
  const max = kind === 'sea' ? Infinity : 15 * unit;
  const width = root.clientWidth;
  const { left, right } = contentEdges();
  const columns: Plan['columns'] = [];
  const free = { left: Math.max(0, left), right: Math.max(0, width - right) };
  for (const side of ['left', 'right'] as const) {
    const room = free[side] - gap - edge;
    if (room < 4 * unit) continue;
    const w = Math.min(max, room);
    const x = side === 'left' ? edge + (room - w) / 2 : right + gap + (room - w) / 2;
    columns.push({ side, x: Math.round(x), width: Math.floor(w) });
  }
  if (columns.length)
    return { columns, top: Math.round(edge), height: Math.round(steadyHeight() - 2 * edge) };
  const band = document.querySelector<HTMLElement>('[data-amb-band]');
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
  // creature or a small chandelier (since D110 the band holds one button: a 320 px phone has
  // 143 px). Sea life's
  // window of the sea grows to 16rem; Memory pieces' chandelier keeps a phone's proportions,
  // about 3:1, up to 5.25rem.
  const oneLine = band.offsetHeight <= (parseFloat(style.minHeight) || 2 * unit) + 1;
  if (oneLine && room >= 3 * unit)
    result.motif = {
      x: start,
      width: Math.round(Math.min((kind === 'sea' ? 16 : 5.25) * unit, room)),
    };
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

// ---- Painting: in a worker where it can be, else here, step by step ----

type Art = 'sea' | 'pieces';

/** Each background's own part of the art (sea-look.ts, pieces-look.ts), loaded when chosen. */
const looks: Partial<Record<Art, Look>> = {};
const loading: Partial<Record<Art, Promise<boolean>>> = {};
/** When a look last failed to load: it is asked for again on the next choice, or a while later. */
const lookFailedAt: Partial<Record<Art, number>> = {};

/** Each look on its own, so that the one chosen is the only one fetched. */
const LOOKS: Record<Art, () => Promise<Look>> = {
  sea: () => import('./sea-look.ts'),
  pieces: () => import('./pieces-look.ts'),
};

function load(art: Art): Promise<boolean> {
  loading[art] ??= LOOKS[art]().then(
    (look) => {
      const style = document.createElement('style');
      style.textContent = look.css;
      document.head.append(style);
      looks[art] = look;
      return true;
    },
    () => {
      delete loading[art];
      lookFailedAt[art] = performance.now();
      return false;
    },
  );
  return loading[art]!;
}

let probe: CanvasRenderingContext2D | null | undefined;

/** The art tokens a painter reads, each a list of colors as #rrggbb in the current theme. */
function tones(art: Art, colors: string[]): Record<string, string[]> {
  const style = getComputedStyle(root);
  // However the stylesheet writes a color (#fff, a name), the painters get #rrggbb.
  probe ??= document.createElement('canvas').getContext('2d');
  const hex = (color: string) => {
    if (!probe) return color;
    probe.fillStyle = '#000';
    probe.fillStyle = color;
    return String(probe.fillStyle);
  };
  const list = (name: string) => style.getPropertyValue(name).trim().split(/\s+/).map(hex);
  return Object.fromEntries([
    ...looks[art]!.tokens.map((name) => [name, list(`--amb-${art}-${name}`)]),
    ...colors.map((color) => [`w-${color}`, list(`--amb-${color}`)]),
  ]);
}

const workers: Partial<Record<Art, Worker | null>> = {};
let asked = 0;

/**
 * Lets a painting on this thread yield to the page at its painter's pauses, once 8 ms of its
 * script have run since the last yield. A message, not a timer, so that no clamp of nested
 * timers slows it. The browser still draws each step's canvas work at the end of its task, so
 * on a slow processor a step can take 100 ms or more.
 */
function slicer(): () => Promise<void> {
  let last = performance.now();
  const channel = new MessageChannel();
  return async () => {
    if (performance.now() - last < 8) return;
    await new Promise((resolve) => {
      channel.port1.onmessage = resolve;
      channel.port2.postMessage(0);
    });
    last = performance.now();
  };
}

async function painted(job: Job): Promise<Painted> {
  const look = looks[job.kind]!;
  if (workers[job.kind] === undefined)
    try {
      workers[job.kind] = typeof OffscreenCanvas === 'undefined' ? null : look.worker();
    } catch {
      workers[job.kind] = null;
    }
  const worker = workers[job.kind];
  if (worker)
    try {
      return await new Promise<Painted>((resolve, reject) => {
        const id = ++asked;
        worker.onmessage = ({ data: reply }) => {
          if (reply.id !== id) return;
          if (reply.painted) resolve(reply.painted);
          else reject(new Error(reply.error));
        };
        worker.onerror = () => reject(new Error('worker'));
        worker.postMessage({ id, job });
      });
    } catch {
      // A worker that fails is not asked again: this thread paints from now on.
      worker.terminate();
      workers[job.kind] = null;
    }
  // On this thread: at one device pixel to a pixel, yielding between its steps.
  const { paint } = await look.painter();
  return paint({ ...job, dpr: 1 }, slicer());
}

// ---- Kept for the visit: the next page with the same margins shows them at once ----

/** A value in this tab's session storage, set when given; empty where storage fails. */
function session(key: string, value?: string): string {
  try {
    if (value) sessionStorage.setItem(key, value);
    return sessionStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

const visit = session('amb-visit') || session('amb-visit', String(Math.random()).slice(2));
/** The background whose art the last page of this visit showed. */
const before = session('amb-shown');

let store: Promise<IDBDatabase> | undefined;

/** One request on the store of painted pictures (IndexedDB); undefined where it fails. */
async function kept<T>(
  write: boolean,
  act: (s: IDBObjectStore) => IDBRequest,
): Promise<T | undefined> {
  store ??= new Promise((resolve, reject) => {
    const open = indexedDB.open('amb-art', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('art');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    const db = await store;
    return await new Promise<T | undefined>((resolve) => {
      const request = act(
        db.transaction('art', write ? 'readwrite' : 'readonly').objectStore('art'),
      );
      request.onsuccess = () => resolve(request.result as T);
      request.onerror = () => resolve(undefined);
    });
  } catch {
    return undefined;
  }
}

/**
 * A painting for a job: the one this visit already painted for the same job (one is kept per
 * background and theme, so the store stays small), or a new one, which is kept. True when kept.
 */
async function obtain(job: Job): Promise<[Painted, boolean]> {
  const sig = JSON.stringify(job);
  const slot = `${job.kind} ${job.dark}`;
  type Kept = { sig: string; visit: string; painted: Painted };
  const hit = visit ? await kept<Kept>(false, (s) => s.get(slot)) : undefined;
  if (hit?.sig === sig && hit.visit === visit) return [hit.painted, true];
  const fresh = await painted(job);
  if (visit) void kept(true, (s) => s.put({ sig, visit, painted: fresh } satisfies Kept, slot));
  return [fresh, false];
}

// ---- Showing it ----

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
let job = 0;
let busy = false;
let again = false;
let urls: string[] = [];
/** When the window last changed size: a new painting waits until it settles. */
let resizedAt = 0;
let settling = 0;
const SETTLE = 250;

function teardown(): void {
  job++;
  layer?.remove();
  motif?.remove();
  layer = undefined;
  motif = undefined;
  shown = undefined;
  carriers = [];
  signature = '';
  for (const url of urls) URL.revokeObjectURL(url);
  urls = [];
}

const io = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.classList.toggle('is-off', !entry.isIntersecting);
});

const sheet = document.createElement('style');
sheet.textContent = css;

function draw(): void {
  if (
    kind === 'plain' ||
    root.classList.contains('amb-lock') ||
    matchMedia('(forced-colors: active)').matches
  ) {
    teardown();
    return;
  }
  const art = kind;
  if (!looks[art]) {
    // The art of another background goes; this one's comes once its look is in. A look that
    // failed to load is asked for again on the next choice of a background, or a while later.
    teardown();
    const failed = lookFailedAt[art];
    if (failed === undefined || performance.now() - failed > RETRY)
      void load(art).then((ok) => ok && schedule());
    return;
  }
  // One painting at a time; a change that comes meanwhile is drawn when it is done.
  if (busy) {
    again = true;
    return;
  }
  if (!sheet.isConnected) document.head.append(sheet);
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
  const t = tones(art, [...new Set(works.map((w) => w.color))]);
  const key = JSON.stringify([art, p, works.length, devicePixelRatio, t]);
  if (key === signature) {
    (layer ?? motif)?.classList.remove('is-old');
    return;
  }
  signature = key;
  const fresh = shown !== art;
  // At once: a margin that no longer holds its column loses it, the others take their new place
  // (their pictures are cut or stretched to it until the new ones are painted).
  if (layer && (fresh || !p.columns.length)) {
    layer.remove();
    layer = undefined;
    carriers = [];
  }
  for (const col of layer?.querySelectorAll<HTMLElement>('.amb-col') ?? []) {
    const column = p.columns.find((c) => col.classList.contains(`amb-${c.side}`));
    if (column) at(col, column.x + column.width / 2, p.top + p.height / 2, column.width, p.height);
    else col.remove();
  }
  if (motif && (fresh || p.columns.length || !p.motif)) {
    motif.remove();
    motif = undefined;
  }
  if (!p.columns.length && !p.motif) {
    teardown();
    return;
  }
  if (p.motif) {
    if (!motif) {
      motif = document.createElement('div');
      motif.className = `amb-art amb-motif amb-${art}`;
      motif.setAttribute('aria-hidden', 'true');
      document.querySelector('[data-amb-band]')!.prepend(motif);
      io.observe(motif);
    }
    motif.style.left = `${p.motif.x}px`;
    motif.style.width = `${p.motif.width}px`;
  }
  // While the window is being resized, the art keeps its pictures, cut or stretched to the new
  // place, and is painted again once the size has held for a moment: each new painting costs
  // the worker's time and a decoded picture. A change of the content alone (larger text, more
  // spacing) is painted at once.
  const since = performance.now() - resizedAt;
  if (!fresh && since < SETTLE) {
    signature = '';
    clearTimeout(settling);
    settling = window.setTimeout(schedule, SETTLE - since);
    return;
  }
  // One margin takes all the works; two share them by their threads.
  const split = data ? (p.columns.length === 2 ? sides(data) : [works.map((_, i) => i)]) : [];
  const request: Job = {
    kind: art,
    dpr: devicePixelRatio || 1,
    unit: rem(),
    dark: getComputedStyle(root).colorScheme.includes('dark'),
    tones: t,
    columns: p.columns.map((column, i) => ({
      side: column.side,
      width: column.width,
      height: p.height,
      works: (split[i] ?? []).map((w) => ({
        work: w,
        creature: works[w]!.creature,
        color: works[w]!.color,
      })),
    })),
    motif: motif && p.motif ? { width: p.motif.width, height: motif.clientHeight } : undefined,
  };
  const mine = ++job;
  busy = true;
  void obtain(request)
    .then(async ([result, wasKept]) => {
      // Every image decoded before it is shown, so that nothing appears half drawn.
      const links = new Map<Blob, string>();
      await Promise.all(
        [...result.columns, ...(result.motif ? [result.motif] : [])]
          .flatMap((part) => [part.wall, ...part.sprites.map((s) => s.blob)])
          .map((blob) => {
            const image = new Image();
            image.src = URL.createObjectURL(blob);
            links.set(blob, image.src);
            return image.decode().catch(() => {});
          }),
      );
      const made = [...links.values()];
      if (mine !== job || kind !== art) {
        for (const link of made) URL.revokeObjectURL(link);
        return;
      }
      const link = (blob: Blob) => links.get(blob)!;
      const look = looks[art]!;
      if (request.columns.length) {
        if (!layer) {
          layer = make('div', 'amb-art amb-m', document.body);
          layer.setAttribute('aria-hidden', 'true');
          document.body.prepend(layer);
          listen(layer);
        }
        request.columns.forEach((column, i) => {
          const into =
            layer!.querySelector<HTMLElement>(`.amb-${column.side}`) ??
            make('div', `amb-col amb-${art} amb-${column.side}`, layer!);
          const where = p.columns[i]!;
          at(into, where.x + where.width / 2, p.top + p.height / 2, where.width, p.height);
          look.place(into, result.columns[i]!, link, true);
        });
        carriers = [...layer.querySelectorAll<HTMLElement>('[data-work]')].map((element) => ({
          work: Number(element.dataset.work),
          side: element.closest('.amb-right') ? 'right' : 'left',
          element,
        }));
      } else if (motif && result.motif) look.place(motif, result.motif, link, false);
      for (const old of urls) URL.revokeObjectURL(old);
      urls = made;
      const shownArt = layer ?? motif;
      // Shown again after a change of theme, unless another change is already on its way.
      if (!again) shownArt?.classList.remove('is-old');
      // A newly chosen background fades in on the next frame; a redraw of it shows at once. On
      // the next pages of a visit the art comes back with a short fade, at once when it is kept.
      if (shownArt && fresh) {
        if (wasKept || art === before) shownArt.classList.add('is-quick');
        requestAnimationFrame(() => shownArt.classList.add('is-in'));
      } else shownArt?.classList.add('is-in');
      shown = art;
      session('amb-shown', art);
      // The open card points at the carriers again, now that they may have moved.
      artHooks.changed?.();
    })
    .catch(() => {
      // Nothing new is drawn; the next change of the margins tries again.
      signature = '';
    })
    .finally(() => {
      busy = false;
      if (again) {
        again = false;
        schedule();
      }
    });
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
// Listened for on the margins' layer only, so that the page's own pointer events (many while
// content scrolls under a resting pointer) never reach this code.
const carrierAt = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>('[data-work]') : null;
function listen(margins: HTMLElement): void {
  margins.addEventListener('pointerover', (event) => {
    if (carrierAt(event.target)) void loadCard().catch(() => {});
  });
  margins.addEventListener('click', (event) => {
    const carrier = carrierAt(event.target);
    if (carrier) openFinding(carrier, { work: Number(carrier.dataset.work) });
  });
}

document.addEventListener('visibilitychange', () =>
  root.classList.toggle('amb-paused', document.hidden),
);

/**
 * While the visitor scrolls (or turns the wheel at the page's end), the art rests: a moving
 * element, even a paused one, is restyled on every frame the page draws, and scrolling draws
 * many. Each keeps its pose and its opacity with no animation at all, and goes on from the same
 * point of its motion a moment after the scrolling stops.
 */
function hush(on: boolean): void {
  const art = layer ?? motif;
  if (art)
    for (const el of art.querySelectorAll<HTMLElement>('.amb-a')) {
      if (!on) {
        el.style.removeProperty('transform');
        el.style.removeProperty('opacity');
        continue;
      }
      const effect = el.getAnimations()[0]?.effect;
      if (!effect) continue;
      const delay = Number(effect.getTiming().delay ?? 0);
      const elapsed = Number(effect.getComputedTiming().localTime ?? 0);
      const style = getComputedStyle(el);
      el.style.transform = style.transform;
      el.style.opacity = style.opacity;
      el.style.setProperty('--o', `${Math.round(delay - elapsed)}ms`);
    }
  root.classList.toggle('amb-rest', on);
}

// One timer per rest, not one per event: scrolling fires many events, and each costs the page.
let rest = 0;
let last = 0;
const wake = () => {
  const left = last + 300 - performance.now();
  if (left > 0) rest = window.setTimeout(wake, left);
  else {
    rest = 0;
    hush(false);
  }
};
const settle = () => {
  if (!layer && !motif) return;
  last = performance.now();
  if (rest) return;
  hush(true);
  rest = window.setTimeout(wake, 300);
};
for (const type of ['scroll', 'wheel', 'touchmove'])
  window.addEventListener(type, settle, { passive: true });

const resize = new ResizeObserver(() => schedule());
for (const box of contentRoots()) resize.observe(box);
window.addEventListener('resize', () => {
  resizedAt = performance.now();
  schedule();
});
// New fonts can move text sideways without changing a box's size: measure everything again.
void document.fonts?.ready.then(() => {
  measured = undefined;
  schedule();
});
// Another theme: the old picture goes at once, and the new one, painted in the theme's own
// colors, fades in when it is ready.
const retheme = () => {
  (layer ?? motif)?.classList.add('is-old');
  schedule();
};
new MutationObserver(retheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);

/** Called by the control: draws, redraws or removes the art for a background. */
export function setAmbience(next: Ambience): void {
  // Another choice asks again at once for a look that failed to load.
  if (next !== kind) for (const art of Object.keys(lookFailedAt)) delete lookFailedAt[art as Art];
  kind = next;
  schedule();
}
