# Design: denied-scan-single-pass

## Binding decisions, verbatim

### Scan shape (issues/chart/denied-dispatch-scan/forks/scan-shape.md)

A's pick under autopilot, 2026-10-21 (not operator words).

1a: one streamed pass per distinct calling transcript per reconcile. Candidates are grouped by `callingTranscriptPath` before any file is read; each wanted id keeps its own session match; the first `tool_result` entry for that id and session decides, stamped or not (unchanged first-result-wins); a file's pass stops once all its ids resolve; an unreadable or failing file keeps its records exactly as today; the scan stays inside the existing strict mutation; `reconcileDeniedDispatchesInState` keeps its signature for `advance-phase.ts`; conflict reporting is unchanged. Reason: removes the record multiplier for all three callers with no new state and no semantics change (A,B,C). Simplicity and removing over adding.

Proof: a reconcile over many records sharing one transcript reads that transcript once (red before: once per record; green after), plus mixed-batch behavior (denied, unstamped first result, no result yet, conflicted, other session) and a main-plus-nested-transcript case, with the existing denied-dispatch tests passing. Before/after reconcile timing on the same host at a stated transcript size and record count goes in the leaf report as evidence, not as a cap.

Rejected: 1b substring gate before parse (B1: can skip escaped matches; one pass already fits; not needed). 1c persisted offsets or cache (stale offsets on truncation, rewrite, resume, state reset). 1d skip conflicted records before the scan (drops conflict reporting, a contract change). 1e lazy reconcile on contention (restructures the claim path and delays evidence; recorded as the fallback if one pass ever proves too slow). Two-phase scan outside the lock (adds a revalidation race).

Standing dissent: none.

### Fail closed on hook failure (issues/chart/denied-dispatch-scan/forks/fail-closed.md), carried as an exclusion

The `"onFailure": "block"` settings change, `HOST_VERSION_FLOOR` and evidence classification belong to leaf `pretool-skill-fail-closed`. This leaf does not touch `.claude/settings.json` or `effort-guard.ts`.

### Chart Off route (issues/chart/denied-dispatch-scan/CHART.md), carried as exclusions

- Other whole-transcript reads on the same hook path (`latestVersionStamp`, `findInlineInterval`, `sessionTranscriptEnded`) run a fixed number of times per admission, not once per record. This leaf does not change them.
- Raising `HOST_VERSION_FLOOR` is rejected.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: this is a bug fix inside one function, proven at the real boundary the repo's hook tests already use. Criterion 1 is the cost criterion. It names the structural work removed (one read per transcript instead of one per record). It is proven by a test that counts file opens or reads of the calling transcript during one reconcile over many records sharing it, and it fails before the change and passes after. No wall-second cap. Criteria 2 to 4 are proven in-process against `reconcileDeniedDispatchesInState` with synthetic transcripts written by the existing denial-entry helper style (`denialEntry` in `slot-dispatch.test.ts`, the `close-attempt-records.test.ts` reconcile case). Criterion 5 is proven by the existing denied-dispatch admission and phase-close cases, which must keep passing unchanged. No live host, model call, browser or new machinery is needed. A test never keeps a hand-copied list of another file's entries.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/infrastructure/hook-state-tracking.ts`:
  - `reconcileDeniedDispatchesInState(state, input)`: same signature and `DeniedDispatchReport` return. It first collects candidates with today's filters, in order: has `tool_use_id`, matches `input.sessionId` when one is given, and has a non-null `callingTranscriptPath(record, input)`. It groups them by transcript path and runs one stream per path to resolve every wanted `(session_id, tool_use_id)` pair. Then it applies today's per-record decision (`isDenialKind`, `denialConflict` with its WARN, `preserveAttemptRecord`, `releaseAttemptSlotClaim`, window delete), in the same record order as today.
  - The single-pass reader that replaces per-id use of `deniedToolUseKind`. It reuses `transcriptLines`, `parseTranscriptLine` and the `tool_result` block check. Each line is parsed once. For each wanted pair, the first entry whose `sessionId` matches and whose content holds a `tool_result` for that id decides: a non-empty string `toolDenialKind` is the stamp, anything else is `null` (kept). A pair resolved by an unstamped first result is never revisited by a later stamped result. The pass stops when every pair for that file is resolved. A pair still unresolved at EOF answers `null`.
  - Read failure: today each record's own stream catches any error and answers `null`, so a pair whose first result came before the failure point is still decided. The single pass keeps that: pairs resolved before a thrown read or open error keep their answers, and every unresolved pair in that file answers `null`. One file's failure never affects another file's pairs.
  - `deniedToolUseKind(transcriptPath, toolUseId, sessionId)` is exported and re-exported from `.claude/hooks/infrastructure/hook-state.ts`, with no other caller found at charting. Open for the plan: keep it as a one-id wrapper over the new reader, or remove it and its re-export when no caller remains.
- Tests for criteria 1 to 4 sit beside the existing denied-dispatch cases in `.claude/hooks/tests/`. Open for the plan: how the test observes the read count. Options include `spyOn` of the `fs` functions that `transcriptLines` calls, which works only if the module's `import * as fs` binding is spy-visible under Bun, or another seam that adds no production configurability.

Consumers of the changed function, all unchanged:

- `reconcileDeniedDispatches` (same file), called by `.claude/hooks/pretool/pretool-skill.ts` `runAdmission` and its non-framework Skill branch, inside `mutateHookStateStrict`.
- `.claude/workflow/scripts/advance-phase.ts` phase close, which calls `reconcileDeniedDispatchesInState(state)` with no session filter and reads `.conflicts`.

State the change relies on: none new. No offsets, cache or persisted scan state. The scan stays inside the existing strict mutation, so the lock hold time falls with the scan. The 5 s lock wait and 10 s stale threshold in `hook-state-core.ts` are unchanged.

Exclusions: `.claude/settings.json`, `effort-guard.ts` `HOST_VERSION_FLOOR` and evidence classification belong to leaf `pretool-skill-fail-closed`. `latestVersionStamp`, `findInlineInterval` and `sessionTranscriptEnded` are off route. Record pruning and the 1 h declared-output window TTL are unchanged.
