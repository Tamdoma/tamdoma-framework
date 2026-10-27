# Renderer removal

## Question

Q3. Does "completely remove the pool profiles" also remove the frozen pooled renderer bundles, and what happens to networks already built?

### Carries

- K7, K8, Q-built; rebuttals B 2 and C K7.

## Findings

- The dispatcher selects frozen bundles at `dev-render-satellite/scripts/render-sites.ts:374`. The 1.11.2 bundle carries the pool loader at `renderers/1.11.2/render.js:17573`. (B)
- `profiles.ts:1-8` says pools are append-only per renderer line so a recorded site profile still resolves. Live sites are pinned to 1.10.8 and 1.11.2. (C)
- (A,C) Keep the frozen bundles as pinned history, with no pool for new or migrated work. (B) Retire them from the supported package and roll back from the previous static dist. A rebuild of an old pin needs an explicit migration first.
- Primary, inspected 2026-10-26: 33 frozen renderers (1.0.0 to 1.11.2, 29 MB). Built networks named in INTAKE are `sun-aesthetic-2026-q4` (1.11.2) and `sbb-scarsdale-ny-2026-q4` (1.10.8, a local cut not in this repo). (A)
- Primary, inspected 2026-10-26: the publish cadence flow calls the build script `dev-render-satellite/scripts/run-sites.ts` (`run-satellite-cadence-capture.ts:108`), so a live site rebuilds through its pinned renderer when it publishes new posts. Removing the old renderers stops live sites from publishing until they are redesigned. (A)

## Taken

Operator, 2026-10-26: "1a | 2a"

- 1a: frozen pooled renderers stay, usable only to rebuild already-built sites. The new renderer version has no pool, slots, assignment, profile repair or catalogs. No new or redesigned site can resolve a pooled version.
- 2a: built networks stay on their pinned renderer until the operator names one for redesign. No automatic redesign.

Binding: the new design flow refuses any pooled renderer version for a new or redesigned site, proven by a refusal case. Rollback for a redesigned site uses its last finished dist, not a pooled render. Rejected: B's retirement (1b) because live sites rebuild through their pin when publishing (`run-satellite-cadence-capture.ts:108`).
