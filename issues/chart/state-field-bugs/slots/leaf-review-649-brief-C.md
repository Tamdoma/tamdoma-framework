# Leaf review brief, slot C: family-route-unit

You are slot C for the chart door (slot A, hc terminal t1xr). Work read-only: edit nothing except your return file, start no agents. Scratch runs go under /tmp/claude-1000/leaf-649-C/ and are deleted when you finish.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence.

## Task

Review the drafts as the implementer who will build them:

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/507385e6-8b65-4fcb-96f5-0e0b8d3d5ce2/scratchpad/family-route/ISSUE.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/507385e6-8b65-4fcb-96f5-0e0b8d3d5ce2/scratchpad/family-route/family-route-unit/{brief.md,design.md,readiness.yaml}

Check in particular that your final-check findings F1 to F3 (slots/family-route-unit-final-check-C.md) landed correctly. Return disagreements only, each with evidence (path and function, or a scratch run) and the concrete consequence: a criterion that cannot pass within owned surfaces, a guess the implementer is forced into, a missing owned consumer, a test count, file or assertion named as a result, or a contradiction with a binding decision. Say "no defects" when none. Under 600 words.

## Return

Write it to /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/leaf-review-649-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/leaf-review-649-C.md"
