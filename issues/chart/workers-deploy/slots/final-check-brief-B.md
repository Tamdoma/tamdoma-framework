# Final-shape check brief, slot B: workers-deploy

You are slot B, consultant for the chart-issues door (slot A, hc t1xr), repo /home/ivan/Work/infra/tamdoma/framework (main 32dda55826). Do not edit any file outside your return path. Make no outside call that writes anything.

## Task

Round: A's autopilot picks of 2026-11-21 for three forks. Read only the `## Taken` sections of:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/forks/lock-corrections.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/forks/build-variables.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/forks/n3-proof.md

These add mechanisms to the #794 lock and fix #787's contract. Do one focused check: does any pick fail on main as stated (a named function, schema, reader or order that does not behave as the pick assumes), conflict with another pick or with the lock's Done when, or leave something the implementer must guess? Your standing dissents are already recorded; do not restate them. Each line: the pick, the defect, the evidence (path and function), the smallest fix. Write "none" if nothing fails.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/final-check-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy/slots/final-check-B.md"
