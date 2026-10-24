# Plan: denied-scan-single-pass

Synthesis for debate-off leaf. Brief done-criteria 1-5, design scan-shape 1a (single
streamed pass per distinct calling transcript per reconcile), exclusions carried
verbatim (no `.claude/settings.json`, `effort-guard.ts`, `HOST_VERSION_FLOOR`,
`latestVersionStamp`, `findInlineInterval`, `sessionTranscriptEnded`, no offsets,
cache or persisted scan state).

## Decisions

- D1 — Group candidates by resolved calling transcript, one streamed pass per file.
  `reconcileDeniedDispatchesInState` first collects records as today, in record order:
  has `tool_use_id`, passes the `input.sessionId` filter when one is given, and has a
  non-null `callingTranscriptPath(record, input)`. It builds `Map<transcriptPath,
  {key, record}[]>` preserving record order, runs one scan per path that resolves every
  wanted `(session_id, tool_use_id)` pair, then applies today's per-record decision
  (`isDenialKind`, `denialConflict` with its WARN, `preserveAttemptRecord` with
  `{ not_started: 'denied', denial_kind }`, `releaseAttemptSlotClaim`, window delete,
  record delete, empty-map cleanup) in the original record order over the merged
  answers. Signature and `DeniedDispatchReport` shape unchanged.
- D2 — Reader interface. New module-private function
  `denialKindsForTranscript(transcriptPath: string, wanted: Map<sessionId,
  Set<toolUseId>>): Map<sessionId, Map<toolUseId, string | null>>`. It reuses
  `transcriptLines`, `parseTranscriptLine` and the `tool_result` block check. For each
  entry, only pairs whose `sessionId` matches are candidates; the first entry holding a
  `tool_result` for a wanted id resolves that pair: non-empty string `toolDenialKind`
  is the stamp, anything else resolves `null`. Resolved pairs are deleted from
  `wanted`; a pair resolved by an unstamped first result is never revisited. The pass
  stops when every pair for the file resolves. Pairs unresolved at EOF answer `null`
  (absent entries read as `null` by the caller).
- D3 — Per-file failure containment. The scan's whole body runs inside try/catch, same
  as today's per-record catch: a thrown open or read resolves nothing further, pairs
  resolved before the throw keep their answers, every unresolved pair in that file
  answers `null`, and no other file's pairs are affected.
- D4 — Remove `deniedToolUseKind`. Charting found no caller besides the reconcile and
  the `hook-state.ts` re-export; live grep in this worktree confirms none (no test,
  doc or script reference). Design's open question resolved by removal: the one-id
  reader is the shape that invites the per-record scan back. Delete the export and its
  re-export line in `.claude/hooks/infrastructure/hook-state.ts`.
- D5 — Read count observed via `spyOn(fs, 'openSync')` filtered by transcript path.
  `transcriptLines` opens through `fs.openSync`, and the lesson
  `2026-09-14-bun-spyon-fs-cross-module` confirms `bun:test` `spyOn` intercepts
  cross-module `import * as fs` bindings. No production seam or configurability added.
- D6 — New tests live in `close-attempt-records.test.ts`, beside the existing
  in-process `reconcileDeniedDispatchesInState` case, one `bun test --isolate`
  invocation for the file. Criterion-2's five bullets run as one mixed-batch
  reconcile; the conflict sub-case (record holding `claimed_at`) asserts
  `{ key, kind }` in `report.conflicts` and record kept.
- D7 — Timing evidence is a temporary bun script run during implementation: an
  in-process state with N records on a synthetic M MB transcript, reconciled through
  `reconcileDeniedDispatchesInState` at the parent commit and at the leaf head, with
  size, record count and both timings written into `implementation/report.md` as
  evidence (no pass/fail cap). The script is deleted before the leaf completes.

## Read first

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `transcriptLines` (~:90),
  `parseTranscriptLine` (:116), `hasToolResultFor` (:128), `deniedToolUseKind` (:141),
  `callingTranscriptPath` (:811), `denialConflict` (:824), `releaseAttemptSlotClaim`
  (:834), `reconcileDeniedDispatchesInState` (:852).
- `.claude/hooks/infrastructure/hook-state.ts` (:88) — facade re-export to drop.
- `.claude/hooks/tests/close-attempt-records.test.ts` — existing reconcile case and
  the four new criterion tests (appended).
- `.claude/hooks/tests/slot-dispatch.test.ts` (:379+) — denied-dispatch admission
  cases; `denialEntry` helper style.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` (:2138+) — `seedDeniedRecord`,
  fixtures, conflict and keep cases.
- `.claude/hooks/tests/fixtures/denied-dispatch/` — recorded probe transcripts.
- `.claude/hooks/pretool/pretool-skill.ts` (:282, :588) and
  `.claude/workflow/scripts/advance-phase.ts` (:842) — unchanged consumers.

## Interfaces

- Changed: `reconcileDeniedDispatchesInState(state, input)` — same signature,
  same `DeniedDispatchReport`; internals grouped per D1.
- Added (private): `denialKindsForTranscript(transcriptPath, wanted)` per D2.
- Removed: `deniedToolUseKind` and its `hook-state.ts` re-export (D4).
- Test helpers added in `close-attempt-records.test.ts`: `dispatchRecord`,
  `resultEntry`, `writeTranscriptLines`, `opensFor`, `SINGLE_SESSION` const.

## Waves (serial-solo: one unit, A implements)

- U1 — owns `.claude/hooks/infrastructure/hook-state-tracking.ts`,
  `.claude/hooks/infrastructure/hook-state.ts`,
  `.claude/hooks/tests/close-attempt-records.test.ts`. No shared test resource.
  Steps: grouped single-pass scan per D1-D3, `deniedToolUseKind` removal per D4,
  run criterion tests green, run C5's existing denied-dispatch files, produce the
  D7 timing table, commit. The criterion tests are already committed red-first
  (commit `6ff4247e2`).

## Criterion proofs

- C1 "one read per distinct calling transcript" — observation: `fs.openSync` calls
  whose path is the shared transcript during one `reconcileDeniedDispatchesInState`
  over 12 same-session records naming it. Before: 12; after: 1. Failure caught: the
  per-record transcript re-read that nearly hit the 8 s pretool hook timeout.
  Command: `bun test --isolate ./.claude/hooks/tests/close-attempt-records.test.ts`
  (case: "a reconcile over records sharing one calling transcript opens that file
  once"). Size: seconds. Rerun trigger: any change to `hook-state-tracking.ts` or
  `hook-state.ts`. Red at base: `check plan-tests: 1`
  (`implementation/check-plan-tests-1792590467743-4145662.log`), 12 opens observed.
- C2 "mixed batch decides as the per-record check did" — observation: one reconcile
  over five records (denied stamp, unstamped-first-then-stamped, no result,
  other-session under the session filter, stamped + `claimed_at`). Before and after:
  denied retires with `not_started:'denied'`/`denial_kind` evidence plus claim and
  window release; the other four stay with the conflict reported as
  `{ key, kind: 'automode-blocked' }`. Failure caught: a batched reader resolving the
  wrong pair, overwriting an unstamped first result, or dropping conflict reporting.
  Command: same file (case: "one reconcile decides every record the way the
  per-record check did"). Size: seconds. Rerun trigger: same. Green at base
  (preserved semantics).
- C3 "different calling transcripts each decided from their own file" — observation:
  one unfiltered reconcile over a `caller_transcript_path` record (main file) and a
  `caller_transcript_path` + `caller_agent_id` record (nested agent file under
  `<dir>/<session>/subagents/`), both stamped. Before and after: each file opened
  once, both retired with their own kinds. Failure caught: dropping the nested-path
  derivation in the grouping or re-reading one file for both. Command: same file
  (case: "records resolved to different calling transcripts are each decided from
  their own file"). Size: seconds. Rerun trigger: same. Green at base.
- C4 "unreadable transcript keeps its records, other files still decide" —
  observation: one unfiltered reconcile over a record naming a nonexistent path and
  a record naming a readable stamped file. Before and after: the first is kept, the
  second retires. Failure caught: one file's error aborting the whole reconcile.
  Command: same file (case: "an unreadable calling transcript keeps its records
  while other files still decide"). Size: seconds. Rerun trigger: same. Green at
  base.
- C5 "admission and phase close unchanged" — observation: the existing denied-
  dispatch cases: `slot-dispatch.test.ts` (denied slot dispatch releases claim and
  re-dispatch admits; subagent retry retires a main-transcript denial; nested-
  transcript retirement; interrupted/cancelled/unstamped keeps) and
  `phase-advance-decisions.test.ts` denied block (close retire/advance, conflict
  refusal with `deniedConflicts`, completed-conflict report, identity guard).
  Before and after: all pass unchanged. Failure caught: any wiring or semantics
  break visible at the admission or phase-close boundary. Command:
  `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts`
  run in implementation (and by merge `verify` → `hooks:selftest`). Size: minutes
  (slot-dispatch spawns real pretool hooks). Rerun trigger: same.

## Verification

- Test commit `6ff4247e2` precedes product code; C1 shown red at base via
  `check plan-tests: 1`, C2-C4 green at base (preserved-semantics guards).
- Implementation: C1-C5 commands above green; `checks.cheap` and merge `verify`
  run the repo gates including `hooks:selftest` over the denied-dispatch files.
- D7 timing numbers recorded in `implementation/report.md`.

## Docs

No agent or human doc is affected: the changed surface is one private function's
internals plus a private reader and a facade re-export removal; no doc references
`deniedToolUseKind` or the reconcile scan shape.
