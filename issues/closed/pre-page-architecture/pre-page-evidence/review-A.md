# Review A: pre-page-evidence

Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`
Reviewed head: `cd46f69437a550f43e702dcf3dc53ac76400ec42`
Diff: 3 files — `verify-astro-architecture.js` (+[SKIP] skip mode, +8 self-test cases), `whole-skill-default.md` (+`--dist-root` on post-build command), `prohibitions.md` (two enforcement lines).

## Criterion check

- C1 (non-strict no --dist-root: source checks run, skip lines for dist assertion/21/29 counted): verified live — real CLI on the raster-gate fixture minus `dist/` and `.build-published.json` exits 0, prints three `[SKIP]` lines (dist assertion pre-banner, Check 21 block, Check 29 block) and `   3 check(s) skipped (no --dist-root)` in the summary. Case `pre-page-skip-mode` proves it; `pre-page-source-checks-still-run` proves a planted `src/data/pages.json` still fails exit 1 (skip mode does not gate source checks).
- C2 (`--strict` no `--dist-root`): `strict-still-requires-dist-root` — exit 1 `DIST_ROOT_MISSING`. Guarded: deliberate break shown red at planning.
- C3 (`--dist-dir`): `legacy-dist-dir-normal`/`legacy-dist-dir-strict` — `DIST_ROOT_LEGACY_FLAG` both modes. The leaf's own first revision had a real bug here (`--dist-dir` slipped past the skip gate); the fix (parse first, key the skip on `DIST_ROOT_MISSING` + flag absence) is the right shape — the legacy error always precedes the skip branch.
- C4 (post-build doc gains --dist-root, reaches checks; prohibitions directs both modes): `doc-postbuild-command-carries-dist-root` reads the doc line, asserts `--dist-root`, replays strict+dist-root on the built fixture → exit 0. `doc-prohibitions-directs-modes` asserts `dist-root`, `before Phase 10`, `after Phase 15` in the enforcement region — property assertion, not a verbatim pin.
- C5 (pre-page-gate.md byte-identical): `git diff --exit-code def6a2465a...HEAD` empty on head; file untouched.

## Diff review

- Skip branch keyed on `parseDistRoot`'s `DIST_ROOT_MISSING` code plus `!args.includes('--dist-root')` — bare `--dist-root` (malformed) errors before skip; `--dist-dir` errors first. `assertDistRoot` only runs when a distRoot was parsed — no null deref. `dist-dir.js` unchanged (shared by ~20 verifiers; leaf keeps its contract).
- Checks 21/29 call sites ternary-gate on `distRoot === null`; headers still print, `[SKIP]` lands inside each block so `blockOf` extraction works.
- Skips counted in a separate `skips` counter, not `failures`/`warnings` — correct: a skipped check is neither.
- Docs: `pre-page-gate.md` intentionally keeps no `--dist-root` (now-valid command). `post-build-gate.md` (checks 21/29 part of architecture-compliance gate) and `font-setup.md` (check 21 reads font-delivery.json) remain accurate — the gate passes `--strict --dist-root` and the checks still run when a dist-root is supplied. `SKILL.md` Prohibition 0 row still names the raster rule accurately. No AREA.md in diff.
- No model-choice step, no live/paid operation, no fixtures retained. Grant count: none launched.

## Evidence

- `implementation/check-impl-sb-arch-source-checks-1794988430039-848480.log` — 19/19 pass on head.
- `implementation/check-impl-sb-arch-selftests-1794988442523-848980.log` — full suite green.
- `akrogon verify` green on `927538fcd` (receipt in implementation/).
- Live replay of the pre-page command this pass (see above): exit 0, 3 [SKIP] lines, summary count 3.

## Nits

- N1. `pre-page-skip-mode`'s summary assertion `(run.output.match(/skipped/i) || [''])[0]` matches the first `skipped` line, which is Check 15's `plugin dependency check skipped` (informational `[PASS]`), not the `3 check(s) skipped` summary. The count itself is still proven by `skipLines >= 3` + exit 0, so the criterion holds; the assertion is just weak. Reproduce: read the check's own log. Promoted to a Fix only if a later run could pass with a wrong/missing summary count — today the three named `[SKIP]` assertions hold it.
- N2. The dist-assertion `[SKIP]` prints before the banner while the check skips print inside their blocks. Cosmetic ordering; the criterion names printed, counted lines, which hold.

## Verdict

nits
