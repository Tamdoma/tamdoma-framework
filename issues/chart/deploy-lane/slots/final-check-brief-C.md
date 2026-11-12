# Focused final-shape check, chart deploy-lane, rounds reconcile-forward 1 and public-liveness 2, slot C

You are slot C, consultant to the chart door (slot A, hc t3k) in /home/ivan/Work/infra/tamdoma/framework.

A recorded its picks under full autopilot. The mechanisms added by the picks (from your rebuttals) are the proposed final shape. Read only the "## Taken" section of:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/forks/reconcile-forward.md (added mechanisms: R1 every reset site deployed in the same run; R2 hash-identical shortcuts only when the latest 09-deploy entry is completed; reset entry names the superseded attempt; Q3 live predecessor read for live redeploys only)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/forks/public-liveness.md (added mechanisms: first-positive return with per-request deadline bound; DoH failure kept apart from NXDOMAIN; IPv4 only; redirects re-resolved and pinned per hop in liveness; caller-passed resolver list; two leaves, the second blocked by the first)

One focused check: does any added mechanism fail on a reachable state, conflict with another pick or lock, or break an existing consumer? Cite code at HEAD (file and function) for each finding. Say "none" when you find nothing. Do not reopen picks you already argued in your rebuttal unless you have new evidence. Under 30 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/slots/final-check-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/deploy-lane/slots/final-check-C.md"
