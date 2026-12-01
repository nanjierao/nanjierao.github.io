// Open-source credits for /credits (CLAUDE.md: every shipped dependency or vendored project).
// Keep in sync with package.json and docs/THIRD_PARTY.md.

export interface Credit {
  name: string;
  /** npm package whose installed version is shown; omit for non-npm items. */
  pkg?: string;
  license: string;
  url: string;
  use: string;
}

/** Code and fonts that reach visitors' browsers, or build the pages they get. */
export const SITE_CREDITS: Credit[] = [
  {
    name: 'Astro',
    pkg: 'astro',
    license: 'MIT',
    url: 'https://astro.build/',
    use: 'Static site framework; builds every page.',
  },
  {
    name: '@astrojs/mdx',
    pkg: '@astrojs/mdx',
    license: 'MIT',
    url: 'https://docs.astro.build/en/guides/integrations-guide/mdx/',
    use: 'Lets the research pages place charts and diagrams inside their text.',
  },
  {
    name: 'd3-cloud',
    pkg: 'd3-cloud',
    license: 'BSD-3-Clause',
    url: 'https://github.com/jasondavies/d3-cloud',
    use: 'Packs the homepage word cloud (about 4 KB gzipped, homepage only).',
  },
  {
    name: '@astrojs/react',
    pkg: '@astrojs/react',
    license: 'MIT',
    url: 'https://github.com/withastro/astro',
    use: 'React islands for the interactive portals (none on these pages yet).',
  },
  {
    name: 'React',
    pkg: 'react',
    license: 'MIT',
    url: 'https://react.dev/',
    use: 'UI library for future interactive islands.',
  },
  {
    name: '@astrojs/sitemap',
    pkg: '@astrojs/sitemap',
    license: 'MIT',
    url: 'https://github.com/withastro/astro',
    use: 'sitemap-index.xml.',
  },
  {
    name: '@astrojs/rss',
    pkg: '@astrojs/rss',
    license: 'MIT',
    url: 'https://github.com/withastro/astro',
    use: 'Blog RSS feed.',
  },
  {
    name: 'Inter (Fontsource)',
    pkg: '@fontsource-variable/inter',
    license: 'OFL-1.1',
    url: 'https://fontsource.org/fonts/inter',
    use: 'Body and interface text.',
  },
  {
    name: 'Source Serif 4 (Fontsource)',
    pkg: '@fontsource-variable/source-serif-4',
    license: 'OFL-1.1',
    url: 'https://fontsource.org/fonts/source-serif-4',
    use: 'Headings.',
  },
  {
    name: 'IBM Plex Mono (Fontsource)',
    pkg: '@fontsource/ibm-plex-mono',
    license: 'OFL-1.1',
    url: 'https://fontsource.org/fonts/ibm-plex-mono',
    use: 'Datasheet labels and code.',
  },
  {
    name: 'fast-xml-parser',
    pkg: 'fast-xml-parser',
    license: 'MIT',
    url: 'https://github.com/NaturalIntelligence/fast-xml-parser',
    use: 'Reads the YouTube feed during the build.',
  },
  {
    name: 'sharp',
    pkg: 'sharp',
    license: 'Apache-2.0',
    url: 'https://sharp.pixelplumbing.com/',
    use: 'Image processing (through Astro) and the image-metadata check.',
  },
];

/** Tools that check the code; they never reach visitors. */
export const TOOL_CREDITS: Credit[] = [
  {
    name: 'TypeScript',
    pkg: 'typescript',
    license: 'Apache-2.0',
    url: 'https://www.typescriptlang.org/',
    use: 'Type checking (strict).',
  },
  {
    name: '@astrojs/check',
    pkg: '@astrojs/check',
    license: 'MIT',
    url: 'https://github.com/withastro/astro',
    use: 'Type checks .astro files.',
  },
  {
    name: 'ESLint',
    pkg: 'eslint',
    license: 'MIT',
    url: 'https://eslint.org/',
    use: 'Linting, with typescript-eslint and eslint-plugin-astro.',
  },
  {
    name: 'eslint-plugin-jsx-a11y-x',
    pkg: 'eslint-plugin-jsx-a11y-x',
    license: 'MIT',
    url: 'https://github.com/es-tooling/eslint-plugin-jsx-a11y-x',
    use: 'Accessibility lint rules for templates.',
  },
  {
    name: 'Prettier',
    pkg: 'prettier',
    license: 'MIT',
    url: 'https://prettier.io/',
    use: 'Formatting.',
  },
  {
    name: 'Vitest',
    pkg: 'vitest',
    license: 'MIT',
    url: 'https://vitest.dev/',
    use: 'Unit tests and content checks.',
  },
  {
    name: 'Playwright',
    pkg: '@playwright/test',
    license: 'Apache-2.0',
    url: 'https://playwright.dev/',
    use: 'End-to-end tests in a real browser.',
  },
  {
    name: 'axe-core for Playwright',
    pkg: '@axe-core/playwright',
    license: 'MPL-2.0',
    url: 'https://github.com/dequelabs/axe-core-npm',
    use: 'Automated accessibility checks.',
  },
  {
    name: 'yaml',
    pkg: 'yaml',
    license: 'ISC',
    url: 'https://eemeli.org/yaml/',
    use: 'Reads content files in tests.',
  },
];

/** Loaded by the self-contained CS-UDT demo files in public/demos/csudt/. */
export const DEMO_CREDITS: Credit[] = [
  {
    name: 'MapLibre GL JS 3.6.2',
    license: 'BSD-3-Clause',
    url: 'https://maplibre.org/',
    use: 'Map in the planner dashboard (loaded from unpkg.com).',
  },
  {
    name: 'OpenStreetMap tiles',
    license: 'ODbL (data), © OpenStreetMap contributors',
    url: 'https://www.openstreetmap.org/copyright',
    use: 'Base map in the planner dashboard.',
  },
  {
    name: 'QRCode.js 1.0.0',
    license: 'MIT',
    url: 'https://github.com/davidshimjs/qrcodejs',
    use: 'Offline QR relay in the citizen client (loaded from cdnjs).',
  },
];

/**
 * Inside the LociVision demo (D92): files served unchanged from /demos/locivision/, which a
 * visitor's browser loads only when they open the demo. Versions as built (Nov 29, 2026); the
 * Python packages are the Pyodide 314.0.7 release's wheels, or PyPI's, byte for byte.
 */
export const LOCIVISION_CREDITS: Credit[] = [
  {
    name: 'Pyodide 314.0.7',
    license: 'MPL-2.0',
    url: 'https://pyodide.org/',
    use: 'Runs the demo’s Python backend in your browser, in a Web Worker; unmodified release files.',
  },
  {
    name: 'Python 3.14 standard library',
    license: 'PSF-2.0',
    url: 'https://www.python.org/',
    use: 'Bundled with Pyodide.',
  },
  {
    name: 'FastAPI 0.136.1 and Starlette 1.0.0',
    license: 'MIT; BSD-3-Clause',
    url: 'https://fastapi.tiangolo.com/',
    use: 'The backend’s web framework, answering the app’s requests inside the browser.',
  },
  {
    name: 'Pydantic 2.12.5 and pydantic-core 2.41.5',
    license: 'MIT',
    url: 'https://docs.pydantic.dev/',
    use: 'Data validation in the backend.',
  },
  {
    name: 'SQLAlchemy 2.0.48',
    license: 'MIT',
    url: 'https://www.sqlalchemy.org/',
    use: 'The made-up home’s database, kept in your browser.',
  },
  {
    name: 'NumPy 2.4.6',
    license: 'BSD-3-Clause and others (0BSD, MIT, Zlib, CC0-1.0)',
    url: 'https://numpy.org/',
    use: 'Image arithmetic in the backend.',
  },
  {
    name: 'Pillow 12.2.0',
    license: 'MIT-CMU',
    url: 'https://python-pillow.github.io/',
    use: 'Reads and resizes photos in the backend.',
  },
  {
    name: 'HTTPX 0.28.1, AnyIO 4.13.0 and sniffio 1.3.1',
    license: 'BSD-3-Clause; MIT; MIT or Apache-2.0',
    url: 'https://www.python-httpx.org/',
    use: 'Request handling under the web framework.',
  },
  {
    name: 'Jinja2 3.1.6 and MarkupSafe 3.0.3',
    license: 'BSD-3-Clause',
    url: 'https://palletsprojects.com/',
    use: 'Templates and safe text in the backend.',
  },
  {
    name: 'python-multipart 0.0.34 and python-dotenv 1.2.4',
    license: 'Apache-2.0; BSD-3-Clause',
    url: 'https://pypi.org/project/python-multipart/',
    use: 'Photo uploads and settings in the backend.',
  },
  {
    name: 'RapidFuzz 3.13.0 (its pure-Python part)',
    license: 'MIT',
    url: 'https://github.com/rapidfuzz/RapidFuzz',
    use: 'Fuzzy search over the home’s items.',
  },
  {
    name: 'typing-extensions 4.15.0, typing-inspection 0.4.2, annotated-types 0.7.0 and annotated-doc 0.0.4',
    license: 'PSF-2.0; MIT',
    url: 'https://pypi.org/project/typing-extensions/',
    use: 'Type helpers the backend’s libraries need.',
  },
  {
    name: 'React 19.3.1 and React DOM',
    license: 'MIT',
    url: 'https://react.dev/',
    use: 'The demo’s interface.',
  },
  {
    name: 'Zustand 5.0.16',
    license: 'MIT',
    url: 'https://zustand.docs.pmnd.rs/',
    use: 'The interface’s state.',
  },
  {
    name: 'Lucide 1.67.0',
    license: 'ISC',
    url: 'https://lucide.dev/',
    use: 'Icons in the interface.',
  },
  {
    name: 'Tailwind CSS 4.3.4',
    license: 'MIT',
    url: 'https://tailwindcss.com/',
    use: 'The interface’s styles.',
  },
];
