# Final-shape check, chart dispatch-contract, fork inline-completion, slot D

You are slot D, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. This is the one focused check for A's autopilot pick on this fork (round printed in A's terminal, 2026-11-12). The pick adds a mechanism none of the earlier notes held, so it comes back to you once.

## Input

Read the fork file's `## Findings` and `## Taken` sections: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/forks/inline-completion.md. The new parts (option f) are marked by the Taken bullets: posttool does nothing for an inline skill, and an inline handoff skill's Return completes its own dispatch through a new inline replay kind in `.claude/hooks/scripts/recheck-completion.ts`.

Check against live code at HEAD, no writes to this repo, no model calls:
1. Can `recheck-completion.ts` take an inline replay kind that runs gates, judges the landed log and calls `completeDispatchResult` once for an unclaimed record of an inline skill, using its existing claim and lease lock? Name anything in `completeDispatchResult` or the claim path that assumes a forked worker, a pin or a PostToolUse tool output and would refuse or misjudge an inline record.
2. Does leaving the record and declared-output window open from launch to that command break anything: other dispatches' admission or overlap, pretool reconcile, checkpoint arming, lease or slot release, the operator prompt hook?
3. Does `advance-phase.ts` (and the checkpoint path) refuse an open inline record and print the recheck command, as Taken pitfall (1) claims?
4. Anything else in the pick that is wrong.

## Return

Disagreements only, each with evidence (tier, source, date read). Say "none" for a point you accept. One-line verdict: accept f, or accept with named corrections, or reject with the reason. Under 30 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/inline-completion-final-check-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/inline-completion-final-check-D.md"
