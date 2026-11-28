# Design: office-coordinates-reach-schema

## Binding decisions, verbatim

Copied from the chart `issues/chart/independent-fixes/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #716 (issues/chart/independent-fixes/forks/seed-decision-716.md, Taken)

## Operator decision (Ivan Juras, 2026-11-19)

Coordinates are filled automatically, with no operator step.

seed decision from Tamdoma/tamdoma-framework#716, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Office coordinates (#716) (issues/chart/independent-fixes/forks/office-coordinates.md, Taken)

2026-11-19, A's pick under full autopilot (round 1: 1a 2a; revised after the final-shape checks; operator words never supplied it). Decided by: the seed lock (forks/seed-decision-716.md: "filled automatically, with no operator step"), signposts 2a (missing stays missing) and 7a (fail loud on old shape), need N2 (no paid DataForSEO call), standing design (a changed input of a recorded model stage needs a fresh call); where they are silent, price.

Office coordinates from the saved business listings reach a record, and the schema plan writes each storefront's `geo` from it, omitting `geo` for service-area offices and for storefronts without coordinates.

Binding decisions:
1. One leaf, `office-coordinates-reach-schema`, under one leaf grant; it waits on its re-record launch proof (handoff correction 2026-11-19, A; the leaf review's "approved under need N1" withdrawn). Re-read 2026-11-24 (A): its grant is `by: standing` under paid_budget (need N1 supplied 2026-11-23); the door's paid `claude -p` launch proof at the capture pins (seo-planning parent claude-opus-5-5 medium, schema-spine sonnet high) waits on need N5. Correction 2026-11-24T11:45Z (A's): N5 supplied 2026-11-24 and every launch pin has its door observation (forks/charting-proofs.md `## Charting proofs`); `paid_budget` was retired (#152), so the grant is `by: standing` under signpost 3b with bounds none, and the leaf hands off.
2. Record: `facts/office-coordinates.yaml`, `offices: [{name, coordinates: {latitude, longitude} | null}]`, one row per office of `facts/gbp-profiles.yaml` by name and order; no `office_type` in it. `gbp-profiles.yaml` and the builder's stdout stay byte-identical.
3. Writer: `admin-add-business-records/scripts/build-office-coordinates.ts` prints the record on stdout and writes no file. `build-gbp-profiles.ts` exports its build (`buildGbpProfiles`), whose offices now carry latitude and longitude internally; its stdout is unchanged. The new script takes the same inputs and `--confirm` as the builder, consumes that build result, and prints nothing and exits 1 when any office carries a stop, so it never pairs an office with a listing the profiles build refused (leaf review 2026-11-19) (A,D). The blueprint records step (`local-business-website.md`) runs the new script after a successful builder run and Writes its stdout under the Write gate; a stopped builder run writes neither. The `MISSING_BUSINESS_DATA` rerun text (`.claude/workflow/orchestrator/halt.md`) names both. The facts-rendering route in `admin-add-business-records/SKILL.md` writes the record from supplied facts, null when none.
4. SAB is always null. A storefront listing without coordinates is null and the plan omits `geo`. `office_type` from `gbp-profiles.yaml` tells the two apart.
5. Parse: the coordinates parser reads both files; it requires the file on the local route (`check-business-facts.ts --scope local`), the same office names in the same order, SAB null, and finite numbers in range (`Number.isFinite`, -90..90, -180..180). A missing or mismatched file fails loud naming the record rebuild.
6. Plan: the planner (`test-audit-technical-seo/subroutines/planning/schema-recommendation.md`) stamps `[LAT]`/`[LONG]` as strings per office route in plan `routes[].tokens`; SAB templates carry no `geo`; a storefront route whose office has null coordinates binds a no-geo variant of its template type, named by the type plus a fixed suffix the same edit defines; HOME takes the coordinates of the office whose address it carries. Build prep adds no coordinates row; `schema-graph-rendering.md`'s token-source line says the plan stamps them.
7. Fixtures and tests: `gbp-profiles.yaml` fixtures stay byte-identical; the ia-spine `buffalo/business/` folder stays byte-identical (recorded IA sessions list `business/facts`); `office-coordinates.yaml` is staged into the seo-planning case inputs, the schema-spine family `business/`, and temp copies in tests that run `check-business-facts.ts --scope local` (`business-facts-check.test.ts`, `business-record-lane.test.ts`, `trust-facts.test.ts`, and the ia-spine records and trust-record cases). The Buffalo record is produced by running the new script. The leaf shows for each ia-spine stage before 7 that it never reads the new file. Stated limit: in a real project the IA model sees one more file name in its listing, and no recording covers that.
8. Re-records under the leaf grant, never hand-patched: `ia-spine/seo-planning/buffalo` and `schema-spine/recordings/producer-local` (and worker if its inputs change); stage 9 has no recording and reruns scripts only, so its joined-run cases in `ia-spine.test.ts` pass on the re-recorded `seo-planning/buffalo` (leaf review 2026-11-19) (A,B,C). The grant names this list and a repeat bound. Cost order, not blocked-by: if a local-page-plan leaf re-records `seo-planning/buffalo`, this leaf's re-record runs after it lands.
9. Proof: script tests on the three committed Buffalo responses (storefronts carry values, SAB null); parser refusals (missing file, name mismatch, non-null SAB, out of range, NaN); on hand plan fixtures through `inject-schema-facts.ts` and `verify-schema-conformance.js`, a storefront route with null coordinates binds the no-geo variant and leaves no residual token, and injected `geo` matches each storefront route (leaf review 2026-11-19) (A,C,D). The planner's reading is proven by the re-records, each for what it contains: `seo-planning/buffalo` shows per-storefront `geo` and SAB omission, `producer-local` (one SAB office) shows SAB omission (leaf review 2026-11-19) (A,C,D).

Pitfalls avoided: publishing the SAB placeholder (null by rule and parser refusal); an old record silently producing tokens (required file); a shared template leaving residual tokens (no-geo variant); a paid IA and keyword cascade (separate record, byte-identical case folder); a Bash write past the business gate (stdout plus Write).

Rejected: `geo` only on PLB inside `gbp-profiles.yaml` (old file indistinguishable from SAB); a required `coordinates` key in `gbp-profiles.yaml` (B, D first pick: the recorded IA model reads that file, so it re-records the ia-spine chain from stage 2, with paid keyword calls against N2; check 2); `info.md` or page-plan home; halt on a storefront without coordinates (D; a rerun yields the same null, an operator step the lock forbids); per-route `geo` omission by withheld tokens (residual tokens, check 1); two leaves (both wait on a grant once the record change reaches recorded inputs).

Standing dissent: D, storefront with no coordinates should halt (slots/office-coordinates-rebuttal-D.md X1). B and D first named the field inside `gbp-profiles.yaml`; the separate record is A's revision on price.

Final-shape checks: slots/office-coordinates-final-check-{B,C,D}.md, -final-check-2-, -final-check-3-, -final-check-4-; check 4's corrections (builder exports its parse, full test list) restate decisions 3 and 7 and add no mechanism.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the record, its parse and the template binding have one right answer and are proven by the leaf's own tests. The planner text change alters a model-facing input of committed recordings, so they are re-recorded from one real run each under the leaf's standing grant, never hand-patched (leaf review 2026-11-19) (A,B,C,D). Stages 1 to 6 of the ia-spine keep their recordings because the case business folder stays byte-identical; the leaf shows each never reads the new file.

## Held disagreements

- not a decision, the decision stands. Against forks/office-coordinates.md Taken 4 (storefront without coordinates is null). D: one null for two states, and a halt naming the rebuild adds no operator step (slots/office-coordinates-rebuttal-D.md X1). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts` (exports its listing parse carrying latitude and longitude; stdout unchanged), new `scripts/build-office-coordinates.ts`, `admin-add-business-records/SKILL.md` (record shape and render route), `.claude/workspaces/website/blueprints/local-business-website.md` records step, `.claude/workflow/orchestrator/halt.md` `MISSING_BUSINESS_DATA` text, `business-facts.ts`/`check-business-facts.ts` (coordinates parser), `test-audit-technical-seo/subroutines/planning/schema-recommendation.md` (per-route tokens, no-geo variant naming, SAB templates without `geo`, HOME office), `test-audit-technical-seo/kit/schema-recommendations-template.md` (its 8 templates carry `geo: [LAT]/[LONG]`; SAB templates lose `geo` and the no-geo variant is defined there, a re-record trigger named in `schema-spine/recordings/README.md`) (leaf review 2026-11-19) (A,C), `dev-build-astro/libraries/schema-graph-rendering.md` token-source line, fixtures and tests named in decision 7, and the re-recordings named in decision 8.

Interfaces: `facts/office-coordinates.yaml` `offices: [{name, coordinates: {latitude: number, longitude: number} | null}]`; plan route tokens `[LAT]`/`[LONG]` as strings.

Exclusions: `gbp-profiles.yaml` shape (unchanged); ia-spine stages 1 to 6 recordings; the Sanborn street address in `locations/sanborn-ny/info.md` (outside #716).

State changes and consumers: `check-business-facts.ts --scope local` callers gain the file (`business-facts-check.test.ts`, `business-record-lane.test.ts`, `trust-facts.test.ts`, ia-spine records and trust-record cases). `inject-schema-facts.ts` accepts string records only. `schema-plan/index.js` accepts any template name present in `templates`. Open for the plan: whether the worker stage's inputs change.

Concurrent re-records (A, 2026-11-24): the open leaf `seo-targets-ia-keyword` also re-records ia-spine stage 7 (`seo-planning`, Buffalo included) and the schema-spine producer stages. Neither leaf consumes the other's output, so there is no `blocked-by`. Whichever leaf merges second re-records the shared recordings on the merged model-facing inputs under lifecycle-rules' fresh-call trigger. A recording is never hand-merged.
