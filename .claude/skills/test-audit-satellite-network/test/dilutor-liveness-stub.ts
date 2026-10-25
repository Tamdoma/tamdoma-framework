/**
 * Loopback dilutor-liveness stub for fixtures that run the real audit.
 *
 * End-to-end fixtures feed producer-generated manifests to the unmodified
 * per-site audit. The liveness check probes every cited dilutor URL over
 * direct HTTP, so fixture manifests carrying recorded public URLs would
 * make audit outcomes depend on the live internet. Production must keep
 * requesting manifest URLs as written, so the transport is controlled
 * inside fixture-owned code instead: ensureDilutorLivenessStub patches
 * this process's global fetch so non-loopback requests are reissued
 * against this helper's loopback server (same path and query), while
 * loopback requests pass through untouched. The audit still asks for the
 * manifest URL and evidence rows still name it; the fixture process
 * answers it locally. The whole-network runner's NETWORK_TRAP keeps
 * blocking every genuinely external call — the rebased request it sees
 * is already loopback.
 *
 * Each process owns one server on an assigned loopback port. Process exit
 * closes the server without affecting parallel fixture runners.
 */

const server: Bun.Server<undefined> = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  idleTimeout: 60,
  fetch: () => new Response('dilutor liveness stub', { status: 200 })
});
server.unref();
process.once('exit', () => server.stop(true));

export const DILUTOR_LIVENESS_ORIGIN: string = server.url.origin;

const isLoopback = (url: URL): boolean => url.hostname === '127.0.0.1' || url.hostname === 'localhost';

// The runner's network trap swaps globalThis.fetch at each insideRun boundary
// and restores it after; a one-shot install would be peeled off by the first
// restore while installed stayed true, leaving later phases probing the raw
// trap (chain-negative g20: dead dilutor probes). Track the installed layer
// instead: re-wrap whatever fetch is current whenever ours is not on top.
let active: typeof fetch | null = null;

/**
 * Patch this process's fetch so non-loopback requests are answered by the
 * stub. Idempotent while the stub is on top; re-wraps when a later layer
 * (trap, another patch) displaced it. Returns a restore that unpatches only
 * while the stub is still the outermost layer.
 */
export function ensureDilutorLivenessStub(): () => void {
  if (active !== null && globalThis.fetch === active) return () => {};
  const outer = globalThis.fetch;
  const stubFetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let url: URL;
    try {
      url = new URL(typeof input === 'string' || input instanceof URL ? input.toString() : input.url);
    } catch {
      return outer(input, init);
    }
    if (isLoopback(url)) return outer(input, init);
    const target: string = DILUTOR_LIVENESS_ORIGIN + url.pathname + url.search;
    return outer(input instanceof Request ? new Request(target, input) : target, init);
  };
  active = stubFetch as typeof fetch;
  globalThis.fetch = active;
  return () => {
    if (globalThis.fetch === stubFetch) {
      globalThis.fetch = outer;
      if (active === stubFetch) active = null;
    }
  };
}
