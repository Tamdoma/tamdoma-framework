# Slot B rebuttal

## R1 — A plain offer joining an upload-enabled hub still needs upload checks

I challenge “changes nothing” as the reason to allow this case. Join deploys a candidate revision of the shared site, and the merged notes establish that its separate path skips kit checks and upload proofs. The incoming offer lacking an attachment field does not prove the existing handler survives that revision. Keep the refusal when the hub records `worker.uploads`, or explicitly extend join to enforce the existing kit and upload guarantees. The latter is additional scope, so refusal remains my pick.

Evidence: **better-than-training**, repository findings reproduced in `emdash-scope-merged.md`, read 2026-10-15: `deploy-core.ts:1750-1821` and the join early returns at `:1872-1874,2613-2615`; “Where slots differ” records the missing checks. No new source was read in this rebuttal.

## R2 — Conversion refusal must precede profile writes and ship with this capability

A deploy backstop or a future emdash-convert-fit check does not enforce the promised up-front refusal today. Add the upload-specific check before `write-profile` changes the project. Keep the launch/deploy checks for alternate entry paths, but do not make the conversion guard depend on a separate chart whose fit scope remains open.

Evidence: **better-than-training**, repository findings reproduced in `emdash-scope-merged.md`, read 2026-10-15: `dev-build-emdash/scripts/write-profile.ts:466-479,614-649` writes the profile; `launch-core.ts:215-220` changes runtime before deploy prep; `issues/chart/emdash-convert-fit/CHART.md` has an open fit-scope fork. These are distinct mutation boundaries.
