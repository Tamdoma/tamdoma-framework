# Brief: small-truths fork notes (blind)

You are a consultant on chart small-truths in the framework repo /home/ivan/Work/infra/tamdoma/framework. Write your own blind notes on the fork below. Other seats work independently; you see none of their notes for this fork.

## Read

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-truths/INTAKE.md (reports #960, #968, #971, #976, #979, #980, #985, #993, #966, #991, verbatim).
- The fork, with its nine questions, options and carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-truths/forks/small-truths.md (sections `## Question` and `### Carries` only).
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-truths/forks/signposts.md `## Taken` and the correction line at the end of `## Needs`.
- Live surfaces: every file and function each question names, all under /home/ivan/Work/infra/tamdoma/framework/.claude, plus the lesson history files under /home/ivan/Work/infra/tamdoma/framework/learnings/history/ that the intake names. Inspect them yourself.

## Task

For each question Q1 to Q9, write notes in five parts: your pick with its reason and cost; each rejected option with its reason; the evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date; the pitfalls with what removes each; and any question you would ask that the fork does not ask. Weigh each option by the operator's words in the carries: remove the complexity that causes the issue first, add code only when complexity is not the cause. You may propose an option the fork does not list. Keep each question's notes short; the small ones need a few lines.

Points worth checking: Q1, whether a variant-only optional key behaves differently as a top-level optional (unknown-key refusal, type and bound checks, `one_of`, `when_mode`); Q2, how a consumer project runs the script (`node` or `bun`, from which cwd) and whether `@babel/parser` resolves there; Q4, whether anything invokes the four batch skills directly and whether `inject-context --render` reads the worker skill's `allowed-tools`; Q8, whether any fixture moves `main` away from HEAD before publishing; Q9, which test covers the repaired cases of the never-running stale-evidence test.

Free probes are welcome (bun 1.4.5 is installed). Run every probe in the background in a scratch folder outside the repo, never inside the framework checkout, and open no visible window. Paid launches are not needed.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/small-truths/slots/small-truths-<your slot letter>.md (B writes small-truths-B.md, C writes small-truths-C.md). Then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
