# Merged notes: undersized-photo (A, B, C)

Sources: undersized-photo-B.md, undersized-photo-C.md, A's own read of main 89cec7291.

## Q1 Where and how is a too-small photo caught?

- Hold at the existing info-gathering photo-intake gate, one triage leftover per undersized photo, answered fix (supply the original, rerun intake) or proceed (use the photo as is). The photo stays in `entries` with its derivative. (A,B,C) Cost: a gate change plus tests, one proceed per legitimately small photo.
- Judged in the gate from the `width`, `height` and `kind` the map already records; no optimizer, recipe or map-schema change, because below the 1920 resize width the output size equals the source size. (A,C) B names extending the gate's triage input without fixing where the dimensions come from.
- Rejected: route through `excluded` (no derivative, proceed would approve omission) (A,B,C); printed warning only (nobody answers for it) (A,B,C); judge at placement (`SlotAssignment` has no size) (A,B,C); guidance only (no mechanism; used as the leftover's wording) (A,B,C).
- Evidence: `validate-photo-intake.ts` `leftoversFor`, `evaluatePhotoIntakeGate`; `photo-intake-optimizer.ts` `runPhotoIntake`; `image-slot-assignment.ts` `SlotAssignment` (BT, 2026-10-24) (A,B,C).
- Pitfalls and removal: logos flagged, removed by exempting `kind: 'logo'` (A,B,C); a map entry missing `width`/`height`/`kind` read as a silent pass, removed by the parser requiring them and treating a map without them as failed with a rerun message (C); re-asking at every checkpoint, removed by the existing disposition keyed on the source-hash evidence revision, so a replaced photo is asked again (B,C); proceed must mean use, kept by never moving the photo to `excluded` (A,B,C).
- Limit: the reported project never ran intake, so this protects projects on the current lifecycle only and does not retro-fix shipped sites (A,B,C).

## Q2 What is the floor?

- Longest side below 1920 px, strictly, on the entry's post-rotate dimensions, logos exempt (A,C). Catches both reported derivative sets (605 px crops and the 1800 px long-edge pool), spares common 2048 px exports, reuses the one number the system keeps, and is exact from output dimensions (output longest side < 1920 exactly when source longest side < 1920). Cost: one proceed per legitimate photo under 1920.
- Longest side below 1600 px (B). Fewer holds; but misses the 1800 px pool (C), and 1600 in `photo-image.ts` is a satellite maximum, not a floor (B,C agree on that).
- Rejected: width-only (rotation and portrait false flags) (B,C; A first leaned width and moves to longest side); 2880/3840 hero floor (flags most real pools, not judgeable from capped output) (B,C); byte or JPEG-quality heuristic (new machinery, weak) (C).
- Evidence: report #385 sizes (unverified report); `withoutEnlargement: true` (BT); DPR 2 demand arithmetic (model-knowledge) (B,C).
- Pitfalls: a large but badly compressed file (the 1920 px q55 heroes) passes any size floor, stated as out of scope (B,C); value argued from one incident, not measured across pools (B,C).

## Q3 The 1920 px resize width

- Keep 1920 in this chart (A,B,C). Raising cannot fix a sub-cap source; a `RECIPE_VERSION` bump re-encodes every consumer's pool on confounded evidence (the incident's 1920 px heroes were q55); the #386 report shows a 1920 w file serving an ~1100 CSS px painted width at DPR 2 at 0.86-1.18 image px per screen px (A).
- Rejected: raise globally; larger derivatives only for large slots (no slot geometry) (A,B,C).
- Reopen condition: the same hero rendered from one original at 1920 versus a wider cap, judged at DPR 2 (C); a full-width DPR 2 hero target is not guaranteed by this chart and is stated as such (B).

## Open questions raised

- Pools that bypass intake entirely (C): the gate only fires where the blueprint runs info-gathering; recorded as the stated limit.
- Many holds in a big pool (C): one leftover per photo under existing triage.
- Is a cross-project measured floor available (C): no pool on hand in this repo.
- Satellite lane floor (C): own pipeline, no report.

## Where slots differ

- Floor value: 1920 (A,C) versus 1600 (B).
