// The findings of the backgrounds (D80), fetched once from this site (/ambience/findings.json,
// built by src/pages/ambience/findings.json.ts) and shared by the art and the card. A failed
// request can be tried again.
import type { AmbiencePayload } from './types.ts';

let request: Promise<AmbiencePayload> | undefined;

export function loadFindings(): Promise<AmbiencePayload> {
  request ??= fetch('/ambience/findings.json')
    .then((response) =>
      response.ok ? (response.json() as Promise<AmbiencePayload>) : Promise.reject(response),
    )
    .catch((error: unknown) => {
      request = undefined;
      throw error;
    });
  return request;
}
