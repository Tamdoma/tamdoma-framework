# Brief 2: U2 log-read gate removal

## 1. Goal
Remove the `pending-log-read` rule, its counter, pending-log state and the read acknowledgment from product code, and make legacy hook state holding those keys load with no effect. Plan decisions D8, D9, D10, D12 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/outcome-delivery/plan.md`. U1 (result notice and delivery) has already landed on your starting HEAD.

## 2. Acceptance criteria
1. C4: this prints nothing (exit 0 of the negated grep):
   `git grep -nE 'pending_log_read|PendingLogRead|pendingLogRead|read_acknowledg|ReadAcknowledg|updateToolCallCount|tool_calls_since|clearPendingLogRead|findMatchingPendingLog|isMatchingPendingLog|pending-log' -- .claude ':!*.jsonl' ':!.claude/hooks/tests/posttool-skill.test.ts' ':!.claude/docs' ':!.claude/workflow/*.md' ':!.claude/workflow/orchestrator'` (docs are U3's, run in parallel).
2. C2: after a completion, Read and Skill calls are neither warned nor refused, and no pending entry, counter or acknowledgment is written.
3. C3 (D9): `normalizeHookState` and `persistHookStateUnlocked` in `hook-state-core.ts` delete `pending_log_reads`, `pending_log_read` and `read_acknowledgments`, following the existing `last_routing_decision` retired-key handling there. A legacy file loads, the keys are invisible after load, the next write drops them.
4. A killed run emits INFO code `killed-run-no-log` (renamed from `pending-log-cleared-missing`), same message and fields.
5. `bun run hooks:typecheck` passes and the whole hook suite passes.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/infrastructure/hook-state-core.ts` (`normalizeHookState`, `persistHookStateUnlocked`, the `last_routing_decision` precedent, `updateToolCallCount`, `PendingLogReadState`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` pending-log block (~lines 1063-1246 and 1422-1441; positions may have moved after U1)
- `.claude/hooks/infrastructure/hook-state.ts` re-exports and docblock
- `.claude/hooks/infrastructure/enforcement/engine.ts`, `rules/pending-log-read.ts`, `.claude/hooks/infrastructure/gates.ts`, `.claude/hooks/types/index.ts`
- `.claude/hooks/pretool/pretool-read.ts` (:82), `.claude/hooks/index.ts` (:167), `.claude/hooks/posttool/posttool-read.ts`
- `.claude/hooks/posttool/skill-completion.ts` `recordSkillLog`, `clearKilledSkillRun`; `.claude/hooks/posttool/posttool-skill.ts` header comment
- `.claude/workflow/scripts/run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `record-satellite-write-stage.ts`
- `.claude/hooks/selftest-timings.json`
- Tests already updated by A: `.claude/hooks/tests/posttool-skill.test.ts` (last two cases are C2/C3), `hook-state.test.ts`, `posttool-read.test.ts`, `_locked-mutation-helper.ts`.

## 4. Change list
Owned paths: every non-test, non-doc path matched by criterion 1, i.e.
- delete `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` and its registration in `engine.ts`
- `gates.ts`: remove `GATE_TYPES.pending_log_read`. `types/index.ts`: remove the `'pending_log_read'` GateType member, `HookState.pendingLogRead` and `PendingLogRead`
- `hook-state-tracking.ts`: remove `setPendingLogRead`, `setPendingLogReadUnlessAcknowledged`, `recordReadAcknowledgment`, `clearPendingLogRead`, `getPendingLogRead`, `getAllPendingLogReads`, `commitPendingLogReadDeletions`, `reconcilePendingLogReads`, `hasPendingLogReads`, `findMatchingPendingLogPath`, `isMatchingPendingLog` and helpers only they use. Keep `windowCoversPath` (two other callers). D12: expired declared-output windows are still pruned by `anyLiveDeclaredOutputWindow` and `listDeclaredOutputWindowHandoffPaths`, no replacement needed.
- `hook-state-core.ts`: remove `PendingLogReadState`, `updateToolCallCount`, the three fields and the singular migration; add the D9 deletes
- `hook-state.ts`: remove re-exports and docblock lines
- `pretool-read.ts`, `index.ts`: remove the counter calls
- `posttool-read.ts`: remove acknowledgment, clear, `readCoversLogFrontmatter`, `readCoversLogFrontmatterContent`, and whatever becomes unused. The hook keeps its stdin read, lease refresh and exit-allow. Rewrite its header docblock to say what it does now (refreshes the session lease on Read).
- `skill-completion.ts`: remove `recordSkillLog` and its call (the no-log case is already reported by U1's NO_LOG result). In `clearKilledSkillRun`, drop the pending clear and rename the INFO code to `killed-run-no-log`. Fix the stale comment above the killed-run branch.
- `posttool-skill.ts`: header comment lines that describe setting `pending_log_read`
- `run-satellite-live-replay.ts`: remove exported `clearPendingLogReads` and its 6 calls. `run-satellite-update-replay.ts`: remove local copy and 6 calls. `record-satellite-write-stage.ts`: remove import and 2 calls. Check every importer of `clearPendingLogReads` with `git grep`.
- `selftest-timings.json`: remove the `pending-log-read.test.ts` entry (the file is deleted).
Prerequisites: U1 landed. Shared test resource: none. U3 edits docs in parallel, do not touch `.claude/docs`, `.claude/workflow/*.md`, `.claude/workflow/orchestrator/`.

## 5. Do-not, reasons and exceptions
- Do not edit any file under `.claude/hooks/tests/`. A already updated every test and fixture script there. A test red after correct removal is a mismatch: return it to A with output.
- Do not touch `.jsonl` recordings or `outcome-spine/stage-7/hook-state.json` (D11, live recordings).
- Do not change the U1 result notice or delivery code beyond removing `recordSkillLog`.
- Do not add fallbacks, broad try/catch, `any`, or `unknown`.
- Do not stop processes by pattern, never open `.env`.
- Scope or interface changes need a revised brief from A. Return a mismatch with evidence.
Reasons restated: tests are A's; recordings are re-recorded, never patched; scope goes through A.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Remove the rule, gate type and types. Typecheck.
3. Remove tracking and core state, add D9 deletes, fix re-exports. Typecheck.
4. Remove counter calls, posttool-read ack, `recordSkillLog`, killed-run clear and code rename, comments.
5. Remove the replay helpers and calls, timings entry.
6. Run section 7 commands. Commit once.

Advisory size: about 18 files, under 70 turns.

## 7. Commands
Run from the worktree root:
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u2-c2-c3 -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/posttool-skill.test.ts`
- `akrogon run-check --name u2-c4 -- sh -c "! git grep -nE 'pending_log_read|PendingLogRead|pendingLogRead|read_acknowledg|ReadAcknowledg|updateToolCallCount|tool_calls_since|clearPendingLogRead|findMatchingPendingLog|isMatchingPendingLog|pending-log' -- .claude ':!*.jsonl' ':!.claude/hooks/tests/posttool-skill.test.ts' ':!.claude/docs' ':!.claude/workflow/*.md' ':!.claude/workflow/orchestrator'"`
- `akrogon run-check --name u2-hooks -- bun test --isolate --timeout=30000 ./.claude/hooks/tests` (whole hook suite, the plan's regression check for the removed rule's neighbours)

## 8. Done-when, evidence and report
Done when all section 7 commands exit 0, with one commit on the worktree HEAD, no Co-Authored-By line, no test file touched. Cite each `check <label>: <exit> <path>` line. Read logs with `akrogon log <path>`. If a hook-suite failure has no cause in your diff, rerun that one test file once through `akrogon run-check` and report both logs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
