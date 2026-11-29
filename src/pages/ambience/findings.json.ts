// The findings of the "Sea life" and "Memory pieces" backgrounds (D80), as one static JSON file
// built with the site: /ambience/findings.json. The art and the finding card fetch it from this
// host after first paint, and only when a visitor needs them. The words come from
// src/data/ambience.ts; the papers' titles from publications.yaml, through the same helper the
// publication lists use; the threads' links and blurbs from the word cloud; the works' research
// pages from the research pages' own titles.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { ambiencePayload } from '../../data/ambience.ts';
import { getPublications, getThemes } from '../../lib/content.ts';

export const GET: APIRoute = async () => {
  const words = (await getCollection('words')).map((entry) => entry.data);
  const pages = (await getThemes()).map((theme) => ({ id: theme.id, title: theme.data.title }));
  const payload = ambiencePayload(await getPublications(), words, pages);
  return new Response(JSON.stringify(payload), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
