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


Correction 4 2026-11-25 (A's, re-audit of geo-reads-leave-ia-plan against main bc8ea67550 after the leaves it was to ride with closed):
- local-page-plan's `market-region-pick` and `seo-targets-ia-keyword` and wireframe-brief-control's `claims-need-a-record` closed without this leaf, so the shared stage 4 chain re-record it waited for has passed and none is scheduled. Waiting longer leaves the redundant key and the `GEO_READ_MISSING` halt in place with no end date. A's pick: hand it off alone, re-recording under the standing grant (signpost 3b). The price is the Buffalo chain's model runs, about 15 USD at the recorded costs (`ia/buffalo` 2.32, `wireframes/buffalo` 10.44, `seo-planning/buffalo` 2.56). DataForSEO is billing outside the standing grant (N9), so stage 5 must reuse its saved responses at $0. A fresh plan whose parse list needs a paid DataForSEO page stops the leaf for the operator.
- Geo `reads` duplicate other entries: on all three ia-spine plans, every geo entry's read is also a read of a non-geo entry (Buffalo: 3 geo reads, 0 not elsewhere; national and ecommerce have none). So the only other consumer, `arch-create-wireframe/scripts/wireframe-evidence.ts` `buildParseList` (the scope is the union of every entry's `reads`), keeps the same scope. `plan-units.ts` already returns `facts_only` for geo roles before reading `reads`.
- Owned code: `ia-plan.ts` `geoPages` row `read`, `homeReads` use for geo and `GEO_READ_MISSING` (also `plan-pages.ts` header), and `checkPagePlan` `READS_MISMATCH` for geo entries, which today computes their expected reads from the holder page and becomes a refusal of any geo `reads`; `local-pages.md` `## Geo Pages` and `## Geo Service Pages` `reads` lines; `ia-spine.test.ts` geo `reads` assertions.
- Each recording's fresh-run choice and reason go in the leaf's `plan.md`, as in composition-contract-by-prop. Captures run from a clean committed worktree (`fixtures/ia-spine/README.md` stage 4), one after another, each committed before the next.

Correction 5 2026-11-25 (A's, after leaf review ../slots/geo-review-B.md G1 to G5 and geo-review-C.md F1 to F3; replaces Correction 4's route, cost and recording lines):
- Route: the stamp, not a re-record (C F1). `arch-create-ia/scripts/stamp-page-plan.ts` drops `reads` from `geo_area` and `geo_service` entries as it already drops `borrows` from every entry. `SKILL.md` runs the stamp before `check-page-plan.ts`, so `checkPagePlan` refuses any geo entry carrying a `reads` key, `reads: []` included, naming the route (B G4). Correction 2's reason against a stamp drop (it would hide a model error from `READS_MISMATCH`) no longer holds, because no consumer reads geo `reads`.
- Recordings: per `fixtures/ia-spine/README.md` stage 4 ("a change to the stamp alone needs no re-record"), the three recorded plans are restamped and `scripts/cut-scope.ts` re-cut for the three cases, with the `wireframes/buffalo/inputs/` edits reapplied. The prose change cannot reach a proven property, because the stamp removes whatever geo `reads` a session writes. So no stage 4 session reruns, and the seat records that fresh-run choice per recording (ia cases, audit cases, `fixtures/keyword-intent/`) in `plan.md`, as the README's national exception does. No grant, no paid run, no DataForSEO call; Correction 4's cost and stop line fall away (B G3, G5, C F3).
- `fixtures/ia-spine/scripts/cut-scope.ts` `cutScope` keeps a Buffalo geo entry through `reads` today; it keeps geo entries by `office` instead, so the Buffalo scope keeps its 16 geo entries (B G1). Owned with it: the re-cut `evidence/buffalo/scope.yaml` and `wireframes/buffalo/inputs/{scope,scope-first}.yaml`, `fixtures/ia-spine/README.md` `## Stage 5: evidence`, and the geo `reads` assertions in `ia-spine.test.ts` and `page-identity.test.ts`.
- `arch-create-ia/kit/contracts.md` `## Page Plan` defines geo `reads` today; it states geo entries carry none, as `local-pages.md` does (B G2, C F2).
- `homeReads` has no caller besides `geoPages` and is deleted (B G4).

## Charting proofs

- ia-spine-baseline 2026-11-25: `akrogon run-check --holder <chart>/direct --name ia-spine-baseline -- bun test ./.claude/hooks/tests/ia-spine.test.ts`. Exit 0, 194 pass 0 fail (log direct/check-ia-spine-baseline-1795620385341-3295295.log). Free, no budget.
- geo-reads-subset 2026-11-25: a Python read of `fixtures/ia-spine/ia/{buffalo,national,ecommerce}/run/page-plan.yaml` collecting geo and non-geo `reads`. Buffalo 3 geo reads, 0 outside the non-geo reads; national and ecommerce 0. Free.
- Paid launch identity: framing-plus-items' claude-launch-probe of 2026-11-25 (forks/framing-plus-items.md `## Charting proofs`, direct/check-claude-launch-probe-1795615749991-4007726.log) reaches the same logged-in claude account the capture drivers use.
- page-identity-baseline 2026-11-25: `akrogon run-check --holder <chart>/direct --name page-identity-baseline -- bun test ./.claude/hooks/tests/page-identity.test.ts`. Exit 0, 37 pass 0 fail (log direct/check-page-identity-baseline-1795620877813-3420233.log). Free, no budget.
