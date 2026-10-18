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

const originalFetch: typeof fetch = globalThis.fetch;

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

let installed = false;

/**
 * Patch this process's fetch so non-loopback requests are answered by the
 * stub. Idempotent; returns a restore for callers that need the pristine
 * fetch back inside a longer-lived process (runners may ignore it).
 */
export function ensureDilutorLivenessStub(): () => void {
  if (installed) return () => {};
  installed = true;
  const stubFetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let url: URL;
    try {
      url = new URL(typeof input === 'string' || input instanceof URL ? input.toString() : input.url);
    } catch {
      return originalFetch(input, init);
    }
    if (isLoopback(url)) return originalFetch(input, init);
    const target: string = DILUTOR_LIVENESS_ORIGIN + url.pathname + url.search;
    return originalFetch(input instanceof Request ? new Request(target, input) : target, init);
  };
  globalThis.fetch = stubFetch as typeof fetch;
  return () => {
    globalThis.fetch = originalFetch;
    installed = false;
  };
}
