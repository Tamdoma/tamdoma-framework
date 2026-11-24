# Leaf Review & Corrections Check — one-home-per-fact (Slot C)

Reviewed against framework `main` (`9c9a9f63d7`) and `standing-design.md`.

## 1. Corrections check

- **`forks/record-route.md` (`admin-amend-business-records`):** Sibling skill fits `classifyDeclaredBusinessPath` and avoids `requiresRoute` breakage, with three implementation gaps:
  1. `.claude/hooks/validation/validate-handoff-schema.ts` (`validateRequiredInputs`) checks top-level key presence only—never nested `inputs.amends[].{path, change, decision.words, decision.date}`, never `amends[].path ∈ outputs.business_paths`, and never `fs.existsSync`. A skill script runs *after* dispatch, so pre-dispatch refusal must live in `validate-handoff-schema.ts`.
  2. `.claude/hooks/infrastructure/hook-state-tracking.ts` `buildDeclaredOutputAuthority` must exclude `BUSINESS_RECORD_AMEND_SKILL` from `business_paths` (`business_paths: (createOnly || amendOnly) ? [] : businessPaths`), and `.claude/hooks/validation/business-write-gate.ts` `decideBusinessWrite` must make the amend branch terminal (deny `Write` or missing file immediately rather than falling through to `info-gathering`).
  3. Adding a new skill requires updating `.claude/hooks/tests/context-loading-coverage.md` (`scan-context-loading.ts`). Verified `.claude/hooks/validation/validate-write-lane-reachability.ts` (`evaluateLiveWriteLaneProbe`) stays clean if `admin-amend-business-records` has `output-type: log` and no `produces`, matching `admin-add-business-records`.
- **`forks/review-guards.md`:** Verified nothing writes to target-manifest `spec_path` unit specs or unselected target pages during a website review (`unit-outcomes.json` updates posttool in `skill-completion.ts` `supersedeReviewedPages`; `manifest.yaml` updates pre-review via `batch-lane.ts sync`). Two defects in the replay/hash contract:
  1. `.claude/hooks/tests/client-voice-spine.test.ts:2294-2301` runs real `check-review-edit.ts check website` against committed `ecommerce/{good,omit-fact,contradict-fact,equivalent-fact}/review/before.json`, which hold no input hash map; making a missing map an error fails all 4 tests unless they also switch to real `record`.
  2. In `.claude/hooks/tests/fixtures/client-voice-spine/{review/website,local/recording/review,ecommerce/*/review}/before/manifest.yaml`, `spec_path` points to `/.spec/workspaces/website/context/writing/.../unit-specs/*.yaml`, which does not exist at any `.spec/` ancestor of the fixture dir (`client-voice-spine.test.ts:1909`, `:2291` copy only `after/` into `os.tmpdir()`). Also `review-copy-edit.test.ts` has no `manifest.yaml` and `check-review-edit-selection.test.ts` writes a `manifest.yaml` with no `spec_path`. Define fail-closed resolution when `spec_path` is present, `{}` when `manifest.yaml`/`spec_path` is absent, and stage recorded `unit-specs/` in a temp `.spec/` root in `client-voice-spine.test.ts` (as lines `2262-2273` already do for `batch-lane sync`).
- **`forks/h1-home.md`**, **`forks/spec-copies.md`**, **`hook-guards/INTAKE.md`**: no defect in the corrections themselves (see leaf drafts below).

## 2. Leaf review

### `record-amend-skill` (handoff now)
- **Criterion 4 vs `Owned`:** Criterion 4 requires refusing bad `inputs.amends` items *"before the worker runs"*, but `design.md` omits `.claude/hooks/validation/validate-handoff-schema.ts` from `Owned` and leaves "Open for the plan: ... or a skill script". A skill script runs inside the worker and cannot satisfy criterion 4. Add `validate-handoff-schema.ts` and `.claude/hooks/tests/context-loading-coverage.md` to `Owned`.
- **`decideBusinessWrite` fallthrough risk:** Specify in `design.md` `## Leaf architecture` that `decideBusinessWrite`'s `amend_business_paths` branch returns `{allowed: false}` on `Write` or missing file (mirroring `decideRecordLaneWrite`), never falling through to `info-gathering`.
- Otherwise sound: criteria 1–5 are behavioral (no proxies/counts), `blocked-by: []` is real, sole completion owner of `#833`.

### `review-edit-guards` (handoff now)
- **Criterion 4 breaks 4 ecommerce replay tests not named in criterion 5:** `client-voice-spine.test.ts:2294-2301` passes committed `ecommerce/*/review/before.json` (no input hash map) to `check-review-edit.ts check website`. Criterion 5 names only `review/website/01-review` and `website/rewrite/06-review`. Expand criterion 5 (and `design.md`) to cover all website-lane replays in `client-voice-spine.test.ts` (including the 4 ecommerce cases and `local/recording/review`), running real `record` over temp `.spec/` roots containing each recording's `before/` and `unit-specs/`.
- **Spec resolution on fixtures without `manifest.yaml` / `spec_path`:** `design.md` `Interfaces` does not say what `record` does when `target` has no `manifest.yaml` (`review-copy-edit.test.ts`) or no `spec_path` (`check-review-edit-selection.test.ts`), vs a present `spec_path` whose file is missing. State explicitly: absent `manifest.yaml`/`spec_path` hashes `{}` for specs; present `spec_path` that fails to resolve halts (fail-closed).
- Otherwise sound: shared predicate module follows signpost 3a, `blocked-by: []` is real, `sources: []` leaves `#808` solely to `hook-guards`.

### `h1-from-seo-plan` (waits on `page-data-build-entry`)
- **Wrong and duplicate `sources` in `state.draft.yaml`:** Lists both `#819` and `#832`, identical to `specs-hold-no-copies/state.draft.yaml`. `#819` is not touched here at all (brief and design cite only `#832`). Remove `#819`, and give `#832` one completion owner across the two leaves (either `h1-from-seo-plan` owns `#832` and `specs-hold-no-copies` owns `#819`, or `h1-from-seo-plan` has `sources: []` and `specs-hold-no-copies` owns both).
- **Hero H1 field shape (`hero.heading` vs `meta.h1`):** `page-data-by-script/CHART.md` `## Off route` names `meta.h1`, while Astro hero components render `hero.heading` (criterion 2 requires built-page change with no component edits). State in `design.md` that derivation writes the lookup's `h1` to `meta.h1` *and* `hero.heading`.
- Otherwise sound: `blocked-by: [page-data-build-entry]` is real and minimal; criteria 1–6 are behavioral.

### `specs-hold-no-copies` (waits on `h1-from-seo-plan` and N2)
- **Duplicate `#832` ownership:** Resolve single completion owner for `#832` with `h1-from-seo-plan`.
- **Missing owned files in `design.md`:** `Owned` lists `subroutines/units/*.md H1 lines`, but unit subroutines (e.g. `write-content/subroutines/units/location-page.md` `From Unit Spec`, `Forbidden Reads`, `Step 1`) declare `inputs.seo.title`, `inputs.seo.description`, `inputs.business.name`, `inputs.team.people`, `inputs.location_details.services` as required and instruct writers to **fail fast** if missing/null. Widen `Owned` to include those sections of `subroutines/units/*.md`, plus `write-content/subroutines/prep/init-manifest.md` (owns `REWRITE_SOURCES_CHANGED` required by criterion 2) and `.claude/hooks/tests/ia-spine.test.ts` (stage 8 `inputs.seo.h1` assertions).
- Otherwise sound: `blocked-by: [h1-from-seo-plan]` is real; criteria 1–6 are behavioral and respect `standing-design.md`.
