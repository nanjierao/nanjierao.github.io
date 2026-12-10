<!--
Jimmy's plan for redesign waves 2 and 3, as he sent it on Dec 9, 2026, committed unchanged below
this note. Notes added when committed:
- The plan's D110 and D111 are recorded as D111 and D112: D110 went to the word cloud's fix,
  merged earlier the same day. The plan's "PR #53" became pull request 54.
- Study 1's "29% name-only (19/65)" is not in content/facts.md: §5.1 says 29% of participants
  said nothing beyond the interest's name, and lists "18% name-only" under retired framing. Wave 3
  uses facts.md's words and numbers (rule 1), not the plan's.
- Wave 2 kept the tab name "Builds" (the plan allows "Projects" or "Builds"), so the tab, /builds/
  and "Featured builds" use one word.
- What each wave did is in docs/DECISIONS.md (D111, D112); this file is the plan, not the record.
-->

# Information Architecture Plan: Homepage Scene-First Refinement + Waves 2 and 3

This specification uses neutral information-architecture language suitable for `docs/` and `docs/DECISIONS.md` (`CLAUDE.md` Rule 6 & Rule 7). Every number and metadata field must come strictly from `content/facts.md` (`CLAUDE.md` Rule 1).

---

## Wave 2 (`PR #53` -> Record as `D110`): Above-the-Fold Interactive Scene Stage + Unified Navigation, Research Map, Project Passports & Page Skeleton

### 0. Homepage Layout Refinement (`D109` Amendment): Promote `"How AI learns about people and places"` Into the First Viewport
- **Why:** The warm-paper hand-drawn interactive scenes (`"How AI learns about people and places"`) are the site's most distinctive visual and conceptual hook. Moving them below `Research` and `Featured builds` hid them ~2.5 screens down.
- **New Homepage Vertical Order (Keeping Total Desktop Height `~3,900-4,050 px` and Zero React Runtime):**
  1. **Compact Top Intro Strip (`~280-330 px` tall at `1280 px` desktop):** Name, identity line, core claim (`facts.md §3`), action row (`CV · Publications · Try it · Email` + external profile links), and the 3 clickable evidence capsules (plus the one-line solid/dotted mark key). Tighten vertical padding slightly so **`"How AI learns about people and places"` begins immediately inside the bottom half of the first `1280 x 800` desktop screen (and peeks visibly near the bottom of the first mobile screen)** without scrolling!
  2. **Interactive Hand-Drawn Scene Stage (Position #2, visible on arrival):** Restore the compact in-place group/scene switcher pills (`Learners · Hands · City · Home · Teachers` across the 11 scenes, plus the `"Open full /scenes/ page"` link) inside this single fixed-height stage so visitors can switch across all 11 scenes right at the top of `/` with almost zero added vertical page height, while preserving `/scenes/` and `/#sk-*` anchors intact.
  3. **Featured Builds (`PairAudit`, `LociVision & Spatial Reading`, `CS-UDT`)**: Immediately connects the conceptual sketch scenes above to real working systems and benchmarks.
  4. **Research Overview Grid (`Personal · Embodied · Civic · Ongoing · Experiments`)**
  5. **Recent (4-column single row on desktop)**

### 1. Brief 01 & Brief 10 - Streamlined Navigation, `Settings` Popover & Long-Page Skeleton
- **Top Navigation (6 primary links + `CV` action + `Settings` button):**
  - Links: `Research` · `Projects` (or `Builds`, keeping URL backwards-compatibility) · `Publications` · `Teaching` · `Writing` · `About`, plus the `CV` button.
  - **Header `Settings` Popover:** Consolidate `Theme` (light/dark), `Language / Translate`, and `Background` (`Plain / Sea life / Memory pieces`) into a single keyboard-accessible `Settings` disclosure (`Enter` / `Esc`) so top-bar control clusters drop from 4 to 2. On `390 px` viewports, collapse nav links into `Menu` while keeping `CV` and `Settings` reachable.
- **Unified Page Skeleton for Long Pages (`/research/*`, `/builds/*`, `/publications/`, `/teaching/`):**
  - Semantic HTML breadcrumb at top (e.g., `Research > Grounding`), H1 + one-sentence summary subtitle, miniature `"Where this fits"` locator linking to the Research Map cell, and `"Updated Dec 2026"` timestamp where dated.
  - Sticky desktop `"On this page"` table of contents (and mobile `"Contents"` drawer button), marking the active section via left vertical bar + bold weight (never color alone).
  - Section-level `Previous` / `Next` and `Back to the research map` links at page bottom.
- **Zero-404 Route Preservation:** Every existing `/builds/*`, `/demos/*`, `/try/`, `/scenes/`, `/research/*`, and `/blog/*` URL must remain live or serve an instant static HTML redirect with canonical `<link>`.

### 2. Brief 03 - Canonical `4 x 4` SVG + HTML `Research Map` & Accessible `Keyword Index`
- **Matrix Axes:**
  - Columns (*Where knowledge of a person or place comes from*): `Asking the person` · `Reading their records` · `Sensing hands and gaze` · `Sensing places`
  - Rows (*What the research asks*): `Which to rely on?` · `How accurate and well grounded?` · `What does it cost in privacy?` · `How do teachers use it?`
- **Triple-Encoded Nodes (Shape + Text Label + Context Color):**
  - `Circle` = Paper, `Square` = Project / System, `Triangle` = Interactive Demo.
  - Context palette: `Personal` (`#2A5D9F`), `Embodied` (`#8B3D74`), `Civic` (`#7A5410`).
  - Place **PairAudit** (`Working Paper, Dec 2026` + `/builds/pair-audit/` + `/demos/pair-audit/`) alongside the `Study 2` records study (`N = 32`) in the `Reading their records x How accurate and well grounded?` (and `Privacy`) cells, alongside `Study 1` (`Asking`), `Hands as Narrators` / `Puppet system` / `Gaze platform` / `AR smart glasses` (`Sensing hands and gaze`), `CS-UDT` / `LociVision` / `Spatial Reading` (`Sensing places`), and `Teacher support` (`How do teachers use it?`).
- **Progressive Enhancement & WCAG 2.2 AA `>= 24 px` Keyword Index Fix:**
  - Render a clean grouped HTML list fallback when JS is off and on `390 px` narrow screens, plus filter toggles (`Personal / Embodied / Civic` · `Paper / Project / Demo` · `Year`).
  - Render the `Keyword index` (`content/wordcloud.yaml`) below the Research Map using standard flex pill links (`min-height >= 28 px`, generous gap) that highlight/jump to the corresponding Research Map cell - **simultaneously resolving the `< 24 px` reduced-motion hit-target overlap in the legacy positioned word cloud!**

### 3. Brief 04 - Single-Home `Project Passport` Architecture
- Standardize every project detail page (`/builds/<slug>/`) with a top **Project Passport** card:
  - `Question` / `My role` / `Years` / `Status` / `Evidence` (`Paper` · `Demo` · `Code` · `Video` · `Notes`, active links filled, unavailable items muted) + `"Hardest bug & fix"` (`D29`, only where present in `content/facts.md` §7) + related daily notes/blog posts.
  - Mark split sub-projects (such as `Feng Shui x HCI: Spatial Reading`) with `Part of LociVision`.
- Add a unit test ensuring every project's canonical title, one-line summary, and numbers trace to a single ID and `content/facts.md` with zero copy-paste drift across pages.

---

## Wave 3 (`PR #54` -> Record as `D111`): `"Study at a Glance"` Cards, Filterable Publications & `2012-2026` Swimlanes

### 1. Brief 06 - Standardized `"Study at a glance"` Cards & Zero-JS Chart Grammar
- Add a uniform `"Study at a glance"` card (`Question`, `Design`, `Measured`, `Found` [build-time HTML/CSS/SVG zero-origin small multiples with direct numeric labels], `Caveat: Each panel has its own scale, starting at zero`, `Links: Paper · Figure data · Related project`, plus collapsible HTML `Figure data` table) at the top of each empirical study section/page:
  1. **Study 1 (`Asking the student`, `35` tutoring transcripts):** `29%` name-only mentions (`19/65`), `59.6%` (`34/57`) tutor assertions inferred beyond student statements.
  2. **Study 2 (`Browsing history vs. social-media posts`, `N = 32`):** Precision `69.8% vs. 56.3%`; Jaccard overlap with self-report `.44 vs. .24`; Grounded units per confirmed interest `1.58 vs. 2.14` (`p = .023`); `44.7%` (`505/1,130`) inferred explanation units.
  3. **Hand Enactment in Story Writing (`ICIDS 2026`, `N = 24`)** and **AR Smart-Glasses Context Anchoring (`IEEE VR 2020`, `N = 25`)** using strictly `content/facts.md` figures.
  4. **Longitudinal 18-Stream Grounding & Telemetry Audit (`PairAudit`, `Working Paper, Dec 2026`, `N = 1` local archive, `285,991` events):** summarizing `facts.md §5.11` (`4.99% [56.8x]` 4-channel post-answer transitions vs. `0%` thumbs-down, `9.15x` `t_reply_done` in-flight wait rise, `-44.6%` Fall search volume with `4.26x` short-prompt inferred rate) and linking directly to the 6 full figures on `/builds/pair-audit/`.

### 2. Brief 07 - Filterable Publications Timeline (`/publications/`)
- Top `2019 -> 2026` visual timeline (filled circle = first author, hollow = co-author, keeping existing approved timeline annotations in `facts.md`).
- Keyboard-accessible, URL-query-synced filters (`Theme`, `My role`, `Type`, `Year`) with non-color active state indicators; full list shown when JS is disabled.
- Per-entry approved one-line takeaways (only non-`DRAFT` lines from `facts.md §6`), action links (`DOI` / `Video` / `Project` / `Code` / `BibTeX` / `Copy citation`), and a separate bottom `Working papers` group for approved `facts.md` working papers.

### 3. Brief 08 - `2012 -> 2026` Six-Swimlane Build Trajectory (`Timeline | Table` View Toggle)
- Build-time HTML/SVG 6-swimlane timeline (`AI and LLMs`, `Sensing and tracking`, `3D, XR and robots`, `Hardware`, `Web and dashboards`, `User study`) spanning `2012 -> 2026` across three eras: **`Hardware & robots` -> `Sensing & study platforms` -> `LLM & evaluation systems`** (including `PairAudit` and the Dec 2026 `Self-healing local AI video pipeline`).
- Keep the existing `Project x Domain` matrix as the `Table` toggle (and no-JS default); render as a `2026 -> 2012` vertical timeline on `390 px` mobile screens. Leave any build with an unconfirmed year in `facts.md` (such as `CTE activity recognition` if still `TODO`) in an explicit undated column rather than guessing.
