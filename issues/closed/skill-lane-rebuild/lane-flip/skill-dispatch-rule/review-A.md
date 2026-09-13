# Review A: skill-dispatch-rule

- Base: `89113b053b92e7cd62b27e17f4d340370c56c9bc` (AKROGON_BASE)
- Reviewed head: `7735e1dd1` (`feat(skill-dispatch-rule): delete skill-invocation-non-canonical rule and SPAWN_LANE_UNAVAILABLE, open Skill lane`)
- Debate: `no` — no positions/rebuttal artifacts expected or present.
- AREA.md files in diff: none.

## Verification evidence

- `grep -rn 'SPAWN_LANE_UNAVAILABLE\|skill-invocation-non-canonical' .claude/` → only the guard test's own absence assertions (test-skill-invocation-guard.ts:77,80,82). No live references. Remaining `skill-invocation` hits in `validation-profile.ts` and `skill-shape-contract.md` are unrelated names (validation category, issue slug), not the deleted rule.
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-skill-invocation-guard.ts` → 4 passed, 0 failed. Observed `handoff-missing` and `handoff-invalid` blocks on stderr and allow on the valid `test-verify` handoff.
- `AKROGON_BASE=89113b053 bun run hooks:parity` → 35 passed, 0 failed (includes `pretool-skill-baseline` with the new `allowed_valid_handoff` fixture).
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` → exit 0, all suites passed.
- `bun .claude/hooks/scripts/generate-checksums.ts` rerun → only the `_generated` timestamp changed; checksums current (reverted the timestamp).
- `pretool-skill.ts` unchanged and confirmed live: creates `deliverable_dir`/`log_path` parent before `runEnforcement`, calls `openDeclaredOutputAuthority` on allow; no admission ledger on the Skill path (`spawn-gate`, `library-injection`, `mode-drift`, `haiku-model-guard` all `tools: ['Agent']`, untouched).
- `handoff-schema.ts` Skill branch emits `handoff-missing` (no path), `handoff-invalid` (unreadable), `handoff-schema-invalid` (schema) — matches new fixture expectations and test assertions.
- Doc edits match plan D6 exactly: halt.md section + list entry removed, orchestrator.md two sentences + pointer reword, delegation.md row removed, invoke-contract.md lines 10/141/166 handled, mini-blueprint-plan.md lines 54/130 handled, llm-context.md line 168 rewritten, posttool-skill.ts header stripped. Agent-lane prose otherwise untouched per the `orchestrator-docs-skill-lane` exclusion.
- `leaf-log.md` exists with smoke-dispatch section marked pending (criterion 3 is operator-owned post-merge; correctly not claimed done).

## Findings

None. No Fix, no Nits.

Note: plan acceptance criterion 1 says the grep "returns nothing"; the guard test's own absence assertions match the pattern. Intent (no live references) is met — recorded here rather than as a finding.

## Verdict

`ready` — all blocking checks green, all verifiable acceptance criteria met, exclusions respected.

## Merge evidence (slot A)

- Rebased `7735e1dd1` → `5627bf042` onto `origin/main` `e5ce84d4d` cleanly, no conflicts.
- Post-rebase checks (AKROGON_BASE=`e5ce84d4dc0ae5e834826716606de81370198073`):
  - `bun run hooks:parity` → 35 passed, 0 failed.
  - `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
  - `bun run hooks:selftest` → exit 0, all suites passed.
