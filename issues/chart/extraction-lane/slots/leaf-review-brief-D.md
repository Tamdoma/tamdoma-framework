# Leaf review brief, slot D: extraction-lane

You are slot D for the chart-issues door (slot A, hc t1xr), repo /home/ivan/Work/infra/tamdoma/framework, main 0977bcd96b. Do not edit any file outside your return path or any consumer repo.

## Task

Review every leaf draft under /home/ivan/Work/infra/tamdoma/framework/issues/chart/extraction-lane/slots/leaf-drafts/ (brief.md, design.md, readiness.yaml, state.yaml; issue indexes ISSUE.md) as the implementer who must build it. The binding picks are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/extraction-lane/forks/contracts.md (Taken). Also check the two widened held drafts under /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/slots/leaf-drafts/assembly-recordings/ (composition-spine-rerecord, schema-spine-rerecord).

Report only disagreements with evidence (path and function, or a command you ran) and the concrete consequence if built as written: a done-criterion that cannot be met inside the leaf's ownership or dependencies, a proof command that does not exist or cannot prove the stated result, a missing or wrong blocked-by, a cross-leaf promise with no owner, a binding pick with no home, a surface named that does not exist on main, or a criterion naming a test file, assertion or test count as the result. Agreement needs no line. Do not reopen settled picks.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/extraction-lane/slots/leaf-review-D.md, findings coded LR, LR, ..., each naming the leaf. Then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/extraction-lane/slots/leaf-review-D.md"
