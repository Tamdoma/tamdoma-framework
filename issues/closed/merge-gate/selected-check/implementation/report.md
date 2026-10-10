# Implementation report: selected-check

Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188` — Head: `581ebe617` on branch `selected-check` (2 commits).

## Changed files and reasons

- `.claude/workflow/scripts/run-test-changed.ts` (commit `44298cb28`): `NON_CHANGE_PREFIXES` (`issues/`, `learnings/`) filter inside `selectScripts`; empty effective set selects nothing; `Selection` gains `changed` + `causes`; `runCli` runs `bun run framework:verify:core` once when the selection equals all 141 candidates; partial selection prints `  <name> <- <paths>` / `(always)`; select-all prints the effective changed paths including unowned ones.
- `.claude/workflow/scripts/run-test-changed.test.ts` (same commit): new cases — empty set selects nothing (replaced the old all-selected expectation, authorized by brief criterion 5a), issues/+learnings/ exit 0 nothing selected (pure + real run), issues/+owned selects the owner and prints the causing path, select-all runs the core alias without executing the leaf `test:all` absent from core (alias fixture), every real `package.json` leaf resolves an owner. `test-changed-ownership.json` unchanged — no unowned real script.
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (commit `581ebe617`): in-branch repair under brief (B). `binaryPath` now requires `require_.resolve(pkg)` inside this checkout's `node_modules`; a nested worktree previously imported the main checkout's `ffmpeg-static`, so the C8 missing-package test could not fail. Fail-first evidence: C8 `(fail)` at leaf before the fix (checks-selftest-rerun.log), `(pass)` after; manual hide run prints `requires the 'ffmpeg-static' package: resolved outside this checkout: …/node_modules/ffmpeg-static/index.js` and exits non-zero.

## Done-criteria → evidence

1. Owned-folder run selects folder suites + `always`, prints causing paths: `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` 13 pass (cases: owned-folder, issues+owned prints `.claude/skills/dev-cf-workers-deploy/scripts/new-check.ts`, dirty/untracked). Live owned-folder run: `bun run-test-changed.ts --repo $TMPDIR/tc-owned-run --ownership …/test-changed-ownership.json` on a clone with `.claude/skills/test-verify/criterion7-fixture.ts` → `running 19 of 141 leaf scripts`, 7 scripts ` <- .claude/skills/test-verify/criterion7-fixture.ts`, 12 `(always)`. Wall time **6.3s**.
2. Empty/issues/learnings selects nothing exit 0: tests `empty set` (pure `selected: []`) and `changes only under issues/ and learnings/ exit 0 with nothing selected`. Green.
3. Unowned path runs `framework:verify:core` parallel: test `select-all runs the framework:verify:core alias, not the leaf list` — output contains `$ bun run framework:verify:core` and `bun.lock`, `all-leaf-ran` absent. Live select-all run in this worktree (diff touches `.claude/workflow/scripts/`, unowned → select-all): `test:changed: all 141 leaf scripts selected by:` + both changed files, then `$ bun run framework:verify:core` → `$ bun run --parallel --no-exit-on-error …`. Wall time **468s** (log `select-all-final.log`).
4. Unowned registered script fails naming `test-changed-ownership.json`: existing test `unowned leaf script exits non-zero naming it before running` green; real-scripts test `every leaf script in the real package.json resolves an owner` green — 141 leaves, 0 unowned.
5. One select-all + one owned-folder run with wall times: select-all 468s (above), owned-folder 6.3s (above).

## Commands run

- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` — 13 pass 0 fail.
- `tsc --noEmit -p tsconfig.hooks.json` — 0 errors (rerun after repair).
- `AKROGON_BASE=5cb74c3c6 bun run hooks:parity` — 23 pass 0 fail.
- `bun run contracts:verify` — `contracts: ok` (24 warnings, identical at base — pre-existing).
- `AKROGON_BASE=5cb74c3c6 bun run hooks:parity && bun run contracts:verify` (test_changed command verbatim) — exit 0.
- `bun run hooks:selftest` — green at base (`base-selftest.log`, ST_EXIT=0); leaf run 1 red on 4 tests (size-fit ×3, C8 ×1); C8 fixed by `581ebe617`; final leaf run (312s) red only on the 3 size-fit cases, all of which pass standalone (`bun test ./.claude/hooks/tests/batch-size-fit.test.ts` 22 pass) — `git init -q` inside `makeSizeFitCopy` failed only under the parallel-run load (loadavg ~50-58 from sibling worktrees). Classified load flake, not leaf-caused: leaf diff touches no file these tests read.
- `AKROGON_BASE=5cb74c3c6 bun run test:changed` (select-all, this worktree) — exit 1, wall 468s, and earlier run exit 1, wall 621s. Selector behavior correct both times; the red comes from constituent suites, not the selector.

## Red-investigation records (base-run rule)

- `test:motion-probe`: red in BOTH leaf select-all runs AND at base `5cb74c3c6` (`base-motion-probe.log`, identical `MISMATCH reveal/reveal-section after.visible: expected true, got false`, MP_EXIT=1). Base defect, unrelated to this leaf.
- `test:cf-workers-deploy` `(fail) pinned Wrangler bundles…` + unhandled missing-dist error, run 1 under loadavg ~58: green at base (`base-cf-workers-deploy.log` CF_EXIT=0) and green on leaf rerun (`leaf-cf-rerun.log`, 352 pass 437s). Load flake.
- Leaf selftest reds: C8 → real defect, fixed in-branch (see repair). size-fit ×3 → load flake (standalone green, base green).
- The red select-all exits are not leaf check failures: the failing members are base-red (motion-probe) or load flakes (cf-workers run 1). `checks` commands are green.

## Known limitations

- `test:motion-probe` is red at base `5cb74c3c6`; any select-all run exits 1 until it is fixed. The selector propagates this correctly.
- Sibling leaf `cheap-checks`/`fail-fast` land `issues/config.yaml` check edits as a door step; the new `selected` check is intentionally absent from this worktree's `issues/config.yaml` (design exclusion).

## Unverified criteria

None. All five done-criteria have green evidence.

## Selector failure proof — check.repair B, 2026-10-10

Reviewed and final code head: `581ebe6172af541bf0764c5adecc26e70c0b5227`. Evidence lives in `implementation/check-repair-B/` beside this report. No production code or assertions changed during this repair.

- Failure before fix: created a temporary detached checkout at the final head, installed dependencies with the configured locked `bun install --frozen-lockfile`, and replaced only `run-test-changed.ts` with `git show 5cb74c3c6002f12a5d463e5728dd5763cd828188:.claude/workflow/scripts/run-test-changed.ts`. The final-head test file remained unchanged. `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` exited 1, with 8 pass and 5 fail (`selector-before.log`). Failures covered the empty-set assertion, excluded-path selection, excluded-only CLI run, excluded-plus-owned CLI run, and alias CLI run. This proves the tests reject the old selector behavior.
- Deliberate break: restored the final-head selector, then replaced its one core spawn argument list `['run', 'framework:verify:core']` with `['run', '--sequential', '--no-exit-on-error', ...selection.selected]`. `bun test ./.claude/workflow/scripts/run-test-changed.test.ts -t 'select-all runs the framework:verify:core alias'` exited 1, with 1 fail and 12 filtered tests (`selector-broken-alias.log`). The actual CLI executed `test:all`, producing `all-leaf-ran`, and the existing assertion rejected it. The announced alias line was unchanged, so this failure proves actual dispatch rather than an output label.
- Restoration: restored the selector from the final head with `git show HEAD:.claude/workflow/scripts/run-test-changed.ts`; `git diff --exit-code` succeeded. The full test file then exited 0, 13 pass and 0 fail (`selector-restored.log`). Removed the temporary checkout and its temporary files after preserving these logs.
- Final checkout: `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` exited 0, 13 pass and 0 fail (`selector-final.log`). Both tests and code remain at the reviewed head.

The review's required selftest concern was also resolved at this head: the full configured selftest exited 0 with 3491 pass and 0 fail in 276.57s, as recorded in review-B.md. Earlier red selftest attempts above are investigation history, not the final check result.

After this evidence repair, all five configured checks passed at the same head: parity (23 pass), contracts (`contracts: ok`), test (parity + contracts), test_changed (required base guard + parity + contracts), and selftest (3491 pass, 0 fail, 231.77s). Each check ran the configured locked dependency installation first. Logs are `check-repair-B/{parity,contracts,test,test_changed,selftest}.log`; each command exited 0. The checks used `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188`. No merge check ran. Restored only the tracked `test-bsf-scripts-batch/SKILL.md` fixture that batch-scripts.test.ts overwrites and deletes during selftest; final worktree status and `git diff --check` are clean.
