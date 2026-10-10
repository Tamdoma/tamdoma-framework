# Implementation report: audit-errors

## What landed

Two commits on the `audit-errors` lane, base `5cb74c3c6`:

- `eff52f7f1` — fix(test): audit runner prints failure causes per fixture (worker unit 1, `brief-1.md`)
- `54b0d964c` — fix(shared): anchor video-intake binary resolution to project root (worker repair, `brief-2.md`)

## Changed files and reasons

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — added `FixtureFail`, `fail()`, `errorDetail()`, `capture()`, `printResults()`; `CaseResult` gains `detail?`. All 21 `.then` swallow sites deleted; every `'fail'` production converted to a labeled `fail(label)` throw inside `capture(name, …)`; helpers wrap their own bodies in `capture`; `--selfcheck` flag prints 4 synthetic results and exits non-zero.
- `.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` — new bun:test; spawns `bun run-fixtures.ts --selfcheck`, asserts PASS/FAIL lines, `error:`/`condition failed:` details, stack frames, non-Error throw, non-zero exit, stderr naming all failed fixtures.
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `binaryPath` now requires `path.join(PROJECT_ROOT, 'node_modules', pkg)` (PROJECT_ROOT = 4 levels above `import.meta.dir`). Old bare-specifier `require_('ffmpeg-static')` walked ancestors and resolved the parent checkout's `node_modules` inside leaf worktrees, making the D4 "project-local or fail" contract unreachable. Repaired per implement-issue check-repair rule (a `checks` failure not caused by the leaf diff).

## Done-criteria evidence

- **Criterion 1** (name + error message + stack on throw; name + failed condition otherwise; continue; non-zero exit naming every failed fixture): `bun test ./.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` → `1 pass, 0 fail, 13 expect() calls` (~0.2 s, sized seconds). Deliberate-break red (detail-print line commented out): `Expected to contain: "error: selfcheck boom"` → `1 fail`; restored → `1 pass`. Direct run: `bun run-fixtures.ts --selfcheck` → `PASS selfcheck-ok`, `FAIL selfcheck-condition` + `  condition failed: selfcheck label` + stack, `FAIL selfcheck-throw` + `  error: selfcheck boom` + stack, `FAIL selfcheck-nonerror` + `  error: selfcheck-string`; stderr `fixture failures: selfcheck-condition, selfcheck-throw, selfcheck-nonerror`; exit 1.
- **Criterion 2** (cleanup runs after a thrown fixture; no staged temp state): probe run — inserted `throw new Error('CRITERION-2-PROBE')` inside the `gate-menu-peer` fixture before its `finally`; full run printed `FAIL gate exempts a peer review with no menu-open P1 entry` + `  error: CRITERION-2-PROBE` + stack, the run continued, `fixture failures:` named it, exit 1, and `find .temp/test-audit-satellite-network -name '*gate-menu-peer*'` found nothing → `cleanupReviewNets()` ran through `capture`. Probe reverted; full run after revert: 137 `PASS`, 0 `FAIL`, exit 0 (~4 min, sized minutes). `.temp/test-audit-satellite-network/` afterwards holds only the pre-existing intentional sandboxes (`advance-phase/`, `batch-cap/`, `over-cap/`, `site-1/`, `.spec/`, `ledger.json`, config) — no `fixture-review-*` leftovers.

## Commands run (this lane, final head)

| Command | Result | Wall time |
|---|---|---|
| `bun test ./.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` | 1 pass / 0 fail / 13 expects | ~0.2 s |
| `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | 137 PASS / 0 FAIL / exit 0 | ~4 min |
| probe run (probe inserted, then reverted) | 1 FAIL with printed cause, exit 1, cleanup verified | ~4 min |
| `test_changed` (`bun install --frozen-lockfile` + `hooks:parity` + `contracts:verify`, `AKROGON_BASE=5cb74c3c6…`) | parity 23/23; `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio docs) | ~1 min |
| `test` (same two scripts per config) | same as above | ~1 min |
| `selftest` (`bun run hooks:selftest`) | **3491 pass / 0 fail** after repair | 183 s |

## Checks-failure repair record (video-intake C8)

- Leaf selftest (before repair): `(fail) video intake CLI and binary resolution > C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens` — `Expected: not 0` at test :635. Log: `$TMPDIR/audit-errors-leaf-selftest.log` (first run, 1 fail / 3490 pass).
- Base run per protocol: detached worktree at `5cb74c3c6` (`/tmp/akrogon-1000/audit-errors-b430aa9f8306/tmp.VikvogO0Q1`, removed after), `bun run hooks:selftest` → 3491 pass / 0 fail, exit 0. Log: `$TMPDIR/audit-errors-base-selftest.log`. Base is green; the failure is environment-coupled (leaf worktrees nest inside the repo and inherit the parent checkout's `node_modules`; the tmp base worktree has no ancestor `node_modules`).
- Mechanism proven: with the worktree's `node_modules/ffmpeg-static` renamed, `createRequire(script).resolve('ffmpeg-static')` returned `/home/ivan/Work/infra/tamdoma/framework/node_modules/ffmpeg-static/index.js`.
- Repair: `54b0d964c` — absolute-path require anchored at the worktree's own project root; missing package now throws `MODULE_NOT_FOUND` naming `node_modules/<pkg>`. C8 green after: 19/19 on the test file; full selftest green after.

## Checks status

- parity: PASS (23/23) · contracts: PASS (`contracts: ok`; warnings are pre-existing) · test/test_changed: PASS (same scripts) · selftest: PASS (3491/3491)
- No advisory checks configured. No credentials required. `merge_checks` (`framework:verify`) intentionally not run at implement per protocol.

## Known limitations

- Condition-fail labels are the checked expression text (single line); `FixtureFail` carries a stack too (informative, not required).
- `run-fixtures.ts` remains outside `skills:typecheck`'s file list; unlabeled `'fail'` returns are prevented by conversion convention + grep, not the type system.
- The u2 repair touches a file outside the plan's owned path (`video-intake-optimizer.ts`); done under the implement-issue check-repair rule since `hooks:selftest` blocks the lane and the defect violates the module's own D4 comment. Flagged for review.

## Unverified criteria

None. Both done-criteria have direct evidence above.
