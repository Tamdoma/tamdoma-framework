# Brief: design-prep-rerun-state

## What

`design-satellite-homepage/scripts/design-prep.ts` reads back what earlier runs left before it writes:

- Display-copy handoffs get an id that counts past every finished log, through one emitter both emit branches call. An outstanding handoff keeps its id.
- A full prep keeps every site already listed in `00-network/renderer-upgrade.json` until that site's build record reaches the target, and adds this run's redesigned sites.

## Why

Two reports from live networks show prep forgetting earlier work on a rerun. Tamdoma/tamdoma-framework#496: a second design cycle cannot dispatch display copy, because the handoff id is fixed at `-1` and the pretool log-collision guard refuses the path its DONE log holds. Tamdoma/tamdoma-framework#499: a prep rerun after repairs rewrites renderer-upgrade.json with no sites, so network-build would render nav_routes-migrated chrome on the old pinned renderer.

## Done-criteria

1. A site whose display-copy handoff log is done (DONE or PARTIAL) and which again lacks `04-content/home-display.json` gets, from both the binding-repair branch and the missing-copy branch, a handoff whose id and log path no done log holds, and pretool-skill admits its dispatch. A rerun while that handoff's log is not done leaves the handoff file byte-identical. Proof: design-prep.test.ts in `bun run test:homepage-design`.
2. A full prep keeps every renderer-upgrade.json member whose build record pins below RENDERER_VERSION, adds this run's admitted design sites under the same rule, drops a member whose build record is at or above RENDERER_VERSION or that is no longer a configured site, and keeps a listed member that this run did not admit. (A,C) A zero-unit rerun after recorded repairs keeps the redesigned sites, and resolveRendererVersion then returns RENDERER_VERSION for them. A plan-only prep leaves the file byte-identical. An existing file that is not an object with a string `to_version` and a string-array `site_ids` halts prep with a message naming its path. Extra fields are accepted. Proof: design-prep.test.ts in `bun run test:homepage-design`.
3. One two-cycle sequence passes through the real script: cycle 1 completes with display copy, then copy is removed and prep reruns, and the dispatch is admitted. Repairs are recorded, prep reruns, and the upgrade list is intact. A build at the target is recorded, prep reruns, and that site is dropped while a later admission beside a pending member keeps both. On today's code the sequence fails at the completed-log collision and at the lost pending member, and the whole sequence passes after the change. (A,B) Proof: design-prep.test.ts in `bun run test:homepage-design`.
