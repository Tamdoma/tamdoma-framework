# Worker brief 1 — motion-probe-lane U1: package.json lane move + core measurement

Worktree: `/home/ivan/.akrogon/worktrees/framework/motion-probe-lane-u1` (detached at 20930221e).

## 1. Goal

Apply plan D1 (move `test:motion-probe` out of `framework:verify:rest-a` into
a direct member of `framework:verify:core`) and run the D3 measurement that
decides keep/revert per D4: 3 `bun run framework:verify:core` runs on the
unedited manifest, 3 on the edited one, same worktree, same deps, then commit
the edit only when the median longest lane got shorter.

## 2. Acceptance criteria

1. 3 before runs and 3 after runs of `bun run framework:verify:core`, each
   captured to a log file under `$(mktemp -d)`, each log containing one
   `<lane> | Done in <n>s` line per direct core member (6 lanes before, 7
   after: the heavy four + `test:motion-probe` on after, plus
   `framework:verify:rest-a`, `framework:verify:rest-b` both sides).
2. `bun run test:motion-probe` exits 0 once before and once after the edit;
   both exits recorded.
3. Keep decision committed as ONE commit touching only `package.json`;
   revert decision leaves `package.json` restored via `git checkout --
   package.json` and zero new commits. Either way the decision table (6
   longest-lane times, medians, verdict) is reported with the log paths.
4. `bun run hooks:parity && bun run contracts:verify` green at the end.

## 3. Read-first

- `package.json:158-166` of your worktree — the three script bodies.
- `ponytail.md` in this skill folder.
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-flow/motion-probe-lane/plan.md` (D1–D4 are the binding decisions).

## 4. Change list and needed interfaces

- `package.json`: in `framework:verify:rest-a` (line ~165) delete the token
  `test:motion-probe` (it sits between `test:motion-coverage` and
  `test:mockup-prefix`); in `framework:verify:core` (line ~164) insert
  `test:motion-probe` after `test:audit-satellite-network`, before
  `framework:verify:rest-a`. JSON stays one line per script, valid.
- Interfaces: `bun run --parallel` prints `test:motion-probe | Done in 41.2s`
  style lines; the longest lane is max over those. Median of 3 = middle value.
- Shared test resource: the whole machine — never run two core runs at once;
  do nothing else heavy while one runs. Depends on: nothing (HEAD already
  carries the updated lane test).

## 5. Do-not

- Do not edit `verify-aliases.test.ts` or any other file; only
  `package.json`. Reason: lane membership is the leaf's only product change.
  Exception: none — a needed extra edit is a mismatch.
- Do not write a test, runner, or timing script; `bun run`'s own `Done in`
  output is the measurement. Reason: design locks "no new runner".
  Exception: a missing `Done` line after one rerun is a mismatch, not a
  script-writing task.
- Do not commit on any state except the keep decision; do not amend
  20930221e. Do not run `git rebase`, `git reset`, or remove the worktree.
- Do not compare wall-clock of the whole `bun run` invocation; the decision
  uses only per-lane `Done` numbers (longest lane per run, then median).
  Reason: plan D2.
- Do not treat a non-zero `framework:verify:core` exit as a broken run —
  `--no-exit-on-error` means a red lane still completes all lanes; the run
  is broken only when a `Done` line is missing for a direct member or the
  process was killed. Reason: lane outcomes and lane times are separate
  facts. Exception: two consecutive runs missing `Done` lines → mismatch.
- Restated: scope is one file plus measurements; any surprise returns a
  mismatch with evidence instead of a scope change.

## 6. Ordered steps

Setup: `cd` your worktree, then
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Long commands: a core run takes ~4–7 min on a quiet box, observed >15 min
under load — wrap each run in `timeout 3600`, background+poll, so a harness
cutoff never orphans a run mid-measurement. A run killed by your own
timeout/wrapper is an invalid run, not a mismatch: rerun it. Never kill a
run that is still producing a log — wait on its exit and read the log
after.

Machine exclusivity: before EVERY core run, verify no other
`framework:verify:core` process is alive on this machine outside your own
session (`pgrep -af 'framework:verify:core'` and compare PIDs). If another
seat's run is in flight, poll every 60 s until the machine is quiet, then
start. Never signal, stop or touch another seat's process. If the machine
stays contended for 90 min of polling, return a mismatch citing machine
contention with the pgrep evidence.

TMPDIR: your inherited TMPDIR
(`/home/ivan/.akrogon/scratch/framework/motion-probe-lane-<id>`) is too
long for Chrome's singleton socket — `verify-motion-coverage.js
--self-test` (inside `test:motion-coverage`, rest-a) hangs forever at 0%
CPU with no Chrome child. Prefix every probe and core run with
`TMPDIR=/tmp ` so Chrome launches. A core run hung inside a member this
way is an invalid run: kill your own run's process tree (pkill -TERM -P on
your run's own PIDs only — never another seat's), discard its log, rerun
with TMPDIR=/tmp.

1. `mkdir` a run log dir under `$(mktemp -d)`; record its path (AC1).
2. Before side: `bun run test:motion-probe`, record exit (AC2). Then 3×
   `bun run framework:verify:core`, output to `core-before-1.log` … `-3.log`,
   sequential (AC1, AC2).
3. Edit `package.json` per section 4.
4. After side: `bun run test:motion-probe`, record exit. Then 3×
   `bun run framework:verify:core` → `core-after-1.log` … `-3.log` (AC1, AC2).
5. Extract per-lane `Done` times from all 6 logs; compute longest lane per
   run, median of 3 each side (AC3).
6. Median-after < median-before → `git add package.json &&
   git commit -m "perf(core): move test:motion-probe to its own core lane"`
   then report commit ID. Else `git checkout -- package.json` and report
   revert.
7. `bun run hooks:parity && bun run contracts:verify`; paste results (AC4).

Advisory size: 1 file, ~8 commands; the bulk is run waiting, not edits.

## 7. Commands

Changed-test command (AKROGON_BASE supplied):

```
AKROGON_BASE=349c15739585da00e78163c615d080cc279e940f bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when: all 6 logs exist with complete `Done` sets, probe exits
recorded, decision applied (commit ID or revert) and reported, changed-test
command green. Report the full 6-run table: lane times per run, longest per
run, medians, verdict.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
