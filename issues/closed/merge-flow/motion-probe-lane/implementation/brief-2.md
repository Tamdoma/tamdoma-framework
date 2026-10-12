# Worker brief 2 — motion-probe-lane F1: re-measure keep/revert on the 8-lane schedule

Worktree: `/home/ivan/.akrogon/worktrees/framework/motion-probe-lane-u2` (detached at f325a605c).

## 1. Goal

Repair review F1: the keep decision must be measured on the REFRESHED
schedule. `test:playback-probe` is already a direct `framework:verify:core`
member on this head and stays on both sides. Only `test:motion-probe`
membership varies: before = inside `framework:verify:rest-a`, after =
direct core member. 3 full-core runs per side, medians decide keep/revert
per plan D4.

## 2. Acceptance criteria

1. 3 before runs + 3 after runs of `bun run framework:verify:core`, each
   captured to a log under `$(mktemp -d)`, each with a complete top-level
   `Done` set: before side = 7 direct lanes (`test:render-satellite`,
   `test:variant-review`, `test:cf-workers-deploy`,
   `test:audit-satellite-network`, `framework:verify:rest-a`,
   `framework:verify:rest-b`, `test:playback-probe`); after side = 8
   (those plus `test:motion-probe`).
2. `bun run test:motion-probe` exit 0 once before and once after; exits
   recorded.
3. Keep: ONE commit touching only `package.json`. Revert: ONE commit
   touching exactly `package.json` (restore rest-a membership, drop the
   direct member) AND `.claude/hooks/tests/verify-aliases.test.ts`
   (remove `'test:motion-probe'` from `heavyLanes`) — the two restores
   are one scheduling decision; commit message ends with trailer
   `Test-Change: .claude/hooks/tests/verify-aliases.test.ts F1 revert — restored expectation for unchanged scheduling`.
4. Full 6-run lane table + medians + verdict reported with log paths.
5. `bun run hooks:parity && bun run contracts:verify` green at the end.

## 3. Read-first

- `package.json:164-166` of your worktree.
- `ponytail.md` in this skill folder.
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-flow/motion-probe-lane/plan.md` — D1–D4 binding, plus the two `## Implementation notes` dated 2026-10-11 (this F1 scope, TMPDIR/exclusivity rules).
- Prior-run logs for the format: `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-flow/motion-probe-lane/implementation/logs/` (old base, informational only).

## 4. Change list and needed interfaces

- Before side is the CURRENT file with `test:motion-probe` removed from
  the core member list and inserted back into `framework:verify:rest-a`
  between `test:motion-coverage` and `test:mockup-prefix`. After side is
  the file exactly as committed (HEAD state). Edit accordingly.
- `bun run --parallel` prints `<lane> | Done in X.Xs` per direct member;
  longest lane = max per run; median of 3 = middle value.
- Shared test resource: whole machine. Before EVERY core run:
  `pgrep -af 'framework:verify:core'` — exclude your own session PIDs; if
  another seat's run is alive poll every 60 s until quiet, then start.
  Never signal another seat's process. 90 min of continuous contention →
  mismatch with pgrep evidence.
- Depends on: nothing; HEAD is already the final test state.

## 5. Do-not

- Do not edit files other than `package.json` (and on revert only,
  `verify-aliases.test.ts` heavyLanes). Reason: leaf owns only lane
  membership. Exception: none — extra needed edits are a mismatch.
- Do not write tests, runners or timing scripts; bun's `Done` output is
  the measurement. Do not compare whole-invocation wall time.
- Do not commit except the single keep or revert commit; do not rebase,
  amend, or remove the worktree.
- Do not treat a non-zero core exit as a broken run — `--no-exit-on-error`
  lets all lanes finish; a run is broken only when a direct member's
  `Done` line is missing or the process was killed. Two consecutive
  broken runs → mismatch, not a third guess.
- Do not run without `TMPDIR=/tmp ` prefixed — your inherited TMPDIR is
  too long for Chrome and hangs `verify-motion-coverage.js` inside
  rest-a forever (killed the previous worker's run).
- Restated: scope is the measured membership decision; surprises return a
  mismatch with evidence, never a scope change.

## 6. Ordered steps

Setup: `cd` worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Every run command below gets `TMPDIR=/tmp ` prefix and `timeout -k 20 3600`
wrapping; background+poll is fine. Never kill a run still writing its log;
a run killed by your own wrapper is invalid — rerun it.

1. `mkdir` log dir under `$(mktemp -d)`; record path.
2. Before side: FIRST edit `package.json` to the before shape (section 4),
   verify `pgrep` quiet, then `bun run test:motion-probe` → record exit.
   Then 3× `TMPDIR=/tmp timeout -k 20 3600 bun run framework:verify:core`
   → `core-before-{1,2,3}.log`, sequential with pgrep gate before each.
3. Restore `package.json` to HEAD (`git checkout -- package.json`).
4. After side: `bun run test:motion-probe` → record exit. Then 3×
   `TMPDIR=/tmp timeout -k 20 3600 bun run framework:verify:core`
   → `core-after-{1,2,3}.log`, same gates.
5. Extract top-level `Done` times for all runs; compute longest per run,
   median per side.
6. Decide: median-after < median-before → keep → `git status` clean means
   the committed state already matches; still make ONE commit ONLY if
   package.json differs from HEAD (it shouldn't after step 3 — so on keep,
   report `no new commit; HEAD f325a605c already carries the move`). On
   revert → edit both files per AC3 and commit once with the trailer.
7. `bun run hooks:parity && bun run contracts:verify`; paste results.

Wait — ordering fix for AC3/commit cleanliness: on keep you may commit
nothing; if the before-side edit left the tree dirty, `git checkout --
package.json` restores it. Report the verdict either way.

Advisory size: 1–2 files, ~8 commands; bulk is sequential run waiting.

## 7. Commands

Changed-test command (AKROGON_BASE supplied):

```
AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when: 6 valid logs with complete `Done` sets, probe exits recorded,
verdict applied per AC3, changed-test command green, full table reported
with log paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
