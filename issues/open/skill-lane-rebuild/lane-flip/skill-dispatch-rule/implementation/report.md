# Implementation report: skill-dispatch-rule

## What changed

- Deleted `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` and removed its `RULE_PRIORITIES` entry (priority 19) in `engine.ts`. `handoff-schema` at priority 20 is now the first Skill-specific gate.
- `pretool-skill.ts` unchanged: it already validates the handoff via `runEnforcement`, creates declared output dirs, and opens the declared-output window; no admission ledger exists on the Skill path (`spawn-gate` is `tools: ['Agent']` only).
- Rewrote `test-skill-invocation-guard.ts` (same path, selftest wiring untouched): asserts the rule is absent from the rules dir and `getApplicableRules('Skill','pre')`, and that `runEnforcement` blocks `handoff-missing`/`handoff-invalid` and allows a valid `test-verify` direct-mode handoff.
- `test-rule-pipeline-order.ts`: dropped the rule from the expected `listRules()` order; reworded the first test name.
- `pretool-skill-baseline.json`: missing handoff now expects `handoff-missing`, unreadable path expects `handoff-invalid`, new `allowed_valid_handoff` case asserts exit 0 plus `active_declared_output_windows` in hook state.
- Removed all `SPAWN_LANE_UNAVAILABLE` references: `halt.md` section + list entry deleted, `orchestrator.md` (2 sentences + pointer reword), `delegation.md` table row, `invoke-contract.md` line 141, `mini-blueprint-plan.md` lines 54/130, `llm-context.md` line 168 rewritten for Skill-tool dispatch. Also stripped the two `skill-invocation-non-canonical` sentences in `invoke-contract.md` and the stale rule mention in `posttool-skill.ts` header.
- Regenerated `.claude/hooks/checksums.json`.
- `implementation/leaf-log.md` created with the smoke-dispatch section marked pending (operator-run after merge).

## Test evidence

- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-skill-invocation-guard.ts` → 4 passed, 0 failed.
- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` → 35 passed, 0 failed.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` → all suites passed, exit 0.
- `grep -rn 'SPAWN_LANE_UNAVAILABLE\|skill-invocation-non-canonical' .claude/` → only the guard test's own absence assertions.
- `bun run hooks:typecheck` → fails: `tsc` not installed in this environment (exit 127). Pre-existing environment gap; typecheck is not in the leaf's blocking checks (`parity`, `contracts`, `selftest`).

## Fixture fix during verification

First parity run failed on `allowed_valid_handoff`: the stored `handoff_path` field keeps the leading slash (`/.spec/...`) while the window map key is normalized. Fixture expectation corrected; parity green on rerun.

## Known limitations

- Smoke dispatch (done-criterion 3) is operator-run after merge in a fresh session; recorded as pending in `implementation/leaf-log.md` — the leaf is not done until it is recorded.
- Orchestrator docs still describe the `Agent` lane as canonical elsewhere (`invoke-contract.md` body, `orchestrator.md` Runtime Model, `parallel.md`, `skill-shape-contract.md`); owned by `orchestrator-docs-skill-lane` per the design exclusion.
- `hooks:typecheck` unverified (no `tsc` in environment).

Changed files and reasons: rule file + engine registration (criterion 1), two test files + fixture (criterion 2), six doc files + posttool header (criterion 1), checksums.json (regenerated), leaf-log.md (criterion 3).
Tests run: guard test 4/4, parity 35/35, contracts ok, selftest exit 0.
Known limitations: operator smoke pending; stale Agent-lane prose owned by sibling leaf; typecheck unverified.
Unverified criteria: criterion 3 (smoke dispatch) — operator-owned post-merge step; criterion 5 partially — typecheck unavailable, all blocking checks green.
