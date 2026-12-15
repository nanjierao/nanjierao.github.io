// /ask in the browser (src/pages/ask.astro): the search box and the question chips. The stored
// questions and answers are already in the page as details elements; this script indexes them with
// MiniSearch (src/lib/ask-search.ts) and shows the closest one to three answers as the visitor
// types; when none fits, the pages of the site whose titles match, if any, or "Not covered on
// this site", each with the email address. The query stays in this page: it is never sent, never
// stored (no localStorage, sessionStorage or cookie) and never put in the address. Chips open
// their answer in place, under their group, and bring it into view.
import { createAskIndex, type AskOutcome, type AskPage } from '../lib/ask-search.ts';

/** How long typing has to pause before the results change: short enough to feel instant. */
const PAUSE_MS = 150;

const itemOf = (details: HTMLDetailsElement) => ({
  id: details.dataset.askItem ?? '',
  q: details.querySelector('summary')?.textContent?.trim() ?? '',
  a: details.querySelector('.ask-answer__text')?.textContent?.trim() ?? '',
  keywords: details.dataset.askKeywords ?? '',
});

/** An answer shown in place: its stored question as a heading, the answer and its sources. */
function card(details: HTMLDetailsElement, label: string, level: 'h3' | 'h4'): HTMLElement {
  const box = document.createElement('div');
  box.className = 'ask-card';
  box.dataset.askCard = details.dataset.askItem;
  const tag = document.createElement('p');
  tag.className = 'ask-card__label';
  tag.textContent = label;
  const heading = document.createElement(level);
  heading.className = 'ask-card__q';
  heading.textContent = details.querySelector('summary')?.textContent?.trim() ?? '';
  const answer = details
    .querySelector<HTMLElement>('[data-ask-answer]')!
    .cloneNode(true) as HTMLElement;
  answer.removeAttribute('id');
  answer.removeAttribute('data-ask-answer');
  box.append(tag, heading, ...answer.childNodes);
  return box;
}

/** The pages of the site the fallback may name, from the page's inert list. */
const pagesOf = (section: HTMLElement): AskPage[] =>
  [
    ...(section.querySelector<HTMLTemplateElement>('template[data-ask-pages]')?.content.children ??
      []),
  ]
    .filter((link): link is HTMLAnchorElement => link instanceof HTMLAnchorElement)
    .map((link) => ({
      href: link.getAttribute('href') ?? '',
      title: link.textContent?.trim() ?? '',
      terms: link.dataset.askPageTerms ?? '',
    }));

function initSearch(section: HTMLElement, items: Map<string, HTMLDetailsElement>): void {
  const input = section.querySelector<HTMLInputElement>('[data-ask-input]');
  const status = section.querySelector<HTMLElement>('[data-ask-status]');
  const results = section.querySelector<HTMLOListElement>('[data-ask-results]');
  const out = results?.parentElement;
  if (!input || !status || !results || !out) return;
  const hint = status.textContent ?? '';
  const message = (kind: string) =>
    section.querySelector<HTMLTemplateElement>(`template[data-ask-msg="${kind}"]`)?.content;
  const index = createAskIndex([...items.values()].map(itemOf), pagesOf(section));
  let last = '';

  // While the box holds a question, the results area keeps the tallest height it has had, so what
  // is below it moves down at most when more answers first need the room, never back up and down
  // with each word. Clearing the box, or a new window width, lets it go.
  let tallest = 0;
  const hold = (): void => {
    if (!input.value.trim()) {
      tallest = 0;
      out.style.minHeight = '';
      return;
    }
    tallest = Math.max(tallest, out.offsetHeight);
    out.style.minHeight = `${tallest}px`;
  };
  let width = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    tallest = 0;
    out.style.minHeight = '';
  });

  const say = (content: string | DocumentFragment | undefined): void => {
    if (typeof content === 'string') status.textContent = content;
    else if (content) status.replaceChildren(content.cloneNode(true));
  };

  const show = (outcome: AskOutcome): void => {
    if (outcome.kind === 'pages') {
      results.replaceChildren();
      results.hidden = true;
      const content = message('pages')?.cloneNode(true) as DocumentFragment | undefined;
      const slot = content?.querySelector('[data-ask-page-links]');
      slot?.replaceChildren(
        ...outcome.pages.flatMap((page, index) => {
          const link = document.createElement('a');
          link.href = page.href;
          link.textContent = page.title;
          return index === 0 ? [link] : [' · ', link];
        }),
      );
      say(content);
      return;
    }
    if (outcome.kind !== 'found') {
      results.replaceChildren();
      results.hidden = true;
      if (outcome.kind === 'empty') say(hint);
      else say(message(outcome.kind));
      return;
    }
    const hits = outcome.hits.filter((hit) => items.has(hit.id));
    results.replaceChildren(
      ...hits.map((hit, index) => {
        const li = document.createElement('li');
        li.append(
          card(items.get(hit.id)!, index === 0 ? 'Closest stored question' : 'Also close', 'h3'),
        );
        return li;
      }),
    );
    results.hidden = false;
    const first = items.get(hits[0]!.id)?.querySelector('summary')?.textContent?.trim() ?? '';
    // On screen the count; the closest question, which the first card shows as its heading, is
    // said too, for a screen reader that hears only the status line.
    const closest = document.createElement('span');
    closest.className = 'visually-hidden';
    closest.textContent = ` Closest: ${first}`;
    status.replaceChildren(
      hits.length === 1 ? '1 stored answer is close.' : `${hits.length} stored answers are close.`,
      closest,
    );
  };

  const run = (): void => {
    const query = input.value;
    if (query === last) return;
    last = query;
    show(index.search(query));
    hold();
  };

  let timer: number | undefined;
  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(run, PAUSE_MS);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      window.clearTimeout(timer);
      run();
    }
  });
  // The browser's own clear button (type="search") fires "search" with an empty value.
  input.addEventListener('search', () => {
    window.clearTimeout(timer);
    run();
  });
}

function initChips(items: Map<string, HTMLDetailsElement>): void {
  const announce = document.querySelector<HTMLElement>('[data-ask-chip-status]');
  for (const slot of document.querySelectorAll<HTMLElement>('[data-ask-slot]')) {
    const group = slot.closest('.ask-group');
    if (!group) continue;
    const buttons: HTMLButtonElement[] = [];
    // Without scripts a chip is a link to the answer in the list; here it opens the answer under
    // its group, so it becomes a button that says whether its answer is open.
    for (const link of group.querySelectorAll<HTMLAnchorElement>('a[data-ask-chip]')) {
      const id = link.dataset.askChip ?? '';
      if (!items.has(id)) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = link.className;
      button.dataset.askChip = id;
      button.textContent = link.textContent;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', slot.id);
      link.replaceWith(button);
      buttons.push(button);
    }
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const id = button.dataset.askChip!;
        const open = button.getAttribute('aria-expanded') === 'true';
        for (const other of buttons) other.setAttribute('aria-expanded', 'false');
        if (open) {
          slot.replaceChildren();
          slot.hidden = true;
          if (announce) announce.textContent = 'Answer closed.';
          return;
        }
        const details = items.get(id)!;
        button.setAttribute('aria-expanded', 'true');
        slot.replaceChildren(card(details, 'Stored answer', 'h4'));
        slot.hidden = false;
        if (announce)
          announce.textContent = `Answer shown below these questions: ${button.textContent?.trim()}`;
        // On a phone the answer opens under all of the group's chips, often below the screen:
        // bring it into view, as little as it takes. Focus stays on the chip.
        const box = slot.getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight)
          slot.scrollIntoView({
            block: 'nearest',
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          });
      });
    }
  }
}

/** A link to an answer (#q-<id>) opens its question in the list. */
function openFromAddress(): void {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id.startsWith('q-')) return;
  const target = document.getElementById(id);
  const details = target?.closest('details');
  if (details && !details.open) {
    details.open = true;
    target!.scrollIntoView();
  }
}

const items = new Map(
  [...document.querySelectorAll<HTMLDetailsElement>('details[data-ask-item]')].map((details) => [
    details.dataset.askItem ?? '',
    details,
  ]),
);
const section = document.querySelector<HTMLElement>('[data-ask-search]');
if (section) initSearch(section, items);
initChips(items);
openFromAddress();
window.addEventListener('hashchange', openFromAddress);
// A script that starts after the page gave it up (src/pages/ask.astro's timer) brings the search
// box back.
document.documentElement.removeAttribute('data-ask-failed');
document.documentElement.setAttribute('data-ask-ready', '');
