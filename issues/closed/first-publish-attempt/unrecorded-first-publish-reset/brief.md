# Brief: unrecorded-first-publish-reset

## What

When network-deploy finds a pending first publication that never recorded a version id, it starts that publication over: it clears the pending record and deploys the site again, whatever version is active on the Worker. It never adopts that active version. The timing comparison and the `DEPLOY_RECONCILE_UNRESOLVED` halt for this case are removed. Every other reconcile outcome stays as it is.

## Why

On MDConsultingNY/see-beyond-beauty (network `sbb-greenwich-ct-2026-11`), Wrangler crashed partway through the first publication of site-8 and site-9. Cloudflare had already created each Worker and activated a version, but the deploy recorded no version id. Every rerun halted with `DEPLOY_RECONCILE_UNRESOLVED` until the operator deleted both Workers by hand (Tamdoma/tamdoma-framework#562).

## Done-criteria

1. A pending first publication with no recorded version id and an active version created after the attempt started is reset on rerun and deployed again, and the site reaches live, using the version the fresh deploy returns when Wrangler prints one.
2. The same holds when the active version was created before the attempt started (today's behavior).
3. The unproven active version is never recorded as the attempt's own: the deploy log uses the fresh deploy's parsed version id, or null when Wrangler prints none.
4. Unchanged outcomes: no active deployment resets; a recorded first-publication id that is active finishes; a recorded first-publication id with a different active version halts; redeploys of live sites reconcile by tag as today.
5. A legacy pending record written before this change, with the same shape, recovers the same way with no migration.
