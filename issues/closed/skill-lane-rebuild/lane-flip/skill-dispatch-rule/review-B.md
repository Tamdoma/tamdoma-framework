# Review B: skill-dispatch-rule

Base: `89113b053b92e7cd62b27e17f4d340370c56c9bc` — reviewed head: `7735e1dd1` (single commit, 13 files, +172/−223).

## Verification evidence

- `grep -rn 'SPAWN_LANE_UNAVAILABLE\|skill-invocation-non-canonical' .claude/` → only the guard test's own absence assertions (lines 77–82), which must name the rule to assert its removal. No live references.
- Guard test: 4 passed, 0 failed — absence from rules dir + `getApplicableRules('Skill','pre')`, `handoff-missing` on no args, `handoff-invalid` on unreadable path, allow on valid `test-verify` handoff.
- `AKROGON_BASE=89113b05… bun run hooks:parity` → 35 passed, 0 failed, including new `allowed_valid_handoff` fixture asserting `active_declared_output_windows`.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` → all suites pass, exit 0.
- Checksums: regenerating `checksums.json` differs from the commit only in `_generated` timestamp — content is correct.
- No `AREA.md` files in the diff.
- Agent-lane rules (`spawn-gate`, `library-injection`, `mode-drift`, `haiku-model-guard`) absent from diff; `spawn-gate` remains `tools: ['Agent']` — no Skill-lane ledger exists.
- `implementation/leaf-log.md` exists with smoke-dispatch section marked pending (operator-owned, post-merge) per criterion 3.

## Findings

None. Doc edits match plan D6 exactly: halt.md section + list entry removed, orchestrator.md sentences and pointer reworded, delegation.md row removed, invoke-contract.md and mini-blueprint-plan.md halt sentences removed with surrounding spawn instructions intact, llm-context.md rewritten for Skill-tool dispatch, stale rule mentions stripped from invoke-contract.md and posttool-skill.ts header. Remaining Agent-lane prose is the sibling leaf's scope per the design exclusion.

## Limitations noted (not findings)

- `bun run hooks:typecheck` fails in this environment (`tsc` not installed, exit 127). Not a blocking check for this leaf; recorded in the implementation report.
- Smoke dispatch (done-criterion 3) is operator-run post-merge; leaf log correctly marks it pending.

## Verdict: ready
