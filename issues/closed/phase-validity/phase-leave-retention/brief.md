# Brief: phase-leave-retention

## What

When a blueprint phase leaves its slot, its history leaves `.hook-state.json` instead of being copied into append-only `attempt_records`. That history is its dispatch records, attempt records, triage problems, residue acceptances, hard-break facts, pending findings and gate runs. The same cleanup removes items attributed to any walk phase outside the new slot (C). Attempt records with no blueprint phase, or whose handoff file no longer attributes them, are deleted one hour after `preserved_at`, unless a live dispatch record holds their window or a standing hard-break fact names their dispatch (B,C). Design-step timing is read from the live attempt and logged before its phase advances.

## Why

#476 measured `.hook-state.json` at 10.6 MB, parsed and rewritten on every hook mutation. `preserveAttemptRecord` copies every leaving, replaced, expired and denied dispatch into `attempt_records` with baselines and terminal snapshots, and nothing ever deletes from it. Every reader needs that history only while its phase is open or its window has a live retry. The hook-budget chart assigned this retention rule to this chart (hook-work Taken Q2).

## Done-criteria

1. After a phase P leaves through each leave path (`advance-phase.ts`, posttool auto-advance, checkpoint approval), hook state holds no dispatch record, attempt record, triage problem, residue acceptance, hard-break fact, pending finding or gate run attributed to P. It holds none for any other walk phase outside the new slot: neither items a surviving handoff file attributes (dispatch and attempt records) nor items their own `phase` field or problem id attributes (triage problems, acceptances, hard-break facts, pending findings, gate runs) (C). Items of the new slot remain (red-first: the base keeps P's attempt records and residue).
2. The transition to `completed` keeps the final phase's records, and the walk receipt is produced as before.
3. The prune pass deletes an unreferenced attempt record with no blueprint phase, or with a missing or unparsable handoff file, once one hour has passed since its `preserved_at` (red-first: the base never deletes attempt records). It keeps such a record while a live dispatch record has the same window key, so a retry admitted within the hour that is still running when the hour passes receives predecessor page ownership from `resolveRetryTransfers` (B). It also keeps a record whose `dispatch_id` a standing hard-break fact names, so a same-window clean completion still replaces that break after the hour, even with its handoff file gone (B,C).
4. Readers inside an open phase keep their results. A failed record is still superseded at close by a same-phase clean attempt record. A hard-break is still replaced by a same-phase clean attempt record.
5. (C) `record-design-step.ts` logs a non-null elapsed time for a design step whose dispatch record is still live, and for one whose record exists only as an attempt record. The homepage-design caller's pre-advance step, run over a scratch walk with seeded live records and no model launch, writes those log lines before the scratch phase advances.
