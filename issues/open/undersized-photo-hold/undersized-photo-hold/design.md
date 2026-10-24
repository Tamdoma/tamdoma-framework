# Design: undersized-photo-hold

## Binding decisions, verbatim

From chart photo-display-size, fork undersized-photo (`issues/chart/photo-display-size/forks/undersized-photo.md`), picked by A under autopilot on 2026-10-24 (not operator words):

### Q1 Where and how is a too-small photo caught?

1a: the info-gathering photo-intake gate (`validate-photo-intake.ts` `evaluatePhotoIntakeGate`) adds one triage leftover per undersized photo entry, answered fix (supply the original, rerun intake) or proceed (use the photo as is). The photo stays in `entries` with its derivative. The gate judges from the `width`, `height` and `kind` already in photo-map.json; no optimizer, recipe or map-schema change. Binding avoidance: logos (`kind: 'logo'`) are exempt; the gate's map parser requires `width`, `height` and `kind` on entries and treats a map without them as a failed result with a rerun message; dispositions key on the existing source-hash evidence revision, so a replaced photo is asked again; the leftover's wording asks for the full-size original. Reason: earliest cheap point to ask the client, reuses the existing fix/proceed triage. Foreclosed: `excluded` route (no derivative, proceed would approve omission), printed warning only (nobody answers it), placement judgment (`SlotAssignment` has no size), guidance only (no mechanism).

### Q2 What is the floor?

2a: a photo is undersized when its longest side, on the entry's post-rotate dimensions, is strictly below 1920 px; exactly equivalent to the source's longest side because sources under the 1920 resize width pass through unresized. Reason: catches both reported derivative sets, spares 2048 px exports, adds no new number; a false hold costs one proceed answer while a miss costs a blurred client site. Foreclosed: 1600 px (misses the 1800 px pool), width-only (portrait false flags), 2880/3840 hero floor (flags most real pools), byte or quality heuristics (new machinery). Standing dissent: seat B keeps 1600 px.

### Q3 The optimizer's 1920 px resize width

3a: keep the 1920 px resize width and `RECIPE_VERSION` unchanged. Foreclosed: global raise, larger derivatives only for large slots. Limit: whether the reported consumer ran intake is unverified; the check guards projects that run the info-gathering gate and retro-fixes no shipped site.

### Exclusions

The object-cover `sizes` rule and image-component candidate change (fork cover-sizes-rule) belong to leaf cover-image-sizes and do not apply here.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf: no model or outside call, no machinery, no live run, no browser. The proof boundary for approval behavior is the real checkpoint approval path, `resolveCheckpointGate({ action: 'approve' })` over an armed workspace per blueprint, as `.claude/hooks/tests/validate-photo-intake.test.ts` already drives it; that path covers done-criteria 1 and 2 in all four blueprints. Direct `evaluatePhotoIntakeGate` or parser checks may prove the numeric and parser cases (done-criteria 3 and 4). (A,B,C) Tests keep independent expected outcomes at the taken boundary with literal fixtures: a photo of longest side 1919 px holds and one of 1920 px passes, plus a portrait case and a logo case; tests do not derive their inputs from the implementation's floor value. (A,B) New behavior shows one deliberate break turning its test red. No vanity tests.

Every photo the existing suite seeds is a 20x20 `solidPng`, so every existing approve-path expectation in `validate-photo-intake.test.ts` (for example "current result approves and advances") becomes a size hold under this change. Each such test is re-seeded with a photo at or above the floor where approval is its point, or given a recorded proceed answer where the hold is incidental; no expectation is weakened to pass. Open for the plan: any other suite that clears info-gathering approval with seeded photos. (A,C)

## Leaf architecture

Owned surfaces: `.claude/hooks/validation/validate-photo-intake.ts` and its tests in `.claude/hooks/tests/validate-photo-intake.test.ts`.

- Map parsing: `isMapEntry` and `parseMap` currently keep only `source_path`, `source_hash`, `output_path`, `output_hash`. They must also require numeric `width`, `height` and `kind` of `'photo' | 'logo'`; a map failing that is the existing failed-result refusal with a rerun message (done-criterion 4). The optimizer (`.claude/skills/_shared/scripts/photo-intake-optimizer.ts` `runPhotoIntake`) already writes these fields for every entry; it is not changed.
- Floor: 1920 px longest side, defined once as an exported constant in `validate-photo-intake.ts`; the optimizer (`photo-intake-optimizer.ts`), which uses a literal `width: 1920` in its resize call and exports no such constant, is not touched. (A,B,C)
- Holds: `leftoversFor` builds leftovers from `excluded` only. Undersized photo entries add leftovers through the same `buildTriageProblems` / `applyTriageProblems` / `residueDisposition` path, with their own obligation name and an evidence revision from the source bytes' hash (as `leftoversFor` does with `sha256File`), so a replaced source is a new problem and an unchanged one keeps its answer. Effect and evidence text name the photo, its dimensions and the request for the full-size original. Open for the plan: the `uncertainty` value and therefore the default recommendation (fix or proceed) for a size leftover; consumer `residue-triage.ts` `buildTriageProblems` derives the recommendation from it.
- Order: the size check runs only after the existing stale and membership checks pass, so it judges a current map.
- Consumers that rely on the map shape: `site-media-publisher.ts`, `image-slot-assignment.ts` and `mockup-bundle.ts` read photo-map.json themselves and are unaffected because the file does not change.
- Exclusions: optimizer, `RECIPE_VERSION`, photo-map schema, satellite photos (`dev-render-satellite`), finished-site review.
