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
 * Each process owns one server on an assigned loopback port. Repeated calls
 * inside that process keep the same origin for deterministic fixture runs.
 * Process exit closes the server without affecting parallel fixture runners.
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

export function ensureDilutorLivenessStub(): void {
  process.env.AUDIT_SATELLITE_DILUTOR_LIVENESS_ORIGIN = DILUTOR_LIVENESS_ORIGIN;
}
