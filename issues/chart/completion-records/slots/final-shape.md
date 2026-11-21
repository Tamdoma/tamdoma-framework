# Proposed final shape: completion-records (A's picks, 2026-11-20)

Batched corrections from A's one pick per fork. The full records are the `## Taken` sections of:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/forks/deliverable-excuse.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/forks/left-walk-entry.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/forks/phase-writer.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-records/forks/split.md

Marked corrections against the merged notes (each **[C]**):
1. **[C]** #763: besides the excuse in `evaluateVerificationDisposition`, `recordDeliverableOutcome` sets `bindings.artifacts` (sha) for a failing file that exists and `bindings.attempt`; a missing file gets none (B O3 narrowed by D P1, P2).
2. **[C]** #765: `enterBlueprintChecked` skips an unfinished record only when its handoff names the leaving blueprint (the `deleteBlueprintPhaseRecords` identity check) and its phase is history of that walk; recheck `eligibility` names the left phase (D O1 narrowed by B F5).
3. **[C]** #773: `upsertProgressionField` drops only the old value's lines (indented lines, column-zero `- ` items) and keeps every other line; done-criterion fixtures carry a comment, blank line, quoted key and hyphenated key after each written field (D P6 to P8).
4. Split: three standalone issues, one leaf each, no blocked-by.
