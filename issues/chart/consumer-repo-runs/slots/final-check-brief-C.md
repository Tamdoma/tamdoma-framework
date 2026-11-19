# Final-shape check brief: consumer-repo-runs, slot C

You are slot C. Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/slots/final-check-shapes.md (the batched final shapes for this chart's one autopilot pick round). You may read the two fork files it names and any code it cites.

## Task

One focused check of the [new] items only: does any of them break a lock, an existing test or a caller, or leave a case the proof shape misses? For each problem: the item, evidence (path:line or command result, date), and the smallest fix. Write "no problem" in one line otherwise. Under 30 lines. Same read-only and scratch limits as before (scratch under /tmp/consumer-repo-runs-c/).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/slots/final-check-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/consumer-repo-runs/slots/final-check-C.md"
