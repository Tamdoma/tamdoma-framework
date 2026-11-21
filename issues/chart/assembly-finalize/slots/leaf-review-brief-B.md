# Leaf review brief, slot B: assembly-finalize

You are slot B for the chart-issues door (slot A, hc t1xr), repo /home/ivan/Work/infra/tamdoma/framework, main 011c893c24. Do not edit any file outside your return path or any consumer repo.

## Task

Review every leaf draft under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/909f9fb2-9775-4f46-9075-14bfb74dd5e7/scratchpad/leaf-drafts (each folder holds brief.md, design.md, readiness.yaml, state.yaml; each issue folder an ISSUE.md) as the implementer who will build it. The picks are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/forks/contracts.md Taken; the locks in /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/forks/decision-769.md and decision-775.md. For each leaf, return only disagreements with evidence (path and function, tier, date) and the consequence:

- a done-criterion that cannot pass within the leaf's ownership and dependencies, or rests on something you checked is absent on main;
- a binding decision with no home, or one copied into the wrong leaf;
- a blocked-by edge that is missing, or one whose consumed output is not real;
- an Open for the plan question that is really a decision the chart must make now;
- a criterion naming a test file, assertion or test count, or a proof command that does not exist on main.

Say "no disagreement" for a leaf you accept. Do not re-argue a pick already rebutted.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/slots/leaf-review-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/slots/leaf-review-B.md"
