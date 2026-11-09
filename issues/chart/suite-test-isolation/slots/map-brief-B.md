# Map brief: suite-test-isolation (slot B)

You are slot B, a consultant to the chart door (slot A, hc address t3k). Produce an independent territory map for this chart. Do not read any other seat's map; none exists yet besides your own.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. You choose your own evidence in code and may read any code file in full.

## Intake

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/INTAKE.md in full (Tamdoma/tamdoma-framework#577 and #578, plus the operator note).

## Session locks (signposts, A's picks under full autopilot)

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/forks/signposts.md, section `## Taken` and the option texts it names. The ones that matter most here: 2a smallest change that removes the reported failure; 5a remove each failure class at its source inside the destination; 6a no waiver flags; 3a charting proofs are free only.

## Live surfaces (start here; follow where the evidence leads)

- Repo root: /home/ivan/Work/infra/tamdoma/framework (main at cbc1a8d3ba, bun 1.4.4)
- /home/ivan/Work/infra/tamdoma/framework/package.json scripts `test:satellite-network`, `test:satellite-network-plan`, `test:provider-discovery`, `test:satellite-content`, `framework:verify`, `framework:verify:cheap` (the repo's `checks`/`merge_checks` from /home/ivan/Work/infra/tamdoma/framework/issues/config.yaml)
- /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/infrastructure/operator-invariants.ts (`schemaPath`, `loadSchema`)
- /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/validation/enforcement/rules/handoff-schema.ts (or wherever `handoff-schema.ts` lives)
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/test/ (v2-bindings, phase-close-order, v2-close-order, v2-resume, pool-parity and their preload/helpers)
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md lines naming shared-process `bun test`, `--isolate`, `detectRepoRoot` cache, ambient env/cwd pins, and their history files under /home/ivan/Work/infra/tamdoma/framework/learnings/history/
- Bun docs for `bun test --isolate` and test-file process sharing (primary documentation)

Local test runs are free observations; run what you need, in a scratch worktree if a run writes tracked files. Do not edit tracked files in the repo.

## Task

Write a proportional territory map:

1. The material forks that change the outcome (what to fix, where, and whether the reported command is even the repo's command), each with options and what each could break or invite later.
2. Practitioner questions and pitfalls over the work's lifetime.
3. Concrete observations you ran (command, result), separated from inference.
4. Any part of the intake you think is wrong or not a defect, with evidence.

Keep it compact: notes, not prose.

## Return

Write the map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-test-isolation/slots/map-B.md"
