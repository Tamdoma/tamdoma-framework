# Brief: opening map for chart halt-prose-match (seat B or C)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map one report independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/halt-prose-match/INTAKE.md (report #545).

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/halt-prose-match/forks/signposts.md, section Taken. Most relevant: 4a structured records decide pass or fail, free prose never decides, a fix never widens what passes or drops a real failure signal; 5a leaves change framework code, instructions, schemas and fixtures only.

## Live surfaces

- `.claude/hooks/posttool/skill-completion.ts` (the outcome evaluator, `haltOrFailedMatch`, `recordSkillHalt`)
- `.claude/hooks/posttool/posttool-core.ts` (`analyzeToolOutput`, `HALT_MISSING_INPUT_PATTERN`)
- `.claude/hooks/infrastructure/log-facts.ts` (log outcome values)
- `.claude/skills/_shared/common-boilerplate.md` (HALT protocol section)
- recheck and advance consumers of the failure record (`recheck-completion.ts`, `advance-phase.ts`)

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now (other prose signals such as `status: failed`, workers that halt without a log, forked vs inline replies, existing tests);
3. practitioner questions and pitfalls;
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly:
- seat B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/halt-prose-match/slots/map-B.md
- seat C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/halt-prose-match/slots/map-C.md

Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
