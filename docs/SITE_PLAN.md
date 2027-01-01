# Site plan — nanjierao.github.io (v5)

Owner: Nanjie (Jimmy) Rao · v5 drafted 27 Oct 2026 (afternoon): back to Claude Code cloud
sessions, YouTube and Zhihu links (D49–D52). v4 the same morning: GitHub Pages instead of a custom
domain, a blog, and optional live AI through one Worker (D37–D48). v3 (24 Oct) folded in an
outside review; v1 and v2 the same day. Decisions and their status:
`docs/DECISIONS.md`. Open-source picks: `docs/THIRD_PARTY.md`.

## 0. In one paragraph

Replace the 2019-era page at cise.ufl.edu/~nr0 with a site that *shows* what Jimmy does and keeps
running with almost no upkeep. It lives at https://nanjierao.github.io, built by GitHub Actions
from a public repository that Jimmy maintains with Claude Code cloud sessions. The homepage opens with
a compact intro strip (name, photo, role, CV, publications, email) for anyone who needs the facts in
five seconds. Right below it, in the first screen, are the sketch scenes of his research (D79,
D111), then his featured builds, his research and what is new; the research overview maps the
work (D111), and three doors lead further.
**Hands** (left, most technical) starts telling a story with Jimmy's recorded hand motion, and the
visitor's own hand can take over through the camera, all in the browser. **Ask** (middle) answers
questions about his work from a reviewed Q&A library, searchable in the browser. **Life & You**
(right) moves from his reflections to a run of his dissertation's method, on a sample person or
through the visitor's own AI assistant. A blog carries his Zhihu answers with English summaries,
and links lead to his YouTube channel and Zhihu profile. A
hidden luopan in the bottom-right corner opens a notebook of ideas he wants to try next. All of
this works without a server; an optional Cloudflare Worker can later add a live assistant and live
analysis. The site adapts good open-source work instead of reinventing it.

## 1. Audiences

| Audience | Needs in 30 seconds | Path |
|---|---|---|
| Faculty search committees | Agenda, first-author work, venues, teaching | Intro strip → CV, Publications · Research · Ask |
| Industry (UX research, AI/ML product, XR, ed-tech) | What he builds, with what, evaluated how | Intro strip → CV · Builds · Hands · Ask |
| Collaborators, students | Topics, papers, ideas | Research · Ask · Blog · easter-egg ideas |
| DTRUE 2026 audience (Nov 19–20) | The flood demo on their phone | The talk's QR codes → the talk's version, run by Jatin Verma on Cloudflare (D87); this site's copy: /demos/csudt/ |
| Curious visitors | Something delightful and true | Hands · Life & You |
| Chinese-speaking readers | His writing in Chinese | Blog now; /zh pages later |

## 2. Positioning

Headline: `content/facts.md` §3 option 2 as a statement, chosen by Jimmy on Nov 29, 2026 (D82); it
is the home page's description and, since D109, the intro strip's core claim (it sat under the
heading of the sketch scenes from D82 to D109, and still does on /scenes/).
Research overview: one umbrella line (Jimmy picks; default from his research statement) over three
contexts: **Personal · Embodied · Civic** (D27, D45). Proof points, each linked to evidence: ICALT
2026 and ICIDS 2026 first-author full papers; the DTRUE 2026 framework and working prototype (with
Jatin Verma and Ava Prator; Best Paper Mention, D72); the dissertation's grounded-vs-inferred check (505 of 1,130 units inferred);
builds across software and hardware (NSF puppet system, AR glasses, XPRIZE semifinal robot);
teaching (teaching assistant for eight courses at UF, Fall 2021 to Fall 2026, D88).

## 3. Information architecture

```
/                      Compact intro strip with the core claim and three evidence pills; all
                       eleven sketch scenes switching in place; featured builds; research;
                       recent; easter egg (D111, amending D109's order)
/try                   "Try it" hub (D109): every demo with its time, data and what leaves the
                       browser, and links to try it and to how it was built
/scenes                All eleven sketch scenes on one page (D109; the home page switches between
                       them in place since D111)
/hands                 Left portal: hand-puppet storytelling (scripted first; camera on request)
/hands/record          Hidden: Jimmy records hand motion for scripted stories (noindex)
/ask                   Middle portal: Q&A library + in-browser search, live since D113 (+ live chat and Fit check, S8)
/life                  Right portal: reflections → sample person or your own AI (+ live, S8) → lesson
/research              Overview (Personal · Embodied · Civic) + theme pages: interest-identification ·
                       grounding · civic-digital-twins · embodied-learning · teacher-support;
                       then "Ongoing" (D69): data-analysis-through-ai; and /research/experiments
                       (D74): the controlled experiments, one table row per study. The overview
                       also holds the research map and the keyword index under it (D111; they
                       replaced the word cloud), the learner and teacher studies (D109, id
                       `learners-and-teachers`) and "How to read this site" (the explainer of
                       the solid and dotted marks, id `how-to-read`). Theme pages, build pages,
                       /publications and /teaching share the long-page skeleton (D111)
/publications          Timeline (first author filled, co-author hollow) and filters kept in the
                       address; DOI · Video · Project · Code · Copy citation; BibTeX; Working
                       papers at the foot (D112)
/builds, /builds/[slug] Datasheet cards + "On GitHub" (JimmyRaoUF's public repositories); the
                       puppet system lists its development clips on YouTube as links (D85);
                       each build page opens with its Project Passport (D111)
                       /builds ends on "At a glance": a 2012–2026 timeline in six lanes, or the
                       build matrix as its Table view (D112)
/blog, /blog/[slug]    Tab "Writing" (D111; "Blog & notes" from D90): the newest five days of daily notes in full,
                       each linking to its day on /notes, then Zhihu answers in Chinese, each
                       with an English title and summary (while there are none, a line linking
                       the Zhihu profile); RSS of the answers
/notes                 Daily notes (D71): a date and three short notes a day, in Jimmy's words;
                       the full archive, under the same tab (D90)
/demos/csudt           CS-UDT flood digital twin (existing demo files; libraries in its vendor/, its two pages share one browser's reports, D113)
/demos/locivision      A redirect to LociVision's public demo on Jimmy's Cloudflare Worker (D101;
                       the static build of D92 is retired), at its own path there (D104);
                       /builds/locivision has one "Try it" to that demo (D93, D101), and
                       /builds/fengshui-hci one to the spatial reading's, on the same Worker
/talks/dtrue-2026      Talk page (the talk's QR codes open the talk's version of the demo, D87)
/capabilities          What I can do, and how you can check it (D122): five kinds of work, twenty
                       skills, five questions and the 17 pieces of evidence behind them, as a map
                       with cards or as a table; the choice stays in the address. /about shows it
                       in five cards
/teaching · /cv (HTML + PDF) · /about · /privacy · /credits · /404
/ambience/findings.json Built data, not a page: the backgrounds' findings (D80)
/zh/...                Later (S10)
```

## 4. Homepage

Top to bottom (D111, which kept D109's three layers and moved the scenes up, under the intro):
what a visitor takes in within ten seconds, within a minute, and within ten minutes. At 1280 × 800
the scenes' heading sits in the lower half of the first screen; on a phone it shows at the foot of
the first screen. The page is about 3,900 px high on a wide screen.
- **Intro strip** (ten seconds; compact since D111, about 300 px high at 1280 px): name with 饶楠杰 beside it as live text (D64; optional
  pronunciation button, D36), the headshot, one role line from facts.md §2 (role, lab and advisor,
  degree date; D64), then the core claim, the positioning line of facts.md §3 (D82, D109): "I study
  where an AI’s knowledge of a person should come from, and how anyone can check it." Under the
  role line, the status of facts.md §2 (D117, D118): "Open to research, applied science, data
  science, and AI engineering roles · U.S. work authorized · No visa sponsorship required · Open
  to relocation". Five actions: CV (PDF), Publications, Skills (/capabilities/, D122),
  Try it (/try/) and Email. Small "Elsewhere" links: Google Scholar, LinkedIn, GitHub (JimmyRaoUF),
  ORCID, dblp, YouTube and Zhihu (facts.md §13; D117, D118); on a wide screen these links share the row of the actions
  (D79). /cv (D118) opens, after Education, with "Selected builds": the four 2026 builds, each
  with its page. Then the key to the marks and three pieces of evidence, each a solid-line
  claim that opens a card with its source (`src/data/home.ts`): the count of peer-reviewed papers
  (from the publication list), the two dissertation studies with 35 and 32 students, and the Best
  Paper Mention at DTRUE 2026. In a 390 × 844 viewport the claim and the evidence fit in the first
  screen.
- **How AI learns about people and places** (a minute; the section's id is `scenes`, D68, D111):
  all eleven sketch scenes on one stage, switching in place under the group tabs Learners · Hands
  · City · Home · Teachers, with a link to /scenes/. A link to a scene (`/#sk-…`) opens it here;
  links to the home page's old sections go on to the pages that hold them now (a small script at
  the end of the page).
- **Featured builds** (a minute): LociVision with the spatial reading, the CS-UDT flood digital
  twin and Sweet Hop (D122), each with "Try it" and "How it was built" links taken from the /try/
  hub's data;
  then links to all builds, to /try/, and to the newest blog post. /builds features LociVision
  above the list.
- **Research** (ten minutes): the umbrella line over the three contexts, Ongoing and Experiments,
  as one grid, and the link to the research overview, which holds the research map, the keyword
  index, the learner and teacher studies and "How to read this site".
- **Recent** (ten minutes): three dated news items with time-aware wording (D26), then cards:
  Daily notes (D71: links to /notes/ and shows the newest note, bold leads alone), the latest blog
  post, the latest YouTube video (D50), and recent public GitHub activity (D40; three items since
  D109). Since D109 the four cards share one row on a wide screen, and the blog card shows six
  lines of the post's summary (the title opens the post; screen readers get the whole summary).
- **/scenes/** (D109): the eleven sketch scenes, under the section's heading and the positioning
  line: a browser tracker (prototype), a dorm laptop and a dining-hall phone (synthetic student), a
  classroom puppet, a story told with the hands to a webcam and written a week later beside its
  recording (Hands as Narrators, ICIDS 2026; D89), a flooded street (simulated), LociVision on a
  made-up garage shelf (D94: confirm or discard what Claude proposes, then find a thing), and the
  four teacher scenes (D73, D75: a classroom tablet, the Kinect pilot, the Zoom study and a staff
  room). Each is a line drawing with a caption per region, a panel showing what the system
  builds, one hands-on step, the result it leads to and, when it comes from a paper, the paper's
  reference with, where facts.md §6 has one, its DOI link (D73). The scene buttons are two-line
  tiles (a place, then a thing), one height and one width within each row, in five groups under
  their labels: learners, hands, city, home and teachers; five rows on a phone (three learner
  tiles, then two a row), three at a middle width (three, then four a row; from 30rem) and two
  from 47rem (learners and hands, then city, home and teachers; D79, D89, D94). A "Pick a scene"
  cue ends the line above them, and Replay and Show all sit beside the open scene's heading on a
  wide screen. The first scene draws itself once half of its drawing is in the window (D79).
  Words in `src/data/sketch-scenes.ts`, drawings in `src/data/sketch-drawings.ts`, behavior in
  `src/scripts/sketch-scenes.ts` (4.1 KB gzipped since D94; no library). Without JavaScript all
  eleven show finished, with a link past them. D76's slower home page (LCP 2.11–2.26 s with all
  the scenes shown at once) does not come back with D111: the home page holds all eleven but
  shows one at a time.
- **Research map and keyword index** (D111; on the research overview): a 4 × 4 table, columns
  where knowledge of a person or place comes from (asking the person, reading their records,
  sensing hands and gaze, sensing places), rows what the research asks (which to rely on, how
  accurate, what it costs in privacy, how teachers use it); each paper, project and demo is a node
  in its cells, its type a shape and its context a color with a word (`src/data/research-map.ts`).
  Under it the keyword index: the old word cloud's words as pills 32 px high (28 at least), in a plain
  wrapping list. Every theme and build page links its cells ("Where this fits").
- **Word cloud** (retired in D111; it lived on the research overview from D109, under "Topics"):
  ~40 terms weighted by prominence and tagged by portal (hands / ask / life). Layout `d3-cloud`,
  gentle drift with `motion`. Hovering or focusing a portal makes its words glow and drift toward
  it. Clicking a word opens a one-line blurb with a link. Under reduced motion it is static; it is
  also rendered as an HTML list for screen readers. On a phone it stays three centered lists of
  all the words, so each keeps a 24 px target (D60); a phrase wider than the column (a 320 px
  phone, enlarged text) wraps inside it (D91). In the packed cloud the script checks the links as
  drawn: each keeps a 24 px square no other word covers and stays inside the cloud, with or
  without reduced motion, and where no layout does, the lists stay (D110). D111 replaced it
  with the keyword index above.
- **Three portals** under or around the cloud: Hands (camera glyph), Ask (speech glyph),
  Life & You (spark glyph). Each has one line of copy and a clear action. Desktop: left, middle,
  right. Mobile: stacked in the same order. Not built yet; /try/ lists them as coming.
- **Modeling learners and teachers** (D66; on the research overview since D109, after the topics;
  the section's id stays `learners-and-teachers`): the learner and teacher work, as one line of
  work in a diagram, four study cards, the Study 2 figure with the grounding check, the
  teacher-facing papers and the supporting papers (`src/data/learners-teachers.ts`).
- **Easter egg**: a small luopan glyph fixed at the bottom-right, low contrast until hovered or
  focused, hint "未完待续 / to be continued". It opens a side panel, "Things I want to try / 想尝试的事",
  with two bilingual idea cards (`content/ideas.yaml`): feng shui × HCI × AI (inspired by
  刘克明's 中国技术思想研究, 2004), and children and AI. On phones,
  after a tap, the needle can turn to north using the device compass; on desktop it follows the
  cursor and settles with a slight damped spring. Static under reduced motion.
- **Footer**: the annotation legend (D30), the public email address (D70), links (Daily notes,
  Privacy, Credits, Blog RSS), credits.
- Budget: homepage JS ≤ 60 KB gzipped (CLAUDE.md's 50 KB for content pages is the stricter one
  and holds here too: the sketch scenes' script is about 4 KB); portals and
  the easter-egg teaser load on demand.

## 5. Portals

### 5.1 Left — Hands (`/hands`), the technical one
- Start from **collidingScopes/threejs-handtracking-101** (MIT) and **MediaPipe HandLandmarker**
  (Apache-2.0, WASM and model self-hosted in `public/mediapipe/`).
- Puppet "Pip": the visitor's hand is the mouth. Thumb–index distance opens the jaw; wrist position
  and roll move the head; each mouth "open-and-close" advances a caption line; an open palm held
  for 1 s goes to the next story. Original character, built in three.js from simple geometry or a
  CC0 model.
- Stories: `content/hand-stories.yaml` (short scripts tied to XPRIZE and CS-UDT), each
  with an "about this story" link.
- Entry (D23): the page opens playing story 1 in **scripted mode**: recorded landmark JSON
  (`public/hands/recordings/*.json`) drives Pip, captions on. Jimmy records these with
  `/hands/record`; until then, keyframed motion.
- A prominent **"Use my hand (camera)"** button switches to camera mode: camera requested only on
  that click, processed on-device, with an indicator and stop button; automatic fallback on
  denial, error, or under ~15 fps. MediaPipe loads on intent, never on page load for phones. On
  phones, a note: best on a laptop, or with the phone propped up.
- Keyboard: Space = next line, → = next story, Esc = stop. Captions always on; speech synthesis
  toggle off by default. Footer: how it works, with links to the puppet system (HCII 2021) and
  Hands as Narrators (ICIDS 2026).

### 5.2 Middle — Ask (`/ask`)
- **Static (always; live since Dec 11, 2026, D113)**: the Q&A library (`content/qa-library.yaml`,
  `status: ready` only), grouped by audience; click → the stored answer with source links. A
  search box runs **MiniSearch** over questions and answers in the browser, the stored question
  first, and shows one to three closest answers; if nothing is close, the site's pages whose titles
  match, else "not covered on this site" and the email address. Nothing typed leaves the browser
  or is stored. The answers were drafted from facts.md; Jimmy's read of them is pending (D113
  amends D109's "reviewed before launch"). /try/ shows it as its last card, after the demos
  (D116; one line under the cards from D111 to D116; the sixth card since Sweet Hop joined, D122).
- **Live (S8, optional)**: when `PUBLIC_API_URL` is set, an "Ask anything" tab sends free text to
  the Worker: Claude with the library and the site's knowledge pack, citations to site pages, third
  person, "not in Jimmy's public materials" when unknown, declines for facts.md §15 topics. A
  **Fit check** tab maps a pasted job description to evidence on this site with statuses Direct
  evidence · Transferable foundation (cites a page; marked inferred) · Let's discuss (email).
  Loading text says what is happening (D32). Any failure → back to the static tab.
- Live-mode evals before switching it on: 30 cases (facts with correct citations; declines for
  personal topics, prompt injection, off-topic; Fit check never invents a skill). Pass: 100% on
  declines, ≥ 90% factual with valid citations.

### 5.3 Right — Life & You (`/life`)
Full spec and copy: `content/life-portal.md`. Five acts:
1. Reflections from `content/reflections.yaml` (only `ready`), random; photos rendered with
   **collidingScopes/particular-drift** (MIT) particles; photo rules in D31.
2. Three ways in (D24, D42): **"Try it with a sample person"** (primary; three synthetic people,
   pre-computed) · **"Use your own AI"** (copy a prompt into ChatGPT, Claude, Gemini…, paste its
   JSON answer back; no API, nothing leaves the browser) · **Live** (S8, only when the Worker is on).
3. Results: interests with units labeled category, grounded/inferred, and phase guess; the visitor
   confirms or rejects each. If the visitor also pastes their records into a local box, the page
   checks in the browser whether each "grounded" quote really appears in them.
4. The visitor's Accuracy, Depth, Richness, and Phase, plus what asking missed, next to Jimmy's
   study numbers, with the caveat and the dissertation's self-curation limitation.
5. A lesson through one confirmed interest (hash tables, binary search, or how a flood twin
   confirms an event): pre-written for sample people, a copyable lesson prompt in "your own AI"
   mode, generated in live mode.

## 6. Blog (D41)

- Source: Jimmy's Zhihu answers, written locally first. He pastes the draft into a cloud session
  (or uploads it with its images to `inbox/` through GitHub web or mobile) and runs `/post-zhihu
  <zhihu-url>` (`.claude/skills/post-zhihu/`, D52). The session places the post and its images in
  `src/content/blog/<slug>/`, drafts `title_en` and a 2–3 sentence `summary_en`, runs the privacy
  check, and opens a pull request with screenshots; merging publishes.
- Post page: English title and summary at the top, then the Chinese body (`lang="zh-CN"`), the date,
  tags, and a link to the original on Zhihu. Index: English titles and summaries, so readers who
  don't read Chinese can still see what he thinks about. RSS feed. No comment system; discussion
  stays on Zhihu.
- Since D98 (Dec 3, 2026) the blog holds, for now, the full versions of daily notes: the text
  tidied, more context, more pictures; Zhihu answers wait. Notes and posts pass Jimmy's de-AI and
  plain-speech skills and show Chinese and English side by side in two columns (stacked on
  phones); each note has one drawing (a sketch or a flow diagram). Built with the first such
  note and post on Dec 3, 2026 (D99): a pair is one row, tables and drawings span both columns,
  the note and its post link each other, and /blog/ lists the notes and then the posts.
- Since D90 the tab leads to /blog/ (named "Blog & notes", "Writing" since D111), and /blog/ opens with the newest five days of daily notes
  (drawn as on /notes/, each day linking to `/notes/#<date>`, then "All daily notes"); the
  answers follow under "Zhihu answers". /notes/ stays the archive at its address.

## 7. Classic pages

- **Research**: overview with the umbrella line and the three contexts (D27, D45), then theme
  pages adapted from facts.md; no job-specific framing.
  The Experiments page (D74) lists the controlled experiments across the contexts: one table,
  first-author studies first, then co-authored ones, and what the designs support. The home
  page's Research section and the overview link it with the counts (six and three).
  The teacher support page ends its text with a list of its four sketch scenes, one per
  teacher-facing paper and, for PRIS, its in-person pilot beside the Zoom study (D73, D75); each
  links to its scene on the home page (D76), and an old link to a scene on this page still lands
  on its line or, with JavaScript, opens the scene. A study that is still running gets its own page,
  listed after the contexts under "Ongoing" on the overview, the home page and the CV page (D69). The first one is the class study
  (facts.md §5.9): Jimmy's words, design only, no names and no course number.
- **Publications**: from facts.md §6, a TL;DR under first-author papers once approved (D28);
  a timeline marking each paper first-authored (filled) or co-authored (hollow); filters for
  Theme, My role, Type and Year, kept in the address, with the whole list shown without JS;
  DOI · Video · Project · Code · Copy citation where each exists, and BibTeX built from the
  entry; Working papers at the foot, only what facts.md calls one (none today, so the section is
  hidden; D112). Each paper links
  its DOI where facts.md has one, and a hosted copy (`/papers/<id>.pdf`) where the publisher and
  facts.md §15 allow it (D78; none is hosted yet). The timeline above the lists marks 2024 and
  2025, which have no paper, "Full-time dad", with small line drawings of everyday care that
  draw themselves, move for a few seconds and rest within 5 s (D83). ICIDS 2026 and DTRUE 2026
  also link their video on Jimmy's YouTube channel, as "Video (m:ss)" (D85).
- **Builds**: datasheet cards with an optional "Hardest bug & fix" (D29), plus "On GitHub".
  "At a glance" shows the builds on a 2012–2026 timeline in six lanes by area, under three eras
  (Hardware & robots 2012–2016 · Sensing & study platforms 2018–2022 · LLM & evaluation systems
  2026), with an Undated column for years facts.md leaves open, or as the build matrix (Table;
  D112). Each empirical study, on its research page or build page, opens with a "Study at a
  glance" card: the question, the design, what was measured, the findings as small multiples
  with a data table, the caveats, and its links (D112). The
  puppet system's page lists five "Development clips" as plain links with their lengths, and the
  home page's Kinect scene two clips of an early in-person classroom prototype (D85,
  `src/data/clips.ts`): no thumbnail, no player, no script. A build's page may go deeper in its
  Markdown body, under the datasheet: LociVision's sets its public demo beside the AWS variant
  (D102), and the spatial reading's own page (/builds/fengshui-hci/, D104) explains how it is
  built and tested, with tables that may run wider than the text.
- **Teaching**: the intro line, then the UF courses Jimmy assisted in as a table (Term, Course,
  Instructor, Notes; newest first) with one line below it, a Mentoring section, Before UF and
  Teaching interests; facts.md §8 and §9. The page uses no em dash, its title included (D88).
- **CV**: rendered from the same content, plus a downloadable PDF that Jimmy supplies (no phone, no
  home or street address). Statement PDFs later, only if he provides general versions.
- **About**: short/long bio with copy buttons, headshot, talks.
- **Privacy** and **Credits** (every dependency, the works behind the background art (D81), plus
  "How this site was built", D35).

## 8. Design

- Process: S2 builds two (at most three) homepage variants (intro strip + sketch scenes + cloud
  + portals) on
  `/lab/*` routes; Jimmy picks; the choice is written to `docs/DESIGN.md`.
- Recommended direction, "Grounded": calm editorial base. Evidence is visible: sidenotes on wide
  screens, and a grounded/inferred annotation convention (solid vs. dotted underline + label +
  color) shared by the Ask answers and the Life results and explained in the footer legend (D30).
  Builds use "Lab Bench" datasheet cards. Portals can each have their own mood (Hands playful, Ask
  calm, Life warm) within one token system.
- Type: a readable serif for headings (Newsreader or Source Serif 4), a humanist sans for UI and
  body (Inter or IBM Plex Sans), a mono for data (IBM Plex Mono), all self-hosted; system CJK fonts
  for Chinese text.
- Accessibility WCAG 2.2 AA; light/dark; reduced motion; every interactive has a keyboard path and
  a no-JS or no-camera fallback.
- Backgrounds (D80, D84): Plain, Sea life (a painted ocean wall crowded with paper cut-out sea
  creatures that visitors seem to have colored) and Memory pieces (a tall cascade of small mirrors
  and photographs hanging from a ring), one drawn at random for each visit (kept for the tab's
  session) unless the visitor has chosen one, and changeable in the header's Settings
  ("Background: Plain · Sea life · Memory pieces", D111); "Show a finding" stays in the band under
  the header. The art
  lives only in measured free margins (a small motif in the band where there are none), and one
  larger cut-out or framed photograph per paper stands for it: a click opens a card with one of
  12 findings, its paper, and the threads it shares with the others as a small timeline where a
  thread reaches another paper (otherwise a line linking the paper's research page). Painted for
  the site in the browser, in a worker where it can be, and kept for the visit so the next page
  shows it at once (D84); nothing traced, and the photos that inspired it stay out of the
  repository.

## 9. Architecture

```
Claude Code cloud session (claude.ai/code) ── pull request + screenshots; merged by the session
    once the checks pass (D67) ──▶
GitHub: nanjierao/nanjierao.github.io (public) ── Actions: build on merge, by hand, twice weekly
    (+ fetch GitHub activity and the YouTube RSS feed) ──▶
GitHub Pages: https://nanjierao.github.io (static files only)

Visitor's browser ──▶ api.github.com (public activity, cached)
Visitor's browser ──(only if PUBLIC_API_URL is set)──▶ Cloudflare Worker (workers.dev):
    /ask · /fit · /interests · /lesson  ──▶ Anthropic Messages API (key = Worker secret)
```
- No server in the site, no secrets in the repository, and no workflow ever commits to `main`.
  The scheduled rebuild (Mondays and Thursdays) only refreshes "Recent"; if GitHub pauses it after
  60 quiet days, nothing breaks. If YouTube's feed fails during a build, the video card shows the
  last result that worked (D62).
- Build-time data (S1): one CI step fetches GitHub activity and the YouTube feed into the
  git-ignored `src/generated/` with the read-only token; the Astro action builds with that data
  (D57). Pull requests run the checks and the build without deploying. The latest-video card
  shows the channel's thumbnail and the title of the newest video whose title passes the §15
  and family filters (D54), never one of the videos D85 keeps off
  (`scripts/lib/kept-off-videos.ts`).
- Knowledge pack for live /ask: built with the site as `/ask/knowledge.json` (published page text
  + the Q&A library, ≤ 20k tokens); the Worker fetches and caches it.
- Findings of the backgrounds (D80): built with the site as `/ambience/findings.json` from
  `src/data/ambience.ts` (the works with their creature and color, the threads, 12 findings);
  the art and the finding card fetch it from this host after first paint, only when needed.
- MediaPipe WASM files from `node_modules/@mediapipe/tasks-vision/wasm` and the
  `hand_landmarker.task` model, self-hosted in `public/mediapipe/`.

## 10. AI cost and limits (live mode only)

- Without the Worker, the site costs nothing to run.
- With the Worker: the Anthropic credits included with Max 20x ($200/month, API only, expiring each
  billing cycle) in a dedicated Console workspace with a $180 monthly limit, auto-reload off and
  no purchased credits, so usage simply stops when credits run out. Model `claude-haiku-5-5`
  ($0.10 / $0.50 per MTok input/output up to 100k-token prompts; cache hits $0.01/MTok). Rough
  cost: an /ask answer well under $0.01; a full /life run under $0.01.
- Limits: /ask 8 per 10 min and 40 per day per IP; /interests 3 per day; /lesson 6 per day;
  /fit 5 per day; global daily caps; Turnstile on all. When any limit or the credits run out, the
  site falls back to its static modes (D25).

## 11. Privacy and ethics

- Public repository: nothing private in files or history (D39); `npm run check:privacy` in every
  session and in CI. Personal items are Jimmy's call (D51); research-ethics items stay.
- Family content (D96, D97): Jimmy's own, when he sends it, real names, health and photos
  included; the privacy check lists family wording as warnings to review. Photos of other
  people's children stay off (D31). Fetched YouTube titles keep D54's strict family filter.
- Embedded games (D119; Sweet Hop 3.0 since D122): Sweet Hop plays on its build page and on /builds behind a
  click-to-play poster served from this site; its host (GitHub Pages) is asked for nothing until
  the visitor presses play, and /privacy says what the game loads.
- Analytics: none, or a cookieless beacon (Cloudflare Web Analytics works on any site) if Jimmy
  wants numbers later.
- Translation (D95): the language menu in the header's Settings (D111) sends nothing to Google until a visitor picks a
  language; then Google's widget loads, the page's text goes to Google, and Google sets its
  `googtrans` cookie, all of which /privacy says. Without JavaScript the languages are links to
  Google Translate's own site.
- Camera frames never leave the device. Visitor text is never stored or logged anywhere (D09). In
  "your own AI" mode the visitor's records never reach this site at all.
- Consent card and 18+ notice on /life before any text box. Photos: D31.
- `/privacy` explains all of this in plain language, and, once the Worker is on, Anthropic's API
  data terms quoted from Anthropic's current official pages.
- The easter-egg ideas state their ethics up front: IRB and parental permission for children.

## 12. Discoverability

Per-page titles and descriptions, canonical URLs on https://nanjierao.github.io, sitemap,
robots.txt, OG images, JSON-LD `Person` (sameAs Google Scholar, github.com/JimmyRaoUF, the YouTube
channel and the Zhihu profile) and
`ScholarlyArticle`. After launch Jimmy puts https://nanjierao.github.io in Google Scholar's
homepage field, his email signature, CV header, LinkedIn, and his GitHub profile. A custom domain
can be added later; GitHub then redirects the github.io address to it.

## 13. CISE page

Done on Oct 30, 2026 (D63): the old site's pages answer with 301 redirects to
https://nanjierao.github.io, plus a fallback index.html; the other folders in the CISE web folder
keep working. `migration/cise/HOWTO.md` has the check, the setup and the undo. Still open: ask CISE
IT how long the page survives after graduation.

## 14. Phases and timeline (2026)

| When | Session | Outcome |
|---|---|---|
| Oct 27–28 | Setup in the browser | Organization, public repository, kit uploaded, Pages set to GitHub Actions |
| Oct 28–30 | S1 | v0 live: classic pages, intro strip, blog skeleton, GitHub activity |
| Oct 31 – Nov 6 | S2 → S3, and S4 | Design picked; real homepage and easter egg; DTRUE talk page, demo explainer, QR |
| by Nov 12 | S4 final | QR on the DTRUE slides |
| Nov 7–25 | S5, S6, S7 | Ask (static), Hands, Life & You (sample people + your own AI) |
| any time after S7 | S8 (optional) | Live AI through the Worker |
| late Nov | S9 | Audit |
| Jan 2027 | S10 | /zh pages |

Jimmy's time: about 30–60 minutes per session, reading the pull request and its screenshots and
answering TODOs, plus content only he can supply (CV PDF, photos, hand recordings, reflection
approvals). Blog posts take a few minutes each with `/post-zhihu`.

## 15. Budget

$0. Optional later: the Worker on Cloudflare's free plan with the Max 20x API credits (capped at
$180/month); a custom domain at about $10–11/year if he ever wants one.

## 16. Only Jimmy can do

Before S1 (in the browser; steps in SESSION_PROMPTS "Setup in the browser")
1. Create the free GitHub organization `nanjierao`.
2. Create the public repository `nanjierao.github.io` in it and upload the kit's contents.
3. Settings → Pages → Source: GitHub Actions.
4. claude.ai/code: install the Claude GitHub App for this repository and start S1.

While S1 is open
5. Make a public CV PDF (no phone number or home address; no Study 1 results until the
   tutoring-dialogue paper is out) and upload it to `inbox/`.
6. Pick the status line (§2) (the headline is chosen: facts.md §3, D82), and whether to link LinkedIn and
   ORCID (§13). (The DTRUE author list is verified, D72. The public email is set:
   raon@ufl.edu, §1, D70.)

Later
7. S2: pick a design. (The CISE redirect is done: D63, `migration/cise/HOWTO.md`.)
8. S4: put the QR code on the DTRUE slides.
9. S6: record the three hand stories with `/hands/record` and upload them to `inbox/`. S7: mark
   reflections ready; approve the sample people.
10. S8 (optional): create a free Cloudflare account; a Console workspace with a $180 monthly limit
    and auto-reload off; an API key that he pastes only into the Cloudflare dashboard as the
    Worker's secret; a Turnstile widget for nanjierao.github.io.
11. Whenever he writes on Zhihu: paste the draft (or upload it to `inbox/`) and run
    `/post-zhihu <zhihu url>`.

## 17. Open decisions for Jimmy

Bio (facts.md §3); status line (§2); umbrella line (D45); working
papers and the 2019 Chinese paper (D28); reflections (D12, D34); design direction (S2); optional
touches (D36); statement PDFs on /cv; whether and when to switch on live AI (S8); which paper
PDFs to host, and his exception to facts.md §15 for published papers (D78); the backgrounds'
uniform random pick, their findings and threads, and the band's words (D80); the closer art,
its wider columns and Sea life's size (D84).
