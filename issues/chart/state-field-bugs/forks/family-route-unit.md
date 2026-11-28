# Family route unit (#649 resume)

## Question

1. Where does each page get its schema facts: one data file every page imports with no facts in the batch lane (1a), or a path form plus the old inline read (1b)?
2. What `unit_id` does a family unit get: `family:<key>` (2a) or the bare family key (2b)?
3. How does a family unit get its form keys: every `form-keys.yaml` row meeting a member route, `routes` stripped as today (3a), or rows keeping `routes` with per-member selection in the route (3b)?
4. Proof: a free `create`/`fit` test plus one paid schema-spine worker re-record (4a), or also a `producer-local` re-record (4b)?

### Carries

- Signposts (forks/signposts.md, Taken and Needs): 3a/4a remove redundancy, add only when needed; deterministic proofs; the door's reading puts this leaf's paid re-record under the standing 3b grant.
- forks/state-field-fixes.md Taken 3a and slots/state-field-fixes-final-shape-r3.md Q3 `· #649` (A's 2026-11-18 picks).
- Operator session instructions (report-owner-sweep/INTAKE.md `## Source: operator door message 2026-11-25 (switch-on)`): "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it."

## Findings

Maps: slots/map-649-A.md, slots/map-649-C.md. Merged: slots/family-route-unit-merged.md. Rebuttal: slots/family-route-unit-rebuttal-C.md.

- Reproduces at head f68f938659 (A,C). C's scratch run gave `output_path collision` for member units on one route file and `unit-over-limit ... size=617281` for one 150-member unit with inline facts.
- Render-gate unit derivation is on main (A,C): `verify/render-coverage.md` "Page-unit derivation" (closed leaf repair-loop-closure/page-unit-from-page-map). Draft criterion 5 drops.
- The family-unit shape already runs in the lane and worker (C): composition-spine `recordings/stage-10` (2026-11-24), unit `service-template`, path `src/pages/[...service].astro`.
- Duplicate ids drop silently (C, scratch run): two `unit_id: services` rows (hub and family) pass `fit` with exit 0. `validatePartition` `byId` overwrites, and `family-membership.ts` `resolveFamilies` does not catch it.
- Research, better-than-training: `inject-schema-facts.ts` prints `{ "<route>": schema_facts }`, and `generate-status-pages.mjs --schema-facts` reads that shape (read 2026-11-25). `forms-provision.md` Step 1 records a template form's routes as every `pages[]` member route under one key.

### Charting proofs

- Baselines, free, 2026-11-25, door A shell t1xr, main f68f938659, bun 1.4.5: `bun test ./.claude/hooks/tests/schema-spine.test.ts` gave 37 pass 0 fail. `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` gave 24 pass 0 fail. Cleanup none. Limits: green at head only, not the leaf's behavior.
- Capture driver, free, 2026-11-25, same identity: `bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` (no `--stage`) fell through to `buildConsumer` and refused `dirty-worktree` before any session. No paid launch ran. Cleanup none. Limits: shows the driver loads and guards a dirty tree. It does not prove a session launch. The last real worker capture is recorded in `recordings/worker/meta.json` (2026-11-25T00:51Z, `capture.ts --stage worker`, sonnet/high). Budget for the leaf's paid launch: capture.ts takes no budget parameter, so the seat sizes the `akrogon run-check` timeout and records it.
- Recorded only (outside scope): `capture.ts` without `--stage` passes the usage guard because `indexOf` returns -1.

## Taken

A's picks under full autopilot, not operator words: `1a 2a 3a 4a`.

- 1a: decided by signposts 3a/4a and the operator's "removing redundant code". Prep writes the injector output to `src/data/shared/schema-facts.json` (offer runs `src/offers/<slug>/data/schema-facts.json`). Every page imports it at build time and emits `{"@context":"https://schema.org","@graph": facts[<route>].graph}`. The batch lane carries no facts: `schema_unit_ids`, the `create` `SCHEMA_FACTS_MISSING` check, the `repair` facts join and refusal, the worker's inline-facts paragraph and finalize's "carries schema_facts back" sentence are deleted. What already catches a missing route: the injector halt, prep's planned-route-without-page halt and the post-build `schema-conformance` gate. Refresh path: rerun prep. Rejected 1b, which keeps two transports for old manifests. Prep rewrites manifests each run, and no old-shape manifest could assemble a family anyway (C). Rejected the families-only file, which means two transports forever. No standing dissent (C accepted 1a).
- 2a: decided by C's scratch run. `family:<key>` cannot equal a route-derived slug, so the silent `byId` overwrite cannot happen. Precedent: `site-review:<cause>`. Rejected 2b, which silently drops the hub page on the #649 site's shape, and `<key>-template`, which still collides with that slug. No dissent.
- 3a: decided by `forms-provision.md` Step 1. A template form has one key over every member route, and a stem split makes a separate family. Rejected 3b, which adds selection logic for a case that cannot arise. No dissent (C accepted).
- 4a: decided by speed and price. One paid worker re-record under the standing grant, with the family's facts rows as fixture data, so the producer recordings stay valid. Rejected 4b, a second paid session proving unchanged producer behavior (C D2). No dissent.

Pitfalls bound into the leaf: the manifest-id assertion, not only exit codes (C P1); Steps 3 and 4.5 examples rewritten (C P2); prep rerun named as the refresh path (C P4); offer facts location checked against "Offer-Scoped Paths" (C P5); `.page-map.json` member `unit_id` join left unchanged (C P7); capture runs from a committed clean tree.

Correction 2026-11-25 (A, autopilot, after C's final-shape check slots/family-route-unit-final-check-C.md), adopted whole:
- F1: `fixtures/schema-spine/scripts/capture.ts` `workerStage` and `schema-spine.test.ts` are owned and rewritten to the file transport (no inline rows, no `schema_unit_ids`, injector output written to the seeded site's `src/data/shared/schema-facts.json`, a family seed added). This is distinct from the batch-lane-fixtures deletions.
- F2: a route whose `facts` has no entry for it emits no JSON-LD, which is the unplanned-route case the conformance gate already treats leniently. The proof seeds facts rows for the family members.
- F3: criterion 1 is a regression pin over the new shape at 150 members, not red-before. Prep prose holds the fixed mechanism and no script runs it. Criterion 5's repair half is the red-before case (`SCHEMA_FACTS_MISSING` refusal at head).
These adopt C's own fixes. The mandatory leaf review checks them in the drafts.
