# Final-shape check: content-unit-change (#516)

You are a chart consultant (slot letter in your prompt) for the framework repo /home/ivan/Work/infra/tamdoma/framework. Change nothing except your return file.

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Cite code as path:line.

Context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/content-unit-change/INTAKE.md (report #516). Opening map and picks across the batch: /home/ivan/Work/infra/tamdoma/framework/issues/chart/stale-dispatch-close/slots/map-merged.md section 5 and final-shape-B.md item 9 (B's defect: a successor manifest at a new path keeps the predecessor request live, so unitStatus can mark a successor unit complete from predecessor proof).

A's proposed final shape (autopilot pick) is in two fork files: /home/ivan/Work/infra/tamdoma/framework/issues/chart/content-unit-change/forks/outcome-transfer.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/content-unit-change/forks/inventory-route.md, each under Taken. Corrections versus the opening map: the manifest is rewritten in place with revision-valid records carried into the successor request (replacing the new-path variant); one deterministic batch-lane reconcile command owns add and retire; the walk path reuses the earlier-phase return and batch-lane rewrite --units.

One focused check: for each fork, "holds" or the concrete defect (path:line, what breaks), and any material question the implementer would otherwise have to guess. Under 50 lines.

Write to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/content-unit-change/slots/final-shape-<your slot letter>.md, then run exactly: `hc send t5 "done <your slot letter>: <absolute path of your file>"`
