# Leaf Log: orchestrator-docs-skill-lane

## Summary

All 13 owned docs now describe the Skill lane. Prior units rewrote `invoke-contract.md`, `orchestrator.md`, `skill-shape-contract.md`, `handoff-schema.md`, `parallel.md`, and `batching.md`. Unit 4 rewrote the remaining seven: `interaction-checkpoints.md` (spawn-authority classifier replaced by the Skill-lane gate set, PROCEED instructions removed, checkpoint gate / first-item checkpoint / compliance metrics kept), `delegation.md` (disable-model-invocation row dropped, Skill lane), `mini-blueprint-plan.md` (`subroutines:` dropped from plan YAML, `deliverable_path` → `deliverable_dir`, Skill-tool dispatch, default-route resolution), `patterns.md` (Skill-lane invocation examples, `route: writing`), `halt.md` (Skill-lane re-dispatch, pending-halt gate noted, no PROCEED), `compact-boundary-resume.md` (dispatch gate on the Skill lane), and `resume-round-trip-example.md` (Skill lane).

## Agent-only docs sweep (D7)

Command:

```bash
grep -rln 'Agent tool\|subagent_type\|SubagentStart\|spawn ledger\|Harness Probe' .claude/workflow/ .claude/docs/ .claude/guides/
```

Result: none

## Merge-recipe coverage counts (D8)

- Baseline on base commit: 9 failing fixtures
- Post-change: 9 failing fixtures

Command: `bun run docs:check-merge-recipe-coverage 2>&1 | grep -c '"passed": false'` → 9

## Check results

- `grep -rn 'Agent tool\|subagent_type\|\.libraries\.md\|SubagentStart\|spawn ledger\|Harness Probe\|#17283' .claude/workflow/` → no output (exit 1)
- `bun run hooks:selftest` → exit 0
- `AKROGON_BASE=5627bf042482a42b976dfb16f2b64bd348b8754f bun run hooks:parity` → 35 passed, 0 failed
- `bun run contracts:verify` → ok (pre-existing warnings on test-audit-backlink-portfolio outputs_written entries)

## Test repairs (scope note)

Two selftest files asserted the removed Agent-lane doc text and were updated to assert the Skill-lane contract so `hooks:selftest` exits 0:

- `.claude/hooks/tests/test-subagentstart-libraries.ts` — the third test asserted the `.libraries.md` sidecar instruction lived verbatim in `invoke-contract.md`/`parallel.md` and the sidecar read rule in `skill-shape-contract.md`; it now asserts the `inject-context.ts`/`Skill`-tool contract. The first two tests (live SubagentStart hook behavior) are unchanged.
- `.claude/hooks/tests/test-agent-lane-scope-tripwires.ts` — dropped the stale `invoke-contract.md` `Rename history:` allowlist entry (the line was removed with the rename-history paragraph).

## Open limitations (verbatim from plan)

- L1: `scan-skill-shape.ts` still enforces the old cross-skill lane sentence verbatim (`spawn through \`Agent\``). The contract doc will state the Skill-lane sentence; SKILL.md files keep the old sentence until the scanner-owning leaf updates both. `skills:scan` is not in this leaf's check chain.
- L2: `pending-halt` blocks all Skill calls after a HALT and nothing clears it before the 30-minute TTL — the "then PROCEED" message is Agent-lane. Docs describe the halt protocol; the resolution gap is recorded, not fixed here.
- L3: `user-invocable` script-lane skills invoked through the Skill tool with no argument block on `handoff-missing`; the docs state script-lane skills run as orchestrator Bash calls, not Skill calls.
- L4: Batch-model artifacts (`<prefix>-<verb>-batch` skills, `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `probe-fork-concurrency.sh`, `repairs_with`, `subroutines_read`, `Route:` log line) are documented as the fixed contract ahead of the batch-model leaves that implement them.
- L5: Agent-lane prose survives outside the owned surface: `orchestrator/input-resolution.md`, `handoff-drafting.md`, `templates/state-template.md`, `docs/batched-delivery.md`, `docs/framework-overview.md`, `docs/llm-context.md`. The F4 list is the owned surface; these are recorded for agent-lane-removal or a follow-up, not edited here.
- L6: `mini-blueprint-plan.md` handoffs always resolve the `default` route (no blueprint phase record exists to name another); documented as the contract.
