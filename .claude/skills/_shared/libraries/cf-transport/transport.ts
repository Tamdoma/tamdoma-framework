// Cloudflare transport lookup for the offline seam (design D5). Production
// code calls cloudflareTransport() and uses the returned fetch/lookup/
// resolveNs; there is no env flag and no test branch. When the offline
// preload registered a transport under Symbol.for('tamdoma.cloudflare.transport'),
// it is returned verbatim; otherwise each member delegates to the current
// global fetch and node:dns at call time, so test harnesses that patch
// globalThis.fetch keep working.

import { lookup as dnsLookup, resolveNs as dnsResolveNs } from "node:dns/promises";

export interface CloudflareTransport {
  fetch: typeof fetch;
  lookup: (hostname: string) => Promise<unknown[]>;
  resolveNs: (domain: string) => Promise<string[]>;
}

const TRANSPORT_KEY = Symbol.for("tamdoma.cloudflare.transport");

const realTransport: CloudflareTransport = {
  // Cast: the delegate intentionally omits fetch.preconnect (Bun extension).
  fetch: ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => fetch(input, init)) as typeof fetch,
  lookup: (hostname) => dnsLookup(hostname, { all: true }),
  resolveNs: (domain) => dnsResolveNs(domain),
};

export function cloudflareTransport(): CloudflareTransport {
  const registered = (globalThis as Record<symbol, unknown>)[TRANSPORT_KEY];
  return registered === undefined ? realTransport : (registered as CloudflareTransport);
}
