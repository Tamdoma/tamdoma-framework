# Implementation report: verify-half-cores

Mode: `implement: inline` (serial-solo, no workers, no sub-briefs).

## Base, head, refresh

- Base (`AKROGON_BASE` from `akrogon config`): `73294f72b9915dae27eb89e448225b5b0cc9eb3b`
- Head: `0950078b25793d14d9cc55adf2eb64e0a9eff014` (`verify-half-cores: cap lanes at half the cores, stage the walk`)
- Refresh before first unit: `git fetch origin` succeeded; `origin/main` (`73294f72b9`) equalled the leaf head, so there was no rebase move and no outstanding work to commit first. Refresh repeated after the commit with the same result. No refresh moved the branch, so there is no prior/new base or head pair to record.
- Worktree clean at handoff. No slow (live, hours, or unknown-size) run was made; the full core suite is the land run's `merge_checks`, not run here.

## Changed files and reasons

- `.claude/hooks/scripts/verify-lanes.ts`: `parseLaneList` added, the one-lane-list pattern in a module that runs nothing on import (D5).
- `.claude/hooks/scripts/run-verify-stages.ts`: `parseLaneLimit` returns `max(1, floor(availableParallelism() / 2))` when `TAMDOMA_VERIFY_JOBS` is unset or empty and still throws on `0`, `-1`, `abc` before any stage (D3); `runStages` always asks `lanePlanFor`, which now reads `parseLaneList`; a non-matching stage (the walk, a non-matching core) runs as one untapped child (D4); `runStageTapped` and `teeStream` deleted with their last caller, `GATE_TAP` kept for lane-mode tapping (D6, D1).
- `.claude/hooks/scripts/check-verify-wiring.ts`: refuses a `framework:verify:core` that `parseLaneList` does not read as one parallel list, naming the script (D5, criterion 3).
- `package.json`: `framework:verify` gains `bun run test:blueprint-walk` as its own stage between cheap and core; `framework:verify:core` drops the walk prefix and is one `bun run --parallel --no-exit-on-error` list (D9).
- `.claude/hooks/tests/verify-aliases.test.ts`: K1 case matches `flag=1 resolved=...` instead of the first `resolved=` anywhere (D7); the "attribution works without TAMDOMA_VERIFY_JOBS" case deleted (D8). Trailer in the commit.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`: the "without TAMDOMA_VERIFY_JOBS every parallel lane starts without waiting" case deleted (D8). Trailer in the commit.
- `.claude/hooks/tests/scratch-root-inventory.test.ts`: seeds `test:blueprint-walk` beside `framework:verify:core` to keep exact prior coverage (D2). Trailer in the commit.

No doc changed: plan `## Docs` names none, and no doc text went stale (`.claude/hooks/AREA.md`'s scope-gate line remains true).

## Criterion proofs

Each green proof below ran on the committed head `0950078b25` unless stated. Breaks ran on the identical pre-commit tree and were reverted before committing.

### C1 (unset default caps at half, runs all, keeps failing exit) — recorded run

Command (throwaway script under seat `$TMPDIR`, never committed, fixture with half+4 lanes at 1200 ms, one lane exiting 7, `TAMDOMA_VERIFY_JOBS` unset, staged through the real `run-verify-stages.ts` by absolute worktree path):
`akrogon run-check --name criteria-head -- bun "$TMPDIR/criteria-half-cores.ts"`

```text
CRITERION1 PASS half=16 lanes=20 peak=16 ran=19/19 status=7 (want peak<=16, ran all, status=7)
check criteria-head: 0 .../implementation/check-criteria-head-1796927310012-53313.log
```

Red on base is in plan.md `## Red run` (`peak=20`).

### C2 (`TAMDOMA_VERIFY_JOBS=2` caps; `0`/`-1`/`abc` stop before any lane) — kept test

Command: `akrogon run-check --name c2-head -- bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts`

```text
(pass) TAMDOMA_VERIFY_JOBS caps running lanes, runs every lane and preserves the failing exit code
(pass) TAMDOMA_VERIFY_JOBS="0" stops the run before any lane starts naming the variable and value
(pass) TAMDOMA_VERIFY_JOBS="-1" stops the run before any lane starts naming the variable and value
(pass) TAMDOMA_VERIFY_JOBS="abc" stops the run before any lane starts naming the variable and value
 32 pass / 0 fail  Ran 32 tests across 1 file. [8.13s]
check c2-head: 0 .../implementation/check-c2-head-1796927307085-52428.log
```

Deliberate break (kept tests of this criterion, run once through `akrogon run-check`): `parseLaneLimit` ignoring a set value and returning half the cores made the caps case red (5 fail, including the signal cases that rely on `TAMDOMA_VERIFY_JOBS=1`); reverted before committing.

```text
(fail) root-state-guard > TAMDOMA_VERIFY_JOBS caps running lanes, runs every lane and preserves the failing exit code
check c2-break: 1 .../implementation/check-c2-break-1796927208054-46320.log
```

### C3 (wiring refuses a non-list core) — recorded run with one deliberate break

Walk prefix put back on `framework:verify:core`, then `akrogon run-check --name c3-wiring-red -- bun run check:verify-wiring`:

```text
wiring: framework:verify:core: not one bun run --parallel list
wiring: 1 violation(s)
check c3-wiring-red: 1 .../implementation/check-c3-wiring-red-1796927188392-45832.log
```

Prefix restored: `check c3-wiring-green2: 0` with `wiring: ok (752 tracked test files, 36 lanes)`, and the same wiring check is green inside `akrogon verify` on the committed head.

### C4 (walk once, between cheap and core; red walk stops core) — recorded run

Same throwaway script as C1, head run:

```text
CRITERION4-shape PASS stages=["framework:verify:cheap","test:blueprint-walk","framework:verify:core"] walkCount=1 coreHasWalk=false
CRITERION4-fixture PASS status=3 walkRan=true coreRan=false (want status=3 walkRan=true coreRan=false)
```

Red on base is in plan.md `## Red run` (no walk stage; walk inside core).

### C5 (verify-aliases passes with `TAMDOMA_VERIFY_JOBS=16` and unset, `CLAUDECODE` unset) — kept test, modified

Commands on the committed head:

```text
akrogon run-check --name c5-head-jobs16 -- env -u CLAUDECODE TAMDOMA_VERIFY_JOBS=16 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts
 25 pass / 0 fail  Ran 25 tests across 1 file. [3.68s]
check c5-head-jobs16: 0 .../implementation/check-c5-head-jobs16-1796927316958-53795.log

akrogon run-check --name c5-head-unset -- env -u CLAUDECODE -u TAMDOMA_VERIFY_JOBS bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts
 25 pass / 0 fail  Ran 25 tests across 1 file. [3.65s]
check c5-head-unset: 0 .../implementation/check-c5-head-unset-1796927320716-55305.log
```

Deliberate break: removing the runner's k1-stubs PATH prepend made exactly the K1 case red (24 pass, 1 fail); reverted before committing.

```text
(fail) the staged runner sets the K1 refusal surface for its lanes
check c5-break2: 1 .../implementation/check-c5-break2-1796927238797-48827.log
```

An earlier break form (commenting out the runner's flag assignment) stayed green because the bun test preload already sets that flag in the test process environment, so it proved nothing; the PATH break above is the recorded one.

### Adjacent kept test changed by D2

`akrogon run-check --name scratch-head -- bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts -t "no scratch root reachable"` on the committed head: 1 pass, `check scratch-head: 0`.

## Verify receipt

`akrogon verify` on the committed head `0950078b25` (runs the configured `checks.cheap` on a fresh checkout; no `merge_checks` run by this seat):

```text
verify setup: 0 .../implementation/check-setup-1796927325977-56857.log
verify cheap: 0 .../implementation/check-cheap-1796927334532-56857.log
verify leaf 0950078b25793d14d9cc55adf2eb64e0a9eff014: green
```

Wall time: the cheap stage's own lines in its log run to `hooks:typecheck | Done in 8.51s`; lane times inside the proofs above (C2 file 8.13 s, C5 file 3.65-3.68 s, C1 fixture two waves of 1200 ms lanes). No command was sized minutes, hours, or unknown before running except `akrogon verify` itself, which finished inside its single foreground wait.

## Known limitations

None for the criteria. The full `framework:verify` core suite was not run by this seat; leaf-scope `akrogon verify` covers the configured `checks` only, and the land run owns `merge_checks`.
