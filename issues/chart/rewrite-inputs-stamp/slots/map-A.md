# Map A: rewrite-inputs-stamp

Written 2026-11-20 by A (t1xr) before reading any peer map.

## Evidence (all observed 2026-11-20 on main, free and offline)

- E1 B1 is real and wider than rewrite: `bun .claude/skills/write-content/scripts/map-unit-types.ts .claude/hooks/tests/fixtures/client-voice-spine/website/inputs/page-plan.yaml LOCAL` exits 1 with `PAGE_PLAN_UNSTAMPED: ... / has no name`. Every case whose prep handoff points at the shared plan (`capture-website.ts` `prepHandoff`: happy, stop, neutral, no-voc, no-voc-approved, refine, repair, rewrite) halts at Step 4 today.
- E2 B3 is real for both IAs: neither `website/inputs/ia/ia.md` nor `website/inputs/rewrite/ia/ia.md` has `## Page Hierarchy`; both hold a flat `## Page Inventory`, which `arch-create-ia/scripts/ia-tree.ts` `parseIaRows` refuses outright (`IA_TREE_INVALID ... flat ## Page Inventory list, which is refused`). So the stamper cannot run on either.
- E3 B2 is real: the shared plan lists `/services/` and `/new-patients/`; the rewrite IA lists pelvic-floor and post-surgical-rehab instead.
- E4 B4 is real: `rewrite/meta-mapping.md` header is `Route | SEO Title | ... ` with no H1; `carry-wireframe-briefs.ts` throws `H1_MISSING` per route.
- E5 New blocker B5, not in #761: Step 5c `joinRoute` (`_shared/libraries/wireframe/wireframe.ts`) throws `ROUTE_STEM_MISSING` for any route no stem brief lists. The shared wireframes' `briefs/service.yaml` lists only `/services/sports-injury/`, so `/services/pelvic-floor/` and `/services/post-surgical-rehab/` would halt at Step 5c even after B1–B4 are fixed. The shared service stem's client_fact refs name `services/sports-injury.md`, so reusing that stem for the other two routes would point their writers at the wrong service record.
- E6 Scratch prototype (scratchpad `proto/`, discarded): replaced each IA's `## Page Inventory` with a `## Page Hierarchy` tree (happy: Services nesting Sports Injury, others under Home; rewrite: all under Home), wrote `rewrite/page-plan.yaml` with the rewrite routes, stamped both plans with the real `stampPlan(ia, plan, [])` (no phrases needed: no geo entries), added an H1 column to `rewrite/meta-mapping.md` and the two routes to the service stem. Results: map-unit-types exits 0 on both plans; carry-wireframe-briefs exits 0 over the recorded rewrite specs; carry-wireframe-briefs over a copy of the recorded happy specs (`website/happy/artifacts/.../unit-specs`, recorded `c04f08899` 2026-11-17) with the stamped shared plan writes byte-identical files (`diff -r` clean), and the mapped `unit_id`, `unit_type`, `page_title` and `has_child_pages` equal what the recorded happy specs hold (services: Services, true; new-patients: Patient Resources, false).
- E7 Precedent: `.claude/hooks/tests/recording-driver-inputs.test.ts` test "composition capture inputs supply stamped plans for the live and family seeds" (`0134cea9d`) already runs map-unit-types on the composition capture page plans and expects exit 0. The website capture inputs have no such test, which is the gap the lesson names.
- E8 Only prep reads `wireframes_path` in `capture-website.ts` (lines 361 and 403); `prepHandoff` already roots `ia_path` and `meta_mapping_path` at `iaRoot` for rewrite, while `page_plan_path` and `wireframes_path` stay on the shared root.
- E9 `ecommercePrepHandoff` sends no `page_plan_path` at all, so the ecommerce case would also fail Step 4. Its inputs live under `.temp/ecommerce-inputs` and are outside the operator's named scope.

## Forks

### M1 Where the rewrite page plan and wireframes live

- 1a (pick) The rewrite case gets a complete own set under `website/inputs/rewrite/`: `page-plan.yaml` (stamped) and `wireframes/` beside its existing `ia/` and `meta-mapping.md`; `prepHandoff` roots `page_plan_path` and `wireframes_path` at `iaRoot` like the other two. Reason: each case's inputs become one producer-consistent set (a real wireframe producer only emits routes its IA has); happy inputs cannot be disturbed by rewrite edits. Cost: copies of the home, location and contact stems (4 stems, no services/new-patients), plus route briefs for the two new service routes with their own client_fact refs.
- 1b Union in the shared plan. Rejected: `stamp-page-plan.ts` refuses a plan route missing from the IA tree (`STAMP_ROUTE_UNKNOWN`), and happy would map pages its IA lacks.
- 1c Extend the shared wireframes with the two routes. Rejected for the pick, kept as the cheaper alternative: fewer files, happy carry stays identical (observed), but the shared stem's sports-injury refs mislead the two new routes' writers unless per-route briefs are added, and the happy wireframe set then names routes the happy IA does not have.

### M2 Do happy, stop, neutral, no-voc, no-voc-approved, refine and repair need a re-record after the shared ia.md and page plan change?

- 2a (pick) No re-record. The leaf proves the recordings still agree with the new inputs: Step 4 over the stamped shared plan maps every recorded spec's identity fields, and Step 5c over the recorded happy specs changes nothing. Standing design asks that an input whose model effect is unknown be investigated, not silently reused; this is that investigation, recorded in the design. Reason: the change carries no new data (same names, routes, types, keywords, now in tree form), the operator approved paid runs only for the rewrite case (N8), price signpost 4a. Cost: the recorded prep transcripts were made from the flat-list IA text; a later re-record may word specs differently.
- 2b Re-record each affected case under a new grant. Rejected: unapproved paid scope, no consumer waits on it, parks the chart for an approval.

### M3 Tree shape for the shared IA

- 3a (pick) Sports Injury nested under Services, every other page under Home. Reason: reproduces the recorded `has_child_pages: true` on services and byte-identical Step 5c output (E6). Flat would flip services to `has_child_pages: false`, disagreeing with the recording.
- Rewrite IA: everything under Home (no hub page exists in that IA).

### M4 The capture-input check the lesson asks for

- 4a (pick) In this leaf, as its red-first reproduction: a test beside E7's composition test that reads `prepHandoff` for every website prep case (case list read from `capture-website.ts`, never hand-copied; it may need a new export of the case list) and runs map-unit-types on `page_plan_path` and carry-wireframe-briefs on specs built from that map output, expecting exit 0. It fails today on main and passes after the fix. One right answer (the validators' exit code), so signpost 3a allows it. It retires the lesson's open stop for website inputs.
- 4b Separate leaf. Rejected: same outcome, same files; splitting adds a hand-off with no independent result.
- 4c Off route. Rejected: the lesson names this exact gap; leaving it repeats the paid-failure path.

### M5 How the stamped plans are produced

- 5a (pick) Run the real stamper over the new tree (`stamp-page-plan.ts` needs `--phrases`; the fixture has none, so either the leaf adds a minimal phrases fixture or calls `stampPlan` from a one-off, as `run-batch-lane-trace.ts` does). Open for the plan which. Hand-typed stamps are refused: they can drift from the tree.

## Pitfalls

- P1 Rewrite H1 values are new fixture text the rewrite writers will read: keep them close to the existing titles (as the shared meta-mapping does) and invented, no real client text (signpost hard limit).
- P2 The rewrite recording (2026-11-15) stays stale until repeats-move-to-verify re-records it under N8; this leaf must not hand-patch it and its replay test stays green either way.
- P3 `client-voice-spine.test.ts` "website/happy prep specs carry the input briefs, section lists and meta-mapping H1" reads `inputs/meta-mapping.md` and wireframe briefs: under 1a the shared ones are unchanged.
- P4 The ecommerce prep handoff has no page plan (E9): recorded only, not this chart.
- P5 Consumer wiring: repeats-move-to-verify must list this leaf in `blocked-by`, and its N8 grant renewal is recorded after this leaf is written (operator relay).

## Leaf split

One leaf in the framework repo, one outcome: every website capture case's committed prep inputs pass the current prep validators. No paid grant, no inputs, no live run.
