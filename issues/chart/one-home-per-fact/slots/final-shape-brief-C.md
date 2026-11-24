# Final-shape check brief, one-home-per-fact, slot C

Round: A's autopilot picks after the forks rebuttal, 2026-11-22.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Task

One focused check of the proposed final shape: the `## Taken` section of each of
/home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/forks/h1-home.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/forks/record-route.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/forks/spec-copies.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/forks/review-guards.md.

Report only defects: a mechanism that cannot be built as written on framework main (path and symbol), a clash with a lock (INTAKE.md operator decisions, forks/signposts.md `## Taken`) or with page-data-by-script's taken design, a consequence if built as written, or a dependency that is file overlap rather than actual. Check especially: (1) whether anything writes under the workspace `context/`, sibling `deliverables/` or `.spec/shared/business/` during a website review run before `check-review-edit.ts check` runs (hooks, batch-lane, outcome records), which would make the scope check fail valid work; (2) whether `amend_business_paths` plus Edit-only fits `decideBusinessWrite`, `classifyDeclaredBusinessPath` and handoff schema validation; (3) whether the H1 leaf's three blocked-by entries are actual dependencies. Say "no defect" for a fork you find sound. Under 50 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/slots/final-shape-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/slots/final-shape-C.md"
