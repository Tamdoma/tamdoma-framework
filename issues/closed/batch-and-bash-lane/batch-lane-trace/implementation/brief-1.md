# Brief 1: session-trace module plus slot-scratch refactors

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-trace/plan.md` (D1, C6)
Design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-trace/design.md` ("Session trace module")

## 1. Goal

Create `.claude/workflow/scripts/lib/session-trace.ts` with the design's exports verbatim (plan D1), and refactor `run-slot-scratch.ts` and `check-slot-scratch-run.ts` to use it with unchanged CLI, receipt/artifact shapes and behavior (plan C6).

## 2. Numbered acceptance criteria

1. `lib/session-trace.ts` exports exactly `SkillLaunch`, `SkillDispatchRecord`, `SessionRecord`, `launchSkillSession`, `TierCheck`, `checkChildTier`, `GateRecord`, `TraceReceipt` with the field names and shapes in section 4.
2. `launchSkillSession` runs one `claude -p` session with `TAMDOMA_CAPTURE_HOOK_STDIN=1`, collects every Skill dispatch for its `session_id` (pretool capture for dispatch identity and `tool_use_id`, `posttool-<toolUseId>` for `agentId`, `subagentstop-<agentId>` for `child_transcript_path`), stamps `dispatched_at`/`stopped_at` from capture-file mtimes in ISO form, and fails loudly on missing captures or stop timeout.
3. `checkChildTier` returns `{pass, failure}` with failure strings verbatim: `unrelated-child`, `no-assistant-requests`, `effort-missing`, `model-mismatch`, `effort-mismatch`.
4. `run-slot-scratch.ts` keeps its `--consumer` CLI, receipt path `.temp/opus-effort-pins/run-receipt.json`, receipt fields and contrasting host argv (`--model sonnet --effort high`); it delegates launch/capture to `launchSkillSession` and asserts exactly one dispatch for its slot.
5. `check-slot-scratch-run.ts` keeps its `--receipt/--child` CLI, artifact path and artifact fields; it keeps the contrasting-session check inline and delegates transcript/tier checks to `checkChildTier`.
6. Existing tests pass: `check-slot-scratch-run.test.ts` green unmodified, `hooks:typecheck` green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/run-slot-scratch.ts` (current launch/capture logic to generalize)
- `.claude/workflow/scripts/check-slot-scratch-run.ts` (lines 75-107 hold the tier-check logic to move)
- `.claude/workflow/scripts/shared-utils.ts` (colocated-helper precedent; `defaultRoot` must stay colocated)
- `.claude/hooks/posttool/dispatch-costs.ts` (capture-file naming: `pretool-<id>`, `posttool-<toolUseId>`, `subagentstop-<agentId>` under `<repo>/.temp/hook-capture/`)
- `.claude/hooks/tests/check-slot-scratch-run.test.ts` (must pass unmodified)
- Copy this pattern: `run-slot-scratch.ts` argv construction plus `Bun.spawnSync` with `cwd: consumer` and env spread; keep the same shape inside `launchSkillSession`.

## 4. Change list and needed interfaces

Files: new `.claude/workflow/scripts/lib/session-trace.ts`; edit `.claude/workflow/scripts/run-slot-scratch.ts`; edit `.claude/workflow/scripts/check-slot-scratch-run.ts`. No other files.

```ts
export interface SkillLaunch { consumer: string; prompt: string; model: string; effort: string }
export interface SkillDispatchRecord {
  session_id: string; skill: string; handoff_path: string; tool_use_id: string; agent_id: string;
  child_transcript_path: string; dispatched_at: string; stopped_at: string;
}
export interface SessionRecord { argv: string[]; cwd: string; session_id: string; dispatches: SkillDispatchRecord[] }
export async function launchSkillSession(launch: SkillLaunch): Promise<SessionRecord>;
export interface TierCheck { pass: boolean; failure: string | null }
export function checkChildTier(record: SkillDispatchRecord, transcriptPath: string, expected: { model: string; effort: string }): TierCheck;
export interface GateRecord { gate_handoff_id: string; repairs_path: string; repairs_sha256: string; repair_unit_ids: string[]; accepted: boolean }
export interface TraceReceipt<E> {
  label: 'live' | 'fixture';
  source_revision: string;
  sessions: SessionRecord[];
  gates: GateRecord[];
  extension: E;
}
```

`TranscriptEntry` stays defined in `check-slot-scratch-run.ts`; `checkChildTier` takes parsed entries. Signature: `checkChildTier(record: SkillDispatchRecord, transcript: { path: string; entries: TranscriptEntry[] }, expected: { model: string; effort: string }): TierCheck`. Move the entry-type import accordingly (define `TranscriptEntry` in the lib and re-export from the checker, or keep it in the checker and import into the lib; pick the smaller diff that keeps the checker's exports stable for its test).

`launchSkillSession` details: build argv `['claude','-p','--output-format','json','--model',model,'--effort',effort,prompt,'--dangerously-skip-permissions']`; spawn async with a 1800s timeout kill; parse `session_id` from stdout JSON (same fallback as `run-effort-guard-live.ts`: last non-empty stdout line); scan `<consumer>/.temp/hook-capture/pretool-*.json` for payloads with matching `session_id` and a `tool_input.skill` string; per dispatch read `posttool-<toolUseId>.json` for `tool_response.agentId`, wait up to 120s per agent for `subagentstop-<agentId>.json`, read `agent_transcript_path`; `handoff_path` is the dispatch's `tool_input.args` string; `skill` is `tool_input.skill`. Sort dispatches by `tool_use_id` for determinism.

## 5. Do-not, reasons and exceptions

- Do not change any CLI flag, receipt/artifact path or JSON field: criterion 4/5 require byte-compatible behavior; exception is a mismatch return with evidence, never a silent change.
- Do not change failure strings or the contrasting-session rule: the existing test pins them; exception is a revised brief from B.
- Do not touch `run-effort-guard-live.ts`, `check-effort-guard-live.ts` or any skill: out of scope; exception is a revised brief from B.
- Do not add exports beyond section 4 except `TranscriptEntry` placement: minimal surface for the next workers; exception is a mismatch with evidence.
- Do not weaken the stop-wait into a silent skip: a missing child transcript is a hard failure, because the checker must bind every dispatch to a transcript.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: exclusions above hold because behavior compatibility and minimal surface are the acceptance bar; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; write the lib file first (criterion 1, 2, 3).
2. Refactor the checker to delegate (criterion 5); run its existing test file for green (criterion 6).
3. Refactor the runner to delegate (criterion 4); verify by `hooks:typecheck` plus a diff review showing identical argv, receipt fields and paths (no live run in this brief).
4. Run the section-7 commands; paste results in the report.

Advisory size: about 3 files and under 12 turns (each file costs a read, an edit and a test run). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order (targeted checks first, then the regression net):

```bash
bun run hooks:typecheck
bun test ./.claude/hooks/tests/check-slot-scratch-run.test.ts
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results. No end-to-end artifact is owed by this brief; the trace's live run (a later brief) exercises `launchSkillSession`.

Known gaps stay explicit, especially: live `run-slot-scratch` behavior is unverified here (no harness; shared helper gets its live proof from the later trace run).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
