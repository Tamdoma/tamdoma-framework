# Plan: denied-dispatch

Synthesis by slot A from `brief.md` + `design.md` (debate: no, direct synthesis).

## Decisions

D1 — Caller fields are `caller_agent_id` and `caller_transcript_path`, stored on
`SkillDispatch` at admission, threaded through `DispatchIdentityInput`
(`declared-output-window.ts:10`) and `DispatchIdentity`
(`hook-state-tracking.ts:62`). The record's `agent_id` keeps its meaning
(the worker id the Skill receipt binds); a nested denial's corroboration
"no receipt" therefore sees `agent_id === undefined` as designed (design R1).
`AttemptRecord` gains `not_started?: 'denied'` and `denial_kind?: string`.

D2 — `deriveAgentTranscriptPath(transcriptPath, sessionId, agentId)` moves
from `posttool-taskstop-skill.ts:102-107` to `hook-state-tracking.ts` and is
exported through the `hook-state` facade. `posttool-taskstop-skill.ts`
imports it (shared, not copied). It lives in hook-state-tracking because
posttool-taskstop-skill runs `main()` at module top and cannot be imported
by the tracking module without executing.

D3 — Sensor: a JSONL line scan of the calling transcript returning the
`toolDenialKind` of the first entry whose `message.content` holds a
`tool_result` block with `tool_use_id` equal to the record's
`tool_use_id`. Outer-entry field, per p5/p8/p14 probes. No text matching.
Unreadable or stamp-free transcript returns null → record kept (fails safe,
design limit 8). The scan stops at the first matching result, answering the
open question "how much of the calling transcript a reconcile reads": each
record stops at its own hit; the denied result sits a few entries after its
`tool_use`.

D4 — Accepted kinds, exactly the design's five:
`permission-rule`, `user-rejected`, `automode-blocked`,
`automode-unavailable`, `automode-parsing-error`. `interrupted` and
`cancelled` keep today's behavior.

D5 — Conflict = stamped record carrying a receipt (`forked` stamped,
`agent_id` or `task_id` set — that includes `forked === false`), a
completion claim (`claimed_at`), or a completion (`completed_at`). A
conflict is kept, never retired, and reported: `emit('WARN',
'denied-dispatch-conflict', ...)` plus a `{ key, kind }` entry in the
reconcile report (D6).

D6 — `reconcileDeniedDispatchesInState(state, input?): { retired: number;
conflicts: { key; kind }[] }` in `hook-state-tracking.ts`, one state-level
mutation (design R2). For each unfinished record in `state.skill_dispatches`
whose session matches `input.sessionId` (null = any, phase-close path) and
whose `tool_use_id` resolves a denial stamp (D3) from the calling transcript
(D7): conflict → keep + report (D5); else `preserveAttemptRecord` with
`{ not_started: 'denied', denial_kind: kind }`, delete the
`active_declared_output_windows` entry and the `skill_dispatches` entry for
that window key, and delete the `slot_dispatches` claim at
`record.session_id + ':' + record.skill` only when both the record's and
the claim's `tool_use_id` are equal strings — never a later attempt's claim
(criterion 7).

D7 — Calling transcript resolution per record: `caller_transcript_path` →
`input.transcriptPath` fallback for pre-change records without caller fields
→ null (unresolvable, kept). `caller_agent_id`/`input.agentId` present →
`deriveAgentTranscriptPath(transcript, session, agentId)`; absent → the main
transcript itself. The transcript file must exist. The stamped entry's
`sessionId` must equal `record.session_id` for the session match to hold;
in the p14 subagent transcript `sessionId` is the main session id, so this
does not exclude nested calls.

D8 — Reconcile call sites, both new:
- Pretool: `reconcileDeniedDispatches(sessionId, { transcriptPath, agentId })`
  — a thin `mutateHookStateStrict` wrapper over D6 — runs next to
  `reconcilePendingInline` in `runAdmission` (top, before effort guard, slot
  claim, enforcement and the unfinished-record refusal) and in `main()`'s
  non-framework early-allow path. sessionId null → no-op.
- Phase close: `decide()` calls `reconcileDeniedDispatchesInState(state)`
  once, right after `fromPhase`/`enteredAt` are established and before
  `pendingRefusals`/`blueprintPhaseRecords` — inside `withProgression`'s
  single mutation, so no nested strict mutation is allowed and none is made.
  Refusal strings name `key (denial-conflict)` when the named record is in
  the report's conflict list, so the conflict reaches the operator through
  the existing refusal output (design: consumer is "the existing refusal
  output").

D9 — `resolveDispatchByToolUse(toolUseId, sessionId)` gains the session
parameter (design B item 4): sessionId null → unchanged old behavior;
otherwise matches `dispatch.tool_use_id === toolUseId &&
dispatch.session_id === sessionId`. Its one caller,
`posttool-failure-skill.ts:73`, passes `hookData.sessionId`.

D10 — Fixtures: exact unmodified probe entries extracted verbatim from the
recorded transcripts into `.claude/hooks/tests/fixtures/denied-dispatch/` —
from `p5-main` (tool_use + `permission-rule` tool_result entry), `p8-main`
(`user-rejected`), `p14-subagent` (tool_use + `permission-rule`, laid out as
`subagents/agent-ada0c75421617e51e.jsonl` beside a copied p14-shaped main
transcript). `automode-blocked`, `automode-unavailable`,
`automode-parsing-error`, `interrupted`, `cancelled`, the unstamped error
and the conflict are hand-written single-entry transcripts, since no Skill
call with those stamps was captured. Probe `.jsonl.gz` sources stay in the
registered checkout's `issues/` tree and are never a test dependency
(not tracked in the worktree).

D11 — Test placement, all extensions of existing files per the design's
standing decision:
- `.claude/hooks/tests/slot-dispatch.test.ts` — spawned re-dispatch after
  denial: slot claim, session cap and re-claim freed (C1); nested denial
  through the agent transcript (C4); kind table retired-vs-kept (C1,C5).
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — `runDecide` close
  with a denied record retired (C2,C3), conflict kept + refused + reported
  (C6), interrupted/cancelled/unstamped/claimed unfinished all keep and
  still refuse (C5), foreign-session and later-attempt identity (C7).
- `.claude/hooks/tests/close-attempt-records.test.ts` — preserved
  `not_started`/`denial_kind` on the attempt record (C3).
- `.claude/hooks/tests/dispatch-outcome.test.ts` or slot file —
  `resolveDispatchByToolUse` session scoping (C7). Land in
  `slot-dispatch.test.ts` to keep spawned-fork imports local.

D12 — No agent or human doc describes the denied-dispatch lifecycle today;
one line states that no doc is affected.

## Read-first paths

- `.claude/hooks/pretool/pretool-skill.ts` — `runAdmission` admission order.
- `.claude/hooks/pretool/declared-output-window.ts` — `DispatchIdentityInput`,
  `openDeclaredOutputAuthority`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — dispatch records,
  `preserveAttemptRecord`, `resolveDispatchByToolUse`, slot claims,
  `abandonDeclaredOutputWindow` (not the retirement, design R2).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`,
  `AttemptRecord`, `SlotDispatch`, `mutateHookStateStrict`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `withProgression`
  (single mutation the close-time reconcile must ride inside).
- `.claude/workflow/scripts/advance-phase.ts` — `decide`, `recordExcusedByProof`,
  `blueprintPhaseRecords`.
- `.claude/hooks/posttool/posttool-taskstop-skill.ts` — `deriveAgentTranscriptPath`.
- `.claude/hooks/posttool/posttool-failure-skill.ts` — `resolveDispatchByToolUse` caller.
- `.claude/hooks/infrastructure/effort-evidence.ts` — transcript-entry shape.
- Tests: `.claude/hooks/tests/{slot-dispatch,phase-advance-decisions,close-attempt-records,pretool-skill}.test.ts`.
- Probe evidence (registered checkout, read-only):
  `issues/chart/dispatch-records/probes/transcripts/{p5-main,p8-main,p14-subagent-ada0c75421617e51e}.jsonl.gz`,
  `issues/chart/dispatch-records/probes/binary-extract.txt`.

## Needed interfaces

- `SkillDispatch.caller_agent_id?: string`, `caller_transcript_path?: string`
- `AttemptRecord.not_started?: 'denied'`, `denial_kind?: string`
- `deriveAgentTranscriptPath(transcriptPath: string | null, sessionId: string, agentId: string): string | null` — moved, exported via facade
- `deniedToolUseKind(transcriptPath: string, toolUseId: string): DenialKind | string | null` — hook-state-tracking, returns the stamped kind
- `reconcileDeniedDispatchesInState(state, input?: { sessionId?: string | null; transcriptPath?: string | null; agentId?: string | null })`
- `reconcileDeniedDispatches(sessionId: string, input: { transcriptPath: string | null; agentId: string | null })` — strict wrapper
- `resolveDispatchByToolUse(toolUseId: string, sessionId: string | null)` — signature change; update the failure-hook call
- `preserveAttemptRecord(state, key, record, extra?: { not_started: 'denied'; denial_kind: string })`

## Checklist (implementation units)

| Wave | Unit | Owns | Depends on |
|------|------|------|-----------|
| 1 | U1 denial core | `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts` (export), `posttool-taskstop-skill.ts` (import), `posttool-failure-skill.ts` (call) | — |
| 2 | U2 admission wiring | `declared-output-window.ts`, `pretool-skill.ts` | U1 (DispatchIdentity fields, reconcile) |
| 2 | U3 close wiring | `workflow/scripts/advance-phase.ts` | U1 (in-state reconcile) |

U2 and U3 share a wave: disjoint owned paths, no shared test resource, both
need only U1's landed exports. Waves run serially (U1 → {U2,U3}).

Synthesis (this pass) commits the test files and fixtures of D10–D11 before
any product code; product files are untouched by this commit.

## Verification — criterion → observation

C1 (re-dispatch admitted, slot/window/cap released):
`bun test ./.claude/hooks/tests/slot-dispatch.test.ts` — new tests spawn the
real `pretool-skill.ts`: first admission with a fresh transcript, append the
denial entry, then a second admission; asserts it exits 0, `.hook-state.json`
has the new `skill_dispatches` record, the old record and window are gone,
the `slot_dispatches` claim was released and a sixth claim under the cap is
admitted. Boundary: real hook process + real state file. Failure caught: a
denied call leaking slot/window/claim for 60 minutes. Size: seconds.
Rerun: after any change to admission order or reconcile.

C2 (phase close ignores denied record, units unclaimed):
`bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` — `runDecide`
on a seeded unfinished denied record + a completed covering record advances;
without the covering record it refuses naming uncovered units, proving the
denied record supplied none. Boundary: real `decide()` in `withProgression`.
Failure caught: close blocked 60+ minutes on a never-ran record. Size: seconds.

C3 (not-started evidence, no coverage):
same files — attempt_records entry carries `not_started: 'denied'` and the
denial kind, and `blueprintPhaseRecords`-driven readers never see it as
completed work. `close-attempt-records.test.ts` asserts the preserved fields.
Size: seconds.

C4 (nested call retires through agent transcript; caller ≠ worker):
`slot-dispatch.test.ts` spawned case with stdin `agent_id` +
`subagents/agent-<id>.jsonl` fixture: second admission retires the record,
and `record.agent_id` (worker) is never set to the caller's id.
Size: seconds.

C5 (interrupted/cancelled/unstamped/claimed-unfinished keep today):
`phase-advance-decisions.test.ts` — each record keeps refusing the close;
the test also stamps a `permission-rule` record in the same run and asserts
it retires, pinning the keep-vs-retire split. Size: seconds.

C6 (stamped + receipt/claim/completion = conflict, kept, reported):
`phase-advance-decisions.test.ts` — record kept, `decide` refusal names it
`(denial-conflict)`, reconcile report lists `{key, kind}`. Size: seconds.

C7 (session + tool_use_id + admitted-attempt identity):
`phase-advance-decisions.test.ts` — a same-tool_use_id record of another
session is untouched; a later `opened_at` attempt of the same handoff is
untouched; `slot-dispatch.test.ts` — `resolveDispatchByToolUse` returns null
across sessions. Size: seconds.

Proof commands use `bun test` (runner at AKROGON_BASE). No new proof
machinery; no credentials (`env: []`, no `Missing:` in `akrogon status`).

Intended red evidence (this pass, before product code):
- `check denied-dispatch-slot-tests: 1 implementation/check-denied-dispatch-slot-tests-1792267276237-671974.log`
  — 4 fail: re-dispatch after denial refused (slot still occupied),
  cap freed claim not admitted, `caller_agent_id` absent,
  `resolveDispatchByToolUse` unscoped. Keep-behavior cases pass today.
- `check denied-dispatch-advance-tests: 1 implementation/check-denied-dispatch-advance-tests-1792267283366-691153.log`
  — 5 fail: close still refuses on the denied record (retire path absent),
  no `denial-conflict` naming, no `not_started` evidence. The keep-side
  assertions (interrupted/cancelled/unstamped/claimed still refuse) hold
  today and guard the split.
- `check denied-dispatch-attempt-tests: 1 implementation/check-denied-dispatch-attempt-tests-1792267286593-695695.log`
  — 1 fail: `reconcileDeniedDispatchesInState` does not exist.

## Limitations

`toolDenialKind` is undocumented host internals; a host that drops or renames
it retires nothing and today's 60-minute behavior returns (fails safe).
No `automode-*` stamp on a Skill call was captured; those kinds are proven
by hand-written entries. Pre-change records without caller fields reconcile
only through the admission call's own transcript context.

## Implementation notes

2026-10-17 — check.repair F1: keep stored caller transcript and agent identity together, including an absent agent id for a main caller; use incoming caller context only when no caller transcript was stored, as required by design decision 2.3 and amendment R1 (the original calling transcript).

2026-10-17 — decisions taken at implement within the plan's own scope:
- `reconcileDeniedDispatches` is the strict-mutation wrapper used at pretool
  admission; `reconcileDeniedDispatchesInState` is the state-level mutation
  `decide()` calls inside `withProgression` (no nested strict mutation).
- The `report.conflicts` array is the in-process reporting channel; the
  operator-facing channel is `emit('WARN', 'denied-dispatch-conflict', ...)`
  plus the `(denial-conflict)` suffix on refusal strings naming the key.
- `preserveAttemptRecord`'s extra fields take an optional fourth argument
  `{ not_started: 'denied'; denial_kind: string }`; existing callers pass
  nothing.
- `hook-state.ts` re-exports `reconcileDeniedDispatchesInState`,
  `reconcileDeniedDispatches`, `deniedToolUseKind` and
  `deriveAgentTranscriptPath`; `posttool-taskstop-skill.ts` imports the
  derivation from the facade.
- A record missing `tool_use_id` or both caller fields and the admission
  input resolves no calling transcript and is skipped (never retired).

## Blockers

None.
