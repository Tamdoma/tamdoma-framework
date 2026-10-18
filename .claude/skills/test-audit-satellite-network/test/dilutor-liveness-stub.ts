/**
 * Loopback dilutor-liveness stub for fixtures that run the real audit.
 *
 * End-to-end fixtures feed producer-generated manifests to the unmodified
 * per-site audit. The liveness check probes every cited dilutor URL over
 * direct HTTP, so fixture manifests still carrying recorded public URLs would
 * make audit outcomes depend on the live internet. Activation sets
 * AUDIT_SATELLITE_DILUTOR_LIVENESS_ORIGIN (the audit's env seam) so every
 * probed URL's origin is rebased onto the loopback server this helper
 * serves; the manifest URLs, rendered pages, evidence `url` fields and the
 * network config (configHash-seeded draws included) keep producer values.
 *
 * The port is fixed so a rerunning fixture always lands on the same answers.
 * When another process already owns the port (e.g. a parallel test file or a
 * still-running --prepare-seed seed) this helper still sets the env and
 * returns without serving: any stub on the port answers every path 200, so
 * the second caller inherits the same answers.
 */

export const DILUTOR_LIVENESS_ORIGIN = 'http://127.0.0.1:18177';

export const DILUTOR_LIVENESS_PORT = 18177;

export function ensureDilutorLivenessStub(): void {
  process.env.AUDIT_SATELLITE_DILUTOR_LIVENESS_ORIGIN = DILUTOR_LIVENESS_ORIGIN;
  try {
    // unref: fixtures serve for the process lifetime; the server must not keep
    // a runner whose steps all passed from exiting.
    Bun.serve({
      port: DILUTOR_LIVENESS_PORT,
      idleTimeout: 60,
      fetch: () => new Response('dilutor liveness stub', { status: 200 })
    }).unref();
  } catch (error) {
    const message = (error as Error).message;
    if (message.includes('in use') || message.includes('EADDRINUSE')) return;
    throw error;
  }
}
