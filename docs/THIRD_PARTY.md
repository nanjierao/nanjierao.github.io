# Third-party ledger — open source first

Rule (CLAUDE.md): adapt good open-source work instead of rebuilding it, and credit it.
Candidates below were checked on **24 Oct 2026** (license and latest release from the npm registry;
GitHub pages for the two collidingScopes projects); rows added for v4 were checked on **27 Oct
2026**. Re-check before installing, and update this file with the version you actually use. Every
entry that ships goes on `/credits`.

## Recommended

| Use | Project | License | Latest release (checked) | Notes |
|---|---|---|---|---|
| Home word-cloud layout | `d3-cloud` (Jason Davies) | BSD-3-Clause | 1.2.9 · 2026-03 | Proven layout; animate with Motion. Small. Shipped from 28 Oct 2026 until D111 (Dec 2026) replaced the word cloud with a keyword index. |
| Animation | `motion` (motion.dev) | MIT | 14.6.0 · 2026-10 | Springs, layout and scroll animation; respects reduced motion. |
| Left portal starting point | collidingScopes/threejs-handtracking-101 | MIT | GitHub (no release) | three.js + MediaPipe hand tracking in the browser. Fork/vendor with LICENSE kept. |
| Hand tracking | `@mediapipe/tasks-vision` (HandLandmarker) | Apache-2.0 | 1.1.1 · 2026-10 | Self-host the WASM files and `hand_landmarker.task` under `public/mediapipe/`. |
| 3D | `three` | MIT | 0.186.1 · 2026-09 | Load only on /hands. |
| 3D text (optional) | `troika-three-text` | MIT | 0.52.5 · 2026-07 | If puppet captions render in 3D. |
| Right portal particle photos | collidingScopes/particular-drift | MIT | GitHub (no release) | WebGL2 image → flowing particles, client-side. Vendor with LICENSE kept. |
| Chat UI | `@assistant-ui/react` | MIT | 0.15.31 · 2026-10 | Composable React chat primitives with a custom backend adapter. |
| Claude API (server) | `@anthropic-ai/sdk` | Apache-2.0 | 1.3.0 · 2026-10 | Official SDK; used only in the optional Worker (S8). Check docs for citations and caching. |
| Astro integrations | `@astrojs/react`, `@astrojs/sitemap`, `@astrojs/rss` | MIT | 7.1.1 / 3.7.4 / 4.0.19 · 2026 | No adapter: the site is static. |
| Deploy | `withastro/action` + `actions/deploy-pages` (GitHub Actions) | MIT | versions from the Astro GitHub Pages guide | The official Astro → GitHub Pages path. |
| In-browser search (/ask) | `minisearch` | MIT | 7.2.0 · 2025-09 | Fuzzy + prefix search over the Q&A library; small; no server. Shipped Dec 11, 2026 (D113): see below. |
| Worker tooling (S8, optional) | `wrangler` | MIT OR Apache-2.0 | 4.153.0 · 2026-10 | Only inside `worker/`. |
| Image metadata check (CI, D31) | `sharp` (already pulled in by Astro's image service) or `exifr` | Apache-2.0 / MIT | check at install | Fail the build if any output image has GPS/EXIF location tags. Prefer `sharp` to avoid a new dependency. |

## Installed in S1 (versions checked 27 Oct 2026)

Shipped or used to build pages (also on `/credits`):

| Package | Version | License | Why |
|---|---|---|---|
| `astro` | 7.4.2 | MIT | Static site; Node 24 (Astro 7.4.2 needs Node ≥ 22.23.4). |
| `@astrojs/react`, `react`, `react-dom` | 7.1.1, 19.3.1 | MIT | The capability map (/capabilities/, D122) is the first island; later the portals. React loads on that page alone: about 75 KB gzipped with the map's own code. |
| `@astrojs/sitemap`, `@astrojs/rss` | 3.7.4, 4.0.19 | MIT | Sitemap and blog RSS. |
| `@fontsource-variable/inter`, `@fontsource-variable/source-serif-4`, `@fontsource/ibm-plex-mono` | 5.3.0, 5.3.1, 5.3.0 | OFL-1.1 | Self-hosted fonts (SITE_PLAN §8 baseline). |
| `fast-xml-parser` | 5.11.2 | MIT | Parses the YouTube RSS feed in the build script. |
| `sharp` | 0.35.5 | Apache-2.0 | Already Astro's image service; declared so the privacy check can read image metadata (EXIF/XMP/IPTC). |
| `@astrojs/mdx` | 8.1.1 | MIT | Research pages are MDX so figures can sit inside the text. Official Astro integration. |
| `minisearch` (Luca Ongaro) | 7.2.0 (exact) | MIT | /ask's search (D113): prefix and fuzzy matching over the stored questions, keywords and answers, bundled into that page's own script (about 9 KB gzipped with the page's code); no dependencies, nothing from another host. Compared with Fuse.js 7.5.0 (Apache-2.0; fuzzy only, no index) and the platform alone (no fuzzy matching). |

Vendored, unchanged, into `public/demos/csudt/vendor/` (D113, Dec 11, 2026), each with its
license and a NOTES.md; before, the demo loaded them from unpkg.com and cdnjs.cloudflare.com:

| Project | Version | License | Why |
|---|---|---|---|
| MapLibre GL JS (`maplibre-gl`, from the npm tarball) | 3.6.2 | BSD-3-Clause | The CS-UDT planner dashboard's map. Only its tiles still come from tile.openstreetmap.org. |
| qrcode.js (davidshimjs/qrcodejs) | 1.0.0 | MIT | The CS-UDT citizen client's offline QR relay. |

Development and CI only (never reach visitors):

| Package | Version | License | Why |
|---|---|---|---|
| `typescript`, `@astrojs/check` | 6.0.3, 0.9.12 | Apache-2.0, MIT | `npm run check`. TypeScript stays on 6.0: `@astrojs/check` and `typescript-eslint` don't support 7.x yet. |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-astro`, `globals` | 10.13.0, 10.0.1, 8.72.1, 3.2.1, 17.13.0 | MIT | Linting. |
| `eslint-plugin-jsx-a11y-x` | 0.2.0 | MIT | Accessibility lint rules for Astro templates (via `eslint-plugin-astro`); the original `eslint-plugin-jsx-a11y` doesn't support ESLint 10. |
| `prettier`, `prettier-plugin-astro` | 3.9.10, 1.1.2 | MIT | Formatting. |
| `vitest` | 5.0.5 | MIT | Unit and content tests. |
| `@playwright/test` | 1.64.1 | Apache-2.0 | End-to-end tests (uses the session's pre-installed Chromium when present). |
| `@axe-core/playwright` (+ `axe-core`) | 4.14.0 | **MPL-2.0** | Accessibility checks; requested by name in the S1 prompt. MPL-2.0 is OSI-approved file-level copyleft; it is a dev dependency and nothing of it is shipped or modified. |
| `yaml` | 2.9.1 | ISC | Reads content YAML in the content tests and `content/wordcloud.yaml` at build time. |

Compared and not used:

- **Charts and diagrams (visual pass, 28 Oct 2026).** Observable Plot 0.6 (ISC) renders good
  SVG but needs a DOM shim to run at build time and draws at fixed pixel sizes; Chart.js 4
  (MIT) draws on a canvas in the browser (about 70 KB gzipped, and a canvas is opaque to
  screen readers); Mermaid (MIT) is heavy and its diagrams don't take the site's tokens. The
  figures here are a handful of bars, splits and flows, so `src/components/figures/` renders
  them as plain HTML and CSS at build time: no JavaScript, text a screen reader can read,
  light and dark from the same tokens, and layouts that reflow on a phone.
- **Word cloud.** `wordcloud` (wordcloud2.js, MIT) draws on a canvas, so its words aren't links
  a keyboard can reach; `TagCloud` (MIT) spins a 3D sphere that moves on its own. `d3-cloud`
  only computes positions, which lets the page place its own links, and it shipped until D111
  (Dec 2026): a packed cloud gave its smaller words targets under 24 px, so the research
  overview now lists the same words as a keyword index of plain links (no library) beside a
  research map.

- **YouTube facade.** `lite-youtube-embed` 0.3.4 (Apache-2.0) and `@justinribeiro/lite-youtube`
  1.9.0 (MIT) both load the poster from `i.ytimg.com` as soon as the page renders, and the first
  preconnects to google.com and doubleclick.net on hover. That breaks "never hot-link images"
  and "nothing from YouTube before a click", so `src/components/YouTubeFacade.astro` is a small
  custom element (a link that becomes a youtube-nocookie.com iframe on click) with local posters.

- **Photo metadata inside PDFs (D78, 28 Nov 2026).** No tool found strips the metadata of the
  images inside a PDF and leaves the rest of the file as it was (web search, Nov 28, 2026; the
  tools' own pages were not read). ExifTool (Artistic/GPL) and `qpdf` (Apache-2.0) remove
  file-level metadata only, and ExifTool's change to a PDF is an appended update that can be
  taken back. `mat2` (LGPL-3.0) cleans a PDF by drawing its pages again, which changes the
  pages. Ghostscript and MuPDF (AGPL-3.0) are outside the allowed licenses and rewrite the file.
  `pdf-lib` (MIT) loads and saves a PDF but does not look inside an image stream, and saving
  writes every object anew. `scripts/lib/pdf-images.ts` has no dependency: it finds the JPEG
  image streams in the file's bytes and blanks the metadata in place, so the file keeps its
  length and every other byte, and a test can show that the pages and the colors are unchanged.
  It runs only in development and CI; nothing of it reaches a visitor.

- **Sketch scenes (D68, 24 Nov 2026).** Jimmy's design notes looked at Rough.js (MIT;
  hand-drawn rendering on canvas or SVG), Vivus (MIT; SVG line-drawing animation),
  perfect-freehand (MIT), Excalidraw (MIT) and lottie-web (MIT), and used none of them: a
  handful of drawings (eleven, all on the home page, D73, D75, D76, D89, D94) don't need
  a renderer. The scenes are hand-written SVG paths, revealed with
  `stroke-dashoffset` and roughened by an SVG turbulence filter, with one script of about 4 KB
  gzipped (`src/scripts/sketch-scenes.ts`; 4.1 KB since D94). A React island was ruled out for the home page:
  React 19's client runtime is 68 KB gzipped, more than the page's 50 KB JavaScript budget. The
  way of drawing (one idea per scene, regions in story order, lines before color, one caption
  per region) follows the whiteboard-video method in his notes; no code from another project is
  in the scenes.

## In the LociVision demo (D92; retired Dec 4, 2026, D101)

The static LociVision build that `public/demos/locivision/` held (Pyodide 314.0.7 under
MPL-2.0, its Python wheels, and the interface's React, zustand, lucide-react and Tailwind) left
the site with D101; the folder now holds only a redirect page to the public demo on Jimmy's
Cloudflare Worker, which is not part of this repository. The table of what the build contained
is in this file's history (D92).

## Alternatives (pick in a spike if the recommended one disappoints)

| Use | Project | License | Latest release | Notes |
|---|---|---|---|---|
| Fuzzy search | `fuse.js` | Apache-2.0 | 7.5.0 · 2026-08 | Alternative to MiniSearch. |
| Word cloud (canvas) | `wordcloud` (wordcloud2.js) | MIT | 1.2.3 · 2024-11 | Canvas/HTML renderer. |
| Word cloud (3D sphere) | `TagCloud` | MIT | 2.5.0 · 2024-03 | Tiny rotating tag sphere; can feel dated. |
| Floating-word physics | `matter-js` | MIT | 0.20.0 · 2024-06 | Words that bump and react to the cursor. |
| Particles (general) | `@tsparticles/slim` | MIT | 4.4.0 · 2026-08 | Backgrounds, text masks. |
| React 3D | `@react-three/fiber`, `@react-three/drei` | MIT | 9.8.2 / 10.7.9 · 2026-10/09 | If /hands grows into a React scene. |
| Avatar rigging | `kalidokit` | MIT | 1.1.5 · **2022** | Landmarks → rig rotations. Unmaintained; use only if needed. |
| Avatars | `@pixiv/three-vrm` | MIT | 3.5.5 · 2026-07 | Only with a CC0/permissively licensed model. |
| Chat UI (web component) | `deep-chat` | MIT | 2.5.1 · 2026-08 | Framework-agnostic alternative to assistant-ui. |
| AI SDK | `ai` + `@ai-sdk/anthropic` | Apache-2.0 | 7.0.153 / 4.0.88 · 2026-10 | Only if the official SDK lacks something. |
| Scrollytelling | `scrollama` | MIT | 3.2.0 · 2022 | Simple and stable. |
| Vector animation | `@lottiefiles/dotlottie-web` / `lottie-web` | MIT | 0.81.0 / 5.13.0 | Runtime is MIT; each animation file has its own license. |
| Interactive animation | `@rive-app/canvas` | MIT runtime | 2.47.1 · 2026-10 | Runtime MIT; assets licensed separately. |

## Loaded from Google only when a visitor asks (D95; checked Dec 1, 2026)

- **Google Translate's page widget** (`translate.google.com/translate_a/element.js`, and the
  scripts, styles and translation requests it brings from translate.googleapis.com,
  translate-pa.googleapis.com, www.gstatic.com, fonts.gstatic.com and www.google.com): a service,
  not code in this repository, loaded only after a visitor picks a language in the header's
  Translate menu. Google stopped offering it to new sites in 2019 and, as web search reported,
  set its retirement for Oct 1, 2026; it still answered and translated on Dec 1, 2026 (version
  TE_20261123). When it fails, the menu offers Google Translate's ordinary web page instead
  (`translate.google.com/translate?…`), which is also what each language links to without
  JavaScript. Alternatives considered: a paid service such as GTranslate (a third party with its
  own scripts on every page), or Google's Cloud Translation API (needs a key and a server, so the
  Worker; nothing on this site holds a key). Neither is in use.

## Avoid, or ask Jimmy first

- `typed.js` — **GPL-3.0 since v3** (checked 2026-10). Don't ship it; a typewriter effect is a few
  lines with Motion or CSS.
- `gsap` — free under GreenSock's "Standard no-charge license", not an OSI license. Allowed only if
  Jimmy OKs it; Motion covers our needs.
- Community demos without a LICENSE file (common for viral single-file HTML demos): **inspiration
  only**. No license means all rights reserved; don't copy code.
- Any asset (3D model, image, sound, font) without a clear CC0/CC-BY/OFL license.

## Assets

- 3D models: Kenney (CC0), Quaternius (CC0); Poly Pizza only for items marked CC0 or CC-BY (credit).
- Fonts: from `@fontsource` packages (OFL); self-hosted.
- Photos: Jimmy's own. Photos of other people only with their consent.
- Puppet character: original, drawn or modeled for this site.
