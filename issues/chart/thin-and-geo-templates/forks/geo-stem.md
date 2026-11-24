# Geo stem and evidence

## Question

Q1 Which stem does a geo page take? (a) own base stem per role: `geo_area` → `service-area`, `geo_service` → `service-area-combo`; (b) a stem per office or parent kind; (c) `service-area` for `geo_area` only.

Q2 What builds the geo stem's sections? (a) no read: facts-only (`no_read`) through `definition/section-skeleton.md`, `borrows` removed end to end; (b) keep the lender's read as evidence; (c) a fixed geo list in `section-patterns.md`; (d) an own Google read per town.

### Carries

Seed decision #797 (forks/seed-797.md). Signposts 1a, 2a, 5a, 6a (forks/signposts.md). Map and merge: ../slots/map-{A,B,C}.md, ../slots/forks-merged.md Q1, Q2; rebuttals ../slots/forks-rebuttal-{B,C}.md.

## Findings

- `resolveStem` (`_shared/libraries/wireframe/wireframe.ts`) returns `stemOfRoute(entry.borrows)`; `BASE_STEMS.local` holds unreachable `service-area`, `service-area-combo`; `ia-plan.ts` `BORROWING_ROLES`, `borrowOf`, `BORROWS_MISMATCH`; `stamp-page-plan.ts` stamps `borrows`; `plan-units.ts` `evidenceOf` copies the lender read with `borrowed_from` (A, B, C; better-than-training, main 154753429c, 2026-11-22).
- `definition/section-skeleton.md` already defines sections for a stem whose every page is facts-only, from the pattern libraries, with route facts and `local-area` (A, B, C).
- `unit-type-rules.ts` maps `SERVICE-AREA` → `location-page`, `SERVICE-AREA-COMBO` → `service-page` (A).
- `ia-spine.test.ts` `describe('stage 6: wireframes')` replays `plan-units.ts`, recorded sidecars under `fixtures/ia-spine/wireframes/buffalo/` (stems home, location, service, service-location) and assembly; every route must sit in one sidecar, so the switch fails replay until stage 6 is re-recorded (B; C yielded in rebuttal 4).
- Borrowed `punished_bans` loss is not real: `borrowCandidates` takes only `captcha_skipped`/`unread` facts-only pages (B rebuttal 2).
- Reading of the lock: two templates, one per role; Buffalo-era `city_service` town pages keep `service-location` (B Q4), labelled A's reading.

## Taken

A's pick under full autopilot, 2026-11-22: Q1a, Q2a.

Reason: one stem per template type is the existing rule (`BASE_STEMS`), and #797's decision asks for a geo template "similar to a location page or a location-service page" (signpost 2a, removing over adding). Q2a deletes `borrows` end to end instead of keeping a citation of another page that #797 names as a contributing cause; "which sections apply" is a model choice under standing design, made in the existing skeleton step with its reason in the sidecar it already writes. The skeleton step weighs the area facts the route facts already name for the geo stem; no new input file.

Rejected: Q1b/c (stem sprawl; c keeps geo service pages on full service-location templates), Q2b (keeps `borrows` for a citation, A's map, withdrawn after B, C), Q2c (a fixed list does not fit towns with different fact counts and needs the operator's words), Q2d (paid reads for pages with no search volume).

Binding mechanisms: the switch and the stage 6 re-record of `fixtures/ia-spine/wireframes/buffalo/` land in one leaf under an N2 grant, re-recorded, never hand-patched; tests pinning the borrow (`[gsp-c2]`, `[gsp-c3]`, `[wf-c5a]` and the borrow parts of `[wf-a1]`) are deleted with #797 as the reason; the `borrows` removal across `ia-plan.ts`, `stamp-page-plan.ts`, `wireframe.ts`, `plan-units.ts` lands as one commit.

Dissent: none standing.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md FS1, G1 to G4 and leaves-review-C.md section 1 and geo-pages-own-stem 1 to 3):
- Deleting `borrows` alone leaves geo pages on a read: the mapping prose asks the model to write `reads` on geo entries (`local-pages.md`), `ia-plan.ts` requires them (`GEO_READ_MISSING`, `READS_MISMATCH`), and `plan-units.ts` `evidenceOf` falls through to `entry.reads[0]` (B G1, C 1). The stamp (`stamp-page-plan.ts`) drops `reads` on `geo_area` and `geo_service` entries, `ia-plan.ts` stops requiring geo reads, and `local-pages.md` stops asking. That prose is a model-facing input of the stage 4 IA mapping, so the Buffalo IA recording under `fixtures/ia-spine/ia/buffalo/` is re-recorded under this leaf's N2 grant before the stage 6 finalize sessions; committed plans and scopes holding `borrows` or geo `reads` come from those re-recordings, never hand-patched (B G1, G2; A's pick, standing design "A fresh call is made only when a model-facing input changed").
- `geo_service.services` stays validated against the office's `city_service` routes after `borrowOf` goes (C 1).
- The skeleton step weighs the area facts finalize already reads (`<business_data_path>/facts/local.md`); route facts carry only `area` (C section 1).
- Buffalo holds no `geo_service` page; that half is proven on a hand-built plan entry at the script boundary (B G3, C 2).
- `pool-stems` may split `service-area` into `<base>-<suffix>`; criteria name the base stem, not one folder (B G4).

Correction 2 2026-11-22 (A's, after final-shape checks ../slots/final-shape-B.md D1 to D4 and final-shape-C.md geo-stem 1, 2; replaces the stamp and stage 4 lines of the correction above):
- Re-recording stage 4 is a whole Buffalo chain re-record (stages 4 to 7 and the audit cases, `fixtures/ia-spine/README.md` restart boundaries), and the Buffalo IA recording is already older than five `local-pages.md` changes on main (B D1, D2). A silent stamp drop of geo `reads` would hide a model error from `READS_MISMATCH` (C 2).
- Pick: geo-pages-own-stem leaves the IA stage, its prose and its recording alone. `plan-units.ts` `evidenceOf` gives `geo_area` and `geo_service` pages `facts_only` (`no_read`) by role, and only the stage 6 Buffalo sessions are re-recorded under N2. Removing geo `reads` from `local-pages.md` and `ia-plan.ts` is its own waiting leaf, geo-reads-leave-ia-plan, which rides the next Buffalo stage 4 chain re-record under one grant and one order with local-page-plan's and wireframe-brief-control's waiting drafts (B D3). Stated limit until then: the plan carries geo `reads` no stage consumes.
- The skeleton step's new input is the page office's `locations/<office>/geo-areas.md`, the `local-area` source in `arch-create-wireframe/kit/contracts.md` "Local Area"; no wireframe file reads `facts/local.md` (B D4).

Correction 3 2026-11-22 (A's, when N2 was supplied, after final-shape check 2 ../slots/final-shape-2-proposal.md, ../slots/final-shape-2-B.md F1 to F3 and final-shape-2-C.md 1, 2):
- The stage 7 Buffalo case (`seo-planning/buffalo/`) is re-recorded after stage 6 under the same grant: the README's stage 7 rule re-records a case when its recorded wireframes change. National and e-commerce hold no geo page; their stage 6 and 7 recordings stay, proven by the kept `national` and `ecommerce` rows of `[gsp-c2]` (`plan-units-before/`, byte-equal); the `buffalo` and `buffalo-first` rows and folders go, and the README sentence "These files are never re-recorded" names only the two kept folders (B F3).
- `capture-wireframes.ts` records a whole case (six sessions on the recorded run); the batch-slot sessions launch at `claude-sonnet-5-5` high through `capture-shared.ts` `runSession`, the others at `claude-opus-5-5` medium; the grant names both as the driver launches them (C 1).
- `capture-seo-planning.ts` passes no environment to `createReplayConsumer`, so the stage 7 run sets `DATAFORSEO_LOGIN=replay DATAFORSEO_PASSWORD=replay` inside the checked command (`akrogon run-check -- env ...`), since `run-check.ts` builds the environment from an allowlist (B F1, final-shape-3-B.md D1).
- The `arch-create-ia` prose and script edits need no stage 4 run: the Buffalo IA recording (f65c89c8a9, 2026-11-17) predates the borrow code (285104b614) and prose (8b77792504); `arch-create-ia/SKILL.md`'s stamp paragraph joins the prose list (B F2).
- Criterion on the sidecar reads its base stem as `base_stem ?? stem` (`wireframe.ts` `SIDECAR`, `assemble-wireframes.ts`) (C 2).
- geo-reads-leave-ia-plan stays waiting: N2 no longer holds it, but its stage 4 chain re-record rides with local-page-plan's `market-region-pick` and wireframe-brief-control's `claims-need-a-record`, which wait in charts outside this session. Handing it alone would re-record Buffalo stages 4 to 7 a second time (about 13 USD) for a plan key no stage reads (signpost 5a, price).
- Grant bounds (A's under N2): at most 2 stage 6 and 2 stage 7 Buffalo recorder invocations, 8 and 1 sessions inside each; recorded basis 9.5 USD a pass, worst case about 25 USD. Charting proofs in the leaf's readiness.yaml (framework 79ddb36cf2).

