# Brief: objective-coverage-line

## What
Amend `skill-shape-contract.md` (Local Planning Bounds, `:118`) and `orchestrator/invoke-contract.md` to state: when the resolved route carries entries, `handoff.objective` is scoping context and creates no execution obligation; the skill must end the `## Summary` section of its execution log and its returned summary with one `Coverage:` line, either `Coverage: complete` or `Coverage: residue: <obligation>; <obligation>` naming each objective obligation the route did not execute. Representation of the incomplete outcome (B): a log whose Coverage line names residue must carry `status: partial` and `result: PARTIAL` (`.claude/workflow/templates/skill-log-template.md:6`), and such a log is not DONE evidence: `validate-phase-sequence.ts:320` (`DONE_LOG_STATUSES`) excludes a partial log whose Coverage line names residue, and `posttool-skill.ts:499-504` skips `processVerifiedSkillCompletion` for it exactly as for HALT. Template and procedure files to carry the line (B): `.claude/workflow/templates/skill-log-template.md`, `.claude/skills/_shared/subroutines/logging/execution-log.md:39`, `.claude/skills/_shared/common-boilerplate.md:187`, `.claude/skills/_template/SKILL.md`. Extend `validate-log-route.ts` to require exactly one non-empty `Coverage:` line inside the `## Summary` region of every log that carries a `Route:` line (the Route check confines itself to the pre-Summary region at `:98`; the Coverage check reads the Summary region), with shape `complete` or `residue: <non-empty>`; hook test fixtures that produce logs are migrated to carry the line. Outcome: a reader without the handoff can tell a full-coverage verdict from a partial one, and a partial one does not advance the phase.

## Why
The contract defines the objective only for empty routes. With entries the worker executes exactly the route and the objective's extra asks vanish without trace; validation accepts a route that cannot satisfy its objective, and Route line and coverage_basis record selection and surface, not omissions.

## Operator inputs
None.

## Done-criteria
1. `skill-shape-contract.md` and `invoke-contract.md` state the objective's status with route entries, the Coverage line shape, and the PARTIAL representation; `bun run contracts:verify` and `bun run skills:scan` exit 0 (B: `docs:audit-drift` no longer exists).
2. A log-route test posts a routed log without a `Coverage:` line and asserts a block; with `Coverage: complete` in the Summary region it passes; with an empty `Coverage:` or two lines it blocks (B).
3. An integration test posts a log with `Coverage: residue: header checks`, `status: partial` and `result: PARTIAL` (`validate-phase-sequence.ts:370` reads status): it is not DONE evidence and the post-hook does not run completion processing; the same log with `Coverage: complete`, `status: success`, `result: DONE` advances as today (B).
4. The four named template and procedure files carry the Coverage line; every hook test fixture log passes the new guard (B).
5. The leaf report pairs two real returned summaries with their logs, one `Coverage: complete` with `status: success` and one residue-bearing with `status: partial`, reviewed for coherence between summary, Coverage line and frontmatter (B).
6. Mandatory exact route execution wording at `skill-shape-contract.md:90` is unchanged.
7. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.
