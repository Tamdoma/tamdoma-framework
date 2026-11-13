// Shared stub fetcher for early-check tests and spawned-CLI preloads: a JSON
// replies map keys each requested domain to its recorded domain-check
// envelope, or to {"__status__": <http>} / {"__error__": "<message>"} for a
// request-level failure. Every name absent from the map replies with an empty
// domains list so the missing-name rule is exercised, never an invention.

import { readFileSync } from 'node:fs';
import type { FetchLike, FetchLikeResponse } from '../libraries/domain-purchase-core';

const responseFor = (status: number, body: unknown): FetchLikeResponse => ({
  status,
  ok: status >= 200 && status < 300,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  json: async () => body,
  headers: { get: () => null }
});

export interface RepliesStub {
  fetcher: FetchLike;
  calls: Array<{ url: string; method: string }>;
}

export function repliesMapFetcher(map: Record<string, unknown>): RepliesStub {
  const calls: Array<{ url: string; method: string }> = [];
  const fetcher: FetchLike = async (url, init) => {
    calls.push({ url, method: init.method ?? 'GET' });
    if (!url.includes('/registrar/domain-check')) {
      return responseFor(404, { success: false, errors: [{ code: 404, message: 'stub has no route for ' + url }] });
    }
    const names = (JSON.parse(String(init.body)) as { domains: string[] }).domains;
    const bodies: unknown[] = [];
    for (const name of names) {
      const entry = map[name];
      if (entry === undefined) {
        bodies.push({ result: { domains: [] }, success: true });
        continue;
      }
      const spec = entry as { __status__?: number; __error__?: string };
      if (spec.__error__ !== undefined) throw new Error(spec.__error__);
      if (spec.__status__ !== undefined) {
        return responseFor(spec.__status__, { success: false, errors: [{ code: spec.__status__, message: 'stub ' + spec.__status__ }] });
      }
      bodies.push(entry);
    }
    return responseFor(200, {
      result: { domains: bodies.flatMap((body) => ((body as { result?: { domains?: unknown[] } }).result?.domains ?? [])) },
      success: true
    });
  };
  return { fetcher, calls };
}

export function loadRepliesMap(file: string): Record<string, unknown> {
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}
