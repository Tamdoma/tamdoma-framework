# Leaf review, dispatch-contract, slot D

You are slot D, a consultant to the chart door (slot A, hc terminal t3k).

## Task

A drafted the handoff for chart dispatch-contract: three standalone issues, one leaf each, no blocked-by. Drafts (copied for you, read-only):

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/leaf-drafts/inline-completion/ISSUE.md and inline-dispatch-finish/{brief.md,design.md,readiness.yaml,state.yaml} (#586)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/leaf-drafts/typed-planner-entry/ISSUE.md and mini-blueprint-entry/{brief.md,design.md,readiness.yaml,state.yaml} (#585)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/leaf-drafts/hold-report/ISSUE.md and held-file-list/{brief.md,design.md,readiness.yaml,state.yaml} (#580)

The binding decisions are already taken (forks/inline-completion.md, forks/typed-entry.md, forks/hold-report.md, each `## Taken` with its final-check corrections); do not reopen them. Review each draft as the implementer who must build it from these files alone, against live code at HEAD. Return only disagreements, each with file and function evidence:

- a done-criterion that cannot pass within the leaf's owned surfaces, names a test file, assertion or count, or rests on a pre-existing part no proof in readiness.yaml reached;
- a binding decision from the Taken that is missing from the design or misplaced;
- a named file, function or field that is wrong at HEAD;
- a consumer of changed state the design misses;
- anything an implementer would have to guess.

Under 30 lines. "No defects" is a valid return.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/leaf-review-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/leaf-review-D.md"
