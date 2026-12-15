// The research map's filters (D111; src/components/ResearchMap.astro). Three sets of toggle
// buttons (context, type, year), all pressed at first: an item stays in view while its context,
// its type and its year are all pressed. A status line says how many items are shown, and a
// cell whose items are all filtered out says so. Nothing moves on its own, and nothing is stored.

function pressedValues(toggles: HTMLButtonElement[], filter: string): Set<string> {
  return new Set(
    toggles
      .filter(
        (toggle) =>
          toggle.dataset.filter === filter && toggle.getAttribute('aria-pressed') === 'true',
      )
      .map((toggle) => toggle.dataset.value ?? ''),
  );
}

function initResearchMap(root: HTMLElement): void {
  const items = [...root.querySelectorAll<HTMLElement>('[data-node]')];
  const cells = [...root.querySelectorAll<HTMLElement>('[data-cell]')];
  const toggles = [...root.querySelectorAll<HTMLButtonElement>('button[data-filter]')];
  const count = root.querySelector<HTMLElement>('[data-count]');
  const reset = root.querySelector<HTMLButtonElement>('[data-reset]');
  // An item can sit in more than one cell: count each once.
  const total = new Set(items.map((item) => item.dataset.node)).size;

  const apply = () => {
    const contexts = pressedValues(toggles, 'context');
    const types = pressedValues(toggles, 'type');
    const years = pressedValues(toggles, 'year');
    const shown = new Set<string>();
    for (const item of items) {
      const visible =
        contexts.has(item.dataset.context ?? '') &&
        types.has(item.dataset.type ?? '') &&
        years.has(item.dataset.year ?? '');
      item.hidden = !visible;
      if (visible) shown.add(item.dataset.node ?? '');
    }
    for (const cell of cells) {
      const none = cell.querySelector<HTMLElement>('[data-none]');
      if (none) none.hidden = cell.querySelector('[data-node]:not([hidden])') !== null;
    }
    if (count)
      count.textContent =
        shown.size === total
          ? `Showing all ${total} items.`
          : `Showing ${shown.size} of ${total} items.`;
  };

  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-pressed') !== 'true'));
      apply();
    });
  }
  reset?.addEventListener('click', () => {
    for (const toggle of toggles) toggle.setAttribute('aria-pressed', 'true');
    apply();
  });
  root.setAttribute('data-enhanced', '');
}

const map = document.querySelector<HTMLElement>('[data-research-map]');
if (map) initResearchMap(map);
