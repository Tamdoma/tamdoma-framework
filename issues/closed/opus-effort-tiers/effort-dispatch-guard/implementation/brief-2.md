# Brief 2: state plus evidence core

## 1. Goal

Extend hook state with expected pins, pending inline completions, effort failures, and deferred progressions, plus the evidence builder. Covers plan D5, D6, D8, D9 and steps 4-7, 20.

## 2. Numbered acceptance criteria

1. `hook-state-core.ts` adds `SkillDispatch.expected_pin`, `PendingSkillStop.agent_transcript_path` and `effort_level`, and `HookStateData.pending_inline_completions`, `effort_failures`, `deferred_progressions` keyed by `dispatch_id`. Verified by typecheck and `effort-evidence.test.ts` state round-trip.
2. `hook-state-tracking.ts` carries the new held fields through `holdPendingStop` and `drainPendingStop`, and adds `openPendingInlineCompletion`, `takePendingInlineCompletion` (atomic remove), `setEffortFailure`, `clearEffortFailure`, `listEffortFailures`, `putDeferredProgression`, `takeDeferredProgression`. Verified by unit tests.
3. `effort-evidence.ts` resolves transcript paths, classifies fork completeness (exists, all assistant entries match `agentId`/`sessionId`, last assistant `stop_reason: end_turn`, multi-block final allowed, no text equality), and builds the `effort-evidence/v1` record with `record_id`, `dispatch_id=<session_id>:<tool_use_id>`, `transcript_path`, `interval`, `expected`, `observed`, `status`, `reason`, `source`, `supersedes`. Verified by `effort-evidence.test.ts`.
4. Inline interval helpers classify: closed interval with zero assistant entries is `no-model-request`; `lane: script` alone never implies it; never-closed stays pending. Verified by `effort-evidence.test.ts`.
5. Ordinary `setPendingVerificationGate` and `resolveVerificationGate` unchanged. Verified by existing parity tests staying green.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/hook-state-core.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/hook-state-tracking.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard/.claude/hooks/infrastructure/effort-guard.ts`
- Pattern to copy: `mutateHookStateStrict` for all state writes, `readHookState(true)` for bypass-cache reads.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-dispatch-guard`. Edit or create only:

- `.claude/hooks/infrastructure/hook-state-core.ts`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/infrastructure/effort-evidence.ts`
- `.claude/hooks/tests/effort-evidence.test.ts`

Binding shapes:

```ts
interface ExpectedPin { model: string; effort: string }
interface PendingInlineCompletion { session_id: string; skill: string; start_tool_use_id: string; transcript_path: string; expected: ExpectedPin; ctx: { skillName: string; argsPath: string; toolOutput?: string } }
interface EffortFailure { skill: string; phase: string; handoff_path: string | null; status: "mismatch" | "unverified"; record_id: string }
interface DeferredProgression { skillName: string; logPath: string; handoff_path: string | null }
type EffortObservationInput = { kind: "fork"; transcriptPath: string | null; agentId: string | null; sessionId: string; hookEffortLevel: string | null } | { kind: "inline"; transcriptPath: string; startToolUseId: string; endToolUseId: string | null; operatorPromptUuid: string | null };
```

- `effort-evidence.ts` exports `buildForkEvidence(expected, input, meta)`, `buildInlineEvidence(expected, input, meta)`, `appendEvidence(record)`, where `meta` holds `session_id`, `skill`, `worker`, `handoff_path`, `tool_use_id`, `agent_id`, `source`, `supersedes`.
- Append target is `specPath("orchestrator","effort-evidence.jsonl")` via `fs.appendFileSync` with `mkdirSync` on dirname.
- `verified` needs completeness plus every assistant entry at expected model, expected effort, `version >= 2.1.280`, and `hookEffortLevel` equal where present. Else `mismatch` on complete evidence, `unverified` on missing/lagging/zero-entry fork.
- Inline helpers: `findInlineInterval(transcriptPath, startToolUseId)` returns `{ entries, end }` where end is `{ kind: "skill_tool_use", tool_use_id }` or `{ kind: "operator_prompt", uuid }` or `null`. Operator prompt test: `type: user`, `isSidechain: false`, `isMeta` not true, `isCompactSummary` not true, no `tool_result` block. User `tool_result` records never close.
- Facade `hook-state.ts` re-exports the seven new helpers plus the three new state types.

## 5. Do-not, reasons and exceptions

- Do not touch hook entrypoints, completion, enforcement rules, CLIs, or checksums. Reason: owned by later units. Exception: none.
- Do not change the single-slot ordinary gate behavior. Reason: ordinary and effort failures stay separate. Exception: none.
- Do not call `completeDispatch` from this unit. Reason: completion wiring belongs to brief 3. Exception: none.
- Do not change scope or an interface on conflict. Reason: plan is the contract. Exception: return a mismatch with evidence and the smallest brief correction.
- Restated: no entrypoint/completion/rule/CLI/checksum edits, no ordinary-gate change, no `completeDispatch` calls, mismatch on conflict unless a revised brief authorizes it.

## 6. Ordered steps

1. Extend `hook-state-core.ts` types first. File plus AC1.
2. Add tracking helpers plus facade re-exports. Files plus AC2, AC5.
3. Write `effort-evidence.test.ts` fork cases first (verified, multi-block, mismatch, missing, lagging `tool_use` ending, zero entries), watch fail. File plus AC3.
4. Implement `effort-evidence.ts` fork path to green. File plus AC3.
5. Add inline interval cases (multi round trip, operator boundary, zero-entry, never-closed), then inline helpers to green. Files plus AC4.
6. Run typecheck, evidence tests, and the changed-test gate. Advisory size: 5 files, under 20 turns.

## 7. Commands

```sh
export AKROGON_BASE=e0deac18aea800087cf1519a89e6496379fc2d34
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for this unit:

```sh
bun run hooks:typecheck
bun test ./.claude/hooks/tests/effort-evidence.test.ts
```

Run from the worktree root. Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted output. Name the exact helper signatures added for briefs 3 and 4 to consume.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
