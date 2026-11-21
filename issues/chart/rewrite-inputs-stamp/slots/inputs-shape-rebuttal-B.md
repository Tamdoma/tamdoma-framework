# Rebuttal B: inputs-shape

Slot B, 2026-11-20. Disagreements only, plus two position changes the merge needs. Short path: `F` = `.claude/hooks/tests/fixtures/client-voice-spine`.

## Disagreements

### D1. Agreed facts, `prepHandoff` line: "`capture-local.ts` inherit it" hides a changed input

- Evidence: `F/scripts/capture-local.ts` `localPrepHandoff` and `sabPrepHandoff` both start from `prepHandoff('rewrite')`. Local overrides only `wireframes_path`. SAB overrides `ia_path`, `meta_mapping_path`, `wireframes_path` and `business_type`. Neither overrides `page_plan_path`.
- Effect of rooting the plan at `iaRoot`: both cases silently switch from the shared plan to `rewrite/page-plan.yaml`. For SAB that plan holds `/locations/summit/`, `/services/pelvic-floor/` and the rest, while `F/local/sab-inputs/ia.md` holds `/service-areas/union-county/` and `/service-areas/morris-county/` (:18-19). The SAB plan and IA disagree before and after the change, only on different routes.
- Consequence if left as written: the leaf's report reads as if local and SAB were handled by inheritance. They are not fixed, and the next person to fix SAB must know its plan now comes from the rewrite set. The line should say: local and SAB inherit the new path, stay stranded, and are not a done-criterion of this leaf. If Q1 goes 1a, the same sentence applies to `wireframes_path`, which both already override.

### D2. Q3, A's note: "all of which this leaf makes green" is true only for the capture-website cases

- Evidence: D1. Local and SAB are also routed through `prepHandoff`. `F/local/inputs/` holds only `wireframes/`, in the old flat layout with no `briefs/` folder, so `carry-wireframe-briefs.ts` cannot pass there.
- Consequence if left as written: a test described as "every case's handoff from `prepHandoff`, no hand-copied case list" either omits local and SAB without saying so, or is red after this leaf. The test's scope must be named as the `capture-website.ts` case list (`CASES` minus ecommerce), read from that script's own exports.

## Position changes

- Q2: I withdraw 2b and take 2a. My all-roots run mapped `/services/` to `has_child_pages: false`, and the recorded happy spec holds `true` (`F/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/services.yaml:80`). A's cost line is correct, and my Step 5c diff could not see it.
- Q3: I withdraw 3b for the capture-website cases and take 3a with the scope named as in D2. My reason applied only to an all-drivers test. C's manifest assertion holds on my scratch plan: the six mapped `output_relpath` values match the six `spec_path` rows in `F/website/inputs/rewrite/site/manifest.yaml` (:11-73).

## Q4, where I was not listed

I take 4b. C's fact is right: `ROLE_TYPES.utility` is `['CUSTOM', 'SECONDARY']` (`arch-create-ia/scripts/ia-plan.ts:94`), so `check-page-plan.ts` would report `ROLE_TYPE_MISMATCH` on `/contact/`. Prep never runs that script. `map-unit-types.ts` binds `/contact` by URL before type (`unit-type-rules.ts:19`), and Step 5c passed with the current `offices[]` placement because no shared brief names an office (grep of `briefs/*.yaml`). Changing the type also changes the `type` value Step 4 prints for contact, which is model-facing. If the mismatch should be closed, that belongs to the follow-up that brings these fixtures under `check-page-plan.ts`, not this leaf.
