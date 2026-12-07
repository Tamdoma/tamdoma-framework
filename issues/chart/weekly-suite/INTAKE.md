# Intake: weekly full-framework test run (later, not started)

Operator, 2026-12-07, verbatim:

"In fact, these are good to have, but maybe we need to rebuild them eventually to make them even better and more precise, so they can still do the whole test. Or maybe we can break them into smaller blueprint by blueprint tests. We have to figure it out, but not now. Just keep that somewhere in your memory, somewhere inside of the framework, maybe for the future to do. The goal is to have something run once per week. Eventually, when we put Herdr Core onto the VPS, onto it in the cloud, so that once per week we have a huge testing process that tests out the entire framework functionality, but still smaller than what it is today, and maybe better and more precise on a per blueprint basis. We also need to make sure to teach the framework how to create these tests in the future. So, we don't overwhelm the CPUs while getting the maximum possible benefits from testing that we can get from deterministic testing itself."

Earlier the same day: "For now, it's important to know that these tests are still available, and then I will figure out eventually what to do with them. Maybe run them once per week or something." Also: "I don't want to run it automatically. I would run it; I would be running it myself, or I would set up some kind of cron job or something."

## Context

- The kept heavy tests (build, boot, browser) are listed in `.claude/hooks/tests/verify-on-demand.txt`. They left merge verify through lean-tests (heavy-out and the cut-heavy leaves, 2026-12-06 and 2026-12-07) and still run on their own.
- The list mixes tests with tools: some entries need credentials (the real Cloudflare smoke test), and some are recorders that rewrite expectations when run (`record-expectations.ts`).
- Merge verify keeps the small tests plus one table-driven essentials walk per blueprint with stubbed outside work (lean-tests forks/blueprint-essentials.md, leaves blueprint-walk and blueprint-walk-rows).
- The heavy tests caught 5 to 7 real problems in 30 days, mostly build-tool changes (lean-tests forks/scoped-verify.md Findings).

## Goals to chart later

1. One weekly run of the whole framework's real behaviour, operator-run or cron, later on the cloud VPS with Herdr Core. Not part of merge.
2. Smaller than today's heavy set and more precise, possibly one test per blueprint.
3. Rebuild or split the kept heavy tests toward that shape.
4. Teach the framework how to create these tests, so new ones stay lean and do not overload the CPU.

Status: not started. Chart when the operator says so.
