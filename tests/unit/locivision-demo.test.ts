// The LociVision demo (D92): a static build served as it is from public/demos/locivision/. It
// was built elsewhere, from private source, and runs the app's backend in the visitor's browser
// (Pyodide in a Web Worker) on a made-up home. Nothing in the folder may say more than that home:
//
// - Every file is pinned by its SHA-256, so the folder changes only on purpose, with a new review
//   (D92). The pinned bytes were scanned on Dec 1, 2026 against the build's list of forbidden
//   strings (made from the private data; never committed here, it stays with the private source).
// - With LOCIVISION_FORBIDDEN_STRINGS set to a local copy of that list (one string per line, "#"
//   for comments), the scan runs again over every file and every zip member outside pyodide/ and
//   py/. It reports the list's line number, never the string. Without it the scan is skipped.
// - pyodide/ and py/ hold unmodified releases (Pyodide 314.0.7, and wheels from PyPI): their
//   pins are the release's own bytes, and each Pyodide wheel's hash also matches the release's
//   pyodide-lock.json. Python's own sources name ordinary people, so they get no string scan.
// - No image, in the folder or inside a zip, carries metadata, and nothing links the private
//   GitHub account.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { imageSignature, readImageMetadata } from '../../scripts/lib/image-metadata.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const DEMO = join(ROOT, 'public', 'demos', 'locivision');
const THIRD_PARTY = ['pyodide/', 'py/'];

/** Every file of the demo, as reviewed on Dec 1, 2026 (built from its source at commit 60a8746). */
const PINNED: ReadonlyArray<readonly [string, string]> = [
  ['THIRD_PARTY.txt', 'bc6254644057ce5e2401a2f6d018d23cf898e58a15d24f58df5d443eab98da62'],
  [
    'assets/DemoBanner-C-7qsVxf.js',
    '30de543757f15499898b4b6fe8f8f78e8dcc9a6a9b8eb206103406739b7596e5',
  ],
  ['assets/index-COE98KLL.css', 'c527595414fdee161f1c73419b758fe2901dc533915e58b7ecf7234c4cde1d96'],
  ['assets/index-p27PM0Jz.js', 'cc1922ee65b494998f7899b9ee470b66a8ccd5180902b045b94a3e668dc2f6ba'],
  [
    'assets/py.worker-BQuvBaTW.js',
    '0fc38c397ebcea705b993e5a1aad2b1438bb4f07fa880ffab4c948d2e73489a0',
  ],
  [
    'assets/transport-DM8S2jxO.js',
    '24149f358009cf2d616df8b3e663605696386686c9a79c54744d2bd824dfc49d',
  ],
  ['favicon.svg', '5fc3b0603fc6fa5ea177218b9febf52c028a612c4888b7055c16749a4ded7312'],
  ['index.html', '624a2bf86d589e8f443aeb124ca386e85147bc36953613b27eaa155c15726683'],
  [
    'py/python_dotenv-1.2.4-py3-none-any.whl',
    '42269a8a5b3fd54ffa6f3d84b18abed50064717576b4ecf03dc4a55d8aa04fdc',
  ],
  [
    'py/python_multipart-0.0.34-py3-none-any.whl',
    'ebacd224bd686eee2f9aa1066a657affe07435a185834e05e5235e2e59173e91',
  ],
  ['pylib.zip', '89e7da9c71fa5bd3e1ad086d3037903867d96f61a4176c5b99c2d880c7d5807a'],
  [
    'pyodide/annotated_doc-0.0.4-py3-none-any.whl',
    'fe0eb2459fae5e2b67eec182a864ee4e3b7fade3bc8542fc5b87b23f224fa7a4',
  ],
  [
    'pyodide/annotated_types-0.7.0-py3-none-any.whl',
    '6541523b4b16c1953d2fc9b82fb86c540eea9f78fca329ab371ed13a8b0faa51',
  ],
  [
    'pyodide/anyio-4.13.0-py3-none-any.whl',
    'ea08c971f29d33d940864407ceb08601836ac8924d3b4f27db6612ed47faeafc',
  ],
  [
    'pyodide/fastapi-0.136.1-py3-none-any.whl',
    '365df896a8691060b511a0a586d957edc1e90dbc96219c208e79824744cf0b59',
  ],
  [
    'pyodide/httpx-0.28.1-py3-none-any.whl',
    '830cb1ec73bb4c46f2e38ebeb3dd50ffb45f62b804dd040519d34fe36f8fdfc7',
  ],
  [
    'pyodide/jinja2-3.1.6-py3-none-any.whl',
    '9330ec9cf2241fb8fc352928ea5e72016bf82de1d3d3b71ffea52a093a3ebab8',
  ],
  [
    'pyodide/markupsafe-3.0.3-cp314-cp314-pyemscripten_2026_0_wasm32.whl',
    'b44c364dc0d19e4210ce68ab77833c2b5d608f78fe6966263add4fc1fa667d97',
  ],
  [
    'pyodide/numpy-2.4.6-cp314-cp314-pyemscripten_2026_0_wasm32.whl',
    'a292c1f5d7d8a2208cd5e94fc467604c131cabcd2fc14fed6eefde121e7fabdf',
  ],
  [
    'pyodide/pillow-12.2.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl',
    'e29838b7a756e4ee0f27a9cfa9a387ee0dfa2e9dd44be2dd595130b9f9d93ac3',
  ],
  [
    'pyodide/pydantic-2.12.5-py3-none-any.whl',
    '04854875001e07a8a74d87b7c80296cba168773d8c9804e232d695f82484d7d7',
  ],
  [
    'pyodide/pydantic_core-2.41.5-cp314-cp314-pyemscripten_2026_0_wasm32.whl',
    '54703fa42a0d4d574283cfb8f08050ba7820c9a42b0a21bc1286407d9a9e54da',
  ],
  ['pyodide/pyodide-lock.json', '5dc2fc119108bc148c7457dc86e7675b5c87e1cafd420b9c34c1eaef7b36c010'],
  ['pyodide/pyodide.asm.mjs', 'f7cdc8ece80678ceb712f8e65ebe6d3a83203a180c399865f49612a051693635'],
  ['pyodide/pyodide.asm.wasm', 'cc36e3cab04fdfc9a63ff13eb52eae2b911bf46c025cc7b281f394bd3de1d5e6'],
  ['pyodide/pyodide.mjs', '6f1d60f7bf529beb300f0f47983c921d3982363640ba20af0e38efdddbc66109'],
  ['pyodide/python_stdlib.zip', 'fa1957e5777068fc4f7437f96d860ae2fbe9c19732ba06c84e004ec16dd7dd7a'],
  [
    'pyodide/sniffio-1.3.1-py3-none-any.whl',
    '1e0f350ca8eac5252c1af9a8d93a7edd70056c1eddf5661f6950688094d1f670',
  ],
  [
    'pyodide/sqlalchemy-2.0.48-cp314-cp314-pyemscripten_2026_0_wasm32.whl',
    'e12ade7bb0e2746d59fddb40ed0a26caf70d2d3bb483e2e022850939322c5105',
  ],
  [
    'pyodide/starlette-1.0.0-py3-none-any.whl',
    'df724767987f398d2c504d1201acdb3aa8c0032f2e50c9815c389863f62d0ce1',
  ],
  [
    'pyodide/typing_extensions-4.15.0-py3-none-any.whl',
    '4fec68770a05408e668a4fa53d6bf4f0f684b9dacf820c7c5d6e97d3ad225e29',
  ],
  [
    'pyodide/typing_inspection-0.4.2-py3-none-any.whl',
    'deb989630985f7a7296b90357a947a804a7612cecbb6439d6e71128e01f61051',
  ],
  ['state.zip', 'f3b7c4bef3bd794253ecdcba481ca458ecfeae954d25ef6ecbe0d6e6cbb6dad3'],
];

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [relative(DEMO, path).replace(/\\/g, '/')];
  });
const bytesOf = (file: string) => readFileSync(join(DEMO, file));
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

/** The members of a zip file (stored or deflated; the demo's zips need no ZIP64). */
function unzip(zip: Uint8Array): Array<{ name: string; bytes: Uint8Array }> {
  const view = Buffer.from(zip.buffer, zip.byteOffset, zip.byteLength);
  let end = view.length - 22;
  while (end >= 0 && view.readUInt32LE(end) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('not a zip file');
  const count = view.readUInt16LE(end + 10);
  let at = view.readUInt32LE(end + 16);
  const out: Array<{ name: string; bytes: Uint8Array }> = [];
  for (let i = 0; i < count; i += 1) {
    if (view.readUInt32LE(at) !== 0x02014b50) throw new Error('bad zip directory');
    const method = view.readUInt16LE(at + 10);
    const size = view.readUInt32LE(at + 20);
    const nameLength = view.readUInt16LE(at + 28);
    const extraLength = view.readUInt16LE(at + 30);
    const commentLength = view.readUInt16LE(at + 32);
    const local = view.readUInt32LE(at + 42);
    const name = view.toString('utf8', at + 46, at + 46 + nameLength);
    const dataAt = local + 30 + view.readUInt16LE(local + 26) + view.readUInt16LE(local + 28);
    const data = view.subarray(dataAt, dataAt + size);
    if (method !== 0 && method !== 8) throw new Error(`${name}: zip method ${method}`);
    out.push({ name, bytes: method === 0 ? data : inflateRawSync(data) });
    at += 46 + nameLength + extraLength + commentLength;
  }
  return out;
}

/** Each file, plus each member of each zip or wheel, with a label for messages. */
const units = (): Array<{ label: string; bytes: Uint8Array }> =>
  files(DEMO).flatMap((file) => {
    const bytes = bytesOf(file);
    const own = [{ label: file, bytes }];
    if (!/\.(?:zip|whl)$/.test(file)) return own;
    return [
      ...own,
      ...unzip(bytes).map((member) => ({ label: `${file}!${member.name}`, bytes: member.bytes })),
    ];
  });
const text = (bytes: Uint8Array) => Buffer.from(bytes).toString('utf8');

describe('the LociVision demo files (D92)', () => {
  it('are exactly the reviewed build: the same 33 files, byte for byte', () => {
    expect(files(DEMO).sort()).toEqual(PINNED.map(([file]) => file).sort());
    for (const [file, hash] of PINNED) expect(sha256(bytesOf(file)), file).toBe(hash);
  });

  it('keep the Pyodide release as it was: each wheel matches the release lock file', () => {
    const lock = JSON.parse(text(bytesOf('pyodide/pyodide-lock.json'))) as {
      packages: Record<string, { file_name: string; sha256: string }>;
    };
    const byFile = new Map(Object.values(lock.packages).map((p) => [p.file_name, p.sha256]));
    const wheels = files(DEMO).filter((file) => /^pyodide\/.*\.whl$/.test(file));
    expect(wheels.length).toBe(16);
    for (const wheel of wheels) {
      expect(byFile.get(wheel.slice('pyodide/'.length)), wheel).toBe(sha256(bytesOf(wheel)));
    }
  });

  it('carry no image metadata, in the folder or inside a zip', () => {
    const images = units().filter(({ bytes }) => imageSignature(bytes) !== null);
    // The favicon, and the made-up home's ten placeholder photos inside state.zip.
    expect(images.filter(({ label }) => label.startsWith('state.zip!')).length).toBe(10);
    for (const { label, bytes } of images) {
      const meta = readImageMetadata(bytes);
      expect(meta.blocks, label).toEqual([]);
      expect(meta.texts, label).toEqual([]);
    }
  });

  it('never link the private GitHub account', () => {
    for (const { label, bytes } of units()) {
      expect(text(bytes), label).not.toMatch(/github\.com\/JimmyRaoUF/i);
    }
  });

  it('serve the app from /demos/locivision/, with no source maps of its own code', () => {
    const html = text(bytesOf('index.html'));
    expect(html).toMatch(/src="\/demos\/locivision\/assets\/index-[\w-]+\.js"/);
    for (const file of files(DEMO)) expect(file).not.toMatch(/\.map$/);
    // Pyodide's release names its own map (pyodide.mjs.map, not shipped); the app's files name none.
    const own = units().filter(
      ({ label }) => /\.m?js$/.test(label) && !THIRD_PARTY.some((dir) => label.startsWith(dir)),
    );
    expect(own.length).toBeGreaterThan(0);
    for (const { label, bytes } of own)
      expect(text(bytes), label).not.toContain('sourceMappingURL');
  });

  const list = process.env.LOCIVISION_FORBIDDEN_STRINGS;
  it.skipIf(!list)(
    'contain none of the forbidden strings outside the unmodified releases (local list)',
    () => {
      expect(existsSync(list!), 'LOCIVISION_FORBIDDEN_STRINGS names no file').toBe(true);
      const strings = readFileSync(list!, 'utf8')
        .split('\n')
        .map((line, index) => ({ line: index + 1, value: line }))
        .filter(({ value }) => value && !value.startsWith('#'));
      expect(strings.length).toBeGreaterThan(0);
      const found: string[] = [];
      for (const { label, bytes } of units()) {
        if (THIRD_PARTY.some((dir) => label.startsWith(dir))) continue;
        const content = text(bytes);
        for (const { line, value } of strings) {
          // The list's line number only: the strings themselves never reach a log.
          if (content.includes(value)) found.push(`${label}: forbidden string on line ${line}`);
        }
      }
      expect(found).toEqual([]);
    },
  );
});
