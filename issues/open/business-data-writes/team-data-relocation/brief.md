# Brief: team-data-relocation

## What
Team data moves from `/.spec/shared/business/team/team-data.json` to `/.spec/workspaces/<ws>/deliverables/development/data/team-data.json`, along with the team CSV parser's output contract, the schema, the skill-dependencies entry and the dev-build-astro team-data reader. The parser runs as a declared artifact-writing subagent registered in the existing output-window mechanism, with no main-session deliverable bypass. (A,B) The operator's team CSV and team fact files stay in the business root.

After this leaf, the team-data producer does not write into the business root.

## Why
Report #109 needs agents denied business writes outside info-gathering. That rule is owned by the dependent leaf `info-gathering-business-writes`. Team parsing runs as orchestrator preparation and writes into the business root today (`parse-team-csv.md:32-41`), so that denial would break it. The new deliverable path denies main-session writes, so the producer must become a declared subagent writer (`validate-orchestrator-work.ts:315-324`). (A,B)

## Done-criteria
1. Hook tests under `.claude/hooks/tests/` prove that the parser's declared subagent write succeeds at the new path and that an undeclared or main-session write there is denied. Run through `bun run hooks:selftest`. (A,B)
2. `.claude/hooks/tests/handoff-resolver.test.ts` resolves `team_data_path` to the new path for a named workspace, and `.claude/workflow/skill-dependencies.yaml` declares it with the `[workspace]` placeholder. Run through `bun run hooks:selftest` and `bun run contracts:verify`.
3. A test this leaf adds scans `.claude/` outside test fixtures and fails on any reference to `business/team/team-data.json`.
