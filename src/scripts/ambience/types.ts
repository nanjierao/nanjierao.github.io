// Shared types of the backgrounds (D80): what /ambience/findings.json holds is built by
// src/data/ambience.ts, which states its shape.
export type { AmbiencePayload } from '../../data/ambience.ts';

export type Ambience = 'plain' | 'sea' | 'pieces';
