// Cloudflare transport for the offline seam (design D5). Production code
// calls cloudflareTransport() and uses the returned fetch/queryDns/
// pinnedFetch/resolveNs; there is no env flag and no test branch. When the
// offline preload registered a transport under
// Symbol.for('tamdoma.cloudflare.transport'), it is returned verbatim;
// otherwise each member delegates to the current global fetch and node:dns
// at call time, so test harnesses that patch globalThis.fetch keep working.

import { resolveNs as dnsResolveNs } from "node:dns/promises";

export type DohOutcome =
  | { kind: "addresses"; addresses: string[] }
  | { kind: "nxdomain" }
  | { kind: "no-answer" }
  | { kind: "failure"; error: string };

export type DohResolverOutcome = {
  resolver: string;
  type: number;
  outcome: DohOutcome;
};

export type DohQueryResult = {
  // First non-empty address list per record type, in settle order; a positive
  // for one type never cuts off another type still pending.
  positive: Map<number, string[]>;
  outcomes: DohResolverOutcome[];
};

export type DohQueryInput = {
  hostname: string;
  resolvers: string[];
  types: number[];
  perRequestCapMs: number;
  fetcher: typeof fetch;
  signal?: AbortSignal;
};

export interface CloudflareTransport {
  fetch: typeof fetch;
  queryDns: (input: DohQueryInput) => Promise<DohQueryResult>;
  pinnedFetch: (hostnameUrl: string | URL, address: string, init?: RequestInit) => Promise<Response>;
  resolveNs: (domain: string) => Promise<string[]>;
}

type DohBody = {
  Status?: number;
  Answer?: { type?: number; data?: unknown }[];
};

const dohError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// One DoH JSON GET; every failure shape lands in the outcome so a hung or
// refused resolver can never reject the query (brief criterion 2).
const queryOne = async (input: DohQueryInput, resolver: string, type: number): Promise<DohResolverOutcome> => {
  const url = `${resolver}?name=${encodeURIComponent(input.hostname)}&type=${type}`;
  const signals = [AbortSignal.timeout(input.perRequestCapMs), ...(input.signal === undefined ? [] : [input.signal])];
  try {
    const response = await input.fetcher(url, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.any(signals),
    });
    if (!response.ok) {
      return { resolver, type, outcome: { kind: "failure", error: `DoH query failed with status ${response.status}` } };
    }
    let body: DohBody;
    try {
      body = (await response.json()) as DohBody;
    } catch (error) {
      return { resolver, type, outcome: { kind: "failure", error: `non-JSON DoH body: ${dohError(error)}` } };
    }
    if (body.Status === 3) return { resolver, type, outcome: { kind: "nxdomain" } };
    if (body.Status !== 0) {
      return { resolver, type, outcome: { kind: "failure", error: `DoH query returned Status ${String(body.Status)}` } };
    }
    const addresses = (body.Answer ?? [])
      .filter((answer) => answer.type === type && typeof answer.data === "string")
      .map((answer) => answer.data as string);
    return addresses.length === 0
      ? { resolver, type, outcome: { kind: "no-answer" } }
      : { resolver, type, outcome: { kind: "addresses", addresses } };
  } catch (error) {
    return { resolver, type, outcome: { kind: "failure", error: dohError(error) } };
  }
};

// First positive answer per record type wins without waiting for the other
// resolvers; types race independently until each has a positive or no
// requests left.
export const queryDns = async (input: DohQueryInput): Promise<DohQueryResult> => {
  const types = [...new Set(input.types)];
  const pending = new Map<string, Promise<{ key: string; result: DohResolverOutcome }>>();
  for (const type of types) {
    for (const resolver of input.resolvers) {
      const key = `${resolver} | ${type}`;
      pending.set(key, queryOne(input, resolver, type).then((result) => ({ key, result })));
    }
  }
  const positive = new Map<number, string[]>();
  const outcomes: DohResolverOutcome[] = [];
  while (pending.size > 0 && positive.size < types.length) {
    const { key, result } = await Promise.race(pending.values());
    pending.delete(key);
    outcomes.push(result);
    if (result.outcome.kind === "addresses" && !positive.has(result.type)) {
      positive.set(result.type, result.outcome.addresses);
      for (const resolver of input.resolvers) pending.delete(`${resolver} | ${result.type}`);
    }
  }
  return { positive, outcomes };
};

export const pinnedFetch = async (hostnameUrl: string | URL, address: string, init: RequestInit = {}): Promise<Response> => {
  const url = new URL(String(hostnameUrl));
  const { headers: callerHeaders, tls: callerTls, ...rest } = init as RequestInit & { tls?: Record<string, unknown> };
  const headers = new Headers(callerHeaders);
  headers.set("host", url.hostname);
  const addressUrl = new URL(url.href);
  addressUrl.hostname = address;
  return fetch(addressUrl, {
    ...rest,
    headers,
    tls: { ...callerTls, serverName: url.hostname },
  } as RequestInit);
};

const TRANSPORT_KEY = Symbol.for("tamdoma.cloudflare.transport");

const realTransport: CloudflareTransport = {
  // Cast: the delegate intentionally omits fetch.preconnect (Bun extension).
  fetch: ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => fetch(input, init)) as typeof fetch,
  queryDns: (input) => queryDns(input),
  pinnedFetch: (hostnameUrl, address, init) => pinnedFetch(hostnameUrl, address, init),
  resolveNs: (domain) => dnsResolveNs(domain),
};

export function cloudflareTransport(): CloudflareTransport {
  const registered = (globalThis as Record<symbol, unknown>)[TRANSPORT_KEY];
  return registered === undefined ? realTransport : (registered as CloudflareTransport);
}
