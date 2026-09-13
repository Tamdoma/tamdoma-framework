# Review B: agent-lane-removal

Base: `7ea1523ee` · Reviewed head: `97b6e550a` (93 files, +274/−3518)

## Verification evidence

- `bun run hooks:typecheck` → exit 0
- `bun run hooks:selftest` → 1308 pass / 0 fail (88 files)
- `AKROGON_BASE=7ea1523ee… bun run hooks:parity` → 13/13
- `bun run contracts:verify` → ok (pre-existing warnings only)
- `bun run docs:check-merge-recipe-coverage` → 9 failing fixtures = baseline
- `bun .claude/hooks/scripts/scan-skill-shape.ts` → compliant=78, 0 findings
- Ledger grep (`intent_gates|authorized_handoffs|provisional_spawn_admissions|spawn_grant|spawn_override|spawn_gate|reentry_reference|…|last_task_artifact`) over `.claude/hooks .claude/workflow .claude/skills .claude/schemas` → empty
- `settings.json` → no `SubagentStart`, no `Agent` matchers
- `checksums.json` regenerated post-edit; re-running the generator produces only timestamp drift (verified)
- `preserveStrictOwnedState` retains only `active_declared_output_windows` — correct, all other strict-owned fields were ledger
- `getApplicableRules('Skill','pre')` → 11 rules (plan said 12; `integration-write-non-canonical` is Bash-only, 11 is correct)

## Findings

### Nits

- N1: `validateResumeDispatch(handoffPath, skillName)` keeps a now-dead `handoffPath` parameter (only caller `pretool-skill.ts` passes it; nothing consumes it). Recorded as a limitation in report-1; removing it would churn the signature for no behavior change. Cosmetic.
- N2: `parallel-execution.ts` passes `taskContent: ''` unconditionally — `promptClaimsParallel` in `validate-parallel-execution.ts` is now unreachable. Correct behavior (mandate enforced via `parallelState`/override), but the parameter is dead weight. Cosmetic.
- N3: `workflow-forbidden-phrases.test.ts` still guards 'Skip PROCEED Gate' / 'Skip waiting for PROCEED' phrases though the PROCEED gate is gone. Harmless regression net; arguably stale. Cosmetic.
- N4: Generic "Agent output"/"Agent" prose remains in skill docs (e.g., `common-boilerplate.md`, `execution-log.md`, `manifest-init.md`). Out of this leaf's scope — the lane is removed, the Agent tool still exists as a harness tool and workers still return output. Not a defect.

### Fixes

None. All plan decisions D1–D15 verified against the diff; every acceptance criterion has command evidence; the leaf log records dispositions verbatim including the 22-vs-25 path reconciliation (L5) and the pulled-forward carriers (B ruling O1).

## Verdict

`nits` — implementation is complete and correct; findings are cosmetic leftovers explicitly recorded as limitations.
