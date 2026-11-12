# Final-shape check, chart review-capture, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Round: A's picks for forks capture-settle and label-lines plus the split, 2026-11-12, under full autopilot. A recorded them after the rebuttals; check them once before A drafts the leaves.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/forks/capture-settle.md, section "## Taken"
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/forks/label-lines.md, sections "## Taken" (including the N4 item)
- Split: two standalone issues, each its own completion owner: issues/open/capture-settle/capture-settle/ (sources Tamdoma/tamdoma-framework#607, hands off now) and issues/open/label-lines/label-lines/ (sources #612, waits on the operator's N4 answer; both edit page-measure.mjs, file overlap only, no blocked-by).

Return, under 30 lines: each binding decision you find wrong, unprovable, or in conflict with another decision, a lock, or the code at HEAD, with evidence (tier, path or URL, date read) and the change you propose. Then one line: anything a leaf implementer would have to guess. "none" is a valid answer per section.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/final-check-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-capture/slots/final-check-B.md"
