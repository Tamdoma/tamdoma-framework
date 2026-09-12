# Leaf log: reconcile-log-retry

Changed files and reasons:
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — `NO_MUTATIONS_SUFFIX`; `reconcileLogBasename`/`expectedLogPath` gain required `noMutations`; `planLegacyMigration` filters suffixed identities; `main` derives the write path after mutations and prints it.
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — call sites updated; new unit assertions for the two identity lanes and the migration filter; subprocess fixture A (hard block → `-no-mutations` log, parked re-run repairs → mutation log beside it, legacy suffixed file unmoved) and fixture B (second mutation run halts `LOG_ALREADY_EXISTS`, first log byte-identical).
- `.claude/skills/admin-apply-framework-update/SKILL.md` — one sentence documenting the `-no-mutations` identity and expected re-run.

Tests run:
- `bun run test:apply-framework-update-reconcile` — 91 assertions passed.
- `bun run skills:typecheck` — exit 0.
- `bun run hooks:parity` — 35 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` subroutines).
- `bun run hooks:verify` — exit 0 (full suite).

Repair (check.fix round 1, review F1): `.claude/hooks/posttool/posttool-skill.ts` `resolveSkillLogPath` and `.claude/hooks/posttool/posttool-agent.ts` `agentLogPath` now prefer the `Log:`-line path over declared `log_path`, so `pending_log_reads` keys to the file actually written. New parity case `task_completion_prefers_printed_log_path` proves the divergence (red pre-flip, green post-flip). Repair commit follows the implementation head 572c5435.

Repair tests run: `bun run hooks:parity` — 36 pass / 0 fail; `bun run hooks:typecheck` — clean; `bun run test:apply-framework-update-reconcile` — 91 assertions; `bun run hooks:verify` — exit 0; `bun run contracts:verify` — ok (same pre-existing warnings).

Known limitations: cross-date no-mutation logs for one range are permitted (write guard is path-scoped); a range is closed only by its mutation log. Dry runs keep the `-rehearsal` form. The evidence-gate `log_path` fallback (posttool-skill.ts:234) still reads the declared path; no gated skill diverges today.

Unverified criteria: none.
