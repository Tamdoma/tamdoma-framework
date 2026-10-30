# rerun-state, slot A

## Q1
- Pick: one `emitDisplayCopyHandoff(siteId)` used by both emit branches. Id = `display-copy-<network>-<site>-<n>`, n counted past every DONE log at `<logDirRel>/<id>.md` with the existing logIsDone (same rule planGeneration uses). An existing handoff file is kept when its own outputs.log_path is not DONE, and replaced when it is. Reason: reuses the proven rule in the same file, no new state. Cost: none beyond a loop.
- Rejected: id from package cycle/revision (copy removal does not move the revision, C map); delete the handoff when DONE (loses the dispatch record; the next prep still needs a fresh id).
- Evidence: better-than-training, design-prep.ts displayCopyHandoff, planGeneration, logIsDone, both emit branches; pretool-skill log-collision guard reads the same DONE fields (comment above DONE_LOG_RESULTS). 2026-10-29.
- Pitfalls: fixing one branch only repeats the defect at the other, removed by the shared emitter. A test that only runs one prep misses it, removed by a sequence test (prep, DONE log, remove home-display.json, prep).

## Q2
- Pick: prep reads the existing renderer-upgrade.json and lists the union of its site_ids and this run's designed sites, keeping each only while its build record pins below RENDERER_VERSION. A site built at the target drops out on the next prep by the same versionLt check. Plan-only runs still leave the file untouched. Reason: one rule, self-clearing through the build record that network-build already writes, no new field or consumer change. Cost: when the floor moves between design and build, a pending site retargets to the new floor; packages render on every version at or above PACKAGE_MIN_RENDERER, so the retarget is safe.
- Rejected: write only when units were admitted (a partial rerun with one unit still drops four); remove the file and resolve from durable state (build record has no package revision, so it needs a new field plus edits in run-sites, photo-gate, check-chrome-set, verify-network and record-homepage-chain); network-build stamping or clearing the file (a second writer).
- Evidence: better-than-training, design-prep.ts upgrade selection, render-sites.ts resolveRendererVersion, build-record.ts BuildRecord (renderer_version only), check-chrome-set.ts and verify-network.ts readers. 2026-10-29.
- Pitfalls: a site whose build record is absent is never-built and resolves RENDERER_VERSION without the file, kept as today. Order: the file is read before it is rewritten in the same run.

## Q3
- Pick: one leaf, both defects in design-prep.ts with one sequence test through prep, record, rerun and resolveRendererVersion. Reason: one owner, one review, cheapest.
- Rejected: two leaves (same file, same test file, double lifecycle cost for two small fixes).

## Question not asked
- None.
