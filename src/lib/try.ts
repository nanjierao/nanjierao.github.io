// The "Try it" cards with their demo addresses resolved (D109): a card names a build, whose
// `live.href` is the demo, or an address on this site. The LociVision Worker's address stays
// written once, in its build's front matter (D93).
import { TRY_CARDS, type TryCard } from '../data/try.ts';
import { getBuilds } from './content.ts';

export interface ResolvedTryCard extends TryCard {
  href: string;
  /** The demo runs on another site (the LociVision Worker). */
  external: boolean;
}

export async function getTryCards(): Promise<ResolvedTryCard[]> {
  const builds = new Map((await getBuilds()).map((build) => [build.id, build]));
  return TRY_CARDS.map((card) => {
    const href =
      'build' in card.tryIt ? builds.get(card.tryIt.build)?.data.live?.href : card.tryIt.href;
    if (!href) throw new Error(`Try it: no demo address for ${card.id}`);
    return { ...card, href, external: /^https:/.test(href) };
  });
}
