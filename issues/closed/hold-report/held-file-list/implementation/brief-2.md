# Brief U2: sweep writer + four print points

Worktree: `/home/ivan/.akrogon/worktrees/framework/held-file-list-u2` (detached at the lane HEAD after U1 landed — the held-list core in `step-commit.ts`, `hook-state-core.ts`, `git-ops.ts`, `hook-state.ts` and the reader script exists and its six tests pass). Commit your chunk there; return the commit ID.

## 1. Goal

Implement plan.md decisions D5 and D7 for leaf `held-file-list`: the record sweep feeds `held_files` from every deleted dispatch record, and the four print points emit the live list.

## 2. Acceptance criteria

The planned tests are the contract. You write and edit no test.

- `.claude/hooks/tests/held-files.test.ts` — the remaining red tests now pass:
  - `C2: the record sweep lists every deleted record's evidence, other phases included`
  - `C2: auto-advance keeps the completion's own hold reason through the sweep`
  - `C5: disabled config writes no entries from either writer`
  - `C6: the completion notice carries the live list at drain; a bare drain stays empty`
- `.claude/hooks/tests/step-commit-baseline.test.ts` — the whole file passes, including `C2b` and `C3b` (the spawned advance-phase stdout carries the held path).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — `C2: decide's sweep lists every deleted record's evidence, records of other swept phases included` passes; the file's other 125 tests stay green.
- `.claude/hooks/tests/checkpoint-skip.test.ts` — `C6: the checkpoint hook output carries the live held list; an empty list prints nothing` passes; the file's other 15 tests stay green.

If a planned test stays red once your code is correct, return a mismatch naming test and expected-vs-actual; never edit a test.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `deleteBlueprintPhaseRecords` (~line 740: the function that deletes phase records; your sweep lives inside it, same `state` it already holds), `commitSourcesFor` import already present.
- `.claude/hooks/infrastructure/step-commit.ts` — the U1 `applyHeldFiles`/`readLiveHeldFiles` exports and `HeldEntryInput` shape; read the landed code, not the plan text.
- `.claude/hooks/infrastructure/step-baseline.ts` — `commitSourcesFor(record, declaredRootsFallback)` semantics (~line 102): frozen files and unproven roots per record.
- `.claude/hooks/infrastructure/walk-receipt.ts` — `blueprintHandoffForRecord`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `takeCompletionNotices` (~line 996): it wraps `mutateHookStateStrict`; append held lines only when pending notices exist (a bare call must stay `[]`). `step-commit` already imports `hook-state-tracking`, so lazy-`require` `readLiveHeldFiles` inside the function — a static import creates a module cycle.
- `.claude/workflow/scripts/advance-phase.ts` — `main()` `advanced` case (~line 989): after the `commitStepOutputs` block, print each `readLiveHeldFiles().lines` to stdout, one per line.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpoint` (~line 140) and `handleCheckpointOverride` (~line 214): after `controls.resolveCheckpointGate` returns `resolved`, fold `controls.readLiveHeldFiles().lines` into the same `writeHookSpecificOutput` `additionalContext` the decision message writes (one write, message + held lines).
- `.claude/hooks/tests/` — the test files above for the exact assertions.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `hook-state-checkpoint.ts` — inside `deleteBlueprintPhaseRecords`, for each deleted dispatch record: if `loadGitConfig().enabled` (import `git-config`; it reads YAML, no git call), compute `commitSourcesFor(record, resolveStepOutputs(blueprintHandoffForRecord(record)))` and feed `applyHeldFiles(state, entries, false)` with reason `'commit pending at phase close'`, step = `record.work_identity?.phase ?? handoff.phase`, skill = `record.skill`, commit_key = `dispatch:${key}:${record.opened_at}`. Every `frozen` file → `kind:'file'` entry; every unproven root → `kind:'root'` entry. `replace:false` so the completion's own hold reasons survive (the phase commit later overwrites where it holds). Do not change the deletion logic or the `deleted` return.
- `hook-state-tracking.ts` — `takeCompletionNotices`: after building the pending lines, if `pending.length > 0`, lazy-require `readLiveHeldFiles` from `./step-commit` and append its `.lines`. Signature stays `string[]`; an empty held list adds nothing.
- `advance-phase.ts` — `main()` `advanced` case after the commit block: `for (const line of readLiveHeldFiles().lines) process.stdout.write(line + '\n')`. Import through `../hooks/infrastructure/hook-state` (check how the script imports today).
- `userprompt-controls.ts` — in `handleCheckpoint` resolved branch and `handleCheckpointOverride` resolved branch: `const heldLines = controls.readLiveHeldFiles().lines;` then `additionalContext: heldLines.length ? message + '\n' + heldLines.join('\n') : message`. `HookStateControls` is `typeof import('../infrastructure/hook-state')`, so the facade re-export U1 added is already on it.

Landed U1 interfaces you consume (verify against the real code first): `applyHeldFiles(state, entries, replace)`, `readLiveHeldFiles(): { entries; lines }`, `HeldFileEntry`.

## 5. Do-not, reasons and exceptions

- Do not change `commitStepOutputs`, `readLiveHeldFiles`, `applyHeldFiles` semantics, or `HeldFileEntry` — U1 landed them and its six tests pin them; exception: a revised brief.
- Do not run git inside `deleteBlueprintPhaseRecords` — it executes inside the progression lock (`withProgression`/`withLeaseLock`); `commitSourcesFor` reads only record/handoff fields and `loadGitConfig()` reads YAML — no git call allowed; exception: none.
- Do not statically import `step-commit` from `hook-state-tracking` — module cycle; use a lazy `require` inside `takeCompletionNotices`; exception: none.
- Do not write or edit tests — a red or wrong planned test returns as a mismatch.
- A planned test that is wrong or stays red once your code is correct: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons restated: the sweep writes under the existing lock with no new IO class; the notice stays notices-scoped so prompt routing is untouched; print points read one shared helper so the format never forks. The only exception to any rule here is a revised brief from A.

## 6. Ordered steps

Advisory: about 5 files, under 18 turns.

1. `hook-state-checkpoint.ts`: sweep write inside `deleteBlueprintPhaseRecords` with the `loadGitConfig().enabled` guard (C2, C5).
2. `hook-state-tracking.ts`: `takeCompletionNotices` held lines (C6 notice).
3. `advance-phase.ts`: stdout print after the advanced commit (C3b).
4. `userprompt-controls.ts`: checkpoint output held lines (C6 checkpoint).
5. `bun install` (flock) then run the commands below; iterate until green.

## 7. Commands

Run only these (through `akrogon run-check --name u2-<label> -- <cmd>`):

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, before tests)
- `bun test ./.claude/hooks/tests/held-files.test.ts`
- `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts`
- `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts`
- `bun test ./.claude/hooks/tests/checkpoint-skip.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

All named tests green, typecheck clean, your commit on the worktree HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
