// The findings of the backgrounds (D80), fetched once from this site (/ambience/findings.json,
// built by src/pages/ambience/findings.json.ts) and shared by the art and the card. A failed
// request can be tried again; whoever waits on the findings hears when a request succeeds.
import type { AmbiencePayload } from './types.ts';

let request: Promise<AmbiencePayload> | undefined;
const listeners: Array<(payload: AmbiencePayload) => void> = [];

/** Calls `listener` when a request for the findings succeeds, whoever made it. */
export function onFindings(listener: (payload: AmbiencePayload) => void): void {
  listeners.push(listener);
}

export function loadFindings(): Promise<AmbiencePayload> {
  request ??= fetch('/ambience/findings.json')
    .then((response) =>
      response.ok ? (response.json() as Promise<AmbiencePayload>) : Promise.reject(response),
    )
    .then((payload) => {
      for (const listener of listeners) listener(payload);
      return payload;
    })
    .catch((error: unknown) => {
      request = undefined;
      throw error;
    });
  return request;
}
