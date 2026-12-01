# Third-party ledger — open source first

Rule (CLAUDE.md): adapt good open-source work instead of rebuilding it, and credit it.
Candidates below were checked on **24 Oct 2026** (license and latest release from the npm registry;
GitHub pages for the two collidingScopes projects); rows added for v4 were checked on **27 Oct
2026**. Re-check before installing, and update this file with the version you actually use. Every
entry that ships goes on `/credits`.

## Recommended

| Use | Project | License | Latest release (checked) | Notes |
|---|---|---|---|---|
| Home word-cloud layout | `d3-cloud` (Jason Davies) | BSD-3-Clause | 1.2.9 · 2026-03 | Proven layout; animate with Motion. Small. |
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
| In-browser search (/ask) | `minisearch` | MIT | 7.2.0 · 2025-09 | Fuzzy + prefix search over the Q&A library; small; no server. |
| Worker tooling (S8, optional) | `wrangler` | MIT OR Apache-2.0 | 4.153.0 · 2026-10 | Only inside `worker/`. |
| Image metadata check (CI, D31) | `sharp` (already pulled in by Astro's image service) or `exifr` | Apache-2.0 / MIT | check at install | Fail the build if any output image has GPS/EXIF location tags. Prefer `sharp` to avoid a new dependency. |

## Installed in S1 (versions checked 27 Oct 2026)

Shipped or used to build pages (also on `/credits`):

| Package | Version | License | Why |
|---|---|---|---|
| `astro` | 7.4.2 | MIT | Static site; Node 24 (Astro 7.4.2 needs Node ≥ 22.23.4). |
| `@astrojs/react`, `react`, `react-dom` | 7.1.1, 19.3.1 | MIT | Islands for the portals; no island ships on S1 pages. |
| `@astrojs/sitemap`, `@astrojs/rss` | 3.7.4, 4.0.19 | MIT | Sitemap and blog RSS. |
| `@fontsource-variable/inter`, `@fontsource-variable/source-serif-4`, `@fontsource/ibm-plex-mono` | 5.3.0, 5.3.1, 5.3.0 | OFL-1.1 | Self-hosted fonts (SITE_PLAN §8 baseline). |
| `fast-xml-parser` | 5.11.2 | MIT | Parses the YouTube RSS feed in the build script. |
| `sharp` | 0.35.5 | Apache-2.0 | Already Astro's image service; declared so the privacy check can read image metadata (EXIF/XMP/IPTC). |
| `d3-cloud` (+ its `d3-dispatch` 1.0.6, BSD-3-Clause) | 1.2.9 | BSD-3-Clause | Homepage word cloud (visual pass, 28 Oct 2026): about 4 KB gzipped, loaded only on `/`. Places the same links the page already has, so the cloud stays keyboard- and screen-reader-friendly. |
| `@astrojs/mdx` | 8.1.1 | MIT | Research pages are MDX so figures can sit inside the text. Official Astro integration. |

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
| `@types/d3-cloud` | 1.2.9 | MIT | Types for the word-cloud script. |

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
  only computes positions, which lets the page place its own links.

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

## In the LociVision demo (D92; checked Dec 1, 2026)

`public/demos/locivision/` is a build made outside this repository and served unchanged; none of
it is an npm dependency of the site, and it loads only when a visitor opens the demo. Also on
`/credits`.

| Component | Version | License | Note |
|---|---|---|---|
| Pyodide | 314.0.7 | MPL-2.0 | Runtime files byte-identical to the npm release `pyodide@314.0.7`. MPL-2.0 is weak copyleft per file: the files are unmodified, and `/credits` links Pyodide's source. Not on CLAUDE.md's default list (MIT, BSD, Apache-2.0, ISC, CC0, OFL); Jimmy accepted it on Dec 1, 2026 (D93). |
| CPython standard library | 3.14.2 | PSF-2.0 | Inside Pyodide (`python_stdlib.zip`). |
| fastapi, starlette | 0.136.1, 1.0.0 | MIT, BSD-3-Clause | Pyodide wheels; hashes match the release's `pyodide-lock.json`. |
| pydantic, pydantic-core | 2.12.5, 2.41.5 | MIT | Pyodide wheels. |
| sqlalchemy | 2.0.48 | MIT | Pyodide wheel. |
| numpy | 2.4.6 | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 | Pyodide wheel. |
| pillow | 12.2.0 | MIT-CMU | Pyodide wheel. |
| httpx, anyio, sniffio | 0.28.1, 4.13.0, 1.3.1 | BSD-3-Clause, MIT, MIT OR Apache-2.0 | Pyodide wheels. |
| jinja2, markupsafe | 3.1.6, 3.0.3 | BSD-3-Clause | Pyodide wheels. |
| typing-extensions, typing-inspection, annotated-types, annotated-doc | 4.15.0, 0.4.2, 0.7.0, 0.0.4 | PSF-2.0, MIT, MIT, MIT | Pyodide wheels. |
| python-multipart, python-dotenv | 0.0.34, 1.2.4 | Apache-2.0, BSD-3-Clause | Wheels byte-identical to PyPI's (`py/`). |
| rapidfuzz (pure-Python part) | 3.13.0 | MIT | 37 files inside `pylib.zip`, identical to PyPI's wheel. |
| react, react-dom, zustand, lucide-react | 19.3.1, 19.3.1, 5.0.16, 1.67.0 | MIT, MIT, MIT, ISC | Bundled into the demo's interface (`assets/`). |
| tailwindcss | 4.3.4 | MIT | The interface's styles. |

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
