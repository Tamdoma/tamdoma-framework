# Fork notes brief: suite-fixes (slots B and C)

You are a consultant to the chart-issues door (seat A, hc t1xr) under Full autopilot in /home/ivan/Work/infra/tamdoma/framework. Write blind notes on one fork. Edit no file except your return file. Do not commit. Do not run the whole `dev-build-emdash/test` directory again (it takes 10-30 minutes and slows the other seats); single files are fine.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Inputs

- Fork (questions Q1-Q6 and carries): /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/forks/suite-fixes.md — read `## Question` and `### Carries` only.
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/INTAKE.md
- Locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/forks/signposts.md `## Taken`
- Map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/slots/map-merged.md
- Standing design lines: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Operator values: systems thinking, remove redundancy, no code stacked on code, function over form, reduce complexity.

## Task

The note shape is defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md section `## Blind peer exchange` (the five parts of a returned peer file). Write those five parts for each of Q1-Q6. Research the code where a question rests on it (cite path and command). For Q1 and Q2 especially, say what evidence decides the cause and whether you can show it now with a single-file run. Keep it under 120 lines.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/slots/suite-fixes-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
