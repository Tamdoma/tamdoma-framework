# Seat B: disagreements only

## R1. Q1: Stopped-gate entry still needs RESUME

Direct entry from an awaiting gate and clearing an already-stopped gate are different operations. Replay C4 demonstrates that entry can bypass stop, not that this satisfies the carried operator constraint. The skill's scope does not make that bypass an acceptable rework contract.

**Evidence:** `operator`, supplied Carries, 2026-10-21: do not clear a stopped gate without typed RESUME. `better-than-training`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `enterBlueprintChecked` and `resumeCheckpoint`, inspected at `042d4644d`, 2026-10-21: both clear the gate, but entry does not check stop status.

**Change:** Direct entry from an awaiting gate can remain an option. Require RESUME before entry when the gate is stopped, or obtain an explicit operator amendment to that carried constraint.

## R2. Q3: Body-binding consistency does not prevent skipped copy review

C's guard catches an unassembled edit. It does not catch an edit followed by assembly/finalization without copy review. Then the body binding matches and build records fresh hashes. “Review proof is routing through the phase” requires a mechanism tying that phase's successful completion to the bytes being consumed. A new self-written receipt alone is also insufficient.

**Evidence:** `better-than-training`, `write-review-copy/subroutines/lanes/satellite.md`, `write-satellite-content/scripts/finalize-network.ts`, and `_shared/libraries/build-record.ts`, inspected at `042d4644d`, 2026-10-21: assembly/finalization rebind content separately from review judgment. Build hashes record current output without a copy-review completion binding.

**Change:** Bind successful review completion to reviewed content and verify that binding before build. Reuse existing completion evidence where possible. Alternatively, explicitly narrow the guarantee to catching unassembled edits and leave the fork's skipped-review case unresolved.

## R3. Q3: A replay case does not remove unfinished-record refusal

The proposed halt-at-build replay is validation, not the mechanism that lets entry pass. A genuine unfinished dispatch blocks checked entry.

**Evidence:** `better-than-training`, `hook-state-checkpoint.ts`, `enterBlueprintChecked`, inspected at `042d4644d`, 2026-10-21: any blueprint-mode record lacking `completed_at` refuses entry before cleanup.

**Change:** Specify how a failed build reaches a truthful terminal dispatch state, then replay that transition. Do not delete or mark unfinished work successful merely to allow entry.
