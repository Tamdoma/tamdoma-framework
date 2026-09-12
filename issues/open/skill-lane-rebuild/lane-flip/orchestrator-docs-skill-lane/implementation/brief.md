# Implementation brief: orchestrator-docs-skill-lane

## 1. Goal

Rewrite the 13 orchestrator docs under `.claude/workflow/` so they describe the Skill lane only (plan D1–D8). The Skill lane is live on this branch: `Skill(skill, args=<handoff path>)` → `pretool-skill` validates + opens the declared-output window → forked skill runs with `!`-line injected context → `posttool-skill` records the log, runs verification gates, sets `checkpoint_gate`, auto-advances non-parallelizable phases. No admission ledger, no `.libraries.md` sidecar, no SubagentStart on the Skill lane.

## 2. Acceptance criteria

1. `grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/` returns nothing.
2. `invoke-contract.md` Step 6 states: invoke with the Skill tool, argument is the handoff path; `lane: script` skills run as two Bash calls (run the script, read the log).
3. `parallel.md` describes prep/execution/finalize phases, contiguous batches of `units_per_agent_per_round`, `parallel_max` as concurrency only, one dispatch message per round, one status line per completed batch, re-dispatch only for pending units.
4. `implementation/leaf-log.md` records the agent-only-docs list verbatim (empty = "none") and both merge-recipe-coverage counts.
5. `bun run docs:check-merge-recipe-coverage` failure count ≤ 9 (base-commit baseline).
6. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` all exit 0.
7. No file deletions; no edits outside the 13 named docs plus `implementation/leaf-log.md`.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/lane-flip/orchestrator-docs-skill-lane/plan.md` (registered checkout) — decisions D1–D8, interfaces, limitations L1–L6.
- `.claude/hooks/pretool/pretool-skill.ts`, `posttool/posttool-skill.ts` — the live lane.
- `.claude/hooks/infrastructure/enforcement/engine.ts` + `rules/*.ts` `appliesTo.tools` — Skill-applicable rules: pending-log-read, checkpoint-gate, pending-halt, user-phase-gate, verification-gate-failure, handoff-schema, phase-sequence, manifest-enforcement, context-embed, parallel-execution. Agent-only: library-injection, spawn-gate, mode-drift, haiku-model-guard.
- `.claude/hooks/infrastructure/handoff-route.ts`, `subroutine-registry.ts` (`resolveRouteEntries`) — phase `route:` → `default`.
- `.claude/skills/_shared/scripts/inject-context.ts` — injection contract.
- `.claude/skills/write-content/SKILL.md` — fork-lane example; `.claude/skills/admin-project-status/SKILL.md` — script-lane example.
- `issues/open/skill-lane-rebuild/batch-model/{batch-skills,batch-scripts,blueprint-phase-split,run-trace-and-advance}/brief.md` — batch contract.
- `issues/open/skill-lane-rebuild/agent-lane-teardown/agent-lane-removal/brief.md` — criterion-4 consumer.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

13 docs in the worktree `.claude/workflow/`: `orchestrator.md`, `orchestrator/invoke-contract.md`, `orchestrator/parallel.md`, `orchestrator/batching.md`, `orchestrator/compact-boundary-resume.md`, `orchestrator/interaction-checkpoints.md`, `orchestrator/delegation.md`, `orchestrator/mini-blueprint-plan.md`, `patterns.md`, `orchestrator/halt.md`, `skill-shape-contract.md`, `orchestrator/resume-round-trip-example.md`, `orchestrator/handoff-schema.md`. Plus `implementation/leaf-log.md` in the registered checkout leaf dir.

Interfaces: `Skill` args = handoff path (marker-rooted `/.spec/...` or repo-relative; the SKILL.md `cat` line resolves `$(git rev-parse --show-toplevel)/${ARGUMENTS#/}`; native absolute paths unsupported). `inject-context.ts <skill> <handoff-path> [route-name]`. `handoff-resolver.ts draft` has no `--subroutines` flag (throws). Handoff carries no `subroutines`/`libraries`/`outputs.deliverable_path` (validator-blocked). `user_confirmation.proceed` is compatibility metadata, never authority. User controls that remain: A/Approve, RESUME, CHECKPOINT OVERRIDE: SKIP, PARALLEL OVERRIDE: ALLOW_SEQUENTIAL.

## 5. Do-not, reasons and exceptions

- Do not edit hooks, skills, schemas, blueprints, or any file outside the 13 named docs — owned surface is the F4 doc list; exception: revised brief from B.
- Do not delete files — deletions belong to agent-lane-removal.
- Do not rename the frozen citation anchors in `skill-shape-contract.md` — renaming is a contract amendment; prose under them changes, IDs stay.
- Do not document `PROCEED`/`SPAWN OVERRIDE`/`SPAWN GRANT`/`disable-model-invocation` as live mechanisms — they are Agent-lane; the Skill lane gate is the handoff validator plus Skill-applicable rules.
- Do not invent script paths — `make-batch-handoffs.sh` etc. are documented as the fixed contract (limitation L4), not as existing files.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

Unit briefs run sequentially, each in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/orchestrator-docs-skill-lane`:

1. `brief-1.md`: `orchestrator/invoke-contract.md` + `orchestrator.md` (D1, D2).
2. `brief-2.md`: `skill-shape-contract.md` + `orchestrator/handoff-schema.md` (D4, D5).
3. `brief-3.md`: `orchestrator/parallel.md` + `orchestrator/batching.md` (D3, D6 partial).
4. `brief-4.md`: `interaction-checkpoints.md`, `delegation.md`, `mini-blueprint-plan.md`, `patterns.md`, `halt.md`, `compact-boundary-resume.md`, `resume-round-trip-example.md` + agent-only sweep + `implementation/leaf-log.md` (D6, D7, D8).

## 7. Commands

Changed-test command for every worker (run in the worktree):

```bash
AKROGON_BASE=5627bf042482a42b976dfb16f2b64bd348b8754f bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus the grep verifications named in each unit brief. B runs `hooks:selftest` and `docs:check-merge-recipe-coverage` after the last unit.

## 8. Done-when, evidence and report

All 7 acceptance criteria pass with pasted command output; the leaf log carries the verbatim agent-only-docs list and both coverage counts; limitations L1–L6 from the plan are recorded in the leaf log. Doc-only leaf: no new tests; the greps and the three check commands are the evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
