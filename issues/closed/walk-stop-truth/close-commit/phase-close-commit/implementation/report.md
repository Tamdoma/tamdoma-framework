# Implementation report: phase-close-commit

## What landed

A phase close (including `to === 'completed'`) now commits every changed,
blocklist-filtered path under the closing slot's declared roots. The
`phase_close` hold that staged root/file holds is gone; `held_files` entries
remain evidence, pruned by liveness once the close commit lands them.

## Commit lane

- Base `AKROGON_BASE`: `31ce50938f`
- Final commit: `491bb88b8c`
- Working tree: clean at report write; worker worktrees removed.

| commit | unit | change |
|---|---|---|
| `cb19de40db` | plan (A) | `phase-close-commit.test.ts` committed red |
| `089351448a` | U1 | `collectClosingRoots` + shared closing predicate; `deleteBlueprintPhaseRecords` returns swept roots, loses the close-time `stageDeletedDispatchFiles`; `commitPhaseClose` in `step-commit.ts`; checkpoint site commits post-write; `closingRoots`/`commitPhaseEnteredAt` on `GateTransitionOutcome`; re-export in `hook-state.ts` |
| `fa55f50cc0` | U2 | posttool-core: advanced `CheckedProgression` carries the fields; `processBlueprintProgression` commits on both lease/direct paths before `emitCheckedProgression` |
| `296aa975c1` | U3 | advance-phase: advanced `AdvanceDecision` carries the fields; `decide` collects inside `withProgression` incl. `--manifest` `output_dir` union; `main()` commits before `renderHeldPrint` |
| `668470f109` | U4 | repairs in `step-commit-baseline.test.ts`, `held-files.test.ts`, `phase-advance-decisions.test.ts` (Test-Change trailers) |
| `491bb88b8c` | A | `step-commit-retry-ownership.test.ts` repairs: held-but-declared pages now commit at the close sweep; T3d asserts the dropped page stays out because it sits outside every swept record's roots |

## Proofs

- `akrogon verify` → receipt `044d27fd-0f3d-4692-8c28-286104178ecc`, tree
  `0c9372dd…` == HEAD tree. Cheap suite green; logged
  `implementation/check-cheap-1795468892939-3858018.log`.
- `akrogon run-check --name leaf-tests -- bun test --isolate --timeout=30000`
  on the seven touched test files → **223 pass, 0 fail**
  (`check-leaf-tests-1795468859880-3849255.log`). Criterion file: 5/5.
- `bun run hooks:typecheck` clean (runs inside `checks.cheap`).

## Mismatches vs plan (worker reports + corrections)

- Plan said `isGitRepo()` exists; repo has no such helper. Implemented per
  design: enabled config → live `git rev-parse` inside `commitPhaseClose`.
- Plan's suite-repair list named `hook-state-rewind.test.ts` (does not exist);
  real suites are `manual-phase-close.test.ts` and
  `step-commit-retry-ownership.test.ts`. The first needed no change; the
  second needed A-level repairs after U4 (9 tests) — done and committed.
- All failures are now **green on the final commit** (not shipped-known):
  this leaf's post-rebase lane passed `akrogon verify` fully.

## check.fix, 2026-11-23

B reviewed `4f2ce15b09`: repaired F3 (sweep-return assertions in
`close-attempt-records.test.ts`, `bcb7339a98`) and F4 (positive direct-mode
retry-transfer case, `d5d40042e8`); handed F1 and F2 to A.

### Refresh

Prior base `31ce50938f`; rebased the branch (incl. B's two repair commits,
rebased to `af37f8d858` and `6ba2d6bba7`) onto `origin/main` `889c3e2cb7`
(`AKROGON_BASE` refreshed). Reviewed base `31ce50938f`, reviewed head
`4f2ce15b09`; handed-off base `889c3e2cb7`, handed-off head `6ba2d6bba7`,
repair head `a160eb7ce`.

### A's repairs

- Repro tests committed first at `f81db8eb9` (R6 batch dir+items, R7 staged
  rename): both red on the head — R6 `?? out-batch/notes.md`, R7
  `D  out-r/old.md` (`check-repro-r67-1795470186541-3076065.log`).
- F1 `ef6fa7570b` (worker u5 `6abb4a19`): `closingRecordRoots` unions
  `outputs.deliverable_dir` with baseline/item roots — a batch handoff
  sweeps its declared directory.
- F2 `288947f864` (worker u6 `68c3332f`): `gitStatusIndexAbsent` enumerates
  rename origins and staged deletions; `commitPhaseClose` filters every
  enumerated path by `isUnderRoots` and sends index-absent paths to
  `commit --only` only (`git add` rejects them). Covers `git mv` both
  directions and staged `git rm`.
- `a160eb7ce` test fix: `git mv` needs the destination directory (real git
  behavior the repro hit); `mkdir` added, trailer cited.

### Proof

- `check fix-suite`: 240 pass / 0 fail across the 8 touched/affected files
  incl. `close-attempt-records.test.ts`
  (`check-fix-suite-1795471062891-1189789.log`). R6+R7 green
  (`check-repro-r67-1795471045619-1152051.log`).
- `akrogon verify` on `a160eb7ce`: green (fresh receipt; cheap suite
  incl. hooks:typecheck).

### Notes

Pre-existing `[step-commit] git add` warnings appear when a file is moved
out from under a declared root before completion; behavior unchanged by
this leaf.

## check.fix round 2, 2026-11-23

B re-checked `a160eb7ce` and handed two repeated defects back with red
probes: F1 — the dir union still treated item paths as sweep roots
(outside-dir item committed, violating criterion 2); F2 — a C-quoted
rename origin (`caf\303\251`) produced a mojibake pathspec and aborted the
whole close commit.

### Refresh

Branch rebased onto `origin/main` `ebf3f03b6c` (AKROGON_BASE refreshed).
Reviewed base `889c3e2cb7`, reviewed head `a160eb7ce`; handed-off base
`ebf3f03b6c`, handed-off head after rebase `073dbe0dbd`, repair head
`3a061ec93`.

### A's repairs

- Repro tests committed red-first at `7faaf4c35`: R8 (item outside dir +
  item-only handoff) and R9 (C-quoted rename origin). Red output:
  `check-repro-r89-1795471851426-3443121.log`.
- F1 `4368d31ea`: `closingRecordRoots` returns `[deliverable_dir]` or `[]`;
  item paths are step-commit candidacy only.
- F2 `9b4e61a81` (worker u7 `5ad12445c9`): single `-z --no-renames`
  porcelain read in `gitStatusRawPaths`; rename splits into raw `D `+`A `
  entries; index-absent paths route to `commit --only` only; every path
  filtered by `isUnderRoots`; `gitStatusIndexAbsent` removed.
- `ae3406443` fixture repairs: retry-ownership blueprint fixtures declare
  `deliverable_dir: rt-<label>`; T3d's dropped page relocated outside the
  dir; R8's no-dir half asserts on a sibling file (the declared item still
  commits through the step commit); held-files C2 and
  phase-advance-decisions C2 declare their held-out dirs.

### Proof

- `check fix-suite`: 242 pass / 0 fail across the 8 files
  (`check-fix-suite-1795472266289-448999.log`); R8+R9 green
  (`check-r2-suite-1795472179981-14590.log`).
- `akrogon verify` on `3a061ec93`: green.

## Semantics note

Held-but-declared pages are swept: `held_files` keeps the reason; the
liveness check drops it after the commit. A page under *no* swept record's
roots (T3d) stays uncommitted — matches criterion 2.
