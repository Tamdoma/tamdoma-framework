# Final-shape check brief, slot C: family-route-unit (round 1)

You are slot C for the chart door (slot A, hc terminal t1xr). Work read-only: edit nothing except your return file, start no agents. Scratch runs go under /tmp/claude-1000/final-649-C/ and are deleted when you finish.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence.

## Task

One focused check of the proposed final shape for round 1 (A's picks 1a 2a 3a 4a): /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/family-route-unit-final-shape.md. The picks and reasons are in section `## Taken` of /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/forks/family-route-unit.md.

Report only concrete defects: a deletion that leaves a consumer broken (name the file and function), a criterion that cannot pass within the owned surfaces, a missing owned consumer, or a contradiction with a pick or lock. Give evidence by path and function. Say "no defects" when none. Under 500 words.

## Return

Write it to /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/family-route-unit-final-check-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/state-field-bugs/slots/family-route-unit-final-check-C.md"
