# Review A: ended-child-shell-evidence

Base `5cb70a9afb`, reviewed head `be531ddada` (3 commits: `43a4e59f48` tests, `111df70cf1` inspector records, `be531ddada` judge rule).

## Verification evidence

- `check ended-shell: 0 .../check-ended-shell-1794164544021-914941.log` — 18 pass on head; `shell-c1` proves criterion 1, `shell-c2` rows prove criterion 2, `shell-c3` + existing rows prove criterion 3.
- `check fts: 0 .../check-fts-1794164566483-920932.log` — 25 pass on head; criterion 4 live path unchanged.
- `check ended-shell-break: 1 .../check-ended-shell-break-1794164519448-893523.log` — B1 on the committed diff flips the listed-id rows green; guards discriminate.
- `bun run hooks:typecheck` clean; `akrogon verify` → `verify leaf be531ddada: green` (covers `checks.cheap` and the full hooks suite, including `phase-advance-replays.test.ts`, the only other `inspectWorkerTranscript` consumer).
- Reported run record matches the leaf's `check-*.log` files; no grants, env or paid stages.

## Findings

Reviewed the whole diff against plan D1–D7, the brief's four done-criteria and the design's exclusions:

- `openLaunches` carries exactly the post-notice-closure launch set `launches` already reports; `launches` is derived from it, so both stay byte-identical for every existing caller (`legacyTerminalEvidence` keeps `inspection.launches`; the only other consumer is a test file). D2 honored.
- The `ended` branch refuses an absent snapshot naming it, drops only `kind==='bash'` launches with a recorded `taskId` absent from the snapshot by `id` alone (any status/type), and keeps Agent/id-less/listed launches refusing — matching D3/D4 and brief criteria 1–2. Non-ended shapes reach the identical refusal set (criterion 3).
- `workerStopTasks` is the same `tasks` `rejudgeLatestWorkerStop` already reads and passes to `evaluateAgentStopBefore`; the worker's own shell rule and live path are untouched (D7, criterion 4).
- `RecoveredChildProof` needed no change; `failed-terminal` mapping already existed (D5).
- Refusal strings retain the existing prefix (`child <id> transcript has open launches: <labels>`); the absent-snapshot detail appends a clause, satisfying "names the child and its open launch."
- Docs: code-adjacent comments updated (header replay paragraph, function doc, inspector doc, test preamble). `.claude/hooks/AREA.md` names neither the child judge nor open-launch detail at this level — documented behavior unchanged.
- `Test-Change:` trailer on `43a4e59f48` names the file, what was added and that no existing expectation changed; the collector-pattern rewrite inside `shell-c2` touches only a new case.
- One deliberate simplification noted and accepted: snapshot entries without `id` can't match a recorded `taskId` (`undefined === string` is false) — correct.

No Fix. No Nit held.

## Verdict

`ready`
