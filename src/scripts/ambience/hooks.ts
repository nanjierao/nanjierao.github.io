// What the art (art.ts) and the finding card (card.ts) share in the backgrounds (D80). It is kept
// apart from both, so that the art can load the card only when a visitor clicks a carrier.

/** A carrier in the margins: a creature or tile standing for one work. */
export interface Carrier {
  work: number;
  side: 'left' | 'right';
  element: HTMLElement;
}

/**
 * What the art tells the card: its carriers, and how to hold still while the card is open; and
 * what the card asks to hear: that the art has placed or moved its carriers (a new painting).
 */
export const artHooks: {
  carriers?: () => Carrier[];
  hold?: (on: boolean) => void;
  changed?: () => void;
} = {};
