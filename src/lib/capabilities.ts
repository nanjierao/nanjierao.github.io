// The capability map at build time (D122): checks the data file (src/data/capabilityMatrix.json),
// so that a name that leads nowhere stops the build, and looks up the addresses its links stand
// for. A build's demo and code addresses are written once, in the build's own front matter (D93),
// and a paper's address is its entry's in publications.yaml.
import { z } from 'astro/zod';
import raw from '../data/capabilityMatrix.json';
import type { CapabilityMap, Evidence, EvidenceLink, Headline } from '../data/capabilities.ts';
import { getBuilds, getPublications } from './content.ts';

const id = z.string().regex(/^[a-z0-9-]+$/);
const words = z.string().min(1);

const link = z.strictObject({
  type: z.enum(['demo', 'code', 'page']),
  label: words,
  /** The build's own address: its demo, its code or its page. */
  ref: z.enum(['live', 'code', 'page']).optional(),
  href: z
    .string()
    .regex(/^(?:\/[a-z0-9/-]*\/|https:\/\/\S+)$/)
    .optional(),
});

export const capabilitySchema = z
  .strictObject({
    schemaVersion: words,
    updatedAt: z.iso.date(),
    /** Jimmy's line on what comes next, word for word, until the day it stops being true. */
    teaser: z.strictObject({ text: words, until: z.iso.date() }),
    stats: z.array(z.strictObject({ id, value: words, label: words, href: words })).length(5),
    pillars: z
      .array(
        z.strictObject({
          id,
          title: words,
          shortTitle: words,
          column: words.max(14),
          summary: words,
          accentColor: z.string().regex(/^#[0-9A-F]{6}$/),
        }),
      )
      .length(5),
    themes: z.array(z.strictObject({ id, title: words, question: words.endsWith('?') })).length(5),
    skillCategories: z.array(words).length(6),
    skills: z
      .array(
        z.strictObject({
          id,
          label: words,
          tools: words,
          category: words,
          pillarIds: z.array(id).min(1),
        }),
      )
      .length(20),
    groups: z.array(z.strictObject({ id, title: words })),
    evidence: z
      .array(
        z.strictObject({
          id,
          group: id,
          title: words,
          year: z.string().regex(/^\d{4}(?:–\d{4})?$/),
          tag: words,
          line: words.max(160),
          key: words.max(60),
          chips: z.array(words.max(40)).min(2).max(3),
          more: z.array(words).min(1),
          pillarIds: z.array(id).min(1),
          themeIds: z.array(id).min(1),
          skills: z.record(id, words.max(100)),
          build: id.optional(),
          links: z.array(link).min(1),
          publicationIds: z.array(id).default([]),
          factsRefs: z.array(z.string().regex(/^\d+(?:\.\d+)?$/)).min(1),
        }),
      )
      .length(17),
  })
  .superRefine((data, context) => {
    const ids = (items: ReadonlyArray<{ id: string }>) => new Set(items.map((item) => item.id));
    const pillars = ids(data.pillars);
    const themes = ids(data.themes);
    const skills = ids(data.skills);
    const groups = ids(data.groups);
    const say = (message: string) => context.addIssue({ code: 'custom', message });
    for (const skill of data.skills) {
      if (!data.skillCategories.includes(skill.category)) say(`${skill.id}: ${skill.category}?`);
      for (const pillar of skill.pillarIds) {
        if (!pillars.has(pillar)) say(`${skill.id}: ${pillar}?`);
        // A thread stands for work under that pillar that shows that skill.
        if (!data.evidence.some((e) => skill.id in e.skills && e.pillarIds.includes(pillar)))
          say(`${skill.id}: no work under ${pillar}`);
      }
      // A skill with nothing behind it would be a claim nobody can check.
      if (!data.evidence.some((piece) => skill.id in piece.skills)) say(`${skill.id}: no evidence`);
    }
    for (const piece of data.evidence) {
      if (!groups.has(piece.group)) say(`${piece.id}: ${piece.group}?`);
      for (const pillar of piece.pillarIds)
        if (!pillars.has(pillar)) say(`${piece.id}: ${pillar}?`);
      for (const theme of piece.themeIds) if (!themes.has(theme)) say(`${piece.id}: ${theme}?`);
      for (const skill of Object.keys(piece.skills))
        if (!skills.has(skill)) say(`${piece.id}: ${skill}?`);
      for (const item of piece.links) {
        if (Boolean(item.ref) === Boolean(item.href)) say(`${piece.id}: ${item.label}, which one?`);
        if (item.ref && !piece.build) say(`${piece.id}: ${item.label} of which build?`);
      }
    }
  });

export const CAPABILITY_DATA = capabilitySchema.parse(raw);

export interface Capabilities extends CapabilityMap {
  stats: readonly Headline[];
  /** Left out once its time has passed (content rule 9). */
  teaser: string | null;
}

export async function getCapabilities(today = new Date()): Promise<Capabilities> {
  const data = CAPABILITY_DATA;
  const builds = new Map((await getBuilds()).map((build) => [build.id, build]));
  const papers = new Map((await getPublications()).map((paper) => [paper.id, paper]));

  const evidence = data.evidence.map((piece): Evidence => {
    const links = piece.links.map((item): EvidenceLink => {
      const build = item.ref ? builds.get(piece.build!) : undefined;
      const href =
        item.href ??
        (item.ref === 'page'
          ? build && `/builds/${build.id}/`
          : item.ref === 'live'
            ? build?.data.live?.href
            : build?.data.code?.href);
      if (!href) throw new Error(`Capability map: no address for ${piece.id}, ${item.label}`);
      return { type: item.type, label: item.label, href, external: /^https:/.test(href) };
    });
    for (const paperId of piece.publicationIds) {
      const paper = papers.get(paperId);
      if (!paper) throw new Error(`Capability map: no publication ${paperId}`);
      // Without a DOI yet, the paper's own entry on /publications/.
      const href = paper.url ?? `/publications/#${paper.id}`;
      links.push({
        type: 'paper',
        // "Paper" only where the link opens one.
        label: `${paper.venueShort} ${paper.year} ${paper.url ? 'paper' : 'citation'}`,
        href,
        external: /^https:/.test(href),
      });
    }
    const { id, group, title, year, tag, line, key, chips, more, pillarIds, themeIds } = piece;
    const order = ['demo', 'code', 'paper', 'page'];
    links.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    return {
      id,
      group,
      title,
      year,
      tag,
      line,
      key,
      chips,
      more,
      pillarIds,
      themeIds,
      skills: piece.skills,
      links,
    };
  });

  return {
    stats: data.stats,
    teaser: today.toISOString().slice(0, 10) <= data.teaser.until ? data.teaser.text : null,
    pillars: data.pillars,
    themes: data.themes,
    skillCategories: data.skillCategories,
    skills: data.skills,
    groups: data.groups,
    evidence,
  };
}
