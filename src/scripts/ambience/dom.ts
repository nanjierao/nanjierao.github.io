// What the art (art.ts) shares with the two looks it loads (sea-look.ts, pieces-look.ts): small
// helpers for the elements over a painting, and the shape of a look (D84).
import type { Job, Painted, Part, Pause } from './kit.ts';

/** A background's own part of the art: its tokens, its styles, its painter and its elements. */
export interface Look {
  /** Its styles and art tokens (art.css holds what both share). */
  css: string;
  /** The art tokens its painter reads: --amb-<background>-<name>, lists of colors. */
  tokens: string[];
  /** Its painter in a worker, where the browser can paint in one. */
  worker(): Worker;
  /** Its painter on the page's own thread. */
  painter(): Promise<{ paint(job: Job, pause?: Pause): Promise<Painted> }>;
  /**
   * Puts a painting in a margin's column or the band's motif, keeping the elements that stay:
   * the moving ones keep their pose and the point of their motion, a carrier its element.
   */
  place(into: HTMLElement, part: Part, url: (blob: Blob) => string, margin: boolean): void;
}

export const round = (n: number) => Math.round(n * 10) / 10;

export function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  into: Element,
  html = '',
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  el.className = className;
  el.innerHTML = html;
  into.append(el);
  return el;
}

/** Places an element by its center and size, in CSS pixels. */
export const at = (el: HTMLElement, x: number, y: number, w: number, h = w) =>
  Object.assign(el.style, {
    left: `${round(x - w / 2)}px`,
    top: `${round(y - h / 2)}px`,
    width: `${round(w)}px`,
    height: `${round(h)}px`,
  });

/** A moving element's clock: its period and a point in it, set once and kept by every redraw. */
export function clock(el: HTMLElement, i: number, period: number): void {
  el.style.setProperty('--t', `${round(period + (i % 3) * 1.7)}s`);
  el.style.setProperty('--o', `-${round((i * 2.3) % period)}s`);
}

/** The old elements that no new one took over. */
export const stale = (old: HTMLElement[], kept: Set<HTMLElement>) =>
  old.filter((el) => !kept.has(el)).forEach((el) => el.remove());
