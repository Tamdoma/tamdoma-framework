# Scan shape

## Question

Q1. How should the denied-dispatch retire pass find host denial stamps so its cost no longer multiplies by the number of same-session dispatch records, and how is that proven?

### Carries

- Locks: none before this fork.
- Related: [fail-closed](fail-closed.md).
- Operator correction (verbatim, intake): "And consult with them across all charts."

## Findings

Full notes: [slots/map-A.md](../slots/map-A.md), [slots/map-B.md](../slots/map-B.md), [slots/map-C.md](../slots/map-C.md), merged [slots/map-merged.md](../slots/map-merged.md), rebuttals [slots/map-rebuttal-B.md](../slots/map-rebuttal-B.md), [slots/map-rebuttal-C.md](../slots/map-rebuttal-C.md).

- better-than-training · `.claude/hooks/infrastructure/hook-state-tracking.ts` `reconcileDeniedDispatchesInState`, `deniedToolUseKind`, `transcriptLines`, read 2026-10-21 · each record starts a fresh stream that parses every line until that id's first `tool_result`; an id with no result reads to EOF · the fix is to collapse reads per transcript (A,B,C).
- better-than-training · callers `pretool-skill.ts` `runAdmission` and the non-framework Skill branch, `advance-phase.ts` phase close (no session filter) · one change in `reconcileDeniedDispatchesInState` covers all three (A,B,C).
- better-than-training · measured 2026-10-21 by A in the scratchpad: one full scan 298 ms on a 289 MB local transcript; synthetic 88 MB, 46 ids: 714 ms as 46 scans vs 137 ms as one pass (A).
- better-than-training · `hook-state-core.ts` `mutateHookStateStrict`, 5 s lock wait, 10 s stale threshold · keeping the scan inside the mutation is fine once it is one pass at measured sizes; B2: no universal time claim beyond the measured inputs (B,C).
- better-than-training · `denialConflict` runs after the scan; skipping completed or claimed records first drops the conflict WARN and phase close's `deniedConflicts` (A,B,C).
- B1 (B rebuttal): a raw substring gate before `JSON.parse` can skip a validly escaped `tool_result` or id; post-parse checks stop false positives, not skipped matches. Accepted by A.
- C rebuttal: lazy reconcile on contention (1e) is a viable fallback, not unsound; kept as a recorded fallback.
- C rebuttal (F4): timing kept as recorded before/after evidence at a stated size, not as a pass/fail cap.

## Taken

A's pick under autopilot, 2026-10-21 (not operator words).

1a: one streamed pass per distinct calling transcript per reconcile. Candidates are grouped by `callingTranscriptPath` before any file is read; each wanted id keeps its own session match; the first `tool_result` entry for that id and session decides, stamped or not (unchanged first-result-wins); a file's pass stops once all its ids resolve; an unreadable or failing file keeps its records exactly as today; the scan stays inside the existing strict mutation; `reconcileDeniedDispatchesInState` keeps its signature for `advance-phase.ts`; conflict reporting is unchanged. Reason: removes the record multiplier for all three callers with no new state and no semantics change (A,B,C). Simplicity and removing over adding.

Proof: a reconcile over many records sharing one transcript reads that transcript once (red before: once per record; green after), plus mixed-batch behavior (denied, unstamped first result, no result yet, conflicted, other session) and a main-plus-nested-transcript case, with the existing denied-dispatch tests passing. Before/after reconcile timing on the same host at a stated transcript size and record count goes in the leaf report as evidence, not as a cap.

Rejected: 1b substring gate before parse (B1: can skip escaped matches; one pass already fits; not needed). 1c persisted offsets or cache (stale offsets on truncation, rewrite, resume, state reset). 1d skip conflicted records before the scan (drops conflict reporting, a contract change). 1e lazy reconcile on contention (restructures the claim path and delays evidence; recorded as the fallback if one pass ever proves too slow). Two-phase scan outside the lock (adds a revalidation race).

Standing dissent: none.
