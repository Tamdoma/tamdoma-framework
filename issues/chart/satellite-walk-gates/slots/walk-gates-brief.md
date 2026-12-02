# Fork notes brief: walk-gates

You are a consultant slot in a chart-issues door. Work independently. Do not read any other slot's files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/slots/ and do not edit any repository file. Read-only research in /home/ivan/Work/infra/tamdoma/framework.

## Task

Write blind notes on both questions in /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/forks/walk-gates.md (`## Question` and `### Carries`). The note definition is the `## Blind peer exchange` section of /home/ivan/.claude/skills/chart-issues/assets/questions.md (the paragraph starting "For the opening map"): per question, five parts — your pick with reason and cost; each rejected option with reason; evidence with tier, source and date; pitfalls with what removes each; any question you would ask that the fork does not.

Context you may use:
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/INTAKE.md (reports #1000 and #975 verbatim).
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/forks/signposts.md.
- Live code: the files the intake names, plus whatever you locate yourself (for #1000 also `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` and the pre-gate STATUS renderer; for #975 also `.claude/hooks/posttool/posttool-core.ts` and `.claude/hooks/posttool/skill-completion.ts`).

Judge as a systems engineer: name the loop each option cuts or leaves, prefer removing code and state over adding guards, and add code only where complexity is not the cause. Every claim about this repo cites path:line read today. Mark anything you did not verify.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code under study is the subject of the work and may be read in full.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/slots/walk-gates-<X>.md where <X> is your slot letter (B or C). Then run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-walk-gates/slots/walk-gates-<X>.md"
