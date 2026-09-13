# Brief: orchestrator-docs-skill-lane

## What
The orchestrator documentation describes the Skill lane only: invoke with the Skill tool and the handoff path, script-lane skills run by the orchestrator, routes owned by skills and named by phases, batch phases as prep, execution, finalize, queue reporting and phase advance after the DONE log.

## Why
Twelve orchestrator docs describe the Agent lane, the Harness Probe Protocol, spawn ledger and anti-Skill paragraphs. invoke-contract.md:14 cites an upstream issue closed on 2026-01-10 as the reason fork cannot be used.

## Done-criteria
1. `orchestrator.md` (Runtime Model), `orchestrator/invoke-contract.md`, `parallel.md`, `batching.md`, `compact-boundary-resume.md`, `interaction-checkpoints.md`, `delegation.md`, `mini-blueprint-plan.md`, `patterns.md`, `halt.md`, `skill-shape-contract.md`, `resume-round-trip-example.md` and `handoff-schema.md` contain no Agent-lane instructions: grep for `Agent tool`, `subagent_type`, `.libraries.md`, `SubagentStart`, `spawn ledger`, `Harness Probe`, `#17283` returns nothing under `.claude/workflow/`.
2. invoke-contract.md Step 6 reads: invoke with the Skill tool, argument is the handoff path. A `lane: script` skill is run by the orchestrator as two Bash calls (run the script, read the log).
3. parallel.md describes prep, execution and finalize phases, contiguous batches of `units_per_agent_per_round`, `parallel_max` as concurrency only, one dispatch message per round, one status line per completed batch, and re-dispatch only for pending units.
4. Docs that existed only for the Agent lane are listed in the leaf log for agent-lane-removal to delete; this leaf does not delete files.
5. `bun run docs:check-merge-recipe-coverage` is not made worse: its failure count is the same or lower than on the leaf's base commit.
6. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
