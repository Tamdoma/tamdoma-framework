# Review A: legacy-shell-notice

Base `c71f316ec`, reviewed head `a060d7beb` (branch `legacy-shell-notice`, 4 commits). Diff: `effort-evidence.ts` (+152/−25) and `phase-advance-replays.test.ts` (+247/−27 through a renamed assertion). `akrogon verify` green on the reviewed head (`check-cheap-1792446709725-960233.log`).

## Checks against plan and brief

- D1–D5 implemented as written: signature unchanged, sole caller `legacyTerminalEvidence` untouched, launch labels unchanged, task id read from the launch's tool_result via `Command running in background with ID:` (the open plan question resolved per D3), notice must be attributed `isMeta` host task-notification with `status === 'completed'` positioned after launch and before the final `SubagentHandback` call.
- D4 tail: `handbackMessage` now requires the last attributed entry to be the final call's `toolEndsTurn` successful result. Verified on p12: the worker's post-handback resume yields `handbackMessage: null` — correct per Q1's tail requirement, and p12 still refuses via the open Agent launch.
- All four done-criteria carry tests: C1 completed through the real `recheck-completion.ts` on the unchanged p10 fixture; C2's 14 synthetic variants all unresolved with correct naming; C3 Agent launch stays open with a completed notice inserted; C4's 46-case suite (stop handler, drain, suspended/killed replays, effort) green.
- `Test-Change:` trailers present on all three commits touching the test file, each citing its change.
- No doc/index pointers affected: `.claude/hooks/AREA.md` describes the terminal rule at the right altitude and names no changed function.

## Findings

None at Fix level. Nits:

- N1: `launches` filter keys on `label.startsWith('Bash background task')` instead of a `kind` field — string-coupled but the label is produced at one site lines above; cosmetic.
- N2: `launchResultTaskId` returns the first recorded task id for a tool_use id; ids are unique per call in practice, so the first-match is fine.

## Verdict

ready
