# Design: geo-pages-own-stem

## Binding decisions, verbatim

### Seed decision #797 (issues/chart/thin-and-geo-templates/forks/seed-797.md)

## Operator decision (Ivan Juras, 2026-11-21)

- This is systemic.
- Geo pages need their own template, similar to a location page or a location-service page.

Not in scope: rebuilding Buffalo Exterminators. The fix is for future projects.

seed decision from Tamdoma/tamdoma-framework#797, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Geo stem and evidence (issues/chart/thin-and-geo-templates/forks/geo-stem.md)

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

`Not in scope:` rebuilding Buffalo Exterminators (seed decision #797); this leaf changes no Buffalo file.

Exclusions: thin states (forks/thin-state.md) belong to thin-collection-state; the split check (forks/split-gate.md) to template-files-are-stems.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: the stem and evidence of a route have one right answer, proven at the script boundary on the committed Buffalo scope (criteria 1 to 4). The finalize inputs (stem membership, evidence, the skeleton's area input) are model-facing inputs that change, so the stage 6 Buffalo case they reach, and the stage 7 Buffalo case reading its wireframes, are re-recorded once from one real run each under the N2 grant; the IA stage is unchanged, so its recording is reused as is. The section list is a model choice, read by the reviewing seat (criterion 6), never tested. The replay (criterion 5) runs the real scripts on the re-recorded output.

## Leaf architecture

Owned: `wireframe.ts` `resolveStem`; `plan-units.ts` `evidenceOf`; `ia-plan.ts` borrow code and `PLAN_ENTRY_SHAPE`; `stamp-page-plan.ts`; `section-skeleton.md` (the area-facts sentence); the contract and mapping prose above; the stage 6 recording under `fixtures/ia-spine/wireframes/buffalo/`; committed plans and scopes holding `borrows` (`fixtures/ia-spine/ia/buffalo/run/page-plan.yaml`, `evidence/buffalo/scope.yaml`, `wireframes/buffalo/inputs/scope.yaml`, `scope-first.yaml`), regenerated by the stamp under the README's stamp route; tests pinning the borrow (the `buffalo` and `buffalo-first` rows and borrow tests of `[gsp-c2]`, `[gsp-c3]`, `[wf-c5a]`, the borrow parts of `[wf-a1]`), deleted with #797 as the reason; `plan-units-before/buffalo` and `buffalo-first`; the stage 7 Buffalo recording `seo-planning/buffalo/`; the README paragraphs for stage 6 `plan-units-before/` and the geo stems.

Changed state and consumers: route facts `stem` and `evidence` for geo pages (consumers: `assemble-wireframes.ts`, `verify-section-traceability.ts`, `borrow-candidates.ts` `borrowCandidates`, which takes only `captcha_skipped`/`unread` pages and is unaffected); stamped page plan keys (consumers: `check-page-plan.ts`, `readStampedPlan`, writer and composition planners reading `page_plan_path`). Writer unit types already map `SERVICE-AREA` to `location-page` and `SERVICE-AREA-COMBO` to `service-page` (`write-content/scripts/unit-type-rules.ts`).

Open for the plan: how `READS_MISMATCH` checks geo `reads` once `borrowOf` goes (`geoPages` row `read`); `[ia-c5]` route-facts expectations that change with evidence; the recorder commands; whether waiting drafts in local-page-plan (`market-region-pick`) and wireframe-brief-control (`claims-need-a-record`) still edit `ia-plan.ts` or the stage 6 recording at this leaf's base.

Stated limit: Buffalo-era `city_service` town pages keep `service-location` (A's reading of the lock, forks/geo-stem.md).
