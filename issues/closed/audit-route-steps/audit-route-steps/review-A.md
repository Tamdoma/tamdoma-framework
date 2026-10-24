# Review A: audit-route-steps

Base: `6a8e5a85b`. Reviewed head: `e88602765` (commits `dca50fb62` fixtures-first + `e88602765` removal).

## Diff judgment against criteria

- Criterion 1: `SKILL.md` Process now dispatches only the resolved route's phase subroutine; catalog rows `validation/preflight`/`validation/post-audit` deleted with their subroutine files; `preflight.ts`, `post-audit.ts`, `postAudit` and its `runCli` branch gone. `git grep` for `postAudit`, the two script paths, and the two subroutine ids over live surfaces returns zero hits in the diff-corrected scoped proof; `run-per-site.ts`, `run-network-comparison.ts` and `verify-rendered-review.ts` are the only `outputs.log_path` writers left, each being its route's own runner. Satisfied.
- Criterion 2: `readConfig` halts `MISSING_INPUTS` naming the literal `network_config_path` before resolving (absent or empty), and `failureConfig` returns `{}` without resolving the field — covering both `failPerSite` and `failNetworkComparison`. New fixture cases halt cleanly and write the failure log at `outputs.log_path`; red evidence on main was EISDIR (`implementation/check-criterion2-absent-config-1792696118072-2346245.log`). Satisfied.
- Criterion 3: the replaced `POST_AUDIT_VALIDATION_FAILED` case reaches `validatePostAudit` through a real `runPerSite` run — the runner writes `outputs.log_path` after the emitted artifacts, so colliding `log_path` with `deploy-readiness.json` leaves a schema-invalid readiness file at validation time. This exercises `validateJsonAgainstSchema`'s refusal path exactly; no machinery added, removed entry point unused. `THRESHOLDS_NOT_CALIBRATED` fixtures unchanged and green. Satisfied.
- Design exclusions respected: `resolvePreflight`, `preflight`, `validatePostAudit` kept; `repo-paths/index.ts` untouched; `prepare-rendered-review.ts`/`rendered-review-prep.md` untouched; `runCli` `'preflight'` branch removed with the script but `preflight` stays exported for `run-fixtures.ts` and `runNetworkComparisonStrict` (D3 resolves the open question correctly).
- Test-Change trailers: both `dca50fb62` and `e88602765` carry trailers citing reason and scope; `validate-handoff-schema.test.ts` row removal is a deletion of expectations for deleted files — cited by plan D1, correct.
- Proof-command correction: old criterion-1 grep was red on unrelated skills' rows; the scoped replacement observes the same result (absent files, zero live references) and still fails on a deliberate break. Recorded in `report.md` and `plan.md` Implementation notes; accepts under the plan.synthesis equivalence guard.

## Evidence

- `check criterion1-removal: 0` — `implementation/check-criterion1-removal-1792696350991-2375432.log`
- `check criterion2-absent-config: 0` — `implementation/check-criterion2-absent-config-1792696346898-2374951.log` (PASS per-site and network-comparison)
- `check criterion3-postaudit: 0` — `implementation/check-criterion3-postaudit-1792696347323-2375078.log` (`PASS POST_AUDIT_VALIDATION_FAILED`)
- `check criterion3-thresholds: 0` — `implementation/check-criterion3-thresholds-1792696347642-2375218.log`
- `akrogon verify`: `verify leaf e88602765…: green`, receipt `implementation/check-cheap-1792696386891-2375824.log` (skills:scan, sections:scan, typecheck, hooks:selftest incl. the edited manifest test)

## Docs check

- `.claude/skills/test-audit-satellite-network/SKILL.md` updated in the same diff: catalog rows and Process steps consistent with live files; checklist line names behavior, not the removed subroutine.
- `subroutines/phases/per-site.md` line 34 describes in-process preflight/post-audit work that still exists as `resolvePreflight`/`validatePostAudit`; `kit/quickref.md` durations likewise describe remaining in-process behavior. No documented behavior claim is false.
- No AREA.md touched by the diff; no human docs name the removed files.

## Findings

None. No Fixes, no Nits.

## Verdict

ready
