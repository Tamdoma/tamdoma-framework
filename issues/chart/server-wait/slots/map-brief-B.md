# Opening map brief, slot B

You are slot B, an independent consultant to the chart door (slot A) for the framework repo at /home/ivan/Work/infra/tamdoma/framework. Map independently. Do not read anything under /home/ivan/Work/infra/tamdoma/framework/issues/chart/server-wait/ except this brief and /home/ivan/Work/infra/tamdoma/framework/issues/chart/server-wait/INTAKE.md. Do not read other slots' files. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source is allowed when the source is the subject of the work. Cite process text by section, never line ranges; cite code by file and function.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/server-wait/INTAKE.md (all sections). Handed work: A1 (server-wait helpers that treat every error as "not up yet") and A4 (whether `test:emdash-conversion` should be a configured check). A2 and A3 are out of this chart.

## Live surfaces

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-emdash/test/ (the 8 deadline loops listed in INTAKE, how each test starts its local server, and what the server prints when ready)
- /home/ivan/Work/infra/tamdoma/framework/package.json scripts (`test:emdash-conversion`, `test:emdash-kit`, `framework:verify*`)
- `akrogon config` run with cwd /home/ivan/Work/infra/tamdoma/framework (checks, merge_checks, full)
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/CHART.md (open chart of another door; its decisions are locks for you)

## Existing locks

- Operator values for this work (INTAKE, operator 15:05Z): removing code beats adding it, elegance first, prefer less code than today, must work, fast and cheap.
- Operator rule (akrogon, 2026-09-18): no hidden clocks, polls or watchdogs; prefer real events from the component that knows.
- Chart bun-test-isolation (open, other door): adds `--isolate` to every `bun test` package.json script; within-file leaks in launch-sequence.test.ts are out of its scope.

## Task

A proportional territory map:
1. The core problem behind A1 and A4 and the smallest change that removes it (prefer deleting code; count lines removed vs added where you can).
2. Material forks, each with options, your pick with reason and cost, and what each option could break or invite later.
3. Questions a practitioner would ask, and pitfalls over the work's lifetime with what removes each.
4. Whether A4 should become a configured check at all, given the cost per verify and what isolation changes; or whether something else removes the reason seats ran it by hand.
5. Evidence lines with tier (operator, practitioner, better-than-training, model-knowledge), source and date.

Return file (write exactly here): /home/ivan/Work/infra/tamdoma/framework/issues/chart/server-wait/slots/map-B.md
