# Implementation report: ended-child-shell-evidence

Serial-solo run (every wave holds one unit). Plan followed without deviation; no mismatches.

## Changed files

- `.claude/hooks/infrastructure/effort-evidence.ts` (`111df70cf1`, W1 U1) — `LegacyLaunch` gains `kind`; new exported `OpenLaunch`; `inspectWorkerTranscript` returns `openLaunches` (the same post-notice-closure launch set as records: kind, label, recorded host task id) and derives `launches` from it. Label-based Bash checks rekeyed to `kind === 'bash'`; return-shape doc comment updated.
- `.claude/hooks/scripts/recheck-completion.ts` (`be531ddada`, W2 U2) — `proveAbsentChildTerminal` gains `workerStopTasks` (the same `tasks` `rejudgeLatestWorkerStop` already reads, passed through the judge closure). When the child's terminal is `ended` with open launches: an absent snapshot refuses naming `worker stop recorded no background_tasks snapshot`; otherwise open `bash` launches with a recorded `taskId` not listed in the snapshot are dropped (match on `id` alone); survivors keep the open-launch refusal. Function doc comment and header replay paragraph updated.
- `.claude/hooks/tests/pruned-child-replay.test.ts` (`43a4e59f48`, committed at plan.synthesis before product code, `Test-Change:` trailer) — `ended-launch-bash`, `ended-launch-bash-noid`, `ended-launch-agent` variants; `shell-c1`/`shell-c2`/`shell-c3` tests. During the plan's break procedure the `shell-c2` loop was rewritten to the file's `ended-c3` collector pattern so every row is observed under one run; same assertions.

## Refresh

- Rebased `ended-child-shell-evidence` onto `origin/main` before first unit: prior base `64464c54e`, new base `5cb70a9afb`; test commit replayed to `43a4e59f48`. Upstream delta touched none of the owned or test files.

## Proof results

- Criterion 1: `ended-shell` green — `shell-c1` completes, proof records `failed-terminal` + transcript sha. Command: `akrogon run-check --name 'ended-shell' -- bun test --timeout=240000 ./.claude/hooks/tests/pruned-child-replay.test.ts` on `be531ddada`: `check ended-shell: 0 .../check-ended-shell-1794164544021-914941.log` (18 pass, ~5s).
- Criterion 2: same run — `shell-c2` all five rows refuse naming child + launch (absent-snapshot row names `background_tasks snapshot`).
- Criterion 3: same run — `shell-c3` refuses the Agent launch; existing `launch-bash`, `launch-bash-final`, `offer-unknown`, `unparseable-ts`, `at-stop`, `ended-late`, `ended-c5` rows hold unchanged.
- Criterion 4: `akrogon run-check --name 'fts' -- bun test --timeout=120000 ./.claude/hooks/tests/fork-terminal-stop.test.ts` on `be531ddada`: `check fts: 0 .../check-fts-1794164566483-920932.log` (25 pass, ~21s) — live `handleSubagentStop` path unchanged.
- Deliberate break on the committed implementation (plan step 2): membership check dropped → the three listed-id rows and the `noid` row complete (`status=0`), `snapshot absent` still refuses; reverted before commit. `check ended-shell-break: 1 .../check-ended-shell-break-1794164519448-893523.log`.
- `bun run hooks:typecheck` — clean.
- `akrogon verify` on `be531ddada` — `verify leaf be531ddadaee73a850122ef4c96bfd4447ad3ea1: green` (covers `checks.cheap`).

## Criterion → proof mapping

| Criterion | Proof | Result |
|---|---|---|
| 1 ended child + snapshot minus id → completes failed-terminal | `shell-c1` in `ended-shell` | pass |
| 2 listed id / absent snapshot / no id → unresolved | `shell-c2` in `ended-shell` | pass |
| 3 agent launch, end_turn, handback + other refusal shapes | `shell-c3` + existing `launch-bash*`, `offer-unknown`, `unparseable-ts`, `at-stop`, `ended-late`, `ended-c5` | pass |
| 4 live stop + worker's own launches unchanged | `fts` suite + unchanged `criterion-4`/`ended-c*`/`trailer-c*` rows | pass |

## Known limitations

- Fixture snapshot shape is hand-written from one observed host payload (`{id, type:"shell", status}`), as recorded in plan.md; the `ended` terminal fixture remains #466's hand-written `stop_sequence` shape.
- No live or paid stages; no grants consumed; no env values required.

## Notes for review

- Matching is on `id` alone by design (listed under any `status`/`type` refuses); `type` is carried for fidelity only.
- Base/head: base `5cb70a9afb`, head `be531ddada` (3 commits: test, inspector records, judge rule).
