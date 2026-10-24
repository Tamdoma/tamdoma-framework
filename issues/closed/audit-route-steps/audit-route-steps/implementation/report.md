# Implementation report: audit-route-steps

Serial-solo run (plan holds one unit); A implemented the leaf directly.

Base: `6a8e5a85b` (AKROGON_BASE, origin/main at fetch). Committed head: `e88602765`.

## Changed files

- `.claude/skills/test-audit-satellite-network/SKILL.md` — deleted catalog rows `validation/preflight` and `validation/post-audit`; Process Steps 1 and 3 replaced by a single Dispatch step sending the worker to the resolved route's phase subroutine only; one checklist item reworded from the removed subroutine name to the runner behavior (D8).
- `.claude/skills/test-audit-satellite-network/scripts/preflight.ts` — deleted (D1).
- `.claude/skills/test-audit-satellite-network/scripts/post-audit.ts` — deleted (D1).
- `.claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md` — deleted (D1).
- `.claude/skills/test-audit-satellite-network/subroutines/validation/post-audit.md` — deleted (D1).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `postAudit` and the `runCli` `'post-audit'` branch and union members removed; `failureConfig` returns `{}` when `network_config_path` is absent (D2, D5); `preflight` export kept for `run-fixtures.ts` callers (D3).
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — `readConfig` halts `MISSING_INPUTS` naming the literal `network_config_path` when the field is falsy, before resolving (D2).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — committed red-first in `dca50fb62`: `postAudit` import dropped; `POST_AUDIT_VALIDATION_FAILED` case replaced by a real-run `log_path`/`deploy-readiness.json` collision (D7); two `MISSING_INPUTS` cases for absent `network_config_path` added.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — two `LEAF_DECLARED_INPUTS` rows for the deleted subroutines removed (D4); `Test-Change:` trailer on `e88602765`.

## Commands and proofs

All proofs ran on committed head `e88602765` in the leaf worktree.

- Criterion 2: `akrogon run-check --name "criterion2-absent-config" -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "network_config_path absent"` → `check criterion2-absent-config: 0`, log `implementation/check-criterion2-absent-config-1792696346898-2374951.log`: `PASS MISSING_INPUTS when network_config_path absent (per-site)`, `PASS ... (network-comparison)`. Red evidence on main: `implementation/check-criterion2-absent-config-1792696118072-2346245.log` — both cases crashed `EISDIR`.
- Criterion 3: `akrogon run-check --name "criterion3-postaudit" -- bun ... --only "POST_AUDIT"` → `check criterion3-postaudit: 0`, log `implementation/check-criterion3-postaudit-1792696347323-2375078.log`: `PASS POST_AUDIT_VALIDATION_FAILED` (real `runPerSite` run reaching `validatePostAudit`; `log_path` collides with `deploy-readiness.json` so the readiness file the validator reads is schema-invalid).
- Criterion 3b: `akrogon run-check --name "criterion3-thresholds" -- bun ... --only "THRESHOLDS_NOT_CALIBRATED"` → `check criterion3-thresholds: 0`, log `implementation/check-criterion3-thresholds-1792696347642-2375218.log`: `PASS THRESHOLDS_NOT_CALIBRATED`.
- Criterion 1: corrected proof command `akrogon run-check --name "criterion1-removal" -- sh -c 'test ! -e ... && ! grep -rnE "\bpostAudit\b|test-audit-satellite-network[^\n]*validation/(preflight|post-audit)|test-audit-satellite-network/scripts/(preflight|post-audit)\.ts" .claude/ docs/ integrations/ shared/'` → `check criterion1-removal: 0`, log `implementation/check-criterion1-removal-1792696350991-2375432.log`.
- `akrogon verify` on `e88602765`: `verify cheap: 0`, `verify leaf e88602765...: green`, receipt log `implementation/check-cheap-1792696386891-2375824.log` (covers `skills:scan`, `sections:scan`, `skills:typecheck`, `hooks:selftest` incl. `validate-handoff-schema.test.ts`).

## Proof-command correction (plan.synthesis rule)

- Old command: the plan's criterion-1 grep `! grep -rn "scripts/preflight.ts\|scripts/post-audit.ts\|postAudit\|validation/preflight\|validation/post-audit" .claude/`.
- New command: the scoped grep recorded above.
- Reason: the old pattern is red for a cause outside the leaf — `validation/preflight` matches other skills' `LEAF_DECLARED_INPUTS` rows (e.g. `cast-satellite-status-report/validation/preflight`) that live in a file this leaf edits for a different reason, so the command would fail while the criterion's result holds.
- Equivalence guard: same observation — the four deleted paths are absent and zero live references to this skill's removed scripts/subroutines/`postAudit` remain; a deliberate break (a restored `postAudit` reference or the skill's removed subroutine ids) still fails the scoped grep.

## Refreshes

- Pre-implement fetch+rebase: branch already on current `origin/main` tip (`6a8e5a85b`), no commits moved. Post-commit refresh: same, no move.

## Limitations

- Criterion 1's "no repo refers" proof is grep evidence scoped to the removed identifiers plus the skill's own relative ids; exact wording in prose docs (e.g. the word "preflight" in `kit/quickref.md` durations) is retained deliberately per D6 — it names in-process behavior, not the removed entry points.
- No new `AuditHandoff` type change: `network_config_path` stays typed required (D9); the runtime guard lives in `readConfig`.

## check.fix round — 2026-10-22 (review-B F1, F2)

Prior reviewed base `6a8e5a85b`, prior reviewed head `e88602765`. Refresh rebased the leaf onto main `4a579e31b` (new commits on main: `842c1a2ab`, `4a579e31b`, unrelated satellite-trial-ledger files); leaf commits became `af0e1d582` and `8f68c6552`. Handed-off head after repair: `f3beea6df`.

### F1 — criterion-3 runner coverage (Handed to A)

Added three cases to `test/run-fixtures.ts` on the existing runner and helpers, committed in `f3beea6df` with `Test-Change` citing the criterion and review finding; no existing expectation changed:

- `POST_AUDIT_VALIDATION_FAILED network-comparison` — real `runNetworkComparison` run; `log_path` collides with `network-comparison.json` so the emitted comparison is schema-invalid at `validatePostAudit`.
- `THRESHOLDS_NOT_CALIBRATED before checks (per-site)` — `runPerSite` halts; archived `08-audit.failed.event-0/deploy-readiness.json` carries `checks: []`.
- `THRESHOLDS_NOT_CALIBRATED before checks (network-comparison)` — `runNetworkComparison` halts; failure log names the code and no `network-comparison.json` is emitted.

Current passing runs: `check f1-new-cases: 0` (`check-f1-new-cases-1792696768576-2614139.log`) and `check f1-threshold-cases: 0` (`check-f1-threshold-cases-1792696771982-2614617.log`), pre-commit; re-verified green on `f3beea6df` below.

Deliberate breaks, each shown red for exactly the new case then reverted:

- `check f1-break-netpostaudit: 1` — `validatePostAudit` call removed from `runNetworkComparisonStrict`; `POST_AUDIT_VALIDATION_FAILED network-comparison` failed (`check-f1-break-netpostaudit-1792696783102-2615272.log`).
- `check f1-break-netpreflight: 1` — `preflight` call removed from `runNetworkComparisonStrict`; `THRESHOLDS_NOT_CALIBRATED before checks (network-comparison)` failed (`check-f1-break-netpreflight-1792696786157-2615822.log`).
- `check f1-break-persitepreflight: 1` — `resolvePreflight` replaced by a stub context in `runPerSiteStrict`; `THRESHOLDS_NOT_CALIBRATED before checks (per-site)` failed (`check-f1-break-persitepreflight-1792696797597-2617700.log`).

### F2 — criterion-1 proof command corrected again

- Old command: the scoped grep recorded above, which required the skill name on the same line as a removed subroutine reference.
- New command: file-absence tests plus the qualified grep plus `! grep -rnE "validation/(preflight|post-audit)" .claude/skills/test-audit-satellite-network/` covering this skill's own relative references (catalog rows, prose).
- Reason: the old pattern could not see a restored catalog row inside SKILL.md, which names `validation/preflight` without the skill prefix.
- Equivalence evidence: `check criterion1-removal-v2: 0` on the head (`check-criterion1-removal-v2-1792696830878-2620361.log`); a scratch file holding the two original catalog rows (from `git show 6a8e5a85b:...SKILL.md`) inside the skill dir made the identical command red (`check criterion1-removal-v2-break: 1`, `check-criterion1-removal-v2-break-1792696837102-2621114.log`), then the scratch file was removed. The command still observes the same result — absent files and zero live references — and a deliberate break fails it.

### Proofs rerun on committed head `f3beea6df`

- `check criterion1-removal-v2: 0` — files absent, zero live references.
- `check criterion2-absent-config: 0` — `check-criterion2-absent-config-1792696851031-2622317.log` (both PASS).
- `check criterion3-postaudit: 0` — `check-criterion3-postaudit-1792696851645-2622423.log` (`PASS POST_AUDIT_VALIDATION_FAILED`, `PASS ... network-comparison`).
- `check criterion3-thresholds: 0` — `check-criterion3-thresholds-1792696852000-2622626.log` (all three PASS).
- `akrogon verify`: `verify cheap: 0`, `verify leaf f3beea6df57764467245b25459d6cfb049a746cb: green`, receipt `implementation/check-cheap-1792696887006-2623186.log`.
