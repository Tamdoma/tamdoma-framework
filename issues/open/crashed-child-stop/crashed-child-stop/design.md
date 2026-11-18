# Design: crashed-child-stop

## Binding decisions, verbatim

From issues/chart/completion-false-stops/forks/repair-shape.md, Taken (A under full autopilot, 2026-11-18), K1: "one absent-child judge shared by live and recheck. It runs in `subagentstop-skill.ts` and `posttool-skill.ts` once the worker's handback and shell obligations are met, not inside `recordAgentStop` (C's correction). It covers both orders, stop before receipt and receipt before stop (B). It passes `recovered_children` to completion. A stop that still ends suspended queues one notice through the existing notice surface, naming the conditions and `replayCommand`." Reason: signpost 5a (never a silent dead end) and removing the second judge (maps D, E). Foreclosed: notice only, which keeps two judges; judging inside `recordAgentStop`, which loses `recovered_children` provenance and adds transcript reads inside the ledger lock (slots/rebuttal-C.md).

Corrections from the final-shape check (slots/check-{B,C,D,E}.md), bound here:
- The notice is queued by a writer that does not finish the dispatch. The existing completion publisher sets `completed_at` before queuing (B, C), so it is not reused as is. The queue drained by `userprompt-controls.ts` is the surface, and `handleTaskNotification` drains it before it reports "Batch ... complete" and exits (C).
- One notice per attempt per unchanged condition set (E).
- No notice while a child is listed in the task snapshot or holds an unresolved Agent launch, because that is live work (B, D).
- A child launched after the worker stop voids the earlier proof (B).

Session signposts that apply: 4a (one passing and one failing case on the property; tests pinning "Live callers pass no judge" are rewritten to the property) and 5a.

Exclusions: the K2, 1a and 2a decisions of the same fork belong to synthetic-turn-evidence, gate-input-scope and design-close-evidence.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1, 2 and 4 are reproduced defects, red before and green after. Criteria 3 and 5 are kept protections, green before and after. All run at the hook boundary (handler calls with a real hook-state fixture and real transcript files), never a mock of the judge. No end-to-end harness run is needed, since no browser or runtime wiring is involved beyond the hook entry points.

## Leaf architecture

- Owned: `.claude/hooks/posttool/subagentstop-skill.ts`, `.claude/hooks/posttool/posttool-skill.ts` (receipt path), a shared module under `.claude/hooks/infrastructure/` holding the proof moved from `.claude/hooks/scripts/recheck-completion.ts` and recheck's import of it, the non-finishing notice writer in `.claude/hooks/infrastructure/hook-state-tracking.ts` (and `hook-state.ts` if the queue lives there), `.claude/hooks/userprompt/userprompt-controls.ts` (`handleTaskNotification` drain order), and their tests.
- Unchanged: `recordAgentStop` and `evaluateAgentStop` stay ledger-only (lifecycle-prune tests, case C2e). The existing refusals in the proof stay as they are: an absent task snapshot, a listed task, a transcript with no terminal entry, a terminal entry at or after the worker stop, and unresolved Agent launches.
- Consumers of the changed state: `completeDispatch` in `skill-completion.ts` reads `recovered_children` (existing field). `replayCommand` in `hook-state-tracking.ts` supplies the recovery text. `drainCompletionNotices` shows queued lines once and clears them.
- Open for the plan: where the stop-before-receipt order holds the proof until the receipt binds the attempt, and the key the dedup rule uses for "same conditions".
