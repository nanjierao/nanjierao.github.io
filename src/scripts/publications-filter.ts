// The publications page's filters and "Copy citation" (D112; src/components/PublicationFilters
// .astro, PublicationList.astro, figures/PubTimeline.astro). Four facets, Theme, My role, Type
// and Year, one value each or all: a paper shows while it has every chosen value. Its chip on the
// timeline keeps its place as a dashed outline when it doesn't. The choice lives in the address
// (?theme=…&role=…&type=…&year=…, replaced, never added to the history), is read on arrival, and
// a link to one paper (#its-id) that the filters would hide clears them. Nothing is stored.

const FACETS = ['theme', 'role', 'type', 'year'] as const;
type Facet = (typeof FACETS)[number];
type Choice = Record<Facet, string>;

/** The data attribute (dataset key) that carries each facet on a paper and on its chip. */
const KEYS: Record<Facet, 'pubTheme' | 'pubRole' | 'pubType' | 'pubYear'> = {
  theme: 'pubTheme',
  role: 'pubRole',
  type: 'pubType',
  year: 'pubYear',
};

const NONE: Choice = { theme: '', role: '', type: '', year: '' };

function matches(el: HTMLElement, selection: Choice): boolean {
  return FACETS.every((facet) => {
    const wanted = selection[facet];
    return !wanted || (el.dataset[KEYS[facet]] ?? '').split(' ').includes(wanted);
  });
}

function initFilters(panel: HTMLElement): void {
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>('button[data-facet]')];
  const papers = [...document.querySelectorAll<HTMLElement>('[data-pub]')];
  const chips = [...document.querySelectorAll<HTMLElement>('[data-pub-chip]')];
  const lists = [...document.querySelectorAll<HTMLElement>('[data-pub-list]')];
  const count = panel.querySelector<HTMLElement>('[data-pubs-count]');
  const clear = panel.querySelector<HTMLButtonElement>('[data-pubs-clear]');
  const outNote = document.querySelector<HTMLElement>('[data-pubs-out]');
  const total = papers.length;

  /** The values each facet's buttons offer: an address can only choose one of these. */
  const offered = Object.fromEntries(
    FACETS.map((facet) => [
      facet,
      new Set(
        buttons
          .filter((button) => button.dataset.facet === facet)
          .map((button) => button.dataset.value ?? ''),
      ),
    ]),
  ) as Record<Facet, Set<string>>;

  let selection: Choice = { ...NONE };

  const render = (): void => {
    for (const button of buttons) {
      const facet = button.dataset.facet as Facet;
      button.setAttribute(
        'aria-pressed',
        String(selection[facet] === (button.dataset.value ?? '')),
      );
    }
    let shown = 0;
    for (const paper of papers) {
      const visible = matches(paper, selection);
      paper.hidden = !visible;
      if (visible) shown += 1;
    }
    for (const chip of chips) chip.toggleAttribute('data-out', !matches(chip, selection));
    // A group with none left says so, under its heading.
    for (const list of lists) {
      const none = list.parentElement?.querySelector<HTMLElement>('[data-pub-none]');
      if (none) none.hidden = list.querySelector('[data-pub]:not([hidden])') !== null;
    }
    if (outNote) outNote.hidden = shown === total;
    if (count)
      count.textContent =
        shown === total
          ? `Showing all ${total} publications.`
          : `Showing ${shown} of ${total} publications.`;
  };

  /** The address with the choice in its query, the facets last and always in the same order (so
   *  one list has one address), and every other part as it was. */
  const writeAddress = (): void => {
    const url = new URL(window.location.href);
    for (const facet of FACETS) url.searchParams.delete(facet);
    for (const facet of FACETS)
      if (selection[facet]) url.searchParams.append(facet, selection[facet]);
    if (url.href !== window.location.href)
      window.history.replaceState(window.history.state, '', url);
  };

  const readAddress = (): Choice => {
    const params = new URLSearchParams(window.location.search);
    const read = { ...NONE };
    for (const facet of FACETS) {
      const value = params.get(facet) ?? '';
      if (offered[facet].has(value)) read[facet] = value;
    }
    return read;
  };

  /** The paper a #link points at, when the filters would hide it. */
  const hiddenTarget = (): HTMLElement | null => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    return target?.hasAttribute('data-pub') && !matches(target, selection) ? target : null;
  };

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const facet = button.dataset.facet as Facet;
      const value = button.dataset.value ?? '';
      // Pressing the chosen value again lets the facet go back to all.
      selection = { ...selection, [facet]: selection[facet] === value ? '' : value };
      render();
      writeAddress();
    });
  }
  clear?.addEventListener('click', () => {
    selection = { ...NONE };
    render();
    writeAddress();
  });
  window.addEventListener('hashchange', () => {
    const target = hiddenTarget();
    if (!target) return;
    selection = { ...NONE };
    render();
    writeAddress();
    target.scrollIntoView();
  });

  // On arrival: the address's choice, unless it would hide the paper the address points at;
  // values no button offers are dropped from the address.
  selection = readAddress();
  if (hiddenTarget()) selection = { ...NONE };
  render();
  writeAddress();
}

/** "Copy citation": the citation to the clipboard, or, where that fails, the citation selected
 *  on the page for the visitor to copy, with a line that says which happened. */
function initCopy(): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-copy]')) {
    const entry = button.closest<HTMLElement>('li');
    const status = entry?.querySelector<HTMLElement>('[data-copied]');
    const say = (message: string): void => {
      if (!status) return;
      // Emptied first, so the same message twice is heard twice.
      status.textContent = '';
      window.setTimeout(() => (status.textContent = message), 50);
    };
    const select = (): void => {
      const cite = entry?.querySelector('[data-cite]');
      const selection = window.getSelection();
      if (!cite || !selection) return;
      const range = document.createRange();
      range.selectNodeContents(cite);
      selection.removeAllRanges();
      selection.addRange(range);
    };
    button.addEventListener('click', () => {
      const text = button.dataset.copy ?? '';
      const fail = (): void => {
        select();
        say('Not copied: the citation is selected, so press Ctrl+C (⌘C on a Mac).');
      };
      // Called inside the click, as the clipboard asks of a page.
      if (!navigator.clipboard?.writeText) {
        fail();
        return;
      }
      navigator.clipboard.writeText(text).then(() => say('Citation copied.'), fail);
    });
  }
}

const panel = document.querySelector<HTMLElement>('[data-pubs-filter]');
if (panel) initFilters(panel);
initCopy();
document.documentElement.setAttribute('data-pubs-ready', '');
