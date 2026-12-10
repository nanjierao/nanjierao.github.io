// The keyword index (D110; src/components/KeywordIndex.astro). Pointing at or focusing a keyword
// shows its sentence under the index and, for a keyword that belongs to a cell of the research
// map, outlines that cell. Its link and its description for screen readers are in the page
// already, so this only adds what a pointer or the focus can show. Nothing moves on its own.

function initKeywordIndex(root: HTMLElement): void {
  const detail = root.querySelector<HTMLElement>('[data-detail]');
  let lit: HTMLElement | null = null;

  /** Outline the map cell a keyword belongs to (or none). */
  const light = (cell: string | undefined) => {
    const next = cell ? document.getElementById(`map-${cell}`) : null;
    if (next === lit) return;
    lit?.removeAttribute('data-hl');
    next?.setAttribute('data-hl', '');
    lit = next;
  };

  const hint = detail?.dataset.hint ?? '';

  const show = (pill: HTMLAnchorElement | null) => {
    light(pill?.dataset.cell);
    if (!detail) return;
    if (!pill) {
      detail.textContent = hint;
      return;
    }
    const title = document.createElement('strong');
    title.textContent = pill.dataset.text ?? '';
    const blurb = pill.parentElement?.querySelector('[data-blurb]')?.textContent?.trim();
    detail.replaceChildren(title, blurb ? `: ${blurb}` : '');
  };

  const pillOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLAnchorElement>('.kw__pill') : null;

  root.addEventListener('pointerover', (event) => {
    const pill = pillOf(event.target);
    if (pill) show(pill);
  });
  root.addEventListener('pointerleave', () => {
    show(root.contains(document.activeElement) ? pillOf(document.activeElement) : null);
  });
  root.addEventListener('focusin', (event) => show(pillOf(event.target)));
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget as Node | null)) show(null);
  });
  root.setAttribute('data-enhanced', '');
}

const index = document.querySelector<HTMLElement>('[data-keywords]');
if (index) initKeywordIndex(index);
