# Review A: resume-gate-skill-lane

Base: 247b6640fd6f451674a077d95c322cecfb74ac40
Reviewed head: beb6425a9 (feat(resume-gate-skill-lane): validateResumeDispatch on Skill lane + owner test file)
Debate: off — no positions/rebuttal artifacts, expected.

## Verification evidence

- C1 `bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` → 6 pass, 0 fail. Three block cases assert exit 2 plus stderr containing `[tamdoma][BLOCK][resume-dispatch]` and `predicate=resume_state_artifact`/`parked_handoff_digest` — message text asserted, not only exit code.
- C2 fresh-artifact case exits 0; fixture verified against live `predicateParkedHandoffRole` (freshness-predicates.ts:266 requires `proceed: false` when `parked_handoff_role` is absent — report limitation 1 confirmed, `proceed: true` would make the allowed case unreachable).
- C3 `admin-create-resume-state` exits 0 with artifact removed; exemption confirmed inside `validateResumeDispatch` at validate-orchestrator-work.ts:363, no call-site duplication.
- C4 `workflow_state: ready` + missing artifact exits 0; gate confirmed inactive outside `awaiting_operator_resume` (validate-orchestrator-work.ts:358).
- C5 `git diff 247b6640...HEAD -- pretool-agent.ts validate-orchestrator-work.ts` → empty.
- C6 tests live in `pretool-skill.test.ts` on bun:test; every `spawnSync` uses `cwd: tempRoot`; spawns the real hook, no mocks of the unit under test.
- C7 `checksums.json` regenerated; `pretool/pretool-skill.ts` and `tests/pretool-skill.test.ts` hashes verified MATCH against file bytes.
- Call-site diff matches brief section 4 verbatim: lazy `require`, `validateResumeDispatch(invocation.handoffPath, skillName)`, stderr message + `exitBlock()`, placed after `normalizeInvocation` and before the declared-output-dir loop. Blocked-dispatch case asserts no `logs/` dir created.
- `bun run hooks:parity` → 36 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only).
- No AREA.md files in the diff; no `issues/` files in the diff.
- Plan's open limitation (unregistered skill names bypass the gate via the early exit) confirmed in code and accepted by the plan; only registered framework skills carry handoffs.

## Findings

### Nits

- N1: `runTest(name, fn, { timeout: 120000 })` passes an options object where bun:test's third parameter takes a timeout number; the value is ignored. Harmless — the default timeout covers these sub-second spawns — but the intended 120s ceiling is not actually applied.

## Verdict

ready

## Merge evidence (slot A)

- Rebased onto `origin/main` (e84cb6113) cleanly; new head 98560a552.
- `AKROGON_BASE` refreshed to e84cb611378bd537cb5c07c7fe352b8f66e02c21.
- `bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only).
- `bun run hooks:selftest` → 1461 pass, 0 fail (includes the 6 pretool-skill-resume-gate cases).
