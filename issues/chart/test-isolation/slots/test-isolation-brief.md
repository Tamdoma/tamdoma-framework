# Brief: test-isolation fork notes (blind)

You are a consultant on chart test-isolation in the framework repo /home/ivan/Work/infra/tamdoma/framework. Write your own blind notes on the fork below. Other seats work independently; you see none of their notes for this fork.

## Read

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/INTAKE.md (reports #997, #974, #988, #984, #987, verbatim).
- The fork, with its four questions, options and carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/forks/test-isolation.md (sections `## Question` and `### Carries` only).
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/forks/signposts.md `## Taken` and the correction line at the end of `## Needs`.
- Live surfaces to inspect yourself: `bunfig.toml`, `package.json` (test scripts), `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, `.claude/hooks/tests/step-commit.test.ts`, `.claude/hooks/tests/held-files.test.ts`, `.claude/hooks/infrastructure/git-ops.ts`, `.claude/skills/_shared/libraries/fixture-install/index.mjs` and its callers, `CLAUDE.md`, `issues/config.yaml` (the default lifecycle seats' harnesses come from `akrogon config` `slots`).

## Task

For each question Q1 to Q4, write notes in five parts: your pick with its reason and cost; each rejected option with its reason; the evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date; the pitfalls with what removes each; and any question you would ask that the fork does not ask. Weigh each option by the operator's words in the carries: remove the complexity that causes the issue first, add code only when complexity is not the cause. You may propose an option the fork does not list.

Free probes are welcome (bun 1.4.5 is installed). Run every probe in the background in a scratch folder outside the repo, never inside the framework checkout, and open no visible window. Paid launches are not needed.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/slots/test-isolation-<your slot letter>.md (B writes test-isolation-B.md, C writes test-isolation-C.md). Then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
