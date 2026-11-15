# Fork notes brief: test-portability (slot B)

You are slot B. Write blind notes for one fork. Do not read any other slot's notes for this fork (test-portability-A.md, -B.md, -C.md, -D.md, -merged.md) or A's Findings.

## Task

Fork file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/forks/test-portability.md (sections Question and Carries). For every question Q1 to Q8 write the five-part blind notes defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (the paragraph starting "For the opening map"): your pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, and any question the fork does not ask. Ground claims in inspected code at framework HEAD (path and function). You may run read-only local tests and scratch experiments under /tmp/claude-1000/; no repo edits, no paid or live calls.

Also, for each question, name what a leaf's done-criterion would observe and the cheapest real check that proves it (for example a scratch consumer copy at a path with a space, with a tracked `.spec/` file and the marker).

## Permitted context

The fork file, its Carries (intake, merged map, signposts), and the framework source. Locks: the Carries list. SECURITY: never read .env files or token values.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/test-portability-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/test-portability-B.md"
