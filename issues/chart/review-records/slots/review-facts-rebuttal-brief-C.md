# Rebuttal, chart review-records, fork review-facts, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k).

## Task

Read only /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-merged.md (plus live code you need to check a claim). Return one disagreement-only rebuttal: for each point in the merged notes you dispute (a misattributed tag, a wrong fact, an option judged on a wrong premise, a pitfall with no removing step), state the point, your correction and the evidence (file and function, or source with date). Say nothing about points you accept. Under 40 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-rebuttal-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-rebuttal-C.md"
