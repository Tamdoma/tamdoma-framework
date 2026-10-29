# Merged opening map: pipeline-plumbing

All seven defects exist on HEAD 7ed70ac92 (A,B,C). Executed scratch repros: #450 #451 #457 #459 (B,C), #454 #466 #467 windows (B). Code-read for the rest (A).

## Per issue picks

- #450 project identity: resolve project only from real sources (explicit, blueprint binding, existing inputs.project_name); none → token stays, existing unresolved check refuses; never scope or blueprint name (A,B,C). Cost: hidden missing-project inputs become visible refusals (A,B,C). Keep binding precedence and STRATEGY_PATH_KEYS on the same source list (C).
- #451 workspace: resolver writes supplied workspace into inputs, conflicting existing value is an error, no fabricated 'global' (A,B,C). Rejected: teach both checkers ambient workspace (A,B,C).
- #454 no-forms: always write an empty form-keys-v1 map with zero network (A,B,C). Rejected: drop the declaration (loses check on form-bearing runs) (A,B,C); conditional outputs_written schema (A,B,C). Stale prior map replaced on a no-forms rerun (B). Precedent forms-declaration `forms: []` (A).
- #457 page cut: fix the cutter so no body after page 1 starts with `\n`, checker stays exact (A,C). B picks an explicit nonblank start frame per page with decoder change. Rejected by all: tolerant checker (A,B,C).
- #459 identity: sameBlueprintIdentity at advance-phase 148 and the four supersede compares (A,B,C); also residue-triage.ts:675 (A,C).
- #466 ended child: the reported string is the retained-child branch, so widening the absent-child judge alone fails (A,B,C). Pick: ended shape (final assistant entry, stop_reason not tool_use/pause_turn, no tool_use, before worker stop) counts failed-terminal, judge consults transcript for retained children too, offered child in ended shape owes no handback (A,C). B: obtain a real raw child record first; do not broaden all stop reasons. A: no raw transcript exists on this machine.
- #467 slot: (A,C) reclaim on collision when the claim's tool_use_id already has a tool_result in the session transcript; release first in posttool; identity-checked release. (B) finalize and release in one strict mutation, plus reconcile interrupted admission by tool-use identity; profile timings before any performance change. Rejected by all: longer timeouts, shorter TTL, storage redesign.

## Leaf split

- A,C: #450+#451 one leaf (same producer function). B: separate leaves.
- Six or seven parallel leaves, no dependency edges (A,B,C).

## Pitfalls and removals

- Missing project now refuses instead of resolving wrong: done-criterion covers explicit, existing, bound and missing project (B,C).
- Cutter contraction past page start: existing over-page refusal (C).
- False terminal on a live child: live SubagentStop unchanged, replay only (C); tool_use/pause_turn stay running (A,C).
- Reclaim deleting a live claim: only on proven tool_result; identity-checked release so a stale posttool cannot delete a newer claim (A,C).

## Differences

1. #457 cutter fix (A,C) vs start frame (B).
2. #466 broad ended shape now (A,C) vs real-record-first (B).
3. #467 transcript proof on collision + release-first (A,C) vs one-mutation finalize/release + profiling (B).
4. #450/#451 one leaf (A,C) vs two (B).
5. residue-triage:675 in scope (A,C), not named (B).
