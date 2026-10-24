# Review A: satellite-review-pinned-modules

Base: `bce7309df` (origin/main). Reviewed head: `f8c2c5d5c`. Commits: `38efd054d` (planned red tests), `64a9392c8`, `7d998dae4`, `f8c2c5d5c` (implementation, cherry-picked worker commits).

## Verdict

`ready`

## Evidence checked

- Plan conformance: every D1–D8 decision landed as written — `pinned_modules` unit field (D1), single resolution path via `resolveRendererVersion` + `loadVariantModuleTable` (D2), `CAPTURE_CONTRACT_VERSION` "4" (D3), membership check before `ASSIGNMENT_CONFLICT` inside `assignments.length > 0` (D4), `REVIEW_MODULE_NOT_PINNED` message naming site/slot/module/version/`renderer_upgrade` (D5), sync `mergeReviewFindings` with `pinned` param (D6), doc directions + no ids (D7), `review-doc-modules.test.ts` deleted (D8).
- Read the full diff (`git diff bce7309df...HEAD`): 6 files, no scope creep; `resolveRendererVersion` called without `upgrade` in both prep and verify, mirroring `applyReviewRepair` (one-table rule).
- Criterion proofs re-verified on head in report: `check-criterion-pinned` (4/4), `check-criterion-resume`, `check-criterion-doc` (16/16), `check-skill-suite` (53/53 + full run-fixtures), `akrogon verify` green receipt.
- Code-quality pass: `pinned.get(siteId)!` matches the file's existing `reviews.get(siteId)!` convention and the caller populates for every failed review (peers fail earlier at `PEER_REVIEW_STALE`); `emitUnits` re-derives `unitFor` so resume handoffs carry live `pinned_modules`; gate iterates `finding.slots` over all five `VARIANT_SLOTS` so a `hierarchy` proposal is still judged against the pinned table even though the doc hands only the four proposal slots.
- Test discipline: new cases read real frozen tables via `loadVariantModuleTable` (no hand-copied lists); the pre-pin fixture recomputes the '3' fingerprint over real hashed inputs and drives `evaluateAttempt` end-to-end; the in-table merge guard case stays green.
- Doc surfaces: `rendered-satellite-review.md` keeps every rubric token; grep of `.claude/**.md` finds no remaining module-id enumerations; `batch.reads` correctly untouched (`pinned_modules` is a field, not a path); no `AREA.md` in the diff; blueprint/index claims unchanged.
- `Test-Change` trailers: 3 across the branch — run-fixtures, verify-rendered-review.test.ts, and the deleted `review-doc-modules.test.ts` — each with its source/reason; phase move accepted them.

## Findings

None.

## Notes (non-blocking)

- `profile-repair.test.ts` 'regression F3' red in the full dev-render-satellite dir run is recorded in `implementation/report.md` as pre-existing: identical failure on `38efd054d` (pre-deletion) and `f8c2c5d5c`, cause is photo-gate fixture-root caching, outside this leaf's files and criteria. Not a `checks` command; the merge stage's `verify` covers it equally on base. One retry ran; judgment agrees it's unrelated.
