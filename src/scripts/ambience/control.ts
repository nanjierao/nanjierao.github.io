// The background control (D80), loaded on every page after the page's own scripts: the radio
// group, the "Background" button that shows it on narrow screens, and "Show a finding". It is
// all a visitor on Plain pays for. The art (art.ts) loads after first paint only for Sea life
// and Memory pieces; the findings load with it only where margins with carriers are drawn. The
// card (card.ts) loads when a visitor asks for a finding, here or on a carrier (open.ts). No
// library.
import { loadCard, openFinding } from './open.ts';
import type { Ambience } from './types.ts';

const KINDS: readonly Ambience[] = ['plain', 'sea', 'pieces'];
const NAMES: Record<Ambience, string> = {
  plain: 'Plain',
  sea: 'Sea life',
  pieces: 'Memory pieces',
};

const root = document.documentElement;
const band = document.querySelector<HTMLElement>('[data-amb-band]');
const isKind = (value: unknown): value is Ambience => KINDS.includes(value as Ambience);

type ArtModule = typeof import('./art.ts');
let art: Promise<ArtModule> | undefined;

/** Loads the art the first time it is needed, and hands it the current background. */
function applyArt(kind: Ambience): void {
  if (kind === 'plain' && !art) return;
  art ??= import('./art.ts');
  art.then((module) => module.setAmbience(kind)).catch(() => (art = undefined));
}

function init(band: HTMLElement): void {
  const find = band.querySelector<HTMLButtonElement>('[data-amb-find]')!;
  const pick = band.querySelector<HTMLElement>('[data-amb-pick]')!;
  const toggle = band.querySelector<HTMLButtonElement>('[data-amb-toggle]')!;
  const radios = [...band.querySelectorAll<HTMLInputElement>('input[name="ambience"]')];
  let kind: Ambience = isKind(root.dataset.ambience) ? root.dataset.ambience : 'plain';

  const sync = () => {
    for (const radio of radios) radio.checked = radio.value === kind;
    // The button's name says which background is on; its visible word is the start of it.
    toggle.setAttribute('aria-label', `Background: ${NAMES[kind]}`);
  };

  const open = (value: boolean, focusBack = false) => {
    pick.classList.toggle('is-open', value);
    toggle.setAttribute('aria-expanded', String(value));
    if (value) radios.find((radio) => radio.checked)?.focus();
    else if (focusBack) toggle.focus();
  };

  for (const radio of radios)
    radio.addEventListener('change', () => {
      if (!radio.checked || !isKind(radio.value)) return;
      kind = radio.value;
      root.dataset.ambience = kind;
      try {
        localStorage.setItem('ambience', kind);
      } catch {
        // Storage blocked: the choice lasts for this page.
      }
      sync();
      applyArt(kind);
    });

  toggle.addEventListener('click', () => open(!pick.classList.contains('is-open')));
  pick.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && pick.classList.contains('is-open')) {
      event.preventDefault();
      open(false, true);
    }
  });
  pick.addEventListener('focusout', (event) => {
    if (!pick.contains(event.relatedTarget as Node | null)) open(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!pick.contains(event.target as Node)) open(false);
  });

  // The card and its findings load on the first request; hovering or focusing the button
  // starts the card's download a moment early.
  find.addEventListener('pointerenter', () => void loadCard().catch(() => {}), { once: true });
  find.addEventListener('focus', () => void loadCard().catch(() => {}), { once: true });
  find.addEventListener('click', () => openFinding(find));

  // A page shown again from history. Loaded again, the browser puts back the radio that was
  // checked when the page was left, after this script ran: the radios follow the page's own
  // background once more. Kept whole in memory, the page may show a background that the
  // visitor has since changed on another page: it takes the stored choice.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && !root.classList.contains('amb-lock')) {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem('ambience');
      } catch {
        // Storage blocked: the page keeps its background.
      }
      if (isKind(saved) && saved !== kind) {
        // An open card points at the carriers of the background it was opened on.
        document.querySelector<HTMLDialogElement>('dialog.amb-dlg[open]')?.close();
        kind = saved;
        root.dataset.ambience = kind;
        applyArt(kind);
      }
    }
    sync();
  });

  sync();
  // After first paint, so the art never delays the page.
  if (kind !== 'plain') requestAnimationFrame(() => setTimeout(() => applyArt(kind), 0));
}

if (band) init(band);
