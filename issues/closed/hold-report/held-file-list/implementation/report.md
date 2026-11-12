# Implementation report: held-file-list

Pass: implement, slot A, attempt 2 (resumed). Base `be597f3f52`; head `e08bb7c7fa`.

## Refreshes

- Lane refreshed onto current main before wave 2: prior base `84e53c1e11`, new base `be597f3f52`; prior head `6396371775` (test commit `59094afca4`), rebased head `19d95238e3` (test commit `0eaf99c714`). No conflicts. Upstream touched `advance-phase.ts`, `phase-advance-decisions.test.ts`, `invoke-contract.md` — wave-2 surfaces; brief anchors re-verified after rebase. Stale u2/u3 worker worktrees (created at prior head, no worker output) removed and recreated at the new head; both removed after their commits landed.

## Units

- U1 (held-list core: `held_files` strict-owned field, `applyHeldFiles`/`recordHeldFiles` funnel write, `readLiveHeldFiles` pruning reader + `gitLsFilesTracked`, `held-files.ts` reader script, `printHolds` removed): landed in the prior pass as `19d95238e3` after rebase. Prior proof logs: `check-u1-c1`, `check-u1-c3`, `check-u1-c4`, `check-u1-reader`, `check-u1-typecheck`, `check-u1-lane`, `check-u1-install` under `implementation/`.
- U2 (sweep writer + four print points): delegated to worker `held-file-list-u2` per `brief-2.md`; worker commit `daf2489cb1` cherry-picked as `31ecbb52e3`. Worker ran `bun test` on `held-files` (10/10), `phase-advance-decisions` (128/128), `checkpoint-skip` (16/16), typecheck clean; `step-commit-baseline` 12/13 — the red was a wrong planned expectation, corrected by A (below).
- U3 (docs: `admin-project-status/SKILL.md` restart check, `invoke-contract.md` relay points): delegated to worker `held-file-list-u3` per `brief-3.md`; worker commit `263131e15d` cherry-picked as `80a53481b8`. `check u3-diff: 0` kept the diff (`check-u3-diff-*.log`).

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData.held_files` + `HeldFileEntry`, preserved by `preserveStrictOwnedState` (criterion 3).
- `.claude/hooks/infrastructure/step-commit.ts` — `applyHeldFiles` pure transform, `recordHeldFiles` wrapper, `commitStepOutputs` hoisted holds + `finally` write on every exit, `readLiveHeldFiles` pruning reader, `printHolds` removed (D2, D4, D6).
- `.claude/hooks/infrastructure/git-ops.ts` — `gitLsFilesTracked` (D6).
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-export.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `deleteBlueprintPhaseRecords` writes every deleted record's `commitSourcesFor` evidence as 'commit pending at phase close' with `replace:false`, guarded by `loadGitConfig().enabled` (D5).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `takeCompletionNotices` appends live held lines on a real drain only; lazy require (cycle).
- `.claude/workflow/scripts/advance-phase.ts` — held lines on stdout after the advanced commit (D7a).
- `.claude/hooks/userprompt/userprompt-controls.ts` — held lines folded into the checkpoint `additionalContext` in both handlers (D7c).
- `.claude/hooks/scripts/held-files.ts` — new runnable reader command (H6).
- `.claude/skills/admin-project-status/SKILL.md`, `.claude/workflow/orchestrator/invoke-contract.md` — one line each naming the reader command and relay points (D8).
- Tests: `held-files.test.ts` (new), `step-commit-baseline.test.ts`, `phase-advance-decisions.test.ts`, `checkpoint-skip.test.ts` per plan.

## Commands run

- `akrogon run-check --name lane-install` — `check lane-install: 0` (flock + bun install, no changes).
- `proof-held-files` head `15be2f9270` — `check proof-held-files: 0`, 10/10.
- `proof-baseline` `15be2f9270` — `check proof-baseline: 0`, 13/13.
- `proof-decisions` `15be2f9270` — `check proof-decisions: 0`, 128/128.
- `proof-checkpoint-skip` `15be2f9270` — `check proof-checkpoint-skip: 0`, 16/16.
- `proof-step-commit-suite` `15be2f9270` — `check proof-step-commit-suite: 0`, 18/18 (first run exit 1 was a path-filter mistake: `bun test <path>` without `./` searched instead of running; corrected rerun green).
- `proof-typecheck` — `check proof-typecheck: 0`, clean.
- `akrogon verify` head `15be2f9270` — red: `cheap` lint found 3 errors, all in leaf files (`??=` assignment-in-expression in `step-commit.ts`; two implicit-any `let result` in `held-files.test.ts`). Cause in the leaf diff, repaired (commit `e08bb7c7fa`), no known-red path needed — the `--known-red` run reported `fail` on the earlier red head only.
- `akrogon verify --known-red` on `15be2f9270` — `fail` (base `be597f3f52` holds a whole-green row; the lint errors were this leaf's).
- `proof-held-files-2`, `proof-baseline-2` on `e08bb7c7fa` — both `check ...: 0` after the lint fix (transform + test file changed).
- `akrogon verify` head `e08bb7c7fa` — `verify leaf e08bb7c7fa…: green`.

All wall times minutes-or-less per run; logs cited above under `implementation/`.

## Criterion → evidence

- C1 (every hold reason class lands in the list): `held-files.test.ts` C1 fixtures — green in `proof-held-files*`; what commits and outcomes asserted unchanged.
- C2 (sweep evidence survives record deletion): `held-files` C2 ×2, `step-commit-baseline` C2b (two-record checkpoint phase), `phase-advance-decisions` C2 — all green.
- C3 (stale snapshot race): `held-files` C3 — green (strict-owned preserve).
- C4 (liveness exits/stays): `held-files` C4 — green (manual commit drops, staged/ignored/bytes-changed keep, missing-once then gone, root cases, committed-then-edited stays out).
- C5 (disabled config): `held-files` C5 — green.
- C6 (four print points, silent when empty): `step-commit-baseline` C3b advance stdout, `checkpoint-skip` C6, `held-files` C6 notice drain + reader command — all green.

## Test corrections (A's exceptions)

- `step-commit-baseline.test.ts` C2 line 302 (`15be2f9270`, `Test-Change:` trailer): `toBeUndefined()` on the committed file contradicted plan D5 — the sweep lists every deleted record's frozen files as 'commit pending at phase close' evidence; held-files C2 auto-advance asserts the same shape. Corrected to assert the reason; returned by the U2 worker as a mismatch with instrumented evidence.
- `held-files.test.ts` lint annotations (`e08bb7c7fa`, `Test-Change:` trailer citing biome noImplicitAnyLet): two `let result` gained `StepCommitResult`; no expectation changed.

## Grant count lines

No grants; no paid or model operations. Worker commands consumed no paid sessions.

## Known limitations / unverified criteria

- None. All six done-criteria have green proof on head `e08bb7c7fa`; `cheap` verify green on the same head.

## check.fix pass (repairs from review-B, head `2604dde085` → `ee56902b25`)

Refresh: `git fetch` clean; branch already on `origin/main` tip, no rebase needed, `AKROGON_BASE` unchanged (`be597f3f52`).

- B repaired F2 itself (`b171f65362` reproduction red-first, `2604dde085` product fix) and handed F1 and F3 to A.
- F1 (retry-ownership stderr assertions): commit `ee56902b25` migrates 11 `captureStderr` hold assertions to `held_files` reads; `Test-Change:` trailer cites review-B F1 and the removed `printHolds` producer. `check cf-retry-ownership: 0` (13/13) and `check cf-step-commit-glob: 0` (44/44 across the four `step-commit*.test.ts` files the repair named).
- F3 (deliberate-break proof): performed and reverted, logs kept:
  - strict-owned `held_files` clause removed → `check db1-strict-preserve: 1` (C3 red, reverted);
  - file liveness reduced to exists-on-disk → `check db2-exists-liveness: 1` (C4 red, reverted);
  - disabled guards removed in funnel + sweep → `check db3-disabled-guards: 1` (C5 red, reverted);
  - `check db-restored-c345: 0` restored green on the same command set.
- `akrogon verify` on committed head `ee56902b25`: `verify leaf ee56902b25…: green`.
- Criterion-proof reruns: B's `b-repair-*` table covers every criterion proof on head `2604dde085`; this pass changed only `step-commit-retry-ownership.test.ts`, which is no proof input, so earlier green proof stands per the implement-end rerun rule.

Before → after commits: `e08bb7c7fa` → `ee56902b25` (A's repair commit; B's are `b171f65362`, `2604dde085`).
