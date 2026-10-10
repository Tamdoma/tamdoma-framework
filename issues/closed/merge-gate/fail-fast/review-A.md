# Review A: fail-fast

Base: `5cb74c3c6002f12a5d463e5728dd5763cd828188` — reviewed head: `45a9725a6` (lane `fail-fast`).
Diff: 4 files, +302/-8 (`.claude/hooks/scripts/run-verify-stages.ts` new, `package.json`, `verify-aliases.test.ts`, `run-with-root-state-guard.test.ts`).

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts` → 42 pass / 0 fail on the lane.
- `parity` check → 23/23. `contracts` check → `contracts: ok` (pre-existing warns). `test_changed` = parity + contracts → green.
- `hooks:typecheck` clean, `bun run lint` exit 0 (worker report; new script covered by tsconfig.hooks.json include).
- `selftest` check (`bun run hooks:selftest`) → 1 fail / 3497 pass — see Fix 1.
- Diff review: wrapper is stdlib-only, async spawn (signal traps fire), argv groups split on `--`; bun strips the first `--` after the script path (probed: `bun w.ts -- bun run X -- bun run Y` → argv `bun run X -- bun run Y`). `reachableScriptNames` still visits both stage names — closure tests green. Stage lines cover all brief outcomes: `exit_code=`, `signal=`, `not_run`, `did not run`.
- Test-Change trailers present on the commit for both edited test files.

## Docs / index

No AREA.md in the diff; `.claude/hooks/AREA.md` references `hooks:verify` behavior only (unchanged semantics). SKILL.md references to `bun run framework:verify` name the command, which is unchanged. No documented behavior changed.

## Findings

### Fix 1 — `hooks:selftest` blocks the leaf: C8 test cannot simulate dependency absence inside a nested worktree

- What fails: `video intake CLI and binary resolution > C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens` (`.claude/hooks/tests/video-intake-optimizer.test.ts:625`).
- Realistic source: `bun run hooks:selftest` run in the standard leaf worktree — `issues/worktrees/<slug>` nests under the registered checkout, so `createRequire`/`bun` module resolution in the spawned child walks ancestors and finds `ffmpeg-static` in `/home/ivan/Work/infra/tamdoma/framework/node_modules` even after the test renames the worktree copy. The test's expectation (renaming `<worktree>/node_modules/<pkg>` simulates absence) is contradicted by the real worktree environment. Code under test is not broken — the absence-simulation mechanism is.
- Evidence: leaf run 1 fail/3497 pass (`implementation/ff-leaf-selftest.log`); identical failure on detached base `5cb74c3c6` checked out under `issues/worktrees/` (1 fail/3490 pass, `implementation/ff-base-selftest.log`); worker's pristine non-nested worktree passed. Same test-name and same mechanism on base → red on base confirmed, and the red is a wrong expectation, so Fix rather than a failed stop.
- Consequence today: blocks `checks.selftest` for this leaf and every leaf whose worktree nests under the registered checkout — merge gate unusable from worktrees.
- Repair direction for B: make absence real rather than renamed — e.g. run the child with cwd/env so resolution roots do not reach the parent checkout (a child `NODE_PATH` cannot shrink resolution, so the reliable fix is pointing the child's package root elsewhere or neutralizing the ancestor copy for the duration), or skip-with-signal when the ancestor copy exists. Keep the assertion that the run fails naming the dependency and no PATH spawn happens.

### Nits

- N1: `parseStages` splits on every bare `--` token, so a future stage command containing a literal `--` (e.g. `bun run-x -- flag`) would split mid-stage. Deferred: no current stage contains one and the shape is enforced by literal test. Promoted to Fix if a stage legitimately needs `--` or a traversal-shaped false split ships.
- N2: spawn-error stages print `exit_code=1` with the real reason only on a stderr `[verify-stages]` line. Deferred: spawn failure is unreachable with a `bun` first token in this repo's usage; the signal/exit tokens still read correctly.
- `Test-Change:` trailers verified against `src/test-files.ts` path rule (both files under `tests/`).

## Verdict: fix

One Fix (the base-red selftest C8 wrong-expectation) blocks; the leaf diff itself is clean against plan D1-D7 and all four done-criteria have green fixture proofs.

---

## Re-check 2026-10-10 — head `137e23d60`

Leaf recovered to `check.review`. Re-check scope: repair diff `45a9725a6..137e23d60` = trailer-format commit only (adds design cites to the two `Test-Change:` trailers; zero code change). Verified via `git show --stat` and full-diff stat — still 4 files, +302/-8.

Environment change since first review: `ffmpeg-static`/`ffprobe-static` are absent from the parent checkout's `node_modules`, so C8's rename-of-worktree-copy now actually hides the packages; the ancestor-fallback defect that made the expectation impossible is gone.

Re-run: `bun run hooks:selftest` on the lane → **3498 pass / 0 fail** (178s), C8 included. Fix 1 is resolved by environment repair, not by diff change; earlier `fix` verdict superseded.

Earlier findings confirmed: diff unchanged and still clean; N1/N2 stand as Nits.

## Verdict: nits

All `checks` green on head `137e23d60` (selftest rerun 3498/0; parity 23/0 and contracts ok from first review — code unchanged since); every done-criterion has green fixture proof; no docs affected. Two Nits remain: `--`-tokenizer fragility (N1) and spawn-error `exit_code=1` token (N2).
