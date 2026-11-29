// Shared types of the backgrounds (D80): what /ambience/findings.json holds is built by
// src/data/ambience.ts, which states its shape. Types only: no data module reaches the browser.
export type { AmbiencePayload, ArtColor, Creature } from '../../data/ambience.ts';

export type Ambience = 'plain' | 'sea' | 'pieces';
