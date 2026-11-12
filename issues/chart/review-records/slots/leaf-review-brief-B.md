# Leaf review, review-records, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k).

## Task

A drafted the handoff for issue `review-records`: three parallel leaves. Drafts (copied for you, read-only):

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/leaf-drafts/ISSUE.md
- .../slots/leaf-drafts/records-tests/{brief.md,design.md,readiness.yaml,state.yaml}
- .../slots/leaf-drafts/envelope-one-path/{brief.md,design.md,readiness.yaml,state.yaml}
- .../slots/leaf-drafts/status-facts/{brief.md,design.md,readiness.yaml,state.yaml}

The binding decisions are already taken (forks/map-locks.md and forks/review-facts.md Taken, slots/review-facts-final-shape.md); do not reopen them. Review each draft as the implementer who must build it from these files alone, against live code at HEAD. Return only disagreements, each with file and function evidence:

- a done-criterion that cannot pass within the leaf's owned surfaces, names a test file, assertion or count, or rests on a pre-existing part no proof in readiness.yaml reached;
- a binding decision from the final shape that is missing from the design or misplaced in the wrong leaf;
- a named file, function or field that is wrong at HEAD;
- a consumer of changed state the design misses;
- anything an implementer would have to guess.

Under 30 lines. "No defects" is a valid return.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/leaf-review-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-records/slots/leaf-review-B.md"
