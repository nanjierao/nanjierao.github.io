// The painter of Memory pieces (D80, D84): in each margin a tall cascade of small square mirrors
// and photographs hanging in strands from a white ring seen from below, after the idea of a
// chandelier of mirrors and photographs. Its tiles hang square or from a corner and turn about
// their threads, so they show as rhombi of every width; each mirror shows its own slice of a
// streak of light; mirrors are silver near the lamps at the top, photographs (blues, navy, teal,
// pinks, a red, a yellow) come in further down, and low down the mirrors take the floor's gold.
// The cascade is densest at the top, flares toward the floor and ends ragged. It returns a still
// image (a PNG), where the framed photographs that stand for the works hang (pieces-look.ts
// draws them among the tiles, each with a narrow clearing kept just around it), and where two
// glints flare on dark tiles and one tile turns. It is painted in a worker where it can be
// (pieces-worker.ts), else on the page's thread, yielding between steps (art.ts).
// Drawn for the site: nothing is traced or copied from the photo that gave the idea (D81).
import {
  any,
  between,
  BLACK,
  blobOf,
  canvas,
  clamp,
  glow,
  mix,
  random,
  reseed,
  rgb,
  star,
  toRGB,
  WHITE,
  type Ctx,
  type Job,
  type Painted,
  type Part,
  type Pause,
  type RGB,
} from './kit.ts';

interface Spec {
  width: number;
  height: number;
  /** The ring: its centre, its radii across and in depth (seen from below), its width. The
   *  near half is the upper arc, as a ring overhead is seen. */
  cx: number;
  ringY: number;
  R: number;
  ry: number;
  band: number;
  /** The lowest a strand reaches, and the tiles' typical size at the top. */
  bottom: number;
  tile: number;
  /** How far the strands spread outward toward the bottom, as a share of their radius. */
  flare: number;
  /** Clear space around each framed photograph: x, y, radius. */
  pockets: Array<[number, number, number]>;
  lights: number;
  stars: number;
}

interface Strand {
  x: number;
  y: number;
  start: number;
  end: number;
  /** 0 at the back of the cascade, 1 at the front. */
  depth: number;
}

/**
 * The strands, back to front: two rings of them under the ring. One in three is a crown strand
 * that ends about halfway, which makes the top densest; the rest end over the last quarter, the
 * back and middle ones longest, so the cascade thins into a ragged bottom.
 */
function strandsOf(spec: Spec): Strand[] {
  const { cx, ringY, R, ry, band, bottom, tile } = spec;
  const span = bottom - ringY;
  const out: Strand[] = [];
  for (const f of [1, 0.62]) {
    const r = (R - band / 2) * f;
    const n = Math.max(5, Math.round((2 * Math.PI * r) / (tile * 1.05)));
    const turn = random() * 7;
    for (let i = 0; i < n; i++) {
      const a = turn + ((i + (random() - 0.5) * 0.7) * 2 * Math.PI) / n;
      const z = Math.sin(a);
      const side = Math.abs(Math.cos(a)) * f;
      const depth = (f * z + 1) / 2;
      // Seen from below: the near side of the ring is the higher on the page.
      const y = ringY - (ry - band / 2) * f * z;
      const crown = random() < 0.33;
      out.push({
        x: cx + r * Math.cos(a),
        y,
        start:
          depth < 0.5
            ? Math.max(y, ringY + ry * (1.1 * random() - 0.45)) + span * 0.05 * random()
            : y + span * 0.04 * random() * (1 - depth),
        end: crown
          ? ringY + span * between(0.4, 0.62)
          : bottom - span * (0.015 + 0.26 * random() ** 1.5 + 0.06 * side * side),
        depth,
      });
    }
  }
  return out.sort((a, b) => a.depth - b.depth);
}

/** Where a strand is at height y: it spreads outward more and more toward the bottom. */
const along = (spec: Spec, x: number, y: number) =>
  x +
  (x - spec.cx) * spec.flare * Math.max(0, (y - spec.ringY) / (spec.bottom - spec.ringY)) ** 1.6;

const LAYERS = 5;
const PHOTOS = 9;

/**
 * What a tile is, by its height (0 at the ring, 1 at the floor): an index into the fills, the
 * five mirrors first, then the two golds, then the photographs. Under the ring nearly all are
 * bright mirrors; photographs come in further down, navy more and more; in the lowest third the
 * mirrors take the floor's gold.
 */
function paintAt(t: number): number {
  const w = (weights: number[]) => {
    let x = random() * weights.reduce((a, b) => a + b);
    for (let i = 0; i < weights.length; i++) if ((x -= weights[i]!) < 0) return i;
    return 0;
  };
  if (random() < 0.95 - 0.35 * t ** 1.2) {
    if (random() < 0.02 + 0.9 * t ** 3) return random() < 0.55 ? 5 : 6;
    return w([0.34 - 0.2 * t, 0.3 - 0.08 * t, 0.2 + 0.06 * t, 0.1 + 0.12 * t, 0.06 + 0.1 * t]);
  }
  return (
    7 +
    w([
      0.2 - 0.1 * t,
      0.24 + 0.06 * t,
      0.12 + 0.3 * t,
      0.1 - 0.07 * t,
      0.14 - 0.06 * t,
      0.07,
      0.05,
      0.06 - 0.03 * t,
      0.04,
    ])
  );
}

/**
 * A square tile turned in its plane by `theta` and about its thread (horizontal scale `f`). It
 * ends with a line back to its first corner, not closePath(), which grows slower and slower in
 * a long path; a fill closes it all the same.
 */
function quad(p: Path2D, x: number, y: number, size: number, theta: number, f: number): void {
  const h = size / 2;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
    [-h, -h],
  ].forEach(([u, v], n) => {
    const px = x + f * (u! * c - v! * s);
    const py = y + u! * s + v! * c;
    if (n) p.lineTo(px, py);
    else p.moveTo(px, py);
  });
}

type Pal = Record<string, RGB[]>;

/**
 * The ring seen from below, a white band: its far half (the lower arc), or its near half (the
 * upper arc, an arch over the strands) with its rim.
 */
function ring(c: Ctx, spec: Spec, pal: Pal, near: boolean): void {
  const { cx, ringY, R, ry, band } = spec;
  const [face, edge, inner] = pal.ring as [RGB, RGB, RGB];
  const k = ry / R;
  const [a, b] = near ? [Math.PI, 2 * Math.PI] : [0, Math.PI];
  c.lineWidth = 0.7;
  c.strokeStyle = mix(edge, edge, 0);
  if (near) {
    c.beginPath();
    c.ellipse(cx, ringY + band * 0.45, R, ry, 0, a, b);
    c.ellipse(cx, ringY, R, ry, 0, b, a, true);
    c.fillStyle = mix(inner, edge, 0.3);
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.ellipse(cx, ringY, R, ry, 0, a, b);
  c.ellipse(cx, ringY, R - band, ry - band * k, 0, b, a, true);
  c.fillStyle = near ? mix(face, face, 0) : mix(face, inner, 0.7);
  c.fill();
  c.stroke();
  if (near) {
    // The inner rim, lit from the lamps inside.
    c.beginPath();
    c.ellipse(cx, ringY + band * 0.2, R - band * 0.55, ry - band * k * 0.55, 0, a, b);
    c.strokeStyle = mix(inner, inner, 0);
    c.lineWidth = Math.max(0.5, band * 0.25);
    c.stroke();
  }
}

/** Fills that are dark enough for a glint to flare on: the two darkest mirrors; blue, navy,
 *  teal and red photographs. */
const DARK = [3, 4, 8, 9, 10, 13];

/**
 * One cascade: the strands' tiles a depth at a time, then the ring's near half and the light.
 * It returns the front strands and the centres of the dark tiles on them.
 */
async function cascade(
  c: Ctx,
  spec: Spec,
  pal: Pal,
  dark: boolean,
  pause?: Pause,
): Promise<[Strand[], number[][]]> {
  const strands = strandsOf(spec);
  const { cx, ringY, R, bottom, tile, width } = spec;
  const span = bottom - ringY;
  const [fade, inside] = pal.deep as [RGB, RGB];
  const light = pal.light![0]!;
  // The fills: five mirrors, two golds and the photographs, each mirror (and gold) as a pattern
  // of a streak of light, lighter, its own color, a little darker, at an angle of its own, so
  // each tile shows another part of it.
  const tones = [...pal.mirror!, ...pal.gold!, ...pal.photo!];
  const fills = tones.map((tone, i) => {
    if (i >= 7) return mix(tone, tone, 0);
    const period = Math.ceil(tile * (1.6 + (i % 3) * 0.45) * 2);
    const [s, g] = canvas(period, 1, 1);
    const ramp = g.createLinearGradient(0, 0, period, 0);
    const lit = mix(tone, WHITE, i === 4 ? 0.35 : 0.6);
    // A mirror's streak runs from its light into a deep reflection, so that it reads as polished
    // metal and not as paper; the golds keep a softer one.
    const dim = mix(tone, BLACK, i < 5 ? 0.6 : 0.28);
    const base = mix(tone, tone, 0);
    [lit, base, dim, base, lit].forEach((color, n) => ramp.addColorStop(n / 4, color));
    g.fillStyle = ramp;
    g.fillRect(0, 0, period, 1);
    const pattern = c.createPattern(s, 'repeat')!;
    pattern.setTransform(new DOMMatrix().rotate(55 + i * 23.5));
    return pattern;
  });
  // A haze behind the cascade in the light theme; the work lit from within in the dark.
  c.save();
  c.translate(cx, ringY + span * (dark ? 0.32 : 0.5));
  c.scale(1, (span * (dark ? 0.55 : 0.94)) / width);
  glow(c, 0, 0, width * 0.5, dark ? light : pal.haze![0]!, dark ? 0.12 : 0.9);
  c.restore();
  ring(c, spec, pal, false);
  // The shaded inside, behind the tiles, so that gaps read as depth.
  for (let y = ringY; y < ringY + span * 0.86; y += 6) {
    const t = (y - ringY) / span;
    const a =
      (dark ? 0.38 : 0.22) * Math.min(1, t / 0.05) * (1 - clamp((t - 0.5) / 0.36, 0, 1) ** 1.5);
    const half = (R - spec.band / 2) * (1 + spec.flare * t ** 1.6) * 0.95;
    const g = c.createLinearGradient(cx - half, 0, cx + half, 0);
    g.addColorStop(0, mix(inside, inside, 0, 0));
    g.addColorStop(0.22, mix(inside, inside, 0, a));
    g.addColorStop(0.78, mix(inside, inside, 0, a));
    g.addColorStop(1, mix(inside, inside, 0, 0));
    c.fillStyle = g;
    c.fillRect(cx - half, y, half * 2, 6);
  }
  let index = 0;
  const darkTiles: number[][] = [];
  for (let li = 0; li < LAYERS; li++) {
    // The back of the cascade fades: toward the dark in the dark theme, toward the page in the
    // light one, where silver must not turn into a heavy grey.
    const shade = (dark ? 0.62 : 0.6) * (1 - (li + 0.5) / LAYERS);
    const paths: Path2D[] = [];
    const all = new Path2D();
    const threads = new Path2D();
    for (; index < strands.length && strands[index]!.depth * LAYERS < li + 1; index++) {
      const s = strands[index]!;
      if (s.depth > 0.5) {
        threads.moveTo(s.x, s.y);
        for (let k = 1; k <= 4; k++) {
          const y = s.y + ((s.end - s.y) * k) / 4;
          threads.lineTo(along(spec, s.x, y), y);
        }
      }
      for (let y = s.start + tile * (0.2 + random()); y < s.end;) {
        const t = (y - ringY) / span;
        // The same draws for every tile, so a clearing changes nothing around it.
        const size = tile * (0.82 + 0.3 * s.depth) * (1 + 0.9 * t) * between(0.82, 1.18);
        const corner = random() < 0.55;
        const theta = (corner ? Math.PI / 4 : 0) + between(-0.36, 0.36);
        const f = Math.max(0.14, Math.abs(Math.cos(between(0, Math.PI))));
        const fill = paintAt(clamp(t + between(-0.1, 0.1), 0, 1));
        const two = random();
        const drift = random() - 0.5;
        const x = along(spec, s.x, y) + drift * tile * (0.55 + 2.4 * t ** 2.2);
        const mid = y + size * (corner ? 0.7 : 0.5);
        if (spec.pockets.every(([px, py, pr]) => (px - x) ** 2 + (py - mid) ** 2 > pr * pr)) {
          const p = (paths[fill] ??= new Path2D());
          quad(p, x, mid, size, theta, f);
          quad(all, x, mid, size, theta, f);
          if (s.depth > 0.8 && DARK.includes(fill) && t > 0.3 && t < 0.85) darkTiles.push([x, mid]);
          // A photograph with a second color in its lower part, like a small picture.
          if (fill >= 7 && two < 0.3 && size > 3.4) {
            const q = (paths[7 + ((fill - 6) % PHOTOS)] ??= new Path2D());
            quad(q, x, mid + size * 0.22 * Math.cos(theta), size * 0.55, theta, f);
          }
        }
        y += size * between(1.05, 1.4) * (1 + 0.7 * t ** 3);
      }
      await pause?.();
    }
    c.lineWidth = 0.5;
    c.strokeStyle = mix(toRGB(pal.mirror![3]!, fade, shade), fade, 0, 0.35);
    c.stroke(threads);
    for (const [i, p] of paths.entries()) {
      if (!p) continue;
      c.fillStyle = fills[i]!;
      c.fill(p);
      await pause?.();
    }
    c.fillStyle = mix(fade, fade, 0, shade);
    c.fill(all);
    await pause?.();
  }
  ring(c, spec, pal, true);
  // Light: the lamps near the top, two large blooms, glints painted in on front strands.
  c.globalCompositeOperation = dark ? 'lighter' : 'screen';
  const front = strands.filter((s) => s.depth > 0.5);
  c.save();
  c.translate(cx, ringY + spec.ry * 0.6);
  c.scale(1, 0.75);
  glow(c, 0, 0, R * 1.05, light, dark ? 0.32 : 0.45);
  c.restore();
  for (let i = 0; i < spec.lights; i++)
    glow(
      c,
      cx + R * (random() - 0.5) * 1.1,
      ringY + span * (0.02 + 0.4 * random() ** 1.6),
      R * (0.16 + 0.24 * random()),
      light,
      dark ? 0.55 : 0.6,
    );
  c.globalCompositeOperation = 'source-over';
  const spot = (top: number) => {
    const s = any(front);
    const y = ringY + span * (0.03 + top * random() ** 1.6);
    return y < s.end ? ([along(spec, s.x, y), y] as const) : undefined;
  };
  // The blooms stay inside the cascade, so that none of their light falls on the page.
  for (let i = 0; i < 2; i++) {
    const at = spot(0.3);
    if (!at) continue;
    const t = (at[1] - ringY) / span;
    const reach = Math.max(0, (R - spec.band / 2) * (1 + spec.flare * t ** 1.6) - tile * 6.8);
    glow(c, clamp(at[0], cx - reach, cx + reach), at[1], tile * 6.8, light, dark ? 0.5 : 0.6);
  }
  c.globalCompositeOperation = dark ? 'lighter' : 'screen';
  for (let i = 0; i < spec.stars * 4; i++) {
    const at = spot(0.85);
    if (at) glow(c, at[0], at[1], tile * between(0.7, 1.8), light, 0.85);
  }
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < spec.stars; i++) {
    const at = spot(0.75);
    if (at) star(c, at[0], at[1], tile * between(1.7, 3.2), light, between(0.75, 1));
  }
  return [front, darkTiles];
}

/**
 * Three positions for a glint that flares at each in turn: on dark tiles of the front strands,
 * clear of the framed photographs, where its light has something to flare against; else on
 * front strands, mostly high up.
 */
function glints(
  spec: Spec,
  front: Strand[],
  count: number,
  size: number,
  dark: number[][] = [],
): Part['sparks'] {
  const span = spec.bottom - spec.ringY;
  const clear = dark.filter(([x, y]) =>
    spec.pockets.every(([px, py, pr]) => (px - x!) ** 2 + (py - y!) ** 2 > (pr + size) ** 2),
  );
  return Array.from({ length: count }, () => ({
    size,
    at: [0, 1, 2].flatMap(() => {
      if (clear.length) {
        const [x, y] = any(clear);
        return [clamp(x!, size / 2, spec.width - size / 2), y!];
      }
      const s = any(front);
      const y = Math.min(s.end - 2, spec.ringY + span * (0.03 + 0.72 * random() ** 1.4));
      return [clamp(along(spec, s.x, y), size / 2, spec.width - size / 2), y];
    }),
  }));
}

/**
 * Paints a job: a cascade in each margin, with a narrow clearing just around each of the works'
 * framed photographs, or a small one in the band. `pause` lets the page's own thread breathe (a
 * worker passes none).
 */
export async function paint(job: Job, pause?: Pause): Promise<Painted> {
  const pal: Pal = Object.fromEntries(
    Object.entries(job.tones).map(([name, list]) => [name, list.map(rgb)]),
  );
  const { unit, dark } = job;
  const out: Painted = { columns: [] };
  for (const [index, column] of job.columns.entries()) {
    reseed(7 + index * 13);
    const W = column.width;
    const H = column.height;
    const R = W * 0.4;
    const ry = Math.max(3, R * 0.28);
    const band = Math.max(2.5, R * 0.085);
    const ringY = ry + 2;
    const tile = clamp(W / 40, 3, 6);
    const bottom = H - 0.5 * unit;
    const span = bottom - ringY;
    const flare = 0.3;
    // The framed photographs, in time order from the top, at even steps, on alternate sides of
    // the middle, hanging among the tiles: the clearing around each lies almost all under its
    // mat, so that no hole shows around it.
    const size = clamp(tile * 4.2, 18, 24);
    const frames = column.works.map(({ work, color }, k) => {
      const t = 0.14 + (0.66 * (k + 0.5)) / column.works.length + between(-0.025, 0.025);
      const reach = R * (1 + flare * t) * between(0.3, 0.6);
      const x = clamp(
        W / 2 + (k % 2 ? reach : -reach) * (index ? -1 : 1),
        size / 2 + 6,
        W - size / 2 - 6,
      );
      return { work, x, y: ringY + span * t, size, tilt: between(-7, 7), color };
    });
    const spec: Spec = {
      width: W,
      height: H,
      cx: W / 2,
      ringY,
      R,
      ry,
      band,
      bottom,
      tile,
      flare,
      pockets: frames.map(({ x, y }) => [x, y, size * 0.6]),
      lights: Math.max(2, Math.round(W / 45)),
      stars: Math.max(3, Math.round(W / 22)),
    };
    const scale = Math.min(job.dpr, 2, Math.sqrt(2.2e6 / (W * H)));
    const [s, c] = canvas(W, H, scale);
    const [front, darkTiles] = await cascade(c, spec, pal, dark, pause);
    const sparks = glints(spec, front, 2, clamp(tile * 3.6, 14, 24), darkTiles);
    const near = front.filter((s) => s.depth > 0.7);
    const s2 = any(near.length ? near : front);
    const ty = ringY + span * between(0.3, 0.55);
    const m = pal.mirror!;
    out.columns.push({
      wall: await blobOf(s, 'image/png'),
      sprites: [],
      frames,
      sparks,
      turn: {
        x: along(spec, s2.x, ty),
        y: ty,
        size: tile * 1.7,
        faces: [mix(m[0]!, m[0]!, 0), mix(m[3]!, m[3]!, 0), mix(pal.photo![1]!, pal.photo![1]!, 0)],
      },
    });
  }
  if (job.motif) {
    // The band's chandelier: a ring and three rows of short strands under it, longest in the
    // middle, and two glints.
    reseed(3);
    const { width: W, height: H } = job.motif;
    const [s, c] = canvas(W, H, Math.min(job.dpr, 3));
    const cx = W / 2;
    const rx = W / 2 - 3;
    const spec: Spec = {
      width: W,
      height: H,
      cx,
      ringY: 3.8,
      R: rx,
      ry: 2.4,
      band: 1.4,
      bottom: H - 1,
      tile: 1.9,
      flare: 0.06,
      pockets: [],
      lights: 1,
      stars: 1,
    };
    ring(c, spec, pal, false);
    const paths: Path2D[] = [];
    const front: Strand[] = [];
    for (const v of [-0.7, 0.1, 0.75]) {
      const half = rx * Math.sqrt(1 - v * v);
      const n = Math.floor((2 * half) / 2.6);
      for (let i = 0; i < n; i++) {
        const u = (-half + (2 * half * (i + 0.5 + between(-0.3, 0.3))) / n) / rx;
        const y0 = spec.ringY - spec.ry * v;
        const length =
          (spec.bottom - y0) * (0.42 + 0.58 * (1 - u * u) ** 0.9) * between(0.82, 1.04);
        const x = cx + rx * u;
        if (v > 0) front.push({ x, y: y0, start: y0, end: y0 + length, depth: 1 });
        for (let at = between(0.3, 1.6); at < length;) {
          const t = at / (spec.bottom - spec.ringY);
          const size = 1.9 * (1 + 0.35 * t) * between(0.85, 1.15);
          const corner = random() < 0.55;
          quad(
            (paths[paintAt(t)] ??= new Path2D()),
            x,
            y0 + at + size * 0.5,
            size,
            (corner ? Math.PI / 4 : 0) + between(-0.3, 0.3),
            Math.max(0.2, Math.abs(Math.cos(between(0, Math.PI)))),
          );
          at += size * between(1.15, 1.5);
        }
      }
    }
    const tones = [...pal.mirror!, ...pal.gold!, ...pal.photo!];
    paths.forEach((p, i) => {
      c.fillStyle = mix(tones[i]!, tones[i]!, 0);
      c.fill(p);
    });
    ring(c, spec, pal, true);
    out.motif = {
      wall: await blobOf(s, 'image/png'),
      sprites: [],
      frames: [],
      sparks: glints(spec, front, 2, 9),
    };
  }
  return out;
}
