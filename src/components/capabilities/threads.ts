// The threads of the capability map (D122): where each one runs, from a pillar to a skill, in
// pixels inside the map. Threads to the same group of skills gather on their way, so that forty
// lines read as a few strands. Pure geometry, without the page, so the unit tests can check it.

export interface Anchor {
  id: string;
  x: number;
  y: number;
}

export interface SkillAnchor extends Anchor {
  group: string;
  pillarIds: readonly string[];
}

export interface Thread {
  pillar: string;
  skill: string;
  d: string;
}

type Point = readonly [number, number];

const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const write = (...points: Point[]) =>
  points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

/** A uniform cubic B-spline along the points, held at both ends: smooth, and it never overshoots. */
function spline(points: readonly Point[]): string {
  const first = points[0]!;
  const last = points.at(-1)!;
  const knots = [first, first, first, ...points.slice(1, -1), last, last, last];
  const on = (i: number): Point => {
    const [a, b, c] = [knots[i - 1]!, knots[i]!, knots[i + 1]!];
    return [(a[0] + 4 * b[0] + c[0]) / 6, (a[1] + 4 * b[1] + c[1]) / 6];
  };
  let d = `M${write(on(1))}`;
  for (let i = 1; i < knots.length - 2; i++)
    d += `C${write(mix(knots[i]!, knots[i + 1]!, 1 / 3), mix(knots[i]!, knots[i + 1]!, 2 / 3), on(i + 1))}`;
  return d;
}

/** How far a strand is pulled toward its group's middle (0 to 1), and where along the way. */
const PULL = 0.8;
const GATHER_AT = 0.6;
/** Pixels between two pillars' strands where they gather. */
const LANE = 4;

export function layThreads(pillars: readonly Anchor[], skills: readonly SkillAnchor[]): Thread[] {
  const rank = new Map(pillars.map((pillar, index) => [pillar.id, index]));
  const groups = new Map<string, { ys: number[]; pillars: Set<string> }>();
  for (const skill of skills) {
    const group = groups.get(skill.group) ?? { ys: [], pillars: new Set() };
    group.ys.push(skill.y);
    for (const id of skill.pillarIds) group.pillars.add(id);
    groups.set(skill.group, group);
  }
  return skills.flatMap((skill) =>
    skill.pillarIds.flatMap((id) => {
      const from = pillars[rank.get(id) ?? -1];
      if (!from) return [];
      const group = groups.get(skill.group)!;
      const middle = (Math.min(...group.ys) + Math.max(...group.ys)) / 2;
      const strands = [...group.pillars].sort((a, b) => rank.get(a)! - rank.get(b)!);
      const lane = (strands.indexOf(id) - (strands.length - 1) / 2) * LANE;
      const gather = middle + (skill.y - middle) * (1 - PULL) + lane;
      const width = skill.x - from.x;
      const at = (share: number) => from.x + width * share;
      const d = spline([
        [from.x, from.y],
        [at(0.3), from.y],
        [at(GATHER_AT), gather],
        [at(GATHER_AT + 0.14), gather + (skill.y - gather) * 0.25],
        [at(0.9), skill.y],
        [skill.x, skill.y],
      ]);
      return [{ pillar: id, skill: skill.id, d }];
    }),
  );
}
