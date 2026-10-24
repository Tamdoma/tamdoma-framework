# Opening map: accepted-residue-phase (slot A)

Date 2026-10-21, HEAD 5ccdda904. Written from A's own reading before B and C returns were read.

## Cause

Confirmed. `readResidueFreshness` returns only the snapshot's `phaseEnteredAt` (.claude/hooks/infrastructure/residue-triage.ts:82-85). `residueDisposition` voids any acceptance whose `entered_at` differs (residue-triage.ts:451-453), without asking which phase the acceptance belongs to. The Skill rule applies one freshness to every unretired checker problem of every phase (verification-gate-failure.ts:41, 83-87). Close judges with the closing entry (advance-phase.ts:699), so close admits what admission voids one step later. The snapshot already carries `phase` (phase-actor.ts:91), and cohort slots come from `computePhaseSlots` (phase-actor.ts:574).

## Forks

- Where the fix lives. Pick: make the entry-time void phase-aware inside `residueDisposition`, applied only when the problem's phase belongs to the current entry. Every reader (gate, skill-completion:356, effort reconcile, userprompt-controls, intake validators, record-residue-acceptance report) gets the same answer, and already-stalled walks heal with no state edit. Rejected: retire on advance (a write in every close path, no healing of stalled walks); gate-only phase filter (other readers keep the bug).
- What "belongs to the current entry" means. Pick: the problem's phase is one of the current slot's phases, so cohort siblings sharing one entry time are all judged against it and a re-entered sibling still voids. Rejected: snapshot phase name only (a re-entered cohort sibling other than the named one would keep an old-entry acceptance).
- Later revival through changed artifact or bindings after advance. No pick needed if an operator lock covers it; to check.

## Pitfalls

- Re-entry of the accepted phase must still void (residue-disposition-branches test at line 159 guards it).
- Unaccepted old-phase checker problems must still block.
- Callers that build `{ phaseEnteredAt }` literals (advance-phase.ts) only judge the closing phase's own problems, so the field they lack must keep today's rule for them.
