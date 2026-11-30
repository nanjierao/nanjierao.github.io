// Sea life's own part of the art (D80, D84), loaded by art.ts for this background only: its art
// tokens and styles (sea.css), its painter (sea.ts, in sea-worker.ts where it can be), and the
// elements over the painted wall. Each carrier is its cut-out's image with a warm light behind it
// and a glint, and the carriers of a margin drift in two groups; in the band each cut-out bobs.
import { at, clock, make, round, stale } from './dom.ts';
import type { Part } from './kit.ts';
import style from './sea.css?inline';

export const css = style;

export const tokens = [
  'sky',
  'top',
  'haze',
  'band',
  'crest',
  'swell',
  'sea',
  'lit',
  'shade',
  'edge',
  'ink',
  'pin',
];

export const worker = () =>
  new Worker(new URL('./sea-worker.ts', import.meta.url), { type: 'module' });

export const painter = () => import('./sea.ts');

/** A four-pointed glint, 22 units across. */
const GLINT = 'M0-11C1-3 3-1 11 0C3 1 1 3 0 11C-1 3-3 1-11 0C-3-1-1-3 0-11Z';

export function place(
  into: HTMLElement,
  part: Part,
  url: (blob: Blob) => string,
  margin: boolean,
): void {
  const wall = into.querySelector<HTMLImageElement>('.amb-wall') ?? make('img', 'amb-wall', into);
  wall.alt = '';
  wall.src = url(part.wall);
  const seated = [...into.querySelectorAll<HTMLElement>('.amb-c')];
  const kept = new Set<HTMLElement>();
  if (margin) {
    // The carriers drift in two groups per margin, each on a slow clock of its own.
    const groups = [...into.querySelectorAll<HTMLElement>('.amb-g')];
    for (let i = groups.length; i < 2; i++) {
      const group = make('div', 'amb-g amb-dr amb-a', into);
      clock(group, i + (into.classList.contains('amb-right') ? 2 : 0), 7);
      group.style.setProperty('--x', `${i ? -1.5 : 1.5}px`);
      groups.push(group);
    }
    part.sprites.forEach((sprite, i) => {
      const group = groups[i % 2]!;
      const el =
        seated.find((e) => e.dataset.work === String(sprite.work)) ?? make('i', 'amb-c', group);
      if (el.parentElement !== group) group.append(el);
      el.dataset.work = String(sprite.work);
      kept.add(el);
      const b = sprite.box;
      at(el, sprite.x, sprite.y, b);
      // Where its pin is, for the check that the pin stands out from the paper (D84).
      el.dataset.pin = sprite.pin?.join(' ') ?? '';
      el.innerHTML = `<b class="amb-halo"></b><svg class="amb-hit" viewBox="0 0 ${b} ${b}"><image width="${b}" height="${b}" href="${url(sprite.blob)}"/><path class="amb-glint" d="${GLINT}" transform="translate(${round(b * 0.8)} ${round(b * 0.2)}) scale(${round(b / 90)})"/></svg>`;
    });
  } else
    part.sprites.forEach((sprite, i) => {
      // The band's cut-outs, each bobbing in its place.
      let el = seated[i];
      if (!el) {
        el = make('i', 'amb-c amb-bob amb-a', into);
        clock(el, i, 4.5);
      }
      kept.add(el);
      const b = sprite.box;
      at(el, sprite.x, sprite.y, b);
      el.innerHTML = `<svg viewBox="0 0 ${b} ${b}"><image width="${b}" height="${b}" href="${url(sprite.blob)}"/></svg>`;
    });
  stale(seated, kept);
}
