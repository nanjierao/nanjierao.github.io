// The capability map (D122, /capabilities/): five kinds of work, the skills under them and the 17
// pieces of work that show them, as cards or as a table. The server renders all of it, so the page
// reads complete without scripts; in the browser, choosing a pillar, a question or a skill lights
// what it is connected to and filters the work. The choice stays in the page's address.
//
// Every text is the only child of its own element: the page can be translated in place (D95),
// which wraps text nodes, also before React starts here, and React then still finds the element it
// expects and can still replace its text.
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import {
  COUNT_UNIT,
  NOTHING,
  QUESTIONS_NOTE,
  SKILLS_NOTE,
  isEmpty,
  litBy,
  matches,
  pieces,
  readAddress,
  statusOf,
  threadId,
  workOf,
  writeAddress,
  type CapabilityMap,
  type Choice,
  type Evidence,
  type EvidenceLink,
  type View,
} from '../../data/capabilities.ts';
import { layThreads, type Thread } from './threads.ts';
import './accents.css';
import './capabilities.css';

const accent = (pillar: string): CSSProperties =>
  ({ '--accent': `var(--cap-${pillar})` }) as CSSProperties;

const Hidden = ({ children }: { children: string }) => (
  <span className="visually-hidden">{children}</span>
);

/** One solid mark for each piece of work, in groups of five. The words beside it say the number. */
const Marks = ({ count }: { count: number }) => (
  <span className="cap-marks" aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <i key={i} />
    ))}
  </span>
);

/** A link to the work; its full name is there for a list of links read out of place. */
function WorkLink({ link, title }: { link: EvidenceLink; title: string }) {
  return (
    <a className={`cap-link cap-link--${link.type}`} href={link.href}>
      <span>{link.label}</span>
      <Hidden>{` (${title})`}</Hidden>
    </a>
  );
}

/** On a card the title already leads to the page on this site, so "Read more" stays out there. */
const Links = ({ piece, onCard = false }: { piece: Evidence; onCard?: boolean }) => (
  <ul className="cap-links">
    {piece.links
      .filter((link) => !onCard || link.label !== 'Read more')
      .map((link) => (
        <li key={link.href}>
          <WorkLink link={link} title={piece.title} />
        </li>
      ))}
  </ul>
);

/** Everything else the map knows about a piece of work: what it measured, and what shows each skill. */
function More({ map, piece }: { map: CapabilityMap; piece: Evidence }) {
  return (
    <div className="cap-more">
      <ul className="cap-more__facts">
        {piece.more.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <dl className="cap-more__skills">
        {map.skills
          .filter((skill) => skill.id in piece.skills)
          .map((skill) => (
            <div key={skill.id}>
              <dt>{skill.label}</dt>
              <dd>{piece.skills[skill.id]}</dd>
            </div>
          ))}
      </dl>
    </div>
  );
}

function Card({ map, piece, choice }: { map: CapabilityMap; piece: Evidence; choice: Choice }) {
  const shown = map.skills.filter(
    (skill) => choice.skills.includes(skill.id) && skill.id in piece.skills,
  );
  return (
    <article
      className="cap-card card"
      id={`evidence-${piece.id}`}
      aria-labelledby={`${piece.id}-name`}
    >
      <p className="cap-card__meta">
        <span>{piece.tag}</span> <span>{piece.year}</span>
      </p>
      <h3 className="cap-card__name" id={`${piece.id}-name`}>
        <a href={piece.links.find((link) => link.type === 'page')!.href}>{piece.title}</a>
      </h3>
      <p className="cap-card__line">{piece.line}</p>
      {shown.length > 0 && (
        <dl className="cap-proof">
          {shown.map((skill) => (
            <div key={skill.id}>
              <dt>{skill.label}</dt>
              <dd>{piece.skills[skill.id]}</dd>
            </div>
          ))}
        </dl>
      )}
      <ul className="cap-chips">
        {piece.chips.map((chip) => (
          <li key={chip}>{chip}</li>
        ))}
      </ul>
      <details className="cap-card__more">
        <summary>
          <span>Skills and more facts</span>
          <Hidden>{` (${piece.title})`}</Hidden>
        </summary>
        <More map={map} piece={piece} />
      </details>
      <Links piece={piece} onCard />
    </article>
  );
}

/** View B: every piece of work against the five pillars, a row that opens for the rest. */
function Coverage({
  map,
  shown,
  ready,
}: {
  map: CapabilityMap;
  shown: readonly Evidence[];
  ready: boolean;
}) {
  const [open, setOpen] = useState<readonly string[]>([]);
  const toggle = (id: string) =>
    setOpen((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  /** A click anywhere on the row opens it, unless it lands on a link or ends a text selection. */
  const onRow = (id: string) => (event: MouseEvent) => {
    if ((event.target as Element).closest('a, button')) return;
    if (window.getSelection()?.toString()) return;
    toggle(id);
  };
  const columns = map.pillars.length + 4;
  return (
    <div className="cap-table">
      <table>
        <caption className="visually-hidden">
          Every piece of evidence, the kinds of work it belongs to, and one key fact about it
        </caption>
        <thead>
          <tr>
            <th scope="col">Project or paper</th>
            <th scope="col" className="cap-table__year">
              Year
            </th>
            {map.pillars.map((pillar) => (
              <th scope="col" key={pillar.id} className="cap-table__pillar">
                <span>{pillar.column}</span>
              </th>
            ))}
            <th scope="col" className="cap-table__key">
              Key fact
            </th>
            <th scope="col" className="cap-table__open">
              Open it
            </th>
          </tr>
        </thead>
        {map.groups.map((group) => {
          const rows = shown.filter((piece) => piece.group === group.id);
          if (rows.length === 0) return null;
          return (
            <tbody key={group.id}>
              <tr className="cap-table__group">
                <th scope="rowgroup" colSpan={columns}>
                  {group.title}
                </th>
              </tr>
              {rows.map((piece) => {
                const isOpen = open.includes(piece.id);
                const details = `row-${piece.id}`;
                return [
                  // The row's own button does the same for the keyboard and screen readers.
                  <tr
                    key={piece.id}
                    className={`cap-table__row${isOpen ? ' is-open' : ''}`}
                    onClick={ready ? onRow(piece.id) : undefined}
                  >
                    <th scope="row">
                      <button
                        type="button"
                        className="cap-table__toggle"
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? details : undefined}
                        disabled={!ready}
                        onClick={() => toggle(piece.id)}
                      >
                        {piece.title}
                      </button>
                      <span className="cap-table__tag">
                        {/* Where the table has no room for a column of years. */}
                        <span className="cap-table__when">{`${piece.year} · `}</span>
                        <span>{piece.tag}</span>
                      </span>
                    </th>
                    <td className="cap-table__year">{piece.year}</td>
                    {map.pillars.map((pillar) => {
                      const yes = piece.pillarIds.includes(pillar.id);
                      return (
                        <td key={pillar.id} className="cap-table__cell" style={accent(pillar.id)}>
                          {yes && <i aria-hidden="true" />}
                          <Hidden>{yes ? 'Yes' : 'No'}</Hidden>
                        </td>
                      );
                    })}
                    <td className="cap-table__key">{piece.key}</td>
                    <td className="cap-table__open">
                      <Links piece={piece} />
                    </td>
                  </tr>,
                  isOpen && (
                    <tr key={details} id={details} className="cap-table__details">
                      <td colSpan={columns}>
                        <p className="cap-table__kinds">
                          {map.pillars
                            .filter((pillar) => piece.pillarIds.includes(pillar.id))
                            .map((pillar) => pillar.shortTitle)
                            .join(' · ')}
                        </p>
                        <p>{piece.line}</p>
                        <ul className="cap-chips">
                          {piece.chips.map((chip) => (
                            <li key={chip}>{chip}</li>
                          ))}
                        </ul>
                        <More map={map} piece={piece} />
                        <div className="cap-table__details-links">
                          <Links piece={piece} />
                        </div>
                      </td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

interface Layout {
  threads: readonly Thread[];
  knots: ReadonlyArray<{ id: string; x: number; y: number; pillar: boolean }>;
  from: number;
  to: number;
}

/** Measures where the pillars end and the skills begin, and lays the threads between them. */
function useThreads(map: CapabilityMap) {
  const frame = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  useEffect(() => {
    const root = frame.current;
    if (!root) return;
    const measure = () => {
      const origin = root.getBoundingClientRect();
      const at = (element: Element, side: 'left' | 'right') => {
        const box = element.getBoundingClientRect();
        return { x: box[side] - origin.left, y: box.top + box.height / 2 - origin.top };
      };
      const pillars = [...root.querySelectorAll<HTMLElement>('[data-pillar]')].map((element) => ({
        id: element.dataset.pillar!,
        ...at(element, 'right'),
      }));
      const skills = [...root.querySelectorAll<HTMLElement>('[data-skill]')].map((element) => {
        const skill = map.skills.find((item) => item.id === element.dataset.skill)!;
        const { x, y } = at(element, 'left');
        return { id: skill.id, group: skill.category, pillarIds: skill.pillarIds, x: x - 6, y };
      });
      const from = Math.max(...pillars.map((pillar) => pillar.x));
      const to = Math.min(...skills.map((skill) => skill.x));
      // Side by side with room between them: a narrow screen stacks the two lists, with no threads.
      if (to - from < 90) return setLayout(null);
      setLayout({
        threads: layThreads(pillars, skills),
        knots: [
          ...pillars.map((pillar) => ({ ...pillar, pillar: true })),
          ...skills.map(({ id, x, y }) => ({ id, x, y, pillar: false })),
        ],
        from,
        to,
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    for (const list of root.querySelectorAll('[data-measure]')) observer.observe(list);
    return () => observer.disconnect();
  }, [map]);
  return { frame, layout };
}

export default function CapabilityExplorer({ map }: { map: CapabilityMap }) {
  const [choice, setChoice] = useState<Choice>(NOTHING);
  const [view, setView] = useState<View>('map');
  /** What the pointer or the focus rests on lights up before it is chosen. */
  const [hint, setHint] = useState<Choice | null>(null);
  /** Until the scripts run, the controls are disabled: the lists read the same, and wait. */
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  /** The heading of the evidence is in the window, or already above it. */
  const [arrived, setArrived] = useState(false);
  const head = useRef<HTMLDivElement>(null);
  const waiting = useRef<number>(undefined);
  const byPointer = useRef(false);
  const bar = useRef<HTMLDivElement>(null);
  /** The question whose full sentence shows under the five: it stays while the pointer is there. */
  const [asked, setAsked] = useState<string | null>(null);
  const fade = useId();
  const { frame, layout } = useThreads(map);

  // The address says what was chosen when a link was shared, or before Back was pressed.
  useEffect(() => {
    const read = () => {
      const address = readAddress(window.location.search, map);
      setChoice(address.choice);
      setView(address.view);
    };
    read();
    setReady(true);
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [map]);

  const rest = useCallback(() => {
    window.clearTimeout(waiting.current);
    setHint(null);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setArrived(entry!.isIntersecting || entry!.boundingClientRect.top < 0),
    );
    if (head.current) observer.observe(head.current);
    // The browser keeps the focus clear of the strip at the foot, however tall it gets.
    const size = new ResizeObserver(() =>
      document.documentElement.style.setProperty(
        '--cap-bar',
        `${bar.current?.offsetHeight ?? 0}px`,
      ),
    );
    if (bar.current) size.observe(bar.current);
    // A page moving under a pointer at rest is not pointing at anything.
    const moved = () => {
      if (byPointer.current) rest();
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      rest();
      setAsked(null);
    };
    window.addEventListener('scroll', moved, { passive: true });
    window.addEventListener('keydown', dismiss);
    return () => {
      observer.disconnect();
      size.disconnect();
      window.removeEventListener('scroll', moved);
      window.removeEventListener('keydown', dismiss);
    };
  }, [rest]);

  const go = useCallback((next: Choice, nextView: View) => {
    setChoice(next);
    setView(nextView);
    setMoved(true);
    window.history.replaceState(
      window.history.state,
      '',
      writeAddress(window.location.href, next, nextView),
    );
  }, []);

  /**
   * "Show all" takes itself away, so the focus returns to what had been chosen, or stays with the
   * evidence once that is reached. From the keyboard the window follows; a click leaves it there.
   */
  const clear = (event: MouseEvent) => {
    const chosenControl = (event.currentTarget as Element)
      .closest('.cap')
      ?.querySelector<HTMLElement>('li button[aria-pressed="true"]');
    go(NOTHING, view);
    (arrived ? head.current : chosenControl)?.focus({ preventScroll: event.detail > 0 });
  };

  // A longer status line makes the strip at the foot taller: what was just chosen stays above it.
  useEffect(() => {
    if (isEmpty(choice)) return;
    document.activeElement
      ?.closest('.cap-map li, .cap-questions li')
      ?.scrollIntoView({ block: 'nearest' });
  }, [choice]);

  // Once something is chosen it alone stays lit: a pointer on its way to what it lit must not
  // put that out.
  const lit = useMemo(
    () => litBy(map, isEmpty(choice) ? (hint ?? choice) : choice),
    [map, hint, choice],
  );
  const shown = useMemo(
    () => map.evidence.filter((piece) => matches(piece, choice)),
    [map, choice],
  );
  const chosen = !isEmpty(choice);
  const question = map.themes.find((theme) => theme.id === (asked ?? choice.theme));
  const kinds = (ids: Iterable<string>) => {
    const set = new Set(ids);
    return map.pillars.filter((pillar) => set.has(pillar.id)).map((pillar) => pillar.shortTitle);
  };

  const mark = (set: ReadonlySet<string> | undefined, id: string) =>
    set ? (set.has(id) ? 'on' : 'off') : undefined;
  /** A pointer that rests, and the keyboard, both preview; a touch only chooses. */
  const preview = (next: Choice) => ({
    onPointerEnter: (event: { pointerType: string }) => {
      if (event.pointerType === 'touch') return;
      window.clearTimeout(waiting.current);
      waiting.current = window.setTimeout(() => {
        byPointer.current = true;
        setHint(next);
        if (next.theme) setAsked(next.theme);
      }, 120);
    },
    onPointerLeave: rest,
    onFocus: (event: { currentTarget: Element }) => {
      if (!event.currentTarget.matches(':focus-visible')) return;
      byPointer.current = false;
      setHint(next);
      if (next.theme) setAsked(next.theme);
    },
    onBlur: rest,
  });
  const status = statusOf(map, choice);
  /** Right after a chosen control, the way to its answer; it shows when it has the focus. */
  const jump = (
    <a className="cap-jump" href="#evidence">
      See the evidence
    </a>
  );

  return (
    <div className="cap cap-accents" data-ready={ready} data-chosen={chosen} data-moved={moved}>
      <div className="cap-map" ref={frame}>
        {layout && (
          <svg className="cap-threads" aria-hidden="true" focusable="false" data-lit={!!lit}>
            <defs>
              <linearGradient
                id={fade}
                gradientUnits="userSpaceOnUse"
                x1={layout.from}
                x2={layout.to}
                y1="0"
                y2="0"
              >
                {[
                  [0, 1],
                  [0.16, 0.9],
                  [0.42, 0.34],
                  [0.64, 0.34],
                  [0.9, 0.9],
                  [1, 1],
                ].map(([offset, opacity]) => (
                  <stop key={offset} offset={offset} stopOpacity={opacity} />
                ))}
              </linearGradient>
            </defs>
            <g className="cap-threads__rest">
              {layout.threads.map((thread) => (
                <path
                  key={`${thread.pillar} ${thread.skill}`}
                  d={thread.d}
                  stroke={`url(#${fade})`}
                />
              ))}
            </g>
            {layout.threads.map((thread) => (
              <path
                key={`${thread.pillar} ${thread.skill}`}
                className="cap-thread"
                data-on={lit?.threads.has(threadId(thread.pillar, thread.skill)) ?? false}
                d={thread.d}
                style={accent(thread.pillar)}
              />
            ))}
            {layout.knots.map((knot) => (
              <circle
                key={knot.id}
                className={knot.pillar ? 'cap-knot cap-knot--pillar' : 'cap-knot'}
                data-on={(knot.pillar ? lit?.pillars : lit?.skills)?.has(knot.id) ?? false}
                cx={knot.x}
                cy={knot.y}
                r={knot.pillar ? 5 : 2.5}
                style={knot.pillar ? accent(knot.id) : undefined}
              />
            ))}
          </svg>
        )}

        <section className="cap-pillars" aria-labelledby="cap-pillars-heading">
          <h2 id="cap-pillars-heading">Five kinds of work</h2>
          <ul className="plain-list" data-measure>
            {map.pillars.map((pillar) => {
              const pressed = choice.pillar === pillar.id;
              const work = workOf(map.evidence, 'pillar', pillar.id).length;
              const count = pieces(work);
              return (
                <li
                  key={pillar.id}
                  className="cap-pillar"
                  data-pillar={pillar.id}
                  data-lit={mark(lit?.pillars, pillar.id)}
                  data-pressed={pressed}
                  style={accent(pillar.id)}
                >
                  <h3>
                    <button
                      type="button"
                      aria-pressed={pressed}
                      aria-describedby={`${pillar.id}-line`}
                      disabled={!ready}
                      onClick={() => go({ ...choice, pillar: pressed ? null : pillar.id }, view)}
                      {...preview({ ...NOTHING, pillar: pillar.id })}
                    >
                      <span>{pillar.shortTitle}</span>
                      <Hidden>{` (${count})`}</Hidden>
                    </button>
                  </h3>
                  {pressed && jump}
                  <p id={`${pillar.id}-line`}>{pillar.summary}</p>
                  {/* What the threads show, in words. */}
                  <p className="visually-hidden">
                    {`Its skills: ${map.skills
                      .filter((skill) => skill.pillarIds.includes(pillar.id))
                      .map((skill) => skill.label)
                      .join('; ')}.`}
                  </p>
                  {/* The button's name ends with the same count. */}
                  <p className="cap-pillar__count" aria-hidden="true">
                    <Marks count={work} />
                    <span>{count}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="cap-skills" aria-labelledby="cap-skills-heading">
          <div className="cap-skills__head">
            <h2 id="cap-skills-heading">Twenty skills</h2>
            {/* Over the numbers, whose buttons say it too. */}
            <p aria-hidden="true">{COUNT_UNIT}</p>
          </div>
          <p className="cap-skills__note">{SKILLS_NOTE}</p>

          <div className="cap-skills__groups" data-measure>
            {map.skillCategories.map((category) => (
              <div key={category} className="cap-skills__group">
                <h3>{category}</h3>
                <ul className="plain-list">
                  {map.skills
                    .filter((skill) => skill.category === category)
                    .map((skill) => {
                      const pressed = choice.skills.includes(skill.id);
                      const state = mark(lit?.skills, skill.id);
                      const work = workOf(map.evidence, 'skill', skill.id).length;
                      return (
                        <li key={skill.id} data-skill={skill.id} data-lit={state}>
                          <button
                            type="button"
                            className="cap-skill"
                            aria-pressed={pressed}
                            aria-describedby={`${skill.id}-kinds`}
                            disabled={!ready}
                            onClick={() =>
                              go(
                                {
                                  ...choice,
                                  skills: pressed
                                    ? choice.skills.filter((id) => id !== skill.id)
                                    : [...choice.skills, skill.id],
                                },
                                view,
                              )
                            }
                            {...preview({ ...NOTHING, skills: [skill.id] })}
                          >
                            <span className="cap-skill__words">
                              <span className="cap-skill__name">{skill.label}</span>{' '}
                              <span className="cap-skill__tools">{skill.tools}</span>
                            </span>
                            <span className="cap-skill__count" aria-hidden="true">
                              {work}
                            </span>
                            <Marks count={work} />
                            <Hidden>{` (${pieces(work)})`}</Hidden>
                          </button>
                          {pressed && jump}
                          <span className="visually-hidden" id={`${skill.id}-kinds`}>
                            {`Part of: ${kinds(skill.pillarIds).join('; ')}.`}
                          </span>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section
        className="cap-questions"
        aria-labelledby="cap-questions-heading"
        onPointerLeave={() => setAsked(null)}
      >
        <h2 id="cap-questions-heading">Five questions</h2>
        <ul className="plain-list">
          {map.themes.map((theme) => {
            const pressed = choice.theme === theme.id;
            const work = workOf(map.evidence, 'theme', theme.id).length;
            return (
              <li key={theme.id}>
                <button
                  type="button"
                  className="cap-question"
                  aria-pressed={pressed}
                  aria-describedby={`${theme.id}-line`}
                  disabled={!ready}
                  onClick={() => go({ ...choice, theme: pressed ? null : theme.id }, view)}
                  {...preview({ ...NOTHING, theme: theme.id })}
                >
                  <span>{theme.title}</span>
                  <span className="cap-question__count" aria-hidden="true">
                    {work}
                  </span>
                  <Hidden>{` (${pieces(work)})`}</Hidden>
                </button>
                {pressed && jump}
                {/* The button's description; without scripts it also stands under the button. */}
                <p className="cap-question__line" id={`${theme.id}-line`}>
                  {theme.question}
                </p>
              </li>
            );
          })}
        </ul>
        {/* A question's sentence is its button's description already; the note is said only here. */}
        <p className="cap-questions__full" aria-hidden={question ? true : undefined}>
          {question?.question ?? QUESTIONS_NOTE}
        </p>
      </section>

      <div className="cap-head" id="evidence" ref={head} tabIndex={-1}>
        <h2 id="cap-evidence-heading">Seventeen pieces of evidence</h2>
        <div className="cap-views" role="group" aria-label="Show the evidence as">
          {(['map', 'table'] as const).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={view === name}
              disabled={!ready}
              onClick={() => go(choice, name)}
            >
              {name === 'map' ? 'Cards' : 'Table'}
            </button>
          ))}
        </div>
      </div>
      {/* A phone's strip has room for the number alone; what was chosen stands here. */}
      <p className="cap-what" aria-hidden="true" hidden={!chosen}>
        {status.what}
      </p>
      {/* A choice is often made out of sight of its answer, so then this line waits at the foot of
          the window until the evidence is reached. For that it is a child of the whole map. */}
      <div className="cap-bar" ref={bar}>
        <p role="status">
          <span>{status.count}</span>
          <span className="cap-bar__what">{status.what && `: ${status.what}`}</span>
          <Hidden>
            {lit && choice.theme && lit.threads.size === 0
              ? `. Runs through: ${kinds(lit.pillars).join('; ')}`
              : ''}
          </Hidden>
        </p>
        <a href="#evidence" hidden={!chosen || arrived || shown.length === 0}>
          <span className="cap-bar__long">See the evidence</span>
          <span className="cap-bar__short">See it</span>
          <span className="visually-hidden cap-bar__short">{' (the evidence)'}</span>
        </a>
        <button type="button" hidden={!chosen} onClick={clear}>
          {`Show all ${map.evidence.length}`}
        </button>
      </div>

      {/* Both views are in the page: without scripts they follow each other. */}
      <section
        className="cap-view"
        data-view="map"
        data-off={view !== 'map'}
        aria-labelledby="cap-evidence-heading"
      >
        <ul className="cap-cards plain-list">
          {shown.map((piece) => (
            <li key={piece.id}>
              <Card map={map} piece={piece} choice={choice} />
            </li>
          ))}
        </ul>
      </section>
      <section
        className="cap-view"
        data-view="table"
        data-off={view !== 'table'}
        aria-label="The evidence as a table"
      >
        <Coverage map={map} shown={shown} ready={ready} />
      </section>
    </div>
  );
}
