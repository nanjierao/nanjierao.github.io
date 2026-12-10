// Translate (D95): the header menu's script. Until a visitor picks a language it only listens:
// nothing loads from Google. A pick (1) keeps the language for the visit in session storage,
// (2) marks the words Google must leave alone (src/data/translate.ts), (3) sets Google's own
// cookie, googtrans, which tells its widget what to translate into, and (4) loads the widget,
// which translates the page in place. The next pages of the visit do the same on load. "Original
// English" clears both and reloads the page, which then loads nothing from Google again. When the
// widget does not load or translate in time, the menu says so and offers the link to the page on
// Google Translate's site, where the same pick would have gone without scripts.
import { keepPattern, LANGUAGES, WIDGET_SCRIPT } from '../data/translate.ts';

const KEY = 'translate';
const CALLBACK = '__siteTranslateReady';
const WIDGET_ID = 'site-translate-widget';
/** How long the widget has to load and translate before the menu offers Google's site. */
const WAIT_MS = 15_000;

const codes = LANGUAGES.map(({ code }) => code);
const isCode = (value: unknown): value is string =>
  typeof value === 'string' && codes.includes(value);

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement: new (
          options: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
          id: string,
        ) => unknown;
      };
    };
    __siteTranslateReady?: () => void;
  }
}

/** The language picked earlier in this visit; Google's cookie when session storage is blocked. */
function stored(): string | null {
  try {
    const value = sessionStorage.getItem(KEY);
    return isCode(value) ? value : null;
  } catch {
    const value = /(?:^|;\s*)googtrans=\/en\/([^;]+)/.exec(document.cookie)?.[1];
    return isCode(value) ? value : null;
  }
}

function keep(code: string) {
  try {
    sessionStorage.setItem(KEY, code);
  } catch {
    // Blocked storage: Google's cookie alone carries the choice to the next page.
  }
  document.cookie = `googtrans=/en/${code}; path=/; SameSite=Lax`;
}

/** Ends the translation: our key, and Google's cookie on this host and on its parent domain. */
function forget() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing kept.
  }
  const host = location.hostname;
  for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) {
    document.cookie = `googtrans=; path=/; max-age=0${domain}`;
  }
}

/**
 * Marks what Google must leave as it is: code, and the terms and statistics of KEEP_TERMS, each
 * wrapped in a span marked translate="no". Only runs once a visitor has picked a language, on
 * text outside what is already marked.
 */
function markKept() {
  for (const element of document.querySelectorAll('pre, code, kbd, samp')) {
    element.setAttribute('translate', 'no');
  }
  const pattern = keepPattern();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (
        !parent ||
        parent.closest('script, style, noscript, template, textarea, svg, [translate="no"]')
      )
        return NodeFilter.FILTER_REJECT;
      pattern.lastIndex = 0;
      return pattern.test((node as Text).data)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT;
    },
  });
  const found: Text[] = [];
  while (walker.nextNode()) found.push(walker.currentNode as Text);
  for (const node of found) {
    const parts = document.createDocumentFragment();
    let from = 0;
    for (const match of node.data.matchAll(pattern)) {
      const at = match.index ?? 0;
      if (at > from) parts.append(node.data.slice(from, at));
      const span = document.createElement('span');
      span.setAttribute('translate', 'no');
      span.className = 'notranslate';
      span.textContent = match[0];
      parts.append(span);
      from = at + match[0].length;
    }
    if (from < node.data.length) parts.append(node.data.slice(from));
    node.replaceWith(parts);
  }
}

function setUp(menu: HTMLDetailsElement) {
  // On Google Translate's own copy of a page, Google already translates it: the links stay
  // links, which switch the language there.
  if (location.hostname.endsWith('.translate.goog')) return;
  menu.dataset.mode = 'page';

  const summary = menu.querySelector('summary')!;
  const links = [...menu.querySelectorAll<HTMLAnchorElement>('a[data-translate-to]')];
  const status = menu.querySelector<HTMLElement>('[data-translate-status]')!;
  const reset = menu.querySelector<HTMLButtonElement>('[data-translate-reset]')!;
  const linkFor = (code: string) => links.find((link) => link.dataset.translateTo === code)!;
  const labelFor = (code: string) => LANGUAGES.find((language) => language.code === code)!;

  let state: 'idle' | 'loading' | 'on' | 'failed' = 'idle';
  let timer = 0;

  const show = (next: typeof state, code: string | null) => {
    state = next;
    menu.dataset.state = next;
    for (const link of links) {
      if (code && link.dataset.translateTo === code && next !== 'failed')
        link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    reset.hidden = next !== 'on' && next !== 'loading';
  };

  /** "Translated by Google into 中文（简体）." with the language's name in its own language. */
  const say = (before: string, code?: string, after = '') => {
    status.replaceChildren(before);
    if (code) {
      const { label, lang } = labelFor(code);
      const name = document.createElement('span');
      name.lang = lang;
      name.textContent = label;
      status.append(name);
    }
    status.append(after);
  };

  const fail = (code: string) => {
    if (state !== 'loading') return;
    window.clearTimeout(timer);
    window[CALLBACK] = () => {};
    forget();
    show('failed', code);
    const link = document.createElement('a');
    link.href = linkFor(code).href;
    link.textContent = 'Open this page on Google Translate’s site';
    status.replaceChildren('Google Translate did not load here. ', link, '.');
    // The menu sits in the header's Settings (D110): open both, so the visitor sees why.
    const settings = menu.parentElement?.closest('details');
    if (settings) settings.open = true;
    menu.open = true;
  };

  const done = (code: string) => {
    if (state !== 'loading') return;
    window.clearTimeout(timer);
    show('on', code);
    say('Translated by Google into ', code, '.');
  };

  const start = (code: string) => {
    show('loading', code);
    say('Loading Google Translate…');
    try {
      markKept();
    } catch {
      // Marking is a refinement: the translation goes ahead without it.
    }
    // Google's widget marks the page once it has translated it.
    const watch = new MutationObserver(() => {
      if (/\btranslated-(?:ltr|rtl)\b/.test(document.documentElement.className)) {
        watch.disconnect();
        done(code);
      }
    });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    timer = window.setTimeout(() => {
      watch.disconnect();
      fail(code);
    }, WAIT_MS);

    const holder = document.createElement('div');
    holder.id = WIDGET_ID;
    holder.className = 'translate-widget';
    document.body.append(holder);
    window[CALLBACK] = () => {
      try {
        new window.google!.translate!.TranslateElement(
          { pageLanguage: 'en', includedLanguages: codes.join(','), autoDisplay: false },
          WIDGET_ID,
        );
      } catch {
        fail(code);
      }
    };
    const script = document.createElement('script');
    script.src = `${WIDGET_SCRIPT}?cb=${CALLBACK}`;
    script.async = true;
    script.addEventListener('error', () => fail(code));
    document.body.append(script);
  };

  const choose = (code: string) => {
    if (state === 'failed') {
      // A second try starts from a fresh page.
      keep(code);
      location.reload();
      return;
    }
    if (state === 'on' || state === 'loading') {
      if (stored() === code) {
        menu.open = false;
        return;
      }
      // Another language: the widget is already on the page, so the next load starts afresh.
      keep(code);
      location.reload();
      return;
    }
    keep(code);
    start(code);
  };

  for (const link of links) {
    link.addEventListener('click', (event) => {
      // A click with a modifier key opens Google's site, as the link says.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      choose(link.dataset.translateTo!);
    });
  }

  reset.addEventListener('click', () => {
    forget();
    location.reload();
  });

  // Escape closes the menu and returns to its button; so does a click elsewhere on the page.
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      summary.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
  });

  // A language picked earlier in the visit: translate this page too.
  const code = stored();
  if (code) {
    keep(code);
    start(code);
  }
}

const menu = document.querySelector<HTMLDetailsElement>('[data-translate]');
if (menu) setUp(menu);
