# Brief: site-review-rerecord-by-unit

## What

Change the driver `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` so its kit site has a page file serving two or more routes with real `.page-map.json` `sources`, its seeded defects and handoff no longer assume every route is judged, and it can run a carry round that keeps the previous run's lane; then re-record `.claude/hooks/tests/fixtures/finished-site-review/recordings/` on the review as review-capture-by-unit and review-findings-by-cause leave it: the acceptable and unacceptable sessions, plus one carry round after a change to one looked-at page. Restore the replay assertions those leaves deleted. Consumes the manifest, tiles and carry from review-capture-by-unit and the cause-keyed findings, sanctions read and Step 2 to Step 4 text from review-findings-by-cause.

## Why

The recordings date from 2026-10-16 and hold per-route findings; the two leaves change model-facing instructions and the output contract, so the recordings are stale and replay no longer proves the review (standing design recorded-output rule). This replaces browser-gate-cost's waiting `site-review-rerecord` draft, whose criterion proves the build-input carry review-capture-by-unit deletes, so the recordings are paid for once.

## Done-criteria

1. The new recordings replay through `gate-repairs.ts emit` and `batch-lane.ts repair` on the current head with cause-keyed findings carrying non-empty `routes[]`.
2. In the recorded sessions the reviewer judged only the manifest's looked-at pages, and in the carry round only the changed page; the reviewing seat reads the recorded findings' causes, first-screen judgments and producer reasons on these recordings, and the leaf states what stays unproven.

   Correction, 2026-11-23: operator decision "no, keep it going, make it pass without tests if the tests so far are good enough" and "function over specific legal number, always" (operator, watch w-framework, 2026-11-23). The carry recording is dropped from this leaf: paid_budget is spent for the day, and the acceptable and unacceptable recordings already prove criterion 1 and the looked-at half of criterion 2. The carry round's driver code stays as committed, and the leaf states the carry half of criterion 2 as unproven, with the capture command that would record it.
