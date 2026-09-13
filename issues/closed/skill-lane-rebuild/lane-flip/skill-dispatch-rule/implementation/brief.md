# Implementation brief: skill-dispatch-rule

## 1. Goal

Open the Skill lane: delete the `skill-invocation-non-canonical` rule and every `SPAWN_LANE_UNAVAILABLE` reference so `pretool-skill` + `handoff-schema` is the only gate. Plan decisions D1-D8. One unit.

## 2. Acceptance criteria

1. `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` is deleted, its `RULE_PRIORITIES` entry in `engine.ts` is removed, and `grep -rn 'SPAWN_LANE_UNAVAILABLE\|skill-invocation-non-canonical' .claude/` returns nothing.
2. `pretool-skill` allows a valid `test-verify` handoff (fixture `allowed_valid_handoff` exits 0 and opens the declared-output window) and blocks a missing handoff arg with `handoff-missing` and an unreadable handoff path with `handoff-invalid`. No admission ledger is consulted on the Skill path.
3. `implementation/leaf-log.md` exists with a smoke-dispatch section marked pending (operator-run after merge; records handoff path, replay-injection output, resulting log path).
4. Agent-lane rules (`spawn-gate`, `library-injection`, `mode-drift`, `haiku-model-guard`) are untouched and still `tools: ['Agent']`.
5. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.

## 3. Read-first list

- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` (delete)
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`RULE_PRIORITIES` ~line 33)
- `.claude/hooks/pretool/pretool-skill.ts` (unchanged gate: dir creation, `runEnforcement`, `openDeclaredOutputAuthority`)
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (Skill branch error codes)
- `.claude/hooks/tests/test-skill-invocation-guard.ts` (rewrite in place)
- `.claude/hooks/tests/test-rule-pipeline-order.ts` (expected order list ~line 170)
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` and `posttool-agent-baseline.json` (`repo_files` setup pattern)
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` lines 1793-1845 (temp-root + spawnSync pretool-skill pattern to copy)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`openDeclaredOutputWindow` state shape)
- Doc surfaces: `.claude/workflow/orchestrator/halt.md` (lines 15, 202-260), `.claude/workflow/orchestrator.md` (lines 11, 90, 115), `.claude/workflow/orchestrator/delegation.md` (line 43), `.claude/workflow/orchestrator/invoke-contract.md` (lines 10, 141, 166), `.claude/workflow/orchestrator/mini-blueprint-plan.md` (lines 54, 130), `.claude/docs/llm-context.md` (line 168), `.claude/hooks/posttool/posttool-skill.ts` (header comment lines 4-8)
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Delete `rules/skill-invocation-non-canonical.ts`; remove `'skill-invocation-non-canonical': 19,` from `RULE_PRIORITIES` in `engine.ts`. Nothing else in the engine changes.
- `pretool-skill.ts`: no code change.
- Rewrite `test-skill-invocation-guard.ts` (same filename; `package.json` and `test-hooks-selftest-sandbox-wiring.ts` stay untouched) to assert:
  - `skill-invocation-non-canonical` is absent from the rules dir and from `getApplicableRules('Skill', 'pre')` (copy the `subroutine-output-posture` absence test at `test-handoff-schema-subroutine-contracts.ts` ~line 1793).
  - `runEnforcement` on a Skill invocation with `handoffPath: null` blocks with `handoff-missing`; with a nonexistent handoff path blocks with `handoff-invalid`; with a valid `test-verify` direct-mode handoff is allowed (temp project root with `.claude` copied, handoff JSON written under `.spec/orchestrator/handoffs/` — copy the pattern at lines 1802-1845 of the same file).
- `test-rule-pipeline-order.ts`: remove `'skill-invocation-non-canonical',` from the expected `listRules()` array; reword the first test name so it no longer says "canonical Skill enforcement".
- `pretool-skill-baseline.json`: `blocked_missing_handoff` → `stderr_contains: "handoff-missing"`; `blocked_invalid_handoff_path` → `stderr_contains: "handoff-invalid"`; add `allowed_valid_handoff` case: `tool_input: { skill: "test-verify", args: "/.spec/orchestrator/handoffs/test-verify.json" }`, `setup.repo_files` writes that handoff (`$schema: handoff-v1`, `id`, `skill: test-verify`, `mode: direct`, `inputs.phase_handoff_path` = same path, `verified_inputs: ["phase_handoff_path"]`, `outputs.log_path: "/.spec/orchestrator/logs/test-verify.md"`, `user_confirmation.proceed: true`), `expected: { exitCode: 0, state_contains: { active_declared_output_windows: { ".spec/orchestrator/handoffs/test-verify.json": { handoff_path: ".spec/orchestrator/handoffs/test-verify.json" } } } }`. Keep the two passthrough cases.
- Docs: delete the `SPAWN_LANE_UNAVAILABLE` section and its list entry in `halt.md`; delete the two `SPAWN_LANE_UNAVAILABLE` sentences in `orchestrator.md` and reword its line-90 halt.md pointer to drop "spawn-lane unavailability"; delete the `SPAWN_LANE_UNAVAILABLE` table row in `delegation.md`; delete the halt sentences in `invoke-contract.md` line 141 and `mini-blueprint-plan.md` lines 54 and 130 keeping surrounding spawn instructions; rewrite `llm-context.md` line 168 to describe Skill-tool dispatch through the handoff path; strip the two `skill-invocation-non-canonical` sentences in `invoke-contract.md` (lines 10, 166) and the stale rule reference in `posttool-skill.ts` header comment. All other Agent-lane prose stays (owned by `orchestrator-docs-skill-lane`).
- Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` after all hook edits.
- Write `implementation/leaf-log.md` with a smoke-dispatch section marked pending operator dispatch.

Interfaces: `runEnforcement(invocation, { phase: 'pre', sessionId })` → `{ allowed, blocks, warnings, notices }`; `NormalizedInvocation` for Skill needs `tool: 'Skill'`, `skillName`, `handoffPath`, `handoff`, `subagentType: 'skill'` (see `makeInvocation` in the current test file); `openDeclaredOutputAuthority` writes `active_declared_output_windows[<normalized path>]` in `.spec/orchestrator/.hook-state.json`.

## 5. Do-not, reasons and exceptions

- Do not touch `pretool-skill.ts` logic: it already satisfies criterion 2; exception: none.
- Do not touch Agent-lane rules, `pretool-agent.ts`, `posttool-agent.ts`, or `spawn-gate.ts`: criterion 4 and the design exclusion; exception: none.
- Do not rewrite Agent-lane prose beyond the listed `SPAWN_LANE_UNAVAILABLE`/deleted-rule mentions: owned by `orchestrator-docs-skill-lane`; exception: none.
- Do not delete `test-skill-invocation-guard.ts` or rename it: `package.json` selftest and `test-hooks-selftest-sandbox-wiring.ts` reference the path; exception: none.
- Do not run the operator smoke dispatch: it requires a fresh session post-merge; exception: none — record it as pending in the leaf log.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: pretool-skill logic, Agent-lane files, Agent-lane prose, the test filename, and the smoke dispatch are all out of bounds for the reasons above; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Write the new `test-skill-invocation-guard.ts` and updated `pretool-skill-baseline.json` first; run the guard test and `bun run hooks:parity` to confirm red (rule still present → absence assertions fail; fixture expects new codes). (criteria 1, 2)
2. Delete `rules/skill-invocation-non-canonical.ts`; remove the `RULE_PRIORITIES` entry in `engine.ts`. (criterion 1)
3. Edit `test-rule-pipeline-order.ts` expected list. (criterion 5)
4. Doc edits per change list. (criterion 1)
5. Regenerate `checksums.json`. (criterion 5)
6. Write `implementation/leaf-log.md` with pending smoke section. (criterion 3)
7. Rerun the changed-tests command; confirm green.

Advisory size: ~10 files, under 30 turns.

## 7. Commands

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc`. Also run the rewritten guard test directly:

```text
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-skill-invocation-guard.ts
```

## 8. Done-when, evidence and report

All five acceptance criteria verified with pasted command output; `grep -rn 'SPAWN_LANE_UNAVAILABLE\|skill-invocation-non-canonical' .claude/` empty; changed-tests command green. Limitations (operator smoke pending, stale Agent-lane prose owned by sibling leaf) stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
