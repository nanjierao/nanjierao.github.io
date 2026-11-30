// Memory pieces' own part of the art (D80, D84), loaded by art.ts for this background only: its
// art tokens and styles (pieces.css), its painter (pieces.ts, in pieces-worker.ts where it can
// be), and the elements over the painted cascade: two glints and a turning tile per margin, and
// one framed photograph per work, hanging a little askew among the tiles.
import { at, clock, make, round, stale } from './dom.ts';
import type { Part } from './kit.ts';
import style from './pieces.css?inline';

export const css = style;

export const tokens = ['mirror', 'gold', 'photo', 'ring', 'deep', 'light', 'haze'];

export const worker = () =>
  new Worker(new URL('./pieces-worker.ts', import.meta.url), { type: 'module' });

export const painter = () => import('./pieces.ts');

/**
 * A framed photograph: a white mat with an edge and a shadow, on its own thread, a small
 * landscape in its work's color. The drawing has room around it, so that it is easy to hit.
 */
function frame(color: string): string {
  const c = `var(--amb-${color})`;
  return (
    `<svg class="amb-hit" viewBox="-4 -7 28 35"><path d="M10-7V1.5" style="fill:none;stroke:var(--amb-frame);stroke-width:.8"/>` +
    `<rect x="1.5" y="2.8" width="19" height="22" rx="1" style="fill:rgb(0 0 0/.3)"/>` +
    `<rect x=".5" y="1.5" width="19" height="22" rx="1" style="fill:var(--amb-mat);stroke:var(--amb-frame);stroke-width:1.1"/>` +
    `<path d="M3 4h14v14H3Z" style="fill:color-mix(in srgb,${c} 45%,#fff)"/>` +
    `<path d="M3 11.6c2.6-1.7 4.8-1.4 7 0s4.6 1.3 7-.7V18H3Z" style="fill:${c}"/>` +
    `<path d="M3 15.2c4.2-1.2 8.6-1.1 14 .5V18H3Z" style="fill:color-mix(in srgb,${c} 62%,#000)"/>` +
    `<path d="M3 4h6.5L3 10.5Z" style="fill:rgb(255 255 255/.32)"/>` +
    `<circle cx="10" cy="1.5" r="1.3" style="fill:var(--amb-mat);stroke:var(--amb-frame);stroke-width:.8"/></svg>`
  );
}

export function place(into: HTMLElement, part: Part, url: (blob: Blob) => string): void {
  const wall = into.querySelector<HTMLImageElement>('.amb-wall') ?? make('img', 'amb-wall', into);
  wall.alt = '';
  wall.src = url(part.wall);
  const right = into.classList.contains('amb-right') ? 1 : 0;
  const sparks = [...into.querySelectorAll<HTMLElement>('.amb-gl')];
  part.sparks.forEach(({ at: points, size }, i) => {
    let el = sparks[i];
    if (!el) {
      el = make('i', 'amb-gl amb-a', into);
      clock(el, i + right, 11);
    }
    const [x1, y1, x2, y2, x3, y3] = points as [number, number, number, number, number, number];
    at(el, x1, y1, size);
    el.style.setProperty('--x2', `${round(x2 - x1)}px`);
    el.style.setProperty('--y2', `${round(y2 - y1)}px`);
    el.style.setProperty('--x3', `${round(x3 - x1)}px`);
    el.style.setProperty('--y3', `${round(y3 - y1)}px`);
  });
  stale(sparks, new Set(sparks.slice(0, part.sparks.length)));
  let tile = into.querySelector<HTMLElement>('.amb-tt');
  if (part.turn) {
    if (!tile) {
      tile = make('b', 'amb-tt amb-a', into, '<i></i><i></i>');
      clock(tile, 1 + right, 13);
    }
    at(tile, part.turn.x, part.turn.y, part.turn.size);
    part.turn.faces.forEach((face, i) => tile!.style.setProperty(`--f${i}`, face));
  } else tile?.remove();
  const hung = [...into.querySelectorAll<HTMLElement>('.amb-tc')];
  const kept = new Set<HTMLElement>();
  for (const f of part.frames) {
    let el = hung.find((e) => e.dataset.work === String(f.work));
    if (!el) {
      el = make('b', 'amb-tc', into, frame(f.color));
      el.dataset.work = String(f.work);
    }
    kept.add(el);
    at(el, f.x, f.y, f.size * 1.4, f.size * 1.75);
    el.style.setProperty('--r', `${round(f.tilt)}deg`);
  }
  stale(hung, kept);
}
