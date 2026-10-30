# Design: transcript-positions

## Binding decisions, verbatim

Source fork: issues/chart/hook-budget/forks/hook-work.md (A's picks under autopilot, 2026-10-29, with standing consultant dissent: none). Corrections below are binding over the Taken lines they change.

- Q1 = 1a: each dispatch record and slot claim stores the calling transcript's byte position at admission; reconciliation reads only complete lines appended since, substring-filtered for wanted ids, outside the state lock, and applies results inside the lock re-validated per record; the position is bound to the resolved transcript path, resets on shrink or replacement, and advances only past complete lines. One reader serves denial retirement, slot-claim release and phase-close conflicts; conflict evidence is kept, retirement eligibility is separate from conflict observation. Records without a position get one substring-filtered full read on the first admission after the update, outside the lock. Reason: removes the growth term with today's semantics. Rejected: filter-only (still grows), close-time reconcile (blocks retries), event-only hooks (no hook covers every denial kind), timeout raise. Dissent: none standing (B accepted conflict retention as folded in).

Correction 2026-10-29:

- Q1 bootstrap (B, FC-B1; replaces "one substring-filtered full read on the first admission"): records without a position, and positions invalidated by shrink or replacement, are reconstructed by one explicit reconcile command run outside hooks; admission does not scan unbounded history, stays blocked for the affected record and names that command.
- Q1 phase close (C, D5): the reader splits into collect (reads transcript bytes, no lock) and apply (inside the caller's mutation, re-validated per record); admission and `advance-phase` both call collect before their mutations; `reconcileDeniedDispatchesInState` keeps only the apply half.
- Q2 `findInlineInterval` (C, D3; replaces its "read backward" grouping): the pending-inline entry stores the transcript byte position when it opens, and the interval is parsed forward from there to the first closing boundary, so cost is the interval's size.

Correction 2 2026-10-29:

- Inline position (C, D1; replaces the "stores the transcript byte position when it opens" line): the pending-inline entry carries the admission byte position stored on its dispatch record at PreToolUse, taken before the Skill call ran; for positional skills with no dispatch record the entry records that no position exists and the scan locates the start line by id substring before parsing forward.
- Replacement detection (C, D3): each stored position carries the transcript's device and inode from the same `fstat` that took its size; a mismatch, or a size below the position, invalidates it and routes the record to the bootstrap command.
- Blocking scope (C, D4): a record or slot claim without a valid position blocks only admissions its unreconciled state can change (a same-key retry, a claim on its slot, a claim while it counts toward the session cap); those refusals name the bootstrap command; all other admissions proceed without reading its history.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md: bugs fixed here show the failing case on the base first; proofs run at the real module/CLI boundary with scratch transcripts and state built in the test, no live model call and no new proof machinery; expected results come from the base run or independent fixtures, never from the code under change; no hand-copied lists of skills or gates.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/hook-state-tracking.ts` (`denialKindsForTranscript`, `reconcileDeniedDispatchesInState` reduced to the apply half, a collect half, `claimSlotDispatch` collision read, position fields on dispatch records and slot claims), `.claude/hooks/infrastructure/hook-state-core.ts` (dispatch record, slot claim and pending-inline types gain position, device, inode; slot claims also store their claim-time transcript path or its absence) (C), `.claude/hooks/pretool/pretool-skill.ts` (`runAdmission` calls collect before its mutation; the three refusals name the command), `.claude/workflow/scripts/advance-phase.ts` (calls collect before its close mutation), `.claude/hooks/infrastructure/effort-evidence.ts` (`findInlineInterval` and `buildInlineEvidence` take the stored position on `InlineObservationInput`), with the position threaded at all three construction sites: `pretool-skill.ts` reconcile (from the pending entry), `skill-completion.ts` `recordEffortEvidence` (from the dispatch record) and `effort-evidence-reconcile.ts` (from the pending entry); the `skill-completion.ts` and `effort-evidence-reconcile.ts` changes are files gate-runs-outside-hooks also edits, taken here for the input field only (B,C), `.claude/hooks/posttool/posttool-skill.ts` (pending-inline entry carries the admission position; the explicit no-position case stays for positional skills) (B), one new reconcile command under `.claude/hooks/scripts/`, and tests.

Excluded: `sessionTranscriptEnded` and `latestVersionStamp` (admission-reads), gate execution (gate-runs-outside-hooks), historical attempt-record retention (phase-validity chart).

State relied on: `denialConflict` conflicts feed `advance-phase.ts` close refusals; the apply half must keep producing them. `claimSlotDispatch` re-verifies the claim inside the strict lock (slot-claim-liveness); keep that re-check against the position-read result. Open for the plan: the reconcile command's name and whether it reuses `reconcileDeniedDispatchesInState` apply under one strict mutation per transcript.
