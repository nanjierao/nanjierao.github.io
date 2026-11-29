// Opening the finding card of the backgrounds (D80), from "Show a finding" or from a carrier in
// the margins. The card's code and the findings load the first time, side by side, and
// "Show a finding" is marked busy meanwhile. The card opens only if the visitor is still
// waiting for it: Escape, a move of the focus or a click elsewhere before it is ready drops it,
// so it never takes the focus from where the visitor has gone (a touch that scrolls the page is
// not a click, so it drops nothing). If either fails to load, a short note says so, under the
// band or, for a carrier, at the top of the window, where the visitor is; the next key, click or
// move of the focus puts it away, and the next request tries again.
import { loadFindings } from './data.ts';

type CardModule = typeof import('./card.ts');

let card: Promise<CardModule> | undefined;
let latest = 0;

/** The card's code, loaded once; a failed load can be tried again. */
export function loadCard(): Promise<CardModule> {
  card ??= import('./card.ts').catch((error: unknown) => {
    card = undefined;
    throw error;
  });
  return card;
}

const note = () => document.querySelector<HTMLElement>('[data-amb-note]');
const MODIFIERS = ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock'];

/** Clears the note: on the next request, key (not a modifier alone), click or move of the focus. */
function clearNote(): void {
  const node = note();
  if (node) node.textContent = '';
}

/** Opens a finding, at random or from one work, for a click on `source`. */
export function openFinding(source: Element, options: { work?: number } = {}): void {
  const token = ++latest;
  const find = document.querySelector<HTMLElement>('[data-amb-find]');
  let wanted = true;
  clearNote();
  // The visitor has moved on: Escape, the focus elsewhere, or a click outside `source`.
  const away = (event: Event) => {
    const elsewhere = !(event.target instanceof Node && source.contains(event.target));
    if (event instanceof KeyboardEvent ? event.key === 'Escape' : elsewhere) {
      wanted = false;
      end();
    }
  };
  const events = ['keydown', 'focusin', 'click'] as const;
  const end = () => {
    for (const type of events) document.removeEventListener(type, away, true);
    if (token === latest) find?.removeAttribute('aria-busy');
  };
  for (const type of events) document.addEventListener(type, away, true);
  find?.setAttribute('aria-busy', 'true');
  Promise.all([loadCard(), loadFindings()])
    .then(([module]) => {
      if (wanted && token === latest) return module.showFinding(options);
    })
    .catch(() => {
      const node = note();
      if (!wanted || token !== latest || !node) return;
      // A carrier stays in view however far the page is scrolled; the band does not.
      node.classList.toggle('amb-note--window', source !== find);
      node.textContent = 'The findings could not load. Please try again.';
      const kinds = ['keydown', 'focusin', 'click'] as const;
      const dismiss = (event: Event) => {
        if (event instanceof KeyboardEvent && MODIFIERS.includes(event.key)) return;
        clearNote();
        for (const type of kinds) document.removeEventListener(type, dismiss, true);
      };
      for (const type of kinds) document.addEventListener(type, dismiss, true);
    })
    .finally(end);
}
