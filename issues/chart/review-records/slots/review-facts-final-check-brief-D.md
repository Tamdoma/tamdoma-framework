# Final-shape check, chart review-records, fork review-facts, slot D

You are slot D, a consultant to the chart door (slot A, hc terminal t3k).

## Task

A picked 1a 2a 3a 4a under autopilot and folded the rebuttal corrections into one proposed final shape: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-final-shape.md. Run one focused check of that file only: for each marked correction and each mechanism, say whether it is wrong against live code at HEAD (with file and function), internally inconsistent, or leaves an implementer to guess. Do not re-argue picks; disagreement with a pick goes in one line as standing dissent. Under 30 lines. "No defects" is a valid return.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-final-check-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/review-facts-final-check-D.md"
