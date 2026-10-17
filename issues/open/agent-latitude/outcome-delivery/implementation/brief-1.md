# Brief 1: U1 result notice and delivery

## 1. Goal
Every skill completion produces one result line stating the outcome. Failures name code, file, field and log path (or that no log exists). The line is delivered into the orchestrator's context on both background and foreground channels. Plan decisions D1–D7 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/outcome-delivery/plan.md`.

## 2. Acceptance criteria
1. `completeDispatch` returns `string | null`: the notice line, or null only when another completer won the claim. A record-less call (dispatch null) still returns its line.
2. Every dispatch record (agent-bound or not) gets `notice_line` and `notice_pending: true` at finalize.
3. Line format (D2). Passed: `Skill <skill> passed — log: <log>`. Blocked: `Skill <skill> blocked: <CODE> — file: <file|none>, field: <field|none> — <detail>. Log: <log|none>`. The words `complete` and `passed` never appear in a blocked line, including inside `detail`.
4. Codes per D3 table below. `failure_evidence` on the record stays byte-identical to today.
5. Foreground delivery (D6): posttool-skill sync path writes `PostToolUse` additionalContext; pretool-skill writes `PreToolUse` additionalContext after inline reconcile, allow exit only; posttool-failure-skill foreground branch writes `PostToolUseFailure` additionalContext.
6. D7: a task notification matching a record with a pending notice emits that record's line, not the generic "Batch … complete".
7. Planned tests pass (section 7).

## 3. Read first
- `ponytail.md` in `/home/ivan/.claude/skills/implement-issue/`
- `.claude/hooks/posttool/skill-completion.ts`: `completeDispatch` (:158-330), `finalizeDispatchRecord` and `formatBackgroundNoticeLine` (:779-813), `clearKilledSkillRun`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `finalizeDispatch` (:479)
- `.claude/hooks/userprompt/userprompt-controls.ts`: `drainCompletionNotices`, `clearPendingNoticeForLog`, `handleTaskNotification` (:300-372). Pattern to copy for delivery: `writeHookSpecificOutput(event, { additionalContext })` there.
- `.claude/hooks/posttool/posttool-skill.ts`, `posttool-failure-skill.ts`, `.claude/hooks/pretool/pretool-skill.ts` (`reconcilePendingInline`, `reconcileOneInline`, `runAdmission`, `main`)
- `.claude/hooks/infrastructure/log-facts.ts` (`UnresolvedLogFacts`, `unresolved` at :77)
- `.claude/hooks/posttool/posttool-core.ts` (`evaluateVerificationDisposition`, its four blocked return sites)
- `.claude/hooks/infrastructure/hook-logger.ts` `writeHookSpecificOutput`, `.claude/hooks/types/index.ts` `HookEventName`
- Tests: `.claude/hooks/tests/completion-result-notice.test.ts`, the new cases at the end of `.claude/hooks/tests/posttool-skill.test.ts` (from `deliveredContext` on), `deliverable-notice.test.ts`, `subagent-stop-completion.test.ts` 3a/3b.

## 4. Change list and interfaces
Owned paths: `skill-completion.ts` (except `recordSkillLog` and `clearKilledSkillRun` internals, which U2 removes later), `posttool-core.ts`, `log-facts.ts`, `hook-state-tracking.ts` (`finalizeDispatch` call shape and the new taker only), `hook-state.ts` (re-export of the taker only), `posttool-skill.ts`, `posttool-failure-skill.ts`, `pretool-skill.ts` (delivery only), `userprompt-controls.ts`, `types/index.ts` (`HookEventName` only). Prerequisites: none. Shared test resource: none.

```ts
export type CompletionFailureCode =
  | 'CONTEXT_DELIVERY_FAILED' | 'SKILL_FAILURE' | 'NO_LOG' | 'LOG_RESULT_FAILED'
  | 'LOG_RESIDUE' | 'LOG_FACTS_UNRESOLVED' | 'HALT' | 'STATUS_FAILED'
  | 'GATE_FAILED' | 'VERIFICATION_FAILED' | 'PROGRESSION_BLOCKED' | 'EFFORT_UNVERIFIED';
export type CompletionResult =
  | { outcome: 'passed'; skill: string; log: string }
  | { outcome: 'blocked'; skill: string; code: CompletionFailureCode; file: string | null; field: string | null; detail: string; log: string | null };
export function formatCompletionNotice(result: CompletionResult): string;
export function completeDispatch(dispatch, ctx, held?): string | null;
export function takeCompletionNotices(sessionId: string): string[]; // hook-state-tracking.ts
```

D3 table (detail = the existing evidence string, minus any `complete`/`passed` word):

| Kind | Code | Source | file | field |
|---|---|---|---|---|
| success | passed | disposition not blocked | log | — |
| forked context not delivered | CONTEXT_DELIVERY_FAILED | `deliveryEvidence` | none | none |
| harness Skill failure | SKILL_FAILURE | `ctx.skillFailure` | none | none |
| killed run, or no log named | NO_LOG | killed-run branch, or `logPath === null` | declared or resolved log path | `outputs.log_path` (log: none) |
| `result: FAILED` | LOG_RESULT_FAILED | `facts.outcome === 'FAILED'` | log | `result` |
| PARTIAL residue | LOG_RESIDUE | `coverage.kind === 'residue'` | log | `coverage`, detail lists residue items |
| unreadable facts | LOG_FACTS_UNRESOLVED | `UnresolvedLogFacts` | log | new `fact` property |
| HALT | HALT | `haltOrFailedMatch` with `HALT:` | handoff path when inputs missing | missing input names (detail keeps the HALT text) |
| `status: failed` | STATUS_FAILED | `haltOrFailedMatch` | none | none |
| gate failure | GATE_FAILED | `getPendingVerificationGate()` gateId, script | gate script | none, detail names gate id |
| verification failure | VERIFICATION_FAILED | `completion.verification` failed/unknown | failed paths | failed check names; detail keeps `phase <phase>` and the names list |
| blocked with no failed check | PROGRESSION_BLOCKED | `disposition === 'blocked'` | none | `handoff.blueprint` on mismatch, else none |
| effort unverified | EFFORT_UNVERIFIED | `completion === null`, no failure, `!effortEligible` | log | none |

- `UnresolvedLogFacts` gains `fact: string`, set in `unresolved()` (only constructor site).
- `VerificationEvalResult` gains `blockedReason?: string` (emit code plus message), set at the four blocked returns in `posttool-core.ts`.
- `finalizeDispatch` sets `notice_line`/`notice_pending` for every record. `formatBackgroundNoticeLine` is replaced by `formatCompletionNotice`.
- `takeCompletionNotices` is moved out of `drainCompletionNotices` body: lists the session's pending records sorted as today, under the lock clears `notice_pending`, sets `notice_emitted`, returns lines. `drainCompletionNotices` calls it (through `controls`, so add it to `HookStateControls` and re-export from `hook-state.ts`).
- posttool-skill sync path: after `completeDispatch`, lines = taker for `hookData.sessionId ?? dispatch.session_id`; a record-less completion uses the returned line. Write `PostToolUse` additionalContext when lines exist. Forked-receipt early-stop path is unchanged (background drain covers it).
- pretool-skill: collect record-less lines returned by `reconcileOneInline`, then on the allow exit only write `PreToolUse` additionalContext from the taker plus those lines. On block, leave notices queued.
- posttool-failure-skill foreground branch: write `PostToolUseFailure` additionalContext. Add `'PostToolUseFailure'` to `HookEventName`.
- D7 `handleTaskNotification`: when a matched record has `notice_pending` and a `notice_line`, emit that record's line as UserPromptSubmit additionalContext, clear pending and set `notice_emitted`. Already emitted keeps the dedup suppress. No match keeps the generic line.

## 5. Do-not, reasons and exceptions
- Do not write or edit any test file. Tests are locked after planning. A planned test that stays red with correct code is a mismatch: return it to A with the failing output.
- Do not remove pending-log code (`recordSkillLog`, `setPendingLogRead*`, the rule, counters). U2 owns removal in the next wave. Exception: none. C2/C3 test cases (`neither warned nor refused`, `legacy pending-log keys`) stay red after U1, that is expected.
- Do not change `failure_evidence` text. `recheck-completion.ts` and tests read it.
- Do not add fallbacks, broad try/catch, `any`, or `unknown`. Follow repo style.
- Do not stop processes by pattern. Use `akrogon stop-run <run-id>`.
- Do not open, print or write `.env` files.
- An interface or scope change needs a revised brief from A. Return a mismatch with evidence.
Reasons restated: tests are A's; removal waits for proof; record text has readers; scope changes go through A.

## 6. Ordered steps
1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `log-facts.ts`, `posttool-core.ts`: add `fact` and `blockedReason`.
3. `skill-completion.ts`: build one `CompletionResult` in `completeDispatch` from values already computed, `formatCompletionNotice`, finalize every record with the line, return it. Criteria 1–4. Run C1 test.
4. `hook-state-tracking.ts`, `hook-state.ts`, `userprompt-controls.ts`: taker and D7. Criterion 6.
5. `posttool-skill.ts`, `pretool-skill.ts`, `posttool-failure-skill.ts`, `types/index.ts`: delivery. Criterion 5.
6. Run all section 7 commands, then `bun run hooks:typecheck`. Commit.

Advisory size: about 10 files, under 50 turns.

## 7. Commands
Run from the worktree root, each through `akrogon run-check`:
- `akrogon run-check --name u1-c1 -- bun test --isolate --timeout=60000 ./.claude/hooks/tests/completion-result-notice.test.ts` (expect 17 pass)
- `akrogon run-check --name u1-delivery -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/posttool-skill.test.ts -t "additionalContext|next Skill PreToolUse"` (expect 3 pass)
- `akrogon run-check --name u1-neighbours -- bun test --isolate --timeout=120000 ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/deliverable-notice.test.ts ./.claude/hooks/tests/userprompt-controls.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts ./.claude/hooks/tests/posttool-skill.test.ts` (all pass except the two C2/C3 cases named above)
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
Done when the section 7 commands pass as stated, with one commit on the worktree HEAD. Cite each `check <label>: <exit> <path>` line. Use `akrogon log <path>` to read a log. The commit message has no Co-Authored-By line and touches no test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
