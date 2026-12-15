// The finding card of the backgrounds (D80): a modal dialog over a light veil, with one finding,
// its paper, and the threads it shares with other findings, drawn as a small timeline of the
// papers where a thread reaches another paper (where none does, one line links the paper's
// research page instead; where the card is narrow for its text, card.css leaves the timeline
// out and the list of threads stays). Loaded the first time a visitor asks for a finding, with
// "Show a finding" or a click on a carrier (open.ts). On a wide screen with art in the margins,
// the carriers on the finding's threads are lifted over the veil and joined by curves, and a
// ring and a leader line point from this finding's carrier to the card, all inside the window.
// While it is open the page under it does not scroll.
import css from './card.css?inline';
import { loadFindings } from './data.ts';
import { artHooks, type Carrier } from './hooks.ts';
import type { AmbiencePayload } from './types.ts';

type Finding = AmbiencePayload['findings'][number];

const SVG = 'http://www.w3.org/2000/svg';
const RECENT = 6;

let data: AmbiencePayload | undefined;
let dialog: HTMLDialogElement | undefined;
let current = -1;
const seen: number[] = [];

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function injectStyle(): void {
  if (document.getElementById('amb-card-style')) return;
  const style = document.createElement('style');
  style.id = 'amb-card-style';
  style.textContent = css;
  document.head.append(style);
}

/** A finding not shown lately, at random; from one work when a carrier asked. */
function pick(work?: number): number {
  const all = data!.findings.map((_, i) => i);
  const pool = work === undefined ? all : all.filter((i) => data!.findings[i]!.w === work);
  const fresh = pool.filter((i) => i !== current && !seen.includes(i));
  const from = fresh.length ? fresh : pool.filter((i) => i !== current);
  const list = from.length ? from : pool;
  return list[Math.floor(Math.random() * list.length)]!;
}

function remember(index: number): void {
  seen.push(index);
  while (seen.length > Math.min(RECENT, data!.findings.length - 2)) seen.shift();
}

/** The timeline: the works in time order as rows, one lane per thread of this finding. */
function timeline(finding: Finding, index: number): string {
  const { works, findings } = data!;
  const lanes = finding.t.map((thread) => {
    const rows = works.map((_, w) =>
      findings.flatMap((other, i) => (other.w === w && other.t.includes(thread) ? [i] : [])),
    );
    const used = rows.flatMap((list, w) => (list.length ? [w] : []));
    return { thread, rows, first: Math.min(...used), last: Math.max(...used) };
  });
  // Each lane is headed by its line's style and its thread's name, as in the list below.
  const head = lanes
    .map(
      ({ thread }, j) =>
        `<span class="amb-tl__lane-h amb-k${j}"><span class="amb-key"></span><span class="amb-tl__name">${escape(data!.threads[thread]!.term)}</span></span>`,
    )
    .join('');
  const body = works
    .map((work, w) => {
      const active = lanes.some((lane) => lane.rows[w]!.length);
      const cells = lanes
        .map((lane, j) => {
          const dots = lane.rows[w]!;
          const seg =
            lane.first === lane.last || w < lane.first || w > lane.last
              ? ''
              : w === lane.first
                ? ' is-first'
                : w === lane.last
                  ? ' is-last'
                  : ' is-mid';
          const marks = dots
            .map((i) => `<span class="amb-dot${i === index ? ' is-current' : ''}"></span>`)
            .join('');
          return `<span class="amb-tl__cell amb-k${j}${seg}">${marks}</span>`;
        })
        .join('');
      return `<span class="amb-tl__work${active ? '' : ' is-quiet'}">${escape(work.label)}</span>${cells}`;
    })
    .join('');
  return `<div class="amb-tl" style="--lanes:${lanes.length}" aria-hidden="true"><span></span>${head}${body}</div>`;
}

/** True when one of the finding's threads holds a finding from another work. */
function reachesAnotherWork(finding: Finding): boolean {
  return finding.t.some((thread) =>
    data!.findings.some((other) => other.w !== finding.w && other.t.includes(thread)),
  );
}

function threadList(finding: Finding, index: number, across: boolean): string {
  const { threads, findings, works } = data!;
  return finding.t
    .map((t, j) => {
      const thread = threads[t]!;
      const others = findings.flatMap((other, i) =>
        i !== index && other.t.includes(t)
          ? [
              `<li><button type="button" class="amb-go" data-go="${i}">${escape(other.short)} <span class="amb-go__w">${escape(works[other.w]!.label)}</span></button></li>`,
            ]
          : [],
      );
      // Where no thread reaches another paper, the line over the list has said so already.
      const also = others.length
        ? `<p class="amb-th__also">Also on this thread:</p><ul class="amb-th__list">${others.join('')}</ul>`
        : across
          ? '<p class="amb-th__also">No other finding is on this thread.</p>'
          : '';
      return `<li class="amb-th amb-k${j}"><p class="amb-th__name"><span class="amb-key" aria-hidden="true"></span><a href="${escape(thread.href)}">${escape(thread.term)}</a></p><p class="amb-th__line">${escape(thread.line)}</p>${also}</li>`;
    })
    .join('');
}

function cardHtml(index: number): string {
  const { works, findings } = data!;
  const finding = findings[index]!;
  const work = works[finding.w]!;
  const text = finding.big
    ? finding.lead
      ? `<span class="amb-big">${escape(finding.big)}</span> ${escape(finding.text.slice(finding.big.length).trimStart())}`
      : `<span class="amb-big" aria-hidden="true">${escape(finding.big)}</span>${escape(finding.text)}`
    : escape(finding.text);
  const two = finding.t.length > 1;
  const across = reachesAnotherWork(finding);
  // A thread that stays inside this paper connects no dots: no timeline then, but the paper's
  // research page.
  const threads = across
    ? `<h3 class="amb-card__h3">${two ? 'Two threads it shares' : 'The thread it shares'}</h3>
${timeline(finding, index)}`
    : `<h3 class="amb-card__h3">${two ? 'Its two threads' : 'Its thread'}</h3>
<p class="amb-tl-none">No finding from another paper is on ${two ? 'these threads' : 'this thread'}. The research page “<a href="${escape(work.page.href)}">${escape(work.page.title)}</a>” has more on this work.</p>`;
  return `<div class="amb-card__top">
<h2 class="amb-card__h" id="amb-card-h">A finding</h2>
<button type="button" class="amb-x" aria-label="Close" data-close><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
</div>
<div class="amb-card__body">
<div class="amb-card__main">
<p class="amb-card__text" tabindex="-1">${text}</p>
${finding.note ? `<p class="amb-card__note">${escape(finding.note)}</p>` : ''}
<p class="amb-card__src">From <a href="${escape(work.href)}">${escape(work.title)}</a> (${escape(/\(/.test(work.venue) ? work.label : work.venue)})</p>
<p class="amb-card__act"><button type="button" class="amb-next" data-next>Another finding</button></p>
</div>
<div class="amb-card__threads">
${threads}
<ul class="amb-ths">${threadList(finding, index, across)}</ul>
</div>
</div>`;
}

/** On a wide screen: the carriers on this finding's threads over the veil, joined by curves. */
function drawOverlay(): void {
  const overlay = dialog?.querySelector<SVGSVGElement>('.amb-ov');
  const card = dialog?.querySelector<HTMLElement>('.amb-card');
  if (!overlay || !card) return;
  overlay.replaceChildren();
  const carriers = artHooks.carriers?.() ?? [];
  if (!carriers.length || current < 0) return;
  const finding = data!.findings[current]!;
  const onThread = (work: number, thread: number) =>
    data!.findings.some((other) => other.w === work && other.t.includes(thread));
  const box = (carrier: Carrier) => carrier.element.getBoundingClientRect();
  // The window's inner box: the ring, the curves and the leader stay inside it.
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const inside = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
  const add = (name: string, attrs: Record<string, string | number>, parent: Element = overlay) => {
    const node = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    parent.append(node);
    return node;
  };
  const lifted = new Set<Carrier>();
  finding.t.forEach((thread, j) => {
    for (const side of ['left', 'right'] as const) {
      const points = carriers
        .filter((carrier) => carrier.side === side && onThread(carrier.work, thread))
        .map((carrier) => {
          lifted.add(carrier);
          const r = box(carrier);
          return [r.left + r.width / 2, r.top + r.height / 2] as const;
        })
        .sort((a, b) => a[1] - b[1]);
      if (points.length < 2) continue;
      let d = `M${points[0]![0]} ${points[0]![1]}`;
      for (let i = 1; i < points.length; i++) {
        const [x0, y0] = points[i - 1]!;
        const [x1, y1] = points[i]!;
        const bend = inside(
          side === 'left' ? Math.min(x0, x1) - 22 : Math.max(x0, x1) + 22,
          4,
          vw - 4,
        );
        d += ` C${bend} ${y0} ${bend} ${y1} ${x1} ${y1}`;
      }
      add('path', { d, class: `amb-ov__thread amb-k${j}` });
    }
  });
  for (const carrier of lifted) {
    const r = box(carrier);
    const g = add('g', {
      class: 'amb-ov__carrier',
      'data-work': carrier.work,
      transform: `translate(${r.left} ${r.top})`,
    });
    const art = carrier.element.querySelector('svg');
    if (art) {
      const copy = art.cloneNode(true) as SVGSVGElement;
      // A nested svg takes its size from its attributes; its colors stay in its style.
      copy.setAttribute('width', String(r.width));
      copy.setAttribute('height', String(r.height));
      g.append(copy);
    }
    add('rect', { width: r.width, height: r.height, class: 'amb-ov__hit' }, g);
  }
  const own = carriers.find((carrier) => carrier.work === finding.w);
  if (!own) return;
  const r = box(own);
  // A ring a little wider than the carrier; near the window's edge, a tighter ring, then one
  // moved inward, so that none of it is cut off.
  const half = Math.max(r.width, r.height) / 2;
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.max(half + 2, Math.min(half + 9, x - 3, vw - x - 3, y - 3, vh - y - 3));
  const cx = inside(x, radius + 3, vw - radius - 3);
  const cy = inside(y, radius + 3, vh - radius - 3);
  add('circle', { cx, cy, r: radius, class: 'amb-ov__ring' });
  const c = card.getBoundingClientRect();
  const tx = inside(own.side === 'left' ? c.left : c.right, 1, vw - 1);
  const ty = Math.min(Math.max(cy, c.top + 24), c.bottom - 24);
  const angle = Math.atan2(ty - cy, tx - cx);
  add('path', {
    d: `M${cx + Math.cos(angle) * radius} ${cy + Math.sin(angle) * radius}L${tx} ${ty}`,
    class: 'amb-ov__leader',
  });
}

function build(): HTMLDialogElement {
  injectStyle();
  const node = document.createElement('dialog');
  node.className = 'amb-dlg';
  node.setAttribute('aria-labelledby', 'amb-card-h');
  node.innerHTML = '<svg class="amb-ov" aria-hidden="true"></svg><div class="amb-card"></div>';
  document.body.append(node);
  node.addEventListener('click', (event) => {
    const target = event.target as Element;
    const go = target.closest<HTMLElement>('[data-go]');
    if (go) return show(Number(go.dataset.go));
    if (target.closest('[data-next]')) return show(pick());
    if (target.closest('[data-close]')) return node.close();
    const lifted = target.closest<SVGGElement>('.amb-ov__carrier');
    if (lifted) return show(pick(Number(lifted.dataset.work)));
    // A click on the veil, outside the card, closes it.
    if (!target.closest('.amb-card')) node.close();
  });
  node.addEventListener('close', () => {
    current = -1;
    node.querySelector('.amb-ov')?.replaceChildren();
    artHooks.hold?.(false);
    document.querySelector<HTMLElement>('[data-amb-find]')?.focus({ preventScroll: true });
  });
  let frame = 0;
  // Drawn again when the window changes, and when the art has placed or moved its carriers
  // (a painting that arrives after the card opened, after a change of size).
  const redraw = () => {
    if (!node.open) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(drawOverlay);
  };
  window.addEventListener('resize', redraw);
  artHooks.changed = redraw;
  return node;
}

function show(index: number): void {
  dialog ??= build();
  current = index;
  remember(index);
  const card = dialog.querySelector<HTMLElement>('.amb-card')!;
  card.innerHTML = cardHtml(index);
  card.scrollTop = 0;
  if (!dialog.open) {
    artHooks.hold?.(true);
    // A classic scrollbar takes width from the page: keep its gutter while the page is locked.
    dialog.toggleAttribute('data-gutter', window.innerWidth > document.documentElement.clientWidth);
    dialog.showModal();
  }
  card.querySelector<HTMLElement>('.amb-card__text')!.focus({ preventScroll: true });
  requestAnimationFrame(drawOverlay);
}

/** Opens the card: a finding at random, or one from a work whose carrier was clicked. */
export async function showFinding(options: { work?: number } = {}): Promise<void> {
  data ??= await loadFindings();
  show(pick(options.work));
}
