// A long page's contents (D110, PageToc.astro): marks the section being read in both lists (the
// side list and the Contents drawer) with aria-current, which the CSS shows as a bar and bold
// words, and closes the drawer once a visitor picks a section. Without this script the lists
// are plain links.

const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc] a[href^="#"]')];
const ids = [...new Set(links.map((link) => decodeURIComponent(link.hash.slice(1))))];
const headings = ids
  .map((id) => document.getElementById(id))
  .filter((el): el is HTMLElement => el !== null);

let current: string | undefined;

/** The section whose heading last passed a line a quarter down the window; at the page's foot,
 *  the last one, which may never reach that line. */
function active(): string | undefined {
  const atFoot = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  if (atFoot) return headings.at(-1)?.id;
  const line = window.innerHeight * 0.25;
  let found: string | undefined;
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= line) found = heading.id;
    else break;
  }
  return found;
}

function update(): void {
  const next = active();
  if (next === current) return;
  current = next;
  for (const link of links) {
    if (decodeURIComponent(link.hash.slice(1)) === next) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

if (headings.length > 0) {
  let frame = 0;
  const schedule = (): void => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();

  for (const link of document.querySelectorAll<HTMLAnchorElement>('details[data-toc] a')) {
    link.addEventListener('click', () => link.closest('details')?.removeAttribute('open'));
  }
}
