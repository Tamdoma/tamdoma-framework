# Implementation report: capture-review-reuse

Serial-solo run (plan: one cohesive change, no workers). Base `6cb1c73dfedeaa57f95de7e7539980a9bb616a5c`, head `d2a5d5d335`.

## Changed files

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — Buffalo f772a0b07 reuse port adapted to C2/C4/D1: required `opts.dependsOn`; `priorPass` (key + capture_id-bound clean review + re-hash on disk); per-route `reused`/`prior_review`; `capture_id` sha over `build_id`, every route's `verdicts.key()` (C2) and every capture's PNG+JSON hash; `capture_ids` keeps reviewed + new id; dependsOn = self, page-measure, static-http, browser-owner index + reaper, mockup-types, `opts.dependsOn`; settings carry the launched browser's `binaryPath` (`"stub"` when null, C4).
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — `designInputs` (five handoff keys + `finished-site-review.md`) passed as `dependsOn`; stdout `CAPTURED <path> <n> ran=<n> reused=<n>`.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — the six #793 hunks only (manifest shape, `reused: true` definition, judge `reused: false` only, `capture_id` in site-review.json, binding sentence, `reused=<n>` coverage_basis). Buffalo's dev-assemble/redirect hunks not ported (already on main, repair-loop-closure scope).
- Tests (committed before product code): `fbfa9dc08a` new `site-capture-reuse.test.ts` (criteria 1–6 + mirror + wiring); `26a0b8ed94` stdout expectation, `dependsOn: []`, stub-capture manifest assertions with `Test-Change` trailers.

## Criterion proofs

1. **reused:true + prior_review on unchanged rebuild** — `bun test --isolate ./.claude/skills/test-verify/test/site-capture-reuse.test.ts`, head `d2a5d5d335`: 7/7 pass, incl. every route `reused:true`, `prior_review` verbatim, `capture_ids` = [reviewed, new]. `check capture-reuse: 0`.
2. **HTML-only → one page** — same run: `/about` `reused:false`, 3 siblings `reused:true`.
3. **non-HTML/checker/settings/design input/checklist → every route** — same run: shared-CSS edit → all `reused:false`; mirrored CLI cold `ran=4` → warm `ran=0` → mirrored site-capture.ts, mockup-types.ts, finished-site-review.md and handoff `component_library_path` edits each → `ran=4 reused=0`; static dependsOn/settings/CLI wiring case passes. Settings clause per brief note D (constants proven by helper tests; `browser` identity traced through `JSON.stringify(settings)`).
4. **not clean → no reuse** — same run: fail verdict, operator finding, absent route, tampered PNG each → that route `reused:false`, sibling carried.
5. **C2 capture_id** — same run: byte-identical captures after a checklist edit → `capture_id` differs, all `reused:false`; next run still refuses the stale review.
6. **carried ids / dead reviewer** — same run: run 2 reused, no run-2 review written, run 3 still `reused:true` with run 1's `prior_review`.
7. **unchanged behavior + new fields** — `bun run test:meta-content-coverage` head `d2a5d5d335`: 80 pass / 0 fail across 11 files (45.7 s, includes real-browser storefront captures) `check meta-content-coverage: 0`; `bun test --isolate ./.claude/hooks/tests/finished-site-review.test.ts`: 26/26 `check fsr-stub: 0`; `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts`: 15/15 `check site-capture: 0`; `bun test --isolate ./.claude/skills/test-verify/test/file-format-capture.test.ts`: 2/2 `check file-format: 0`.

## Checks

`akrogon verify` on head `d2a5d5d335`: **green** (`verify leaf d2a5d5d335ebc60a6e434cf82b33b82dc2bee257: green`). `bun run skills:typecheck` clean during work.

## Refresh

Branch rebased onto `origin/main` `6cb1c73df` twice (before first unit and before proofs); base unchanged, no conflicts.

## Known limitations / unverified

- The reviewing model's carry of `prior_review` and `capture_id` write (the md is a model-facing input) stays unproven until `site-review-rerecord` re-records the two finished-site-review recordings under grant N1 (model-choice line; plan D7/D8).
- `browser` settings field: stub-vs-real store separation traced through `JSON.stringify(settings)`, not exercised (a real-browser store pair needs a paid browser run; helper-proven mechanism).
- `captureSlug` collisions and `priorPass` reviewed-dir carry: recorded-only exclusions per design.

## Grants

None used (`grants: []`, no paid or live operations).

## check.fix (2026-11-21)

Branch refreshed before repair: prior base `6cb1c73df`, new base `05b4d7a1b2` (rebase replayed all five leaf commits; prior reviewed head `d2a5d5d335`, handed-off/repaired head `5900ddc766`).

B's `Handed to A` items, both repaired by A:

- **F1 (criterion 3, proof correction)** — `rerunsEverything` in `site-capture-reuse.test.ts` now calls `writeMirroredReview()` after each rerun so every recapture is caused by its own edit, not a stale review. Break evidence: a no-op `mockup-types` edit kept reuse and failed `ran=4` (`check checkfix-f1-break: 1`), green at `check checkfix-f1: 0`. Commit `6d6a521d21` (`Test-Change` trailer).
- **F2 (criterion 4, missing case)** — added a stored measured-JSON tamper beside the PNG tamper. Break evidence: deleting `priorPass`'s `json_sha256` comparison turned the case red (`check checkfix-f2-break: 1`), green at `check checkfix-f2: 0` (8/8). Commit `5900ddc766` (`Test-Change` trailer).

B repaired F3 itself in `1b0158864a`/`2d667f8ca1` (browser keyed by `realpath(binaryPath)` + CDP `Browser.getVersion`).

Proofs rerun on `5900ddc766`: `check checkfix-meta-content: 0` (81/81, 60.3 s), `check checkfix-fsr: 0` (26/26), `check checkfix-f2: 0` (8/8, includes B's F3 case). `akrogon verify` on `5900ddc766`: green.
