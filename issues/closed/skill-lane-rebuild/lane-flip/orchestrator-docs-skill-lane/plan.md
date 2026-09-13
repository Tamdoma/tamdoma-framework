# Plan: orchestrator-docs-skill-lane

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: the Skill lane is open on this branch — `pretool-skill.ts` normalizes `Skill(skill, args=<handoff path>)`, runs the v2 engine, creates declared output dirs, and opens the declared-output window; `posttool-skill.ts` sets `pending_log_read`, runs verification gates, sets `checkpoint_gate`, and auto-advances non-parallelizable blueprint phases via `advancePhaseFromSnapshot`. `library-injection`, `spawn-gate`, `mode-drift`, `haiku-model-guard` are `tools: ['Agent']` only — no admission ledger, no sidecar, no SubagentStart on the Skill lane. Context delivery is the SKILL.md `!` lines: `cat` the handoff plus `inject-context.ts <skill> "$ARGUMENTS"`, which resolves the route from `handoff.blueprint`+`phase`(+`scope`) → phase `route:` → `default`. `handoff.subroutines`/`libraries`/`outputs.deliverable_path` are validator-blocked; `handoff-resolver.ts --subroutines` throws. `lane` is a doc/frontmatter convention — no hook reads it; `lane: script` skills carry no `context`/`allowed-tools` and are run by the orchestrator itself. `docs:check-merge-recipe-coverage` baseline on the base commit: 9 failing fixtures.

## Decisions

- D1: `orchestrator.md` Runtime Model rewritten for the Skill lane: orchestrator writes handoff JSON → invokes `Skill(skill, <handoff path>)` → `pretool-skill` validates and opens the declared-output window → the forked skill runs with `!`-line injected context → `posttool-skill` records the log, runs verification gates, sets `checkpoint_gate`, and advances the phase → orchestrator reads the log and verifies. Delete the `.libraries.md`/`SubagentStart`/`#17283` paragraph, the `disable-model-invocation` paragraph, and every `Agent` spawn-lane reference; update the flow diagram, step list, runbook trigger map wording, and "spawn through the canonical spawn lane" lines to the Skill lane.
- D2: `invoke-contract.md` rewritten around the Skill lane. Step 6 reads: invoke with the Skill tool, argument is the handoff path (marker-rooted `/.spec/...` or repo-relative — the SKILL.md `cat` line resolves both via `$(git rev-parse --show-toplevel)/${ARGUMENTS#/}`; native absolute paths are not supported by the `cat` line). A `lane: script` skill is run by the orchestrator itself as two Bash calls: run the script, read the log — no Skill call, no worker. Delete: the `#17283`/`#39814` anti-Skill paragraphs, the Harness Probe Protocol section, Step 4 spawn-authority classification (PROCEED/SPAWN OVERRIDE/SPAWN GRANT are Agent-lane userprompt controls; the Skill lane gate is the handoff validator plus the Skill-applicable rules), the `.libraries.md` sidecar mechanics, the `subroutines`/`--subroutines` flags prose (resolver rejects them), and the `disable-model-invocation` paragraphs. Keep: input resolution/verification steps, workspace launch gate, handoff writing, deliverable versioning, verification, state advance. Rewrite "Unit-Execution Skill Spawning" to route-based dispatch (phase `route:` names the route; batch handoffs carry `work.items` and batch inputs). Document the Skill-lane gate set: `pending-log-read`, `checkpoint-gate`, `pending-halt`, `user-phase-gate`, `verification-gate-failure`, `handoff-schema`, `phase-sequence`, `manifest-enforcement`, `context-embed`, `parallel-execution`. Remaining user controls: checkpoint approval (A/Approve), `RESUME`, `CHECKPOINT OVERRIDE: SKIP`, `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`. `user_confirmation.proceed` is compatibility metadata, never authority.
- D3: `parallel.md` rewritten to the batch-model contract: every parallelizable phase is three blueprint phases — `<phase>-prep` (parent skill, route naming the prep subroutine, orchestrator-side), `<phase>` (forked batch skill `<prefix>-<verb>-batch`, `parallelizable`), `<phase>-finalize` (parent skill, route naming the finalize subroutine, syncs status from disk). Execution dispatches contiguous batches of `units_per_agent_per_round` (8 default, audits 3); `parallel_max` is concurrency only (2 until a recorded `probe-fork-concurrency.sh` result says otherwise). One dispatch message per round carrying all Skill calls; one status line per completed batch while a queue drains; re-dispatch only pending units. Repair lane: `repair {kind, items}` unit field, `targeted/<kind>.md` per parent skill, `repairs_with` on gate phases, `make-repair-handoffs.sh`. `make-batch-handoffs.sh` writes one handoff per contiguous batch. Workers never write the manifest; finalize derives status from disk. Delete the N-agents pattern, `subagent_type` spawn template, `.libraries.md` prompt sentence, `total_rounds`/`round-robin` state fields, and blueprint `subroutines:` examples (phases name `route:`). Keep `parallel-with` cohort semantics and the mandate carve-out, reworded to routes.
- D4: `skill-shape-contract.md` updated to route semantics under the frozen anchors (anchors are contract-frozen; prose changes, IDs stay): dispatch discriminator becomes the resolved route (phase `route:` → `default`), not `handoff.subroutines`; the `default` route carries the whole-skill outcome path; blueprint phases name `route:`; the handoff carries no `subroutines`/`libraries`; `lane` field: `fork` (absent) = dispatched through the Skill tool with `context: fork`, `script` = orchestrator runs it itself; leaf-executor defense 2 becomes "forked skills' `allowed-tools` omit `Skill`"; Step 0 library discovery becomes the `!`-line injection contract; the cross-skill lane sentence is updated to the Skill lane verbatim form. The `Route:` line requirement in the skill log is stated as the contract (run-trace-and-advance owns the validator).
- D5: `handoff-schema.md` updated: the `library-injection` enforcement bullet is replaced by the `inject-context.ts` description (route-resolved subroutine docs + `context_loading` libraries printed into the fork); "spawn authority" phrasing removed (no ledger exists); the `Agent` spawn-lane mention in the parallel example becomes the Skill lane; `outputs.deliverable_path` removal note stays. Field tables already match the slim contract — verify no `subroutines`/`libraries` field rows remain.
- D6: Small-file rewrites: `batching.md` (sub-agent → skill worker, re-spawn via Skill invocation with handoff, keep BATCH_CONTINUE protocol), `compact-boundary-resume.md` ("Agent dispatch gate" → the dispatch gate on the Skill lane), `interaction-checkpoints.md` (spawn-authority classifier → Skill-lane gate set; drop PROCEED instructions; keep checkpoint gate, first-item checkpoint, compliance metrics), `delegation.md` (drop the `disable-model-invocation` row; delegate through the Skill lane), `mini-blueprint-plan.md` (plan YAML drops `subroutines:` — mini-blueprint handoffs always resolve the skill's `default` route since no blueprint phase record exists; `deliverable_path` → `deliverable_dir`; spawn via Skill tool), `patterns.md` (example spawns via Skill lane), `halt.md` (re-spawn via Skill lane; no PROCEED), `resume-round-trip-example.md` (Skill lane).
- D7: Agent-only doc sweep for criterion 4: grep `.claude/workflow/`, `.claude/docs/`, `.claude/guides/` for Agent-lane-only documents (docs whose entire purpose was the Agent lane). Verified candidates today: none — every doc serves the Skill lane after rewrite (`docs/batched-delivery.md` and `docs/framework-overview.md` carry Agent-lane prose but are outside the owned F4 surface; recorded as limitation, not edited). The leaf log records the sweep result verbatim — an empty list is recorded as "none", per the LESSONS.md verbatim-recording lesson.
- D8: `implementation/leaf-log.md` records: the agent-only-docs list verbatim (D7), the `docs:check-merge-recipe-coverage` baseline count (9) and post-change count, and the open limitations below.

## Read-first paths

- `.claude/hooks/pretool/pretool-skill.ts` — Skill-lane entry: normalize, mkdir declared outputs, runEnforcement, openDeclaredOutputAuthority.
- `.claude/hooks/posttool/posttool-skill.ts` — log recording, verification gates, checkpoint gate, blueprint progression.
- `.claude/hooks/infrastructure/enforcement/engine.ts` + `rules/` `appliesTo.tools` — which rules gate Skill calls.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `Skill` → `skillName`/`args`→`handoffPath` mapping.
- `.claude/hooks/infrastructure/handoff-route.ts` + `subroutine-registry.ts` (`resolveRouteEntries`) — route resolution: phase `route:` → `default`.
- `.claude/skills/_shared/scripts/inject-context.ts` — the injection contract the docs describe.
- `.claude/hooks/validation/validate-handoff-schema.ts` — removed-field blocks, `phase-route-unknown`, route-driven manifest/ownership.
- `.claude/hooks/validation/validate-parallel-execution.ts` — unit-evidence signals, mandate, `parallel_override`.
- `.claude/skills/write-content/SKILL.md` — live example of `routes`, `context_loading`, `unit_execution`, `parallel_max: 2`, `!` lines.
- `.claude/skills/admin-project-status/SKILL.md` — script-lane example (`lane: script`, no `context`/`allowed-tools`).
- `.claude/schemas/skill.schema.yaml` (`lane`, `routes`) — frontmatter contract.
- `issues/open/skill-lane-rebuild/batch-model/{batch-skills,batch-scripts,blueprint-phase-split,run-trace-and-advance}/brief.md` — the batch contract parallel.md documents.
- `issues/open/skill-lane-rebuild/agent-lane-teardown/agent-lane-removal/brief.md` — what the criterion-4 list feeds.
- `learnings/LESSONS.md` — verbatim-recording lesson for criterion 4.

## Interfaces

- `Skill` tool call: `skill: <name>`, `args: <handoff path>` (marker-rooted or repo-relative).
- `pretool-skill` hook chain: `normalizeInvocation` → mkdir `deliverable_dir`/`log_path` parent → `runEnforcement(phase: 'pre')` → `openDeclaredOutputAuthority(handoffPath, handoff)`.
- `posttool-skill`: `outputs.log_path` → `pending_log_read`; `verification-gates.json` blocking gates; `checkpoint: true` → `checkpoint_gate`; non-parallelizable blueprint phase → `advancePhaseFromSnapshot`; `parallelizable` phase → `parallel-worker-done` notice, orchestrator advances when no pending units; HALT output → `pending_halt` (30-min TTL).
- `inject-context.ts <skill> <handoff-path> [route-name]` — prints principles, quickref, contracts, route libraries, route subroutine docs; fails on missing route or missing listed file.
- `handoff-resolver.ts draft <skill> --mode ...` — no `--subroutines` flag (throws).
- Batch scripts (contract, not yet on disk): `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh <manifest>`, `probe-fork-concurrency.sh` under `.claude/skills/_shared/scripts/`.

## Ordered checklist

1. `invoke-contract.md` rewrite (D2) — the core contract; everything else references it.
2. `orchestrator.md` Runtime Model + flow + trigger map (D1).
3. `skill-shape-contract.md` route semantics + lane field + cross-skill sentence (D4).
4. `handoff-schema.md` injection/authority/parallel-example updates (D5).
5. `parallel.md` batch-model rewrite (D3).
6. `batching.md`, `interaction-checkpoints.md`, `delegation.md`, `mini-blueprint-plan.md`, `patterns.md`, `halt.md`, `compact-boundary-resume.md`, `resume-round-trip-example.md` (D6).
7. Agent-only doc sweep (D7); write `implementation/leaf-log.md` (D8).
8. Verification below.

## Acceptance criteria

1. `grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/` returns nothing.
2. `invoke-contract.md` Step 6 states: invoke with the Skill tool, argument is the handoff path; `lane: script` skills run as two Bash calls (run the script, read the log).
3. `parallel.md` describes prep/execution/finalize phases, contiguous batches of `units_per_agent_per_round`, `parallel_max` as concurrency only, one dispatch message per round, one status line per completed batch, re-dispatch only for pending units.
4. `implementation/leaf-log.md` records the agent-only-docs list verbatim (empty = "none") and both merge-recipe-coverage counts.
5. `bun run docs:check-merge-recipe-coverage` failure count ≤ 9 (base-commit baseline).
6. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` all exit 0.
7. No file deletions; no edits outside the 13 named docs plus `implementation/leaf-log.md`.

## Verification

```text
grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/
grep -rn 'SPAWN OVERRIDE\|SPAWN GRANT\|PROCEED\|disable-model-invocation\|spawn-gate\|library-injection' .claude/workflow/orchestrator/invoke-contract.md .claude/workflow/orchestrator.md
grep -n 'Skill tool\|lane: script\|two Bash' .claude/workflow/orchestrator/invoke-contract.md
grep -n 'prep\|execution\|finalize\|units_per_agent_per_round\|parallel_max\|dispatch message\|status line' .claude/workflow/orchestrator/parallel.md
bun run docs:check-merge-recipe-coverage   # count "passed": false — must be ≤ 9
bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify
git --no-pager diff --stat                 # only the 13 docs + implementation/leaf-log.md
```

## Open limitations

- L1: `scan-skill-shape.ts` still enforces the old cross-skill lane sentence verbatim (`spawn through \`Agent\``). The contract doc will state the Skill-lane sentence; SKILL.md files keep the old sentence until the scanner-owning leaf updates both. `skills:scan` is not in this leaf's check chain.
- L2: `pending-halt` blocks all Skill calls after a HALT and nothing clears it before the 30-minute TTL — the "then PROCEED" message is Agent-lane. Docs describe the halt protocol; the resolution gap is recorded, not fixed here.
- L3: `user-invocable` script-lane skills invoked through the Skill tool with no argument block on `handoff-missing`; the docs state script-lane skills run as orchestrator Bash calls, not Skill calls.
- L4: Batch-model artifacts (`<prefix>-<verb>-batch` skills, `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `probe-fork-concurrency.sh`, `repairs_with`, `subroutines_read`, `Route:` log line) are documented as the fixed contract ahead of the batch-model leaves that implement them.
- L5: Agent-lane prose survives outside the owned surface: `orchestrator/input-resolution.md`, `handoff-drafting.md`, `templates/state-template.md`, `docs/batched-delivery.md`, `docs/framework-overview.md`, `docs/llm-context.md`. The F4 list is the owned surface; these are recorded for agent-lane-removal or a follow-up, not edited here.
- L6: `mini-blueprint-plan.md` handoffs always resolve the `default` route (no blueprint phase record exists to name another); documented as the contract.

## Dependencies

`skill-dispatch-rule` (merged, this branch's base — the Skill lane it describes is live). No ordering needed inside the leaf beyond the checklist. `run-trace-and-advance` amends `parallel.md` later; this leaf writes the batch-model text it extends.
