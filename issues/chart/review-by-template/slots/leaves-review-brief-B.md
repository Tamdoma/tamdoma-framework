# Leaf review brief, slot B, review-by-template

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Task

Review every leaf draft under /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/leaves/ (brief.md, design.md, readiness.yaml, state.draft.yaml; two issues to hand off now, render-coverage-inline-html and review-by-template with three leaves, plus site-review-rerecord-by-unit, a paid draft that waits on an operator grant) as the implementer who must build each one on framework main. The settled picks are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/forks/review-unit.md, findings-and-exit.md, inline-html.md (`## Taken` and the corrections after it).

Return only disagreements with evidence (path and symbol): a done-criterion that cannot pass within the leaf's ownership or dependencies, a criterion that names a test file, assertion or count, a binding part missing from a design or contradicted by a brief, a wrong code fact, a missing `blocked-by` or a false one, a cross-leaf promise with no owner, or a fixture the plan cannot get. Write "none" for a leaf with no defect. Under 50 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/leaves-review-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-by-template/slots/leaves-review-B.md"
