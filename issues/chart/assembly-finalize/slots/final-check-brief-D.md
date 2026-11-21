# Final-shape check brief, slot D: assembly-finalize

You are slot D for the chart-issues door (slot A, hc t1xr), repo /home/ivan/Work/infra/tamdoma/framework, main 011c893c24. Do not edit any file outside your return path or any consumer repo.

## Task

A's picks for the contracts round (one autopilot pick) are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/forks/contracts.md, section Taken, with the corrections to locks #769 and #775 marked as dated corrections in pick 5 and pick 1. Run one focused check of that proposed final shape: for each pick, does it contradict a lock (/home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/forks/decision-769.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/forks/decision-775.md), a signpost (/home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/forks/signposts.md Taken), or inspected main code? Is any blocked-by edge missing or not a consumed output? Does any leaf in the split own a path under issues/? Name each defect with evidence (path and function, tier, date) and its consequence. Say "no defect" for picks you accept. Do not re-argue a choice already rebutted unless the final wording introduced a new defect.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/slots/final-check-D.md, then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/slots/final-check-D.md"
