# Final-shape check brief, slot B: browser-gate-cost (round 1)

You are slot B for the chart-issues door (slot A, hc t1xr) on /home/ivan/Work/infra/tamdoma/framework. Do not edit any file outside your return path or any consumer repo.

## Task

One focused check of A's proposed final shape for round 1: /home/ivan/Work/infra/tamdoma/framework/issues/chart/browser-gate-cost/slots/final-shape.md. The picks and reasons sit in /home/ivan/Work/infra/tamdoma/framework/issues/chart/browser-gate-cost/forks/ (lock-corrections.md, first-paint-budget.md, recopy-line.md, lighthouse-sample.md, rerecord-cases.md, leaf-split.md). Check only the lines marked [new], the done-when lines and the blocked-by edges: does each one work on framework main as written, conflict with a lock (forks/decision-776.md, forks/decision-793.md), a signpost (forks/signposts.md Taken) or another pick, or leave an implementer guessing? Return only defects, each with the fact, evidence (path and function, tier, date), the consequence and the smallest fix. Write "no defect" if none.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/browser-gate-cost/slots/final-check-B.md. Then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/browser-gate-cost/slots/final-check-B.md"
