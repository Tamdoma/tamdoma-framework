# Final-shape check, slot C: stop-rule correction 2

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

Your leaf review (slots/leaves-review-C.md) showed the round bound at `batch-lane.ts repair` misses the Buffalo loop and that `phase_entered_at` is absent in direct mode. A proposes "Correction 2" at the end of /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/forks/findings-and-exit.md: count consecutive same-gate runs per unit and kind at `gate-repairs.ts emit`, refuse the third with `HALT: INCOMPLETE` and no envelope.

Check only this correction against framework main: a concrete case where it lets the #829 loop continue, halts a walk that should proceed, cannot be built from what emit can read, or conflicts with another taken pick in forks/review-unit.md or forks/findings-and-exit.md. Path and symbol per claim. Write "none" if it holds. Under 25 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/round-bound-check-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/round-bound-check-C.md"
