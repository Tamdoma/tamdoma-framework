# Plan: outcome-delivery

Slot A synthesis, `debate: no`. Built from brief.md, design.md and the live worktree at AKROGON_BASE 4eb9edec6. Red tests are committed on the leaf branch at b4a7c4991.

## Read first
- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/hooks/posttool/skill-completion.ts`: `completeDispatch`, `finalizeDispatchRecord`, `formatBackgroundNoticeLine`, `recordSkillLog`, `clearKilledSkillRun`, `recordSkillHalt`
- `.claude/hooks/posttool/posttool-skill.ts`, `posttool-failure-skill.ts`, `.claude/hooks/pretool/pretool-skill.ts` (`reconcilePendingInline`, `main`)
- `.claude/hooks/userprompt/userprompt-controls.ts`: `drainCompletionNotices`, `clearPendingNoticeForLog`, `handleTaskNotification`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `finalizeDispatch`, `recordDispatchFailure`, the pending-log block at lines 1063-1246 and 1422-1441
- `.claude/hooks/infrastructure/hook-state-core.ts`: `normalizeHookState`, `persistHookStateUnlocked` (the `last_routing_decision` retired-key precedent), `updateToolCallCount`
- `.claude/hooks/infrastructure/log-facts.ts` (`UnresolvedLogFacts`, `unresolved`), `.claude/hooks/posttool/posttool-core.ts` (`evaluateVerificationDisposition`, `resolveVerificationPhaseContext`, `analyzeToolOutput`)
- `learnings/LESSONS.md`: no lesson covers completion notices or the log-read gate. The 2026-09-26 cohort lesson (record on the channel carrying the close evidence) is consistent with D2.

## Decisions

D1. One result, computed once. `completeDispatch` builds one typed `CompletionResult` from the values it already computes. The dispatch record's `failure_evidence` and `completion_outcome` and the notice line all derive from it, so they cannot disagree. `failure_evidence` text stays byte-identical to today, because `recheck-completion.ts` and existing tests read it.

```ts
export type CompletionFailureCode =
  | 'CONTEXT_DELIVERY_FAILED' | 'SKILL_FAILURE' | 'NO_LOG' | 'LOG_RESULT_FAILED'
  | 'LOG_RESIDUE' | 'LOG_FACTS_UNRESOLVED' | 'HALT' | 'STATUS_FAILED'
  | 'GATE_FAILED' | 'VERIFICATION_FAILED' | 'PROGRESSION_BLOCKED' | 'EFFORT_UNVERIFIED';
export type CompletionResult =
  | { outcome: 'passed'; skill: string; log: string }
  | { outcome: 'blocked'; skill: string; code: CompletionFailureCode; file: string | null; field: string | null; detail: string; log: string | null };
export function formatCompletionNotice(result: CompletionResult): string;
export function completeDispatch(dispatch, ctx, held?): string | null; // the notice line; null only when another completer won the claim
```

D2. Notice text. Passed: `Skill <skill> passed — log: <log>`. Blocked: `Skill <skill> blocked: <CODE> — file: <file|none>, field: <field|none> — <detail>. Log: <log|none>`. The tests check content, not exact wording: outcome word, code, file, field, log path, and the absence of "complete" or "passed" on any failure. The words `complete` and `passed` must not appear in a blocked line, including inside `detail`.

D3. Failure code per kind and its source. This answers the design's open question on codes. Each code keeps the dispatch record's existing evidence string as `detail`.

| Kind | Code | Source today | file | field |
|---|---|---|---|---|
| success | (passed) | `completion.disposition !== 'blocked'` | log | none |
| forked context not delivered | CONTEXT_DELIVERY_FAILED | `deliveryEvidence` | none | none |
| harness Skill failure | SKILL_FAILURE | `ctx.skillFailure` | none | none |
| run ended without its log (killed, or no log named) | NO_LOG | the killed-run branch, or `logPath === null` | declared or resolved log path | `outputs.log_path` |
| log `result: FAILED` | LOG_RESULT_FAILED | `facts.outcome === 'FAILED'` | log | `result` |
| PARTIAL with residue | LOG_RESIDUE | `facts.coverage.kind === 'residue'` | log | `coverage` (detail lists the obligations) |
| unreadable facts, including FAILED with residue | LOG_FACTS_UNRESOLVED | `UnresolvedLogFacts` | log | the fact named by `unresolved(fact, …)` |
| HALT | HALT | `haltOrFailedMatch` with `HALT:` | handoff path when inputs are missing | the missing input names from `analyzeToolOutput` |
| `status: failed` signal | STATUS_FAILED | `haltOrFailedMatch` | none | none |
| gate failure | GATE_FAILED | `getPendingVerificationGate()` (gateId, script) | gate script | none (detail names the gate id) |
| deliverable verification failure | VERIFICATION_FAILED | `completion.verification` failed or unknown | the failed paths | the failed check names |
| progression blocked without a failed check | PROGRESSION_BLOCKED | `disposition === 'blocked'` with no verification failure | none | `handoff.blueprint` on a mismatch, else none |
| effort unverified, progression deferred | EFFORT_UNVERIFIED | `logPath` present, no failure, `!effortEligible` | log | none |

To carry the field, `UnresolvedLogFacts` gains a `fact: string` property set by `unresolved()`. `log-facts.ts:77` is the only constructor site. To carry the reason, `VerificationEvalResult` gains `blockedReason?: string` (emit code plus message), set at the four blocked return sites in `posttool-core.ts`: blueprint mismatch, invalid selection, promotion missing handoff, promotion failed.

D4. Note on the brief. The brief's "ordinary FAILED with residue" cannot be expressed in the log-facts contract. `coverage: residue` requires `result: PARTIAL`, and a FAILED+residue log throws `UnresolvedLogFacts` (verified with `parseLogFacts`). The test therefore covers both readings: `result: FAILED` gives LOG_RESULT_FAILED, and FAILED+residue gives LOG_FACTS_UNRESOLVED with field `coverage`.

D5. Every record queues its notice. `finalizeDispatchRecord` sets `notice_line` and `notice_pending` on every dispatch record, foreground as well as agent-bound, and returns the line. `formatBackgroundNoticeLine` is replaced by `formatCompletionNotice`.

D6. Foreground delivery channel. This answers the design's open question. Delivery uses the hook's `hookSpecificOutput.additionalContext`. Plain stdout from `emit` is printed but not delivered. There is one taker, `takeCompletionNotices(sessionId): string[]` in `hook-state-tracking.ts`. It is moved out of the body of `drainCompletionNotices`, which then calls it. It clears `notice_pending` and sets `notice_emitted` under the lock. Callers:
- `posttool-skill.ts`, synchronous path: after `completeDispatch`, it writes `PostToolUse` additionalContext from the taker for the session (`hookData.sessionId`, else the record's `session_id`). For a record-less completion it writes the returned line instead.
- `pretool-skill.ts`: after `reconcilePendingInline`, on the allow exit only, it writes `PreToolUse` additionalContext from the taker plus any record-less lines that `reconcileOneInline` returns. On a block exit the lines stay queued for the next drain.
- `posttool-failure-skill.ts`, foreground branch: it writes `PostToolUseFailure` additionalContext. `HookEventName` gains `'PostToolUseFailure'`.
- `userprompt-controls.ts` `drainCompletionNotices`: unchanged behavior, now through the taker. It covers background completions, TaskStop completions and records completed by the recheck or reconcile CLIs.

Background notices for the same session also go out at the next Skill hook, because the taker drains the whole session. Task-notification dedup still holds through `notice_emitted`.

D7. Task notifications never say "complete" for a known record. When a task notification matches a record that has a `notice_line` and the notice is pending, `handleTaskNotification` emits that record's line and marks it emitted. Today it emits the harness's generic "Batch … complete" line, so a failed background run was announced as complete. An emitted notice is suppressed, as today. A notification with no matching record keeps the generic line, because no hook computed a result for it.

D8. Removal follows proof (wave 2). The rule file and its engine registration go, along with:
- the pending-log functions in `hook-state-tracking.ts`: `setPendingLogRead`, `setPendingLogReadUnlessAcknowledged`, `recordReadAcknowledgment`, `clearPendingLogRead`, `getPendingLogRead`, `getAllPendingLogReads`, `commitPendingLogReadDeletions`, `reconcilePendingLogReads`, `hasPendingLogReads`, `findMatchingPendingLogPath`, `isMatchingPendingLog`
- `PendingLogReadState`, `updateToolCallCount`, and the `pending_log_reads`, `pending_log_read` and `read_acknowledgments` fields with the singular migration in `hook-state-core.ts`
- the re-exports and docblock lines in `hook-state.ts`
- the counter calls in `pretool-read.ts:82` and `index.ts:167`
- the acknowledgment and clear in `posttool-read.ts`. `readCoversLogFrontmatter` goes too if it is left with no caller.
- `GATE_TYPES.pending_log_read` in `gates.ts`, the `'pending_log_read'` GateType member, and `HookState.pendingLogRead` with `PendingLogRead` in `types/index.ts`
- `recordSkillLog`. The `missing-log` WARN becomes the NO_LOG result.
- the clear in `clearKilledSkillRun`. Its INFO code is renamed from `pending-log-cleared-missing` to `killed-run-no-log`.

`windowCoversPath` stays because it has two other callers.

D9. Legacy state answers criterion 3. `normalizeHookState` and `persistHookStateUnlocked` delete `pending_log_reads`, `pending_log_read` and `read_acknowledgments`, following the `last_routing_decision` precedent. A legacy file loads, the keys are invisible to every reader, and the next write drops them.

D10. Replay and recording scripts. The exported `clearPendingLogReads` in `run-satellite-live-replay.ts` and its 6 calls go, as do the local copy in `run-satellite-update-replay.ts` with its 6 calls, and the import and 2 calls in `record-satellite-write-stage.ts`. The fixture recorders that delete these keys from consumer state drop those keys from their delete lists:
- `finished-site-review/scripts/capture.ts:138-139`
- `gate-route-binding/scripts/record-build-verify.ts:78`
- `motion-probe-judgment/scripts/record.ts:89`
- `video-intake/scripts/record.ts:111`

Their comments and `finished-site-review/README.md:68` go too. No other consumer reads the read acknowledgment, which confirms the design's correction.

D11. Recorded fixtures are not edited. `outcome-spine/stage-7/hook-state.json`, `parent-transcript.jsonl` and `context-acceptance/combined-parent.jsonl` hold old-form text, but no test reads their notice or pending-log text (Explore Q2 and the jsonl check). This answers the design's open question: nothing is re-recorded.

D12. Declared-output window. This answers the design's open question. No window function reads a pending-log entry. The dependency runs the other way: `reconcilePendingLogReads` read the windows and called `pruneExpiredDeclaredOutputWindows`. Expired windows are still pruned by `anyLiveDeclaredOutputWindow` (`hook-state-tracking.ts:1023`) and `listDeclaredOutputWindowHandoffPaths` (`:1055`).

## Known limitation
A record-less completion finished by the reconcile CLI (`effort-evidence-reconcile.ts` with dispatch null) or by `recheck-completion.ts` prints its line in the CLI output only. The model sees it only when the operator relays it. Record-bound CLI completions queue and drain normally.

## Waves

Wave 1: U1 result notice and delivery
- Owns:
  - `.claude/hooks/posttool/skill-completion.ts` (result, notice, return value; not the pending-log removal)
  - `posttool/posttool-core.ts` (`blockedReason`)
  - `infrastructure/log-facts.ts` (`fact`)
  - `infrastructure/hook-state-tracking.ts` (`finalizeDispatch` call shape, `takeCompletionNotices`)
  - `posttool/posttool-skill.ts`, `posttool/posttool-failure-skill.ts`, `pretool/pretool-skill.ts` (delivery only)
  - `userprompt/userprompt-controls.ts`, `types/index.ts` (`HookEventName`)
  - tests: `deliverable-notice.test.ts`, `subagent-stop-completion.test.ts`, `userprompt-controls.test.ts`
- Shared test resource: none. Every test uses its own temp project root.
- Prerequisites: none.
- Done when `completion-result-notice.test.ts` and the three delivery cases in `posttool-skill.test.ts` pass, and so do `dispatch-outcome`, `deliverable-notice`, `subagent-stop-completion`, `userprompt-controls`, `userprompt-deliverable-gate` and `recheck-completion`.
- Outdated expectations to update:
  - `deliverable-notice.test.ts:102` "keeps the complete notice" now expects `passed`.
  - The `Batch … verification failed` text checks now expect `VERIFICATION_FAILED`.
  - `subagent-stop-completion.test.ts` 3b "notification emits and wins" keeps its assertion, and D7 makes it pass.

Wave 2: U2 log-read gate removal
- Owns:
  - the D8 files: the rule, `engine.ts`, `gates.ts`, `hook-state-core.ts`, `hook-state.ts`, the pending-log block of `hook-state-tracking.ts`, `index.ts`, `pretool-read.ts`, `posttool-read.ts`, `types/index.ts` (`GateType`, `HookState`)
  - the `recordSkillLog` and `clearKilledSkillRun` parts of `skill-completion.ts`
  - the stale comments in `posttool-skill.ts:9-15` and `posttool-read.ts`
  - the D10 scripts and fixture recorders
  - `selftest-timings.json`, `tests/harness/fixtures/posttool-skill-baseline.json` (rename case `skill_completion_sets_pending_log`)
  - the tests listed below
- Shared test resource: none.
- Prerequisite: U1 has landed. It shares `skill-completion.ts`, `hook-state-tracking.ts` and `types/index.ts`, and the design orders removal after proof.
- Tests deleted as outdated expectations, each because the rule or state it tests no longer exists:
  - `pending-log-read.test.ts`, the whole file: the rule is gone.
  - `hook-state.test.ts`, the `describe('pending-log-reconcile')` cases: reconcile is gone. Also "pending log set with a framework path matches the absolute path the Read tool sends": path matching for pending entries is gone, so the defect can no longer occur.
  - `posttool-read.test.ts`, the five pending-entry clear cases: no pending entry exists.
  - `subagent-stop-handler.test.ts`, the four `ack-*` cases: the acknowledgment is gone.
- Tests edited to drop pending assertions, keeping their other checks:
  - `dispatch-outcome.test.ts` killed run
  - `posttool-skill.test.ts` killed, async, normal and residue cases (the INFO code assertion becomes `killed-run-no-log`)
  - `declared-output-window.test.ts:792`
  - `subagent-stop-handler.test.ts` 2f (the non-success check stays)
  - `subagent-stop-completion.test.ts` `pendingLogPaths` callers
  - `record-satellite-write-stage.test.ts:51` mock
  - `rule-pipeline-order.test.ts:166`
  - `hook-syntax.test.ts:125`
  - `engine.test.ts` fixture ids `pending-log-read`, renamed to another fixture id
- Regression kept: `_locked-mutation-helper.ts` and "concurrent locked mutations preserve both fields" stay, with `setPendingLogRead` swapped for another locked tracking setter that writes its own field (for example `setPendingHalt`). The concurrency defect is still possible.

Wave 2: U3 orchestrator docs
- Owns:
  - `.claude/workflow/orchestrator/invoke-contract.md` (`:76` gate line removed; `:131` says posttool-skill delivers the result notice, naming D2's content and D6's channels)
  - `interaction-checkpoints.md:64`, `state-and-modes.md:39`
  - `.claude/workflow/spec.md:23`
  - `.claude/docs/architecture.md:77,110,114`, `.claude/docs/validation.md:39,72`
- Shared test resource: none.
- Prerequisite: U1 has landed, because the docs describe the delivered notice. Its paths are disjoint from U2, so U2 and U3 share wave 2.

Docs affected, one line each:
- `.claude/workflow/orchestrator/invoke-contract.md`: completions are reported by the result notice, and the log-read gate is gone.
- `.claude/workflow/orchestrator/interaction-checkpoints.md`: `pending-log-read` leaves the Skill-lane gate set.
- `.claude/workflow/orchestrator/state-and-modes.md`: the `pending_log_reads` state field is removed.
- `.claude/workflow/spec.md`: the `pending_log_read` gate row is removed.
- `.claude/docs/architecture.md`: the pending-log discipline line, state field and gate type are removed, and the result notice is named.
- `.claude/docs/validation.md`: the gate row is removed, and the posttool-read pending-log sentence goes.
- `.claude/hooks/tests/fixtures/finished-site-review/README.md`: the pending-log clearing sentence goes.

## Criteria, proof and red evidence

The `checks.cheap` command (`framework:verify:cheap`) runs typecheck and lint and must stay green at the end. It runs no hook tests.

C1. Every completion kind on both channels states its outcome, code, file, field and log, and none is reported complete.
- Boundary: `completeDispatch`, which every Skill hook calls, plus the hook output each channel delivers through.
- Before: background failures print "Batch … complete", and foreground records queue nothing. After: one line per D2 and D3, delivered per D6.
- Catches: a failed or blocked run announced as complete, or a foreground result printed but not delivered.
- Size: seconds. Rerun when `skill-completion.ts`, `posttool-core.ts`, `log-facts.ts`, the Skill hooks or `userprompt-controls.ts` change.
- Tests:
  - `.claude/hooks/tests/completion-result-notice.test.ts` (content: 8 kinds × background and foreground, plus record-less)
  - in `posttool-skill.test.ts`: "foreground completion delivers its result as PostToolUse additionalContext", "foreground killed run delivers a no-log result …", "deferred inline completion delivers its result on the next Skill PreToolUse"
  - existing `subagent-stop-completion.test.ts` 3a and 3b (background drain and task-notification channel)
- Commands:
  - `akrogon run-check --name c1-result-notice -- bun test --isolate --timeout=60000 ./.claude/hooks/tests/completion-result-notice.test.ts`
  - `akrogon run-check --name c1-c3-hook-delivery -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/posttool-skill.test.ts -t "additionalContext|next Skill PreToolUse|neither warned nor refused|legacy pending-log keys"`
  - `akrogon run-check --name c1-background -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/deliverable-notice.test.ts ./.claude/hooks/tests/userprompt-controls.test.ts`
- Red, recorded: `check c1-result-notice: 1 …/implementation/check-c1-result-notice-1792159470094-1701534.log` gave 0 pass, 17 fail. Background cases received `"Batch result-failed-background complete — log: …"`, `"Batch result-halt-background complete …"`, `"Batch result-gate-background complete …"` and `"Batch result-nolog-background complete …"`, and the return value was null. Foreground cases got "one notice line is queued on the record — Expected: not \"\"".
- Red, recorded: `check c1-c3-hook-delivery: 1 …/implementation/check-c1-c3-hook-delivery-1792159505235-1726181.log` gave 0 pass, 5 fail.
  - The PostToolUse context was empty while stdout printed `[NOTICE][pending-log] Read execution log before invoking next Skill`.
  - The killed run's context was empty while stdout printed `[INFO][pending-log-cleared-missing]`.
  - The PreToolUse context was empty.

C2. After a completion, any number of tool calls including Skill are neither warned nor refused, and no pending entry, counter or acknowledgment is written.
- Boundary: the spawned posttool-skill, pretool-read, posttool-read and pretool-skill hooks.
- Before: a pending entry is written and the counter blocks at 5. After: no state is written and every call exits 0 with no `pending-log` text.
- Size: seconds. Rerun when a pretool or posttool hook or the hook state changes.
- Test: `posttool-skill.test.ts` "a completion writes no pending-log state and later Read and Skill calls are neither warned nor refused". Command: `c1-c3-hook-delivery` above.
- Red, recorded: same log; "no pending-log entry" received 8 lines of pending entry.
- Every other check keeps its behavior: U2 runs the whole hook suite once, after its deletions, as its own regression check for the removed rule's neighbours. This is not a merge requirement: `akrogon run-check --name u2-hooks -- bun test --isolate --timeout=30000 ./.claude/hooks/tests`.

C3. Legacy hook state loads without error and its keys have no effect.
- Test: `posttool-skill.test.ts` "hook state holding legacy pending-log keys loads and the keys have no effect". Command: `c1-c3-hook-delivery`.
- Size: seconds.
- Red, recorded: same log; `legacy-state Skill exit: [tamdoma][BLOCK][pending-log] Read pending logs before invoking more skills … calls_since=100`, expected 0, received 2.

C4. No code reads or writes the removed state.
- Command: `akrogon run-check --name c4-no-removed-state -- sh -c "! git grep -nE 'pending_log_read|PendingLogRead|pendingLogRead|read_acknowledg|ReadAcknowledg|updateToolCallCount|tool_calls_since|clearPendingLogRead|findMatchingPendingLog|isMatchingPendingLog|pending-log' -- .claude ':!*.jsonl' ':!.claude/hooks/tests/posttool-skill.test.ts'"`
- Also needs `hooks:typecheck`, which is inside `checks.cheap`. `*.jsonl` recordings are excluded per D11. `posttool-skill.test.ts` is excluded because its C2 and C3 cases name the retired keys in order to prove they are absent.
- Size: seconds. Rerun when any `.claude` code changes.
- Red, recorded: `check c4-no-removed-state: 1 …/implementation/check-c4-no-removed-state-1792159515234-1740427.log`, 263 matching lines.

C5. Orchestrator docs name the result notice, and none requires a log read before the next Skill call.
- Command: `akrogon run-check --name c5-docs-result-notice -- sh -c "! git grep -nE 'pending-log|pending_log_read|Read execution log' -- .claude/workflow/*.md .claude/workflow/orchestrator .claude/docs && git grep -n 'result notice' -- .claude/workflow/orchestrator/invoke-contract.md"`
- Size: seconds. Rerun on a doc change.
- Red, recorded: `check c5-docs-result-notice: 1 …/implementation/check-c5-docs-result-notice-1792159515365-1740940.log`, 11 lines, the first being `.claude/docs/architecture.md:77:- pending-log discipline`.

Final: `checks.cheap` green, plus C1–C5 green.

## Credentials
None. The design names no environment variable, and `akrogon status outcome-delivery` printed no `Missing:` lines.

## Implementation notes (2026-10-16)
- 2026-10-16 check.repair: preserve completion notices independently when blueprint progression retires dispatch records, including notification deduplication, as brief criterion 1 requires one delivered result for successful foreground and background completions.
- C4 proof command refined by D9. D9 requires `hook-state-core.ts` to `delete state.pending_log_reads`, `pending_log_read` and `read_acknowledgments` on load and persist, and the C4 grep matches exactly those six lines. They retire legacy keys and neither read nor use the state, so C4's intent holds. The C4 proof filters only those lines:
  `akrogon run-check --name c4-no-removed-state -- sh -c "! git grep -nE 'pending_log_read|PendingLogRead|pendingLogRead|read_acknowledg|ReadAcknowledg|updateToolCallCount|tool_calls_since|clearPendingLogRead|findMatchingPendingLog|isMatchingPendingLog|pending-log' -- .claude ':!*.jsonl' ':!.claude/hooks/tests/posttool-skill.test.ts' | grep -vE '^.claude/hooks/infrastructure/hook-state-core.ts:[0-9]+:  delete state\.(pending_log_reads|pending_log_read|read_acknowledgments);$'"`
  D9 is unchanged.
