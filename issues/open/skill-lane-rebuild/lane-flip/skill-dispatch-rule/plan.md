# Plan: skill-dispatch-rule

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: `pretool-skill.ts` already validates the handoff through the v2 engine, creates declared output dirs, and opens the declared-output window with no admission ledger consulted — the only thing blocking the Skill lane is the `skill-invocation-non-canonical` rule at priority 19. `spawn-gate` (the PROCEED ledger) applies to `Agent` only, so no Skill-lane ledger exists after the rule is deleted. `test-verify` is `output-type: log` with a `default` route and no `outputs_written` subroutine declarations, so a minimal direct-mode handoff validates cleanly.

## Decisions

- D1: Delete `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` and remove its `'skill-invocation-non-canonical': 19` entry from `RULE_PRIORITIES` in `engine.ts`. The engine allowlist derives from `RULE_PRIORITIES`, so both edits together keep `test-engine-v2-smoke` consistent (every priority entry must map to a rule file). No other engine code changes.
- D2: `pretool-skill.ts` ships unchanged. It already normalizes the Skill call, creates `outputs.deliverable_dir` and the `log_path` parent before enforcement, runs `runEnforcement` (where `handoff-schema` at priority 20 is now the gate), and calls `openDeclaredOutputAuthority` on allow. No admission ledger is consulted anywhere on the Skill path.
- D3: Rewrite `test-skill-invocation-guard.ts` in place (keeps `package.json` selftest command and `test-hooks-selftest-sandbox-wiring.ts` untouched) as the Skill-lane handoff-gate test: assert `skill-invocation-non-canonical` is absent from the rules directory and from `getApplicableRules('Skill', 'pre')`; assert `runEnforcement` on a Skill invocation with no `args` blocks with `handoff-missing`, with a nonexistent handoff path blocks with `handoff-invalid`, and with a valid `test-verify` direct-mode handoff (written into a temp project root with `.claude` copied, mirroring `test-handoff-schema-subroutine-contracts.ts`) is allowed.
- D4: Update `test-rule-pipeline-order.ts`: drop `'skill-invocation-non-canonical'` from the expected `listRules()` order and reword the first test name (no more "canonical Skill enforcement" reference).
- D5: Update `pretool-skill-baseline.json`: `blocked_missing_handoff` now expects `stderr_contains: "handoff-missing"`; `blocked_invalid_handoff_path` expects `stderr_contains: "handoff-invalid"`; add `allowed_valid_handoff` — a `test-verify` Skill call with `args` pointing at a `repo_files` handoff (`$schema: handoff-v1`, `id`, `skill: test-verify`, `mode: direct`, `inputs.phase_handoff_path` = the handoff path itself, `verified_inputs: [phase_handoff_path]`, `outputs.log_path: /.spec/orchestrator/logs/test-verify.md`, `user_confirmation.proceed: true`) expecting `exitCode: 0` and `state_contains.active_declared_output_windows` keyed by the normalized handoff path. `non_skill_tool_passthrough` and `non_framework_skill_passthrough` stay.
- D6: Remove every `SPAWN_LANE_UNAVAILABLE` mention: delete the halt.md section (`<a id="spawn-lane-unavailable">` through the `### Validation` block end) and its line-15 list entry; delete the two sentences in `orchestrator.md` (lines 11, 115) and reword the line-90 halt.md pointer to drop "spawn-lane unavailability"; delete the delegation.md table row; delete the halt sentences in `invoke-contract.md` line 141 and `mini-blueprint-plan.md` lines 54 and 130 (keeping the surrounding spawn instructions); rewrite `llm-context.md` line 168 to describe Skill-tool dispatch through the handoff path. Also strip the two `skill-invocation-non-canonical` sentences in `invoke-contract.md` (lines 10, 166) and the stale rule reference in the `posttool-skill.ts` header comment — they name a deleted rule; all other Agent-lane prose stays for `orchestrator-docs-skill-lane` (design exclusion).
- D7: Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` after all hook-file edits (lesson: regenerate after rebase, not before).
- D8: Leaf log at `issues/open/skill-lane-rebuild/lane-flip/skill-dispatch-rule/implementation/leaf-log.md` records the smoke dispatch verbatim per done-criterion 3: the handoff path, the replay-injection output, and the resulting log path. The dispatch itself is operator-owned (fresh session required; frontmatter is snapshotted at session start) and runs after merge; the leaf is not marked done until it is recorded.

## Read-first

- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` (file to delete)
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`RULE_PRIORITIES` lines 24-44, `loadRules` allowlist)
- `.claude/hooks/pretool/pretool-skill.ts` (existing gate: dir creation, `runEnforcement`, `openDeclaredOutputAuthority`)
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (Skill branch: `handoff-missing`, `handoff-invalid`, `handoff-schema-invalid`)
- `.claude/hooks/tests/test-skill-invocation-guard.ts` (file to rewrite)
- `.claude/hooks/tests/test-rule-pipeline-order.ts` (expected order list ~line 170)
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` + `posttool-agent-baseline.json` (`repo_files` setup pattern)
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` (temp-root + spawnSync pretool-skill pattern, lines 1793-1845)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`openDeclaredOutputWindow` state shape)
- `.claude/workflow/orchestrator/halt.md` (lines 15, 202-260), `orchestrator.md` (lines 11, 90, 115), `delegation.md` (line 43), `invoke-contract.md` (lines 10, 141, 166), `mini-blueprint-plan.md` (lines 54, 130), `docs/llm-context.md` (line 168)

## Interfaces

- `runEnforcement(invocation, { phase: 'pre', sessionId })` from `.claude/hooks/infrastructure/enforcement/engine` — returns `{ allowed, blocks, warnings, notices }`; block entries carry `code`.
- `normalizeInvocation('Skill', toolInput)` — `tool_input.args` becomes `handoffPath`; parsed via `prepareHandoffOwnershipForExecution`/`parseHandoffFile`.
- `openDeclaredOutputAuthority(handoffPath, handoff)` from `.claude/hooks/pretool/declared-output-window` — writes `active_declared_output_windows[<normalized handoff path>]` into `.spec/orchestrator/.hook-state.json`.
- Fixture `setup.repo_files` map (run-hook.ts): repo-relative path → JSON content, written before the hook runs; `expected.state_contains` deep-subset-matches the state file.
- `getSkillByName`/`getSkillRegistry` from `infrastructure/skill-registry` — `test-verify` resolves under a temp root when `.claude/skills` is copied or symlinked and `CLAUDE_PROJECT_DIR` points at the root.

## Ordered checklist

1. Delete `rules/skill-invocation-non-canonical.ts`; remove its `RULE_PRIORITIES` entry in `engine.ts` → `grep -rn 'skill-invocation-non-canonical' .claude/hooks/infrastructure/` returns nothing.
2. Rewrite `test-skill-invocation-guard.ts` per D3 → `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-skill-invocation-guard.ts` exits 0.
3. Edit `test-rule-pipeline-order.ts` per D4 and `pretool-skill-baseline.json` per D5 → `bun run hooks:parity` exits 0.
4. Doc edits per D6 → `grep -rn 'SPAWN_LANE_UNAVAILABLE' .claude/` returns nothing; `grep -rn 'skill-invocation-non-canonical' .claude/` returns nothing.
5. Regenerate `checksums.json` per D7.
6. Full verification below; write `implementation/leaf-log.md` skeleton (smoke section marked pending operator dispatch).
7. Operator smoke dispatch after merge (D8); record handoff path, replay-injection output, and log path verbatim in the leaf log.

## Acceptance criteria

1. `rules/skill-invocation-non-canonical.ts` is deleted, `engine.ts` has no `skill-invocation-non-canonical` entry, and `grep -rn 'SPAWN_LANE_UNAVAILABLE\|skill-invocation-non-canonical' .claude/` returns nothing.
2. `pretool-skill` allows a valid `test-verify` handoff (fixture `allowed_valid_handoff` exits 0 and opens the declared-output window) and blocks a missing handoff with `handoff-missing` and an unreadable one with `handoff-invalid`; no admission ledger is consulted on the Skill path.
3. `implementation/leaf-log.md` records the operator smoke dispatch verbatim: handoff path, replay-injection output, resulting log path. Operator-owned, post-merge, before done.
4. Agent-lane rules (`spawn-gate`, `library-injection`, `mode-drift`, `haiku-model-guard`) are untouched and still apply to `Agent` only.
5. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` all exit 0 on the leaf branch.

## Verification

```text
grep -rn 'SPAWN_LANE_UNAVAILABLE\|skill-invocation-non-canonical' .claude/
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-skill-invocation-guard.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-rule-pipeline-order.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-engine-v2-smoke.ts
bun run hooks:parity
bun run contracts:verify
bun run hooks:selftest
bun run hooks:typecheck
```

Negative probe for D5: run `pretool-skill.ts` with `tool_input.args` pointing at a nonexistent handoff and confirm exit 2 with `handoff-invalid` on stderr; run with no `args` and confirm `handoff-missing`.

## Open limitation

Orchestrator docs still describe the `Agent` lane as canonical (`invoke-contract.md`, `orchestrator.md` Runtime Model, `parallel.md`, `skill-shape-contract.md`); that rewrite is owned by `orchestrator-docs-skill-lane`, so prose and enforcement disagree between this leaf and that one. The smoke dispatch is operator-run after merge, so the leaf cannot self-prove a live forked dispatch before merge.

## Dependencies

`handoff-contract-slim` (the slim validator this leaf relies on — currently `check.fix`, this branch is based on it) and `skill-frontmatter-sweep` (merged; the harness no longer refuses Skill calls). No execution ordering needed inside the leaf beyond the checklist.
