# Report: pre-page-evidence

Serial-solo run (one unit), implemented by A.

## Base / head

- Base (AKROGON_BASE): `def6a2465a33cdb69451fb8209fbc2a269073b07` — unchanged through the pass (`git fetch` showed no new origin/main commits; no rebase moves).
- Head: `927538fcd135ce23098d1195b6b2f28fffdda837` (two commits on top of base).

## Commits

- `cfbe3e3e73` test: pre-page no-dist-root skip-mode CLI cases for #647 — 8 new cases in `runSourceChecksSelfTest` (red at planning: 4 new cases failed, guards passed).
- `927538fcd1` fix: non-strict verify-astro-architecture runs without --dist-root (#647) — product change + the two doc edits.

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — `main()`: skip branch for absent `--dist-root` in non-strict mode (prints `[SKIP]` for the dist assertion, Check 21, Check 29; `skips` counter in the pass summary). `parseDistRoot`/`assertDistRoot` still run for every flagged or strict invocation, so bare `--dist-root`, `--dist-dir` and any `assertDistRoot` failure keep their named exits. `dist-dir.js` untouched per D2.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 18 post-build command gained `--dist-root <dist-path>`.
- `.claude/skills/dev-build-astro/libraries/prohibitions.md` — the two enforcement lines (134, 183) now direct the non-strict command before Phase 10 (page assembly) and the strict `--dist-root` command after Phase 15.

`pre-page-gate.md` untouched (criterion 5, paid-recording pin). `SKILL.md`, `verification-gates.json` unaffected — the architecture-compliance gate already passes `--strict --dist-root`.

## Implementation notes

- First implementation skipped `parseDistRoot` entirely when the flag was absent, which let `--dist-dir` slip through in non-strict mode (`legacy-dist-dir-normal` went red). Fix: `parseDistRoot` always runs; the skip branch keys on its `DIST_ROOT_MISSING` code plus flag absence, so the legacy-flag error precedes any skip. This is the traced condition D2 exists for.

## Proofs (all on head 927538fcd)

- `akrogon run-check --name impl-sb-arch-source-checks -- bun run test:sb-arch-source-checks` → exit 0, all 19 cases pass. Criteria 1-4 covered by cases: `pre-page-skip-mode` (C1), `pre-page-source-checks-still-run` (C1 source checks run), `pre-page-bare-flag-fails` (D2 malformed flag), `strict-still-requires-dist-root` (C2), `legacy-dist-dir-normal`/`legacy-dist-dir-strict` (C3), `doc-postbuild-command-carries-dist-root` (C4), `doc-prohibitions-directs-modes` (C4).
  Log: `implementation/check-impl-sb-arch-source-checks-1794988430039-848480.log`.
- `akrogon run-check --name impl-sb-arch-selftests -- bun run test:sb-arch-selftests` → exit 0 (regression: other self-test drivers + consumers of shared `main()`).
  Log: `implementation/check-impl-sb-arch-selftests-1794988442523-848980.log`.
- `akrogon run-check --name impl-criterion5 -- git diff --exit-code "$AKROGON_BASE"...HEAD -- .claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` → exit 0, empty diff (C5).
  Log: `implementation/check-impl-criterion5-1794988447878-849718.log`.
- `akrogon verify` on head → `verify leaf 927538fcd135ce23098d1195b6b2f28fffdda837: green`.

## Wall time

`test:sb-arch-source-checks` ~8 s; `test:sb-arch-selftests` ~2 min; `akrogon verify` ~20 min (whole checks set, sized unknown at plan → now measured minutes).

## Known limitations

- The skip-mode summary prints `[SKIP] … — dist assertion not run` before the banner rather than inside a numbered check block; the two numbered checks print `[SKIP]` inside their own blocks. Criterion 1's "a skip line for the dist assertion and for Checks 21 and 29" is met as printed, counted lines.
- `pre-page-gate.md` still documents no `--dist-root`; that is the intended behavior, not a stale doc.

## Unverified criteria

None. All five done-criteria have green proofs on head.

## check.fix — 2026-11-18

B's check.repair fixed F1 (`13dd652eb` reproduction + `22af4a042` product fix:
nullable `fontDeliveryCheck`/`rasterCheck` reads in the failure summary, skip
count emitted on both branches). A repaired the two handed items:

- F2: removed `doc-prohibitions-directs-modes` (prose matcher on model-written
  doc text, model-choice proxy). Criterion 4's doc reading recorded in plan.md
  `## Implementation notes`.
- F3: `pre-page-skip-mode` now asserts `skipLines === 3` and
  `N check(s) skipped` `=== 3`. Deliberate wrong count shown red:
  `check-fix-break-count-1794989015531-1186652.log` (also turns B's
  `pre-page-source-failure-summary` red — same summary line).
- Commit `8c861a5519` (Test-Change trailer citing review-B F2/F3).
- Rerun on head: `check fix-sb-arch-source-checks: 0
  implementation/check-fix-sb-arch-source-checks-1794989022595-1192047.log` —
  19/19 pass. `akrogon verify` on `8c861a5519250e2ca2616c5944556b7f6c812172`:
  green.
- Refresh: origin/main still `def6a2465a`; no rebase needed, 6 commits ahead.

## check.fix — 2026-11-18 (red merge ending)

- Rejected run: `akrogon verify --attempt 1b964816-85d5-428b-aa2d-3385c79a5b39`,
  recorded command `bun run framework:verify`, base `def6a2465a33cdb69451fb8209fbc2a269073b07`,
  head `8c861a5519250e2ca2616c5944556b7f6c812172`. Failing output: four EmDash
  route cases, `GET https://registry.npmjs.org/js-base64/-/js-base64-3.9.7.tgz - 404`
  during fixture `bun install` (retry run `089132f6`; first run's homepage-design
  timeout passed on retry).
- Reproducing command (narrowest failing, per review-B): `bun run test:emdash-routes`
  via `akrogon run-check --name fix-emdash-routes` on the same base/head.
- Rerun result: **green** — 15 pass / 0 fail across the three files
  (`check-fix-emdash-routes-1794991101198-2121867.log`, wall ~125 s). The 404 was a
  transient registry miss; the leaf diff touches no EmDash path, no dependency, no
  install config. No repair needed; no commits this pass.
- `akrogon verify` receipt on head `8c861a551` already green from the implement
  pass (whole checks set); the reproducing command's rerun is the merge-ending
  proof.
