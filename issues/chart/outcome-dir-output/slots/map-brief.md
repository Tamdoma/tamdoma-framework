# Map brief: outcome-dir-output (slots B and C)

You are a consultant to a chart door (slot A, terminal t1xr) that turns open issues of the framework repo (/home/ivan/Work/infra/tamdoma/framework) into implementation contracts. Think as a systems thinker first: reinforcing and balancing loops, stocks and flows, where the real constraint is. Prefer removing code and redundancy over adding it. Map independently: do not read any other slot's map.

## Task

Write a proportional territory map for this chart before any question is asked:
- the root cause, with the inspected file and line, including the two points the reporter did not inspect: why the completion line read `passed` despite the evaluator error, and where `recheck-completion` reads "passed" from while `advance-phase` reads the same record as failed;
- the material forks (each a question whose answer changes what gets built), with two or three options each, what each option could break or invite later and not only now, and your pick with its reason;
- the questions a practitioner who has run this kind of system would ask;
- pitfalls over the work's lifetime and what removes each;
- earlier decisions in this repo's charts or lessons that this touches, with paths, and whether the new report is new evidence against them;
- the smallest free observation that would prove each pre-existing part a fix would rely on.

## Read

1. Intake (the subject, whole file): /home/ivan/Work/infra/tamdoma/framework/issues/chart/outcome-dir-output/INTAKE.md
2. Locks, the session's signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/outcome-dir-output/forks/signposts.md sections `## Question` and `## Taken`. Short form: each fact lives in one home, status comes from content a unit owns; one executable contract shared by producer, consumer and checker; hooks keep hard safety and spend guards only, a misfiring workflow hook is narrowed or deleted and its check moves to the owning step's script; a test exists only as a done-criterion's proof and a timeout raise (hook timeouts included) is never a fix; new walks only, no migration code; fix at the producer before adding checks; re-decide earlier rejections against their recorded reason.
3. Live surfaces: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/unit-outcomes.ts (`fileBytes`, `evaluateAttempt`), /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/posttool/skill-completion.ts (unit-outcome evaluation and the completion line), /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/scripts/recheck-completion.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/workflow/scripts/advance-phase.ts, the design-satellite-homepage skill's log contract under /home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/, and whatever they call (the shared log schema the worker writes `units[].outputs` against).
4. Earlier and open work you must check: the open leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/lost-stop-hook/close-lost-stop/ (brief.md, design.md; it changes recheck-completion and reads unit-outcomes), the open epic /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-stop-truth/, closed report #413 (search /home/ivan/Work/infra/tamdoma/framework/issues/closed and issues/chart for "413"), and /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md lines that name unit outcomes, completion records or log outputs, with their history files.

Return in at most 900 words.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. Do not run paid model launches.

## Report step

Write your return file at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/outcome-dir-output/slots/map-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
