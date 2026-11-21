# Leaf review brief, slot B: dist-checker-truth

You are slot B for the chart-issues door (slot A, hc t1xr), repo /home/ivan/Work/infra/tamdoma/framework. Do not edit any file outside your return path or any consumer repo.

## Task

Review each draft under /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/slots/leaf-drafts/ (four leaves: brief.md, design.md, readiness.yaml, state.yaml, plus each ISSUE.md) as the implementer who will build it from these files alone on framework main. Return only disagreements with evidence (path and function, or command and result): a done-criterion that cannot pass within the leaf's ownership or that rests on a wrong fact, a red-first claim that is not red on main, a missing or misplaced binding decision, a consumer the design misses, a hidden dependency between leaves, or a criterion naming a test file, assertion count or merge_checks command. For each, give the smallest correction. Say "no disagreement" for a leaf that holds. The picks themselves are settled in /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/forks/contracts.md section Taken; do not reopen them without a new fact.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the drafts are the subject). Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/slots/leaf-review-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/slots/leaf-review-B.md"
