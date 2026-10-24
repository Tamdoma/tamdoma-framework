# Plan: audit-route-steps

Debate off (`debate: "no"`); direct synthesis from brief + locked design + live surfaces.

## Decisions

- D1 (locked): Delete SKILL.md Process Steps 1 and 3, `scripts/preflight.ts`, `scripts/post-audit.ts`, `postAudit` with its `runCli` branch, and `subroutines/validation/preflight.md` + `subroutines/validation/post-audit.md` with their catalog rows. The per-site and network-comparison runners already execute `resolvePreflight` first and `validatePostAudit` last in-process.
- D2 (locked): `readConfig` in `scripts/audit-io.ts` halts `MISSING_INPUTS` naming `network_config_path` when `handoff.inputs.network_config_path` is absent (or empty: an empty string resolves to the repo root and reproduces the same EISDIR crash). `failureConfig` in `scripts/audit-core.ts` reads config only when that field is present.
- D3: `runCli` keeps the `preflight` export for `run-fixtures.ts` and loses only the `'post-audit'` branch and the `postAudit` function. `preflight` stays exported: run-fixtures.ts calls it at the THRESHOLDS_NOT_CALIBRATED, AUDIT_SKILL_VERSION_DRIFT, LIGHTHOUSE_VERSION_MISMATCH, and EXIFTOOL_VERSION_MISMATCH cases (lines ~2774, 2830, 3114, 3119, 3124), so an outside caller remains.
- D4 (open-question answer: catalog surface): The only static index of the removed subroutines is `LEAF_DECLARED_INPUTS` in `.claude/hooks/tests/validate-handoff-schema.test.ts` (rows 4115-4116); the leaf edits it. `inject-context.ts` and `skills:scan`/`sections:scan` derive the catalog from the SKILL.md table plus files on disk; no other index lists `validation/preflight` or `validation/post-audit` for this skill.
- D5 (open-question answer: failure config): `failNetworkComparison` reads config through the same `failureConfig`, so the D2 change covers both failure paths with no extra edit.
- D6 (open-question answer: outside docs): Repo-wide grep finds `preflight.ts`/`post-audit.ts` references for this skill only inside SKILL.md (steps 1 and 3). `kit/quickref.md` mentions "preflight"/"post-audit" as generic duration-table prose describing work the runners still perform in-process; it names no removed file or subroutine and stays unchanged.
- D7: The `POST_AUDIT_VALIDATION_FAILED` fixture case that calls the removed `postAudit` (run-fixtures.ts ~3467) is replaced by a case that reaches `validatePostAudit` through a real run. The runner writes `outputs.log_path` after the emitted artifacts and before `validatePostAudit`; a handoff whose `log_path` equals `<audit_dir>/deploy-readiness.json` leaves a schema-invalid readiness document at validation time, so `runPerSite` halts `POST_AUDIT_VALIDATION_FAILED` with no removed entry point and no new machinery.
- D8: SKILL.md keeps the existing dispatch contract. The mode-dispatch step is rewritten to send the worker to the resolved route's phase subroutine only (covers per-site, network-comparison, rendered-review-prep, rendered-review-verify), and the two catalog rows are deleted. The `Validation Checklist` items name behaviors, not entry points; unchanged.
- D9: `AuditHandoff.inputs.network_config_path` stays typed required; the design excludes touching `resolveRepoPathField` and a type change would ripple into every caller without adding a runtime guard `readConfig` does not already provide.

## Read first

- `.claude/skills/test-audit-satellite-network/SKILL.md` — Process steps and catalog rows to edit.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runCli` ~2000, `postAudit` ~1599, `failureConfig` ~560, `validatePostAudit` ~1603, `runPerSiteStrict` write order ~444-470, `runNetworkComparisonStrict` ~690.
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — `readConfig`.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — imports ~15, `perSiteHandoff` ~1160, `networkHandoff` ~1205, `expectHalt` ~1241, `POST_AUDIT_VALIDATION_FAILED` case ~3467.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `LEAF_DECLARED_INPUTS` rows 4115-4116.
- `issues/open/audit-route-steps/audit-route-steps/brief.md` and `design.md` — locked scope.

## Units

### Wave 1 — serial-solo

**U1: skill surface + config guard + fixtures.** Single unit; every change sits inside the leaf's owned surface and the fixture edits reference the deleted symbols, so splitting would break the same commit boundary.

Owns:

- `.claude/skills/test-audit-satellite-network/SKILL.md`
- `.claude/skills/test-audit-satellite-network/scripts/preflight.ts` (delete)
- `.claude/skills/test-audit-satellite-network/scripts/post-audit.ts` (delete)
- `.claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md` (delete)
- `.claude/skills/test-audit-satellite-network/subroutines/validation/post-audit.md` (delete)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
- `.claude/hooks/tests/validate-handoff-schema.test.ts`

Steps:

1. `audit-io.ts` `readConfig`: before resolving, halt `MISSING_INPUTS` naming the literal `network_config_path` when `handoff.inputs.network_config_path` is falsy.
2. `audit-core.ts` `failureConfig`: return `{}` when `handoff.inputs.network_config_path === undefined` before resolving; keep the existing `existsSync` check for present-but-missing paths.
3. `audit-core.ts`: delete `postAudit`, the `runCli` `'post-audit'` branch and the `'post-audit'` union member; delete `scripts/preflight.ts` and `scripts/post-audit.ts`.
4. `SKILL.md`: delete Process Steps 1 and 3; rewrite Step 2 ("Dispatch Mode") to direct the worker to run only the resolved route's phase subroutine; delete the `validation/post-audit` and `validation/preflight` catalog rows.
5. `validate-handoff-schema.test.ts`: delete the two `test-audit-satellite-network` `LEAF_DECLARED_INPUTS` rows (4115-4116).
6. `run-fixtures.ts`: drop the `postAudit` import; replace the `POST_AUDIT_VALIDATION_FAILED` case per D7; add the criterion-2 case per "New tests".

## New tests (committed before product code)

In `test/run-fixtures.ts`:

- `post-audit validation halts when emitted artifact fails schema` (replaces the `postAudit` case): `const handoff = perSiteHandoff('site-1', site); handoff.outputs.site_audit_dir = join(site, '08-audit'); handoff.outputs.log_path = join(site, '08-audit', 'deploy-readiness.json');` then `expectHalt(..., 'POST_AUDIT_VALIDATION_FAILED', () => runPerSite(handoff))`.
- `MISSING_INPUTS when network_config_path absent (per-site)`: `const handoff = perSiteHandoff('site-1', makeSite('site-1')); delete (handoff.inputs as { network_config_path?: string }).network_config_path;` then `captureCase` asserting `AuditHalt` code `MISSING_INPUTS` whose message names `network_config_path`, and that `join(site, '08-audit.log.json')` exists with `status === 'failed'` and `halt_code === 'MISSING_INPUTS'`.
- `MISSING_INPUTS when network_config_path absent (network-comparison)`: same field drop on `networkHandoff([], 'missing-config')`; assert `AuditHalt` `MISSING_INPUTS` naming `network_config_path` and the `network-missing-config.log.json` failure log fields.

Red evidence (recorded beside each criterion): on main both new cases crash with `EISDIR` inside `readConfig` instead of halting — observed in `check criterion2-absent-config: 1`, log `implementation/check-criterion2-absent-config-1792696118072-2346245.log` lines 118-131. The `POST_AUDIT_VALIDATION_FAILED` case is a green replacement, not a red-first test: it runs against `runPerSite` only (observed `PASS` in `check criterion3-postaudit-collision: 0`, log `implementation/check-criterion3-postaudit-collision-1792696126827-2347190.log` line 117); its proof of the criterion is the same halt reached through the runner's own write-then-validate order after the removal lands.

## Done-criteria map

| # | Criterion | Proof observation | Command | Size | Rerun trigger |
|---|-----------|-------------------|---------|------|----------------|
| 1 | No script in the skill writes `outputs.log_path` except the route's runner; `preflight.ts`, `post-audit.ts`, `postAudit` and the removed subroutines are gone with no repo references | Repo grep returns zero hits for the removed entry points and the deleted paths no longer exist; the fixture suite still runs green (imports resolve) | `test ! -e .claude/skills/test-audit-satellite-network/scripts/preflight.ts && test ! -e .claude/skills/test-audit-satellite-network/scripts/post-audit.ts && test ! -e .claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md && test ! -e .claude/skills/test-audit-satellite-network/subroutines/validation/post-audit.md && ! grep -rn "scripts/preflight.ts\|scripts/post-audit.ts\|postAudit\|validation/preflight\|validation/post-audit" .claude/ --include='*' -l` (run from repo root, exclude `issues/`, `.pi-command-logs`, `learnings/history`) plus `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "post-audit validation"` green | seconds | Any edit touching SKILL.md process/catalog, the scripts directory listing, or audit-core exports |
| 2 | Per-site and network-comparison handoffs without `network_config_path` halt `MISSING_INPUTS` naming the field and write the failure log at `outputs.log_path` | Both new fixture cases pass post-fix and were red with EISDIR on main | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "network_config_path absent"` | seconds | Any edit to `readConfig`, `failureConfig`, `runPerSite`/`runNetworkComparison` failure paths, or `resolveRepoPathField` |
| 3 | Per-site and network-comparison still halt `POST_AUDIT_VALIDATION_FAILED` on schema-invalid emitted artifacts and still halt `THRESHOLDS_NOT_CALIBRATED` before any check | The replacement collision case halts `POST_AUDIT_VALIDATION_FAILED` through `runPerSite`; existing threshold cases still halt | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "VALIDATION"` and `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "THRESHOLDS_NOT_CALIBRATED"` | seconds to ~1 minute | Any edit to `runPerSiteStrict`/`runNetworkComparisonStrict` write order, `validatePostAudit`, or `resolvePreflight` |

`--only` is the fixture runner's own filter (a case name substring match, exit non-zero when nothing matches); it is an existing boundary, not new machinery. Consumer proof for criterion 1 uses the repo's printed `checks` command `cheap` (which runs `skills:scan`, `sections:scan`, `skills:typecheck`) only as supporting evidence; the criterion's own observation is the grep/absence command above.

## Acceptance checklist

- [ ] `brief.md` criterion 1: process names only the route subroutine; deleted files absent; no repo references remain.
- [ ] `brief.md` criterion 2: both absence cases halt `MISSING_INPUTS network_config_path` with the failure log at `outputs.log_path`.
- [ ] `brief.md` criterion 3: `POST_AUDIT_VALIDATION_FAILED` through a real run path plus uncalibrated-threshold halt preserved.
- [ ] `LEAF_DECLARED_INPUTS` rows removed; `bun test .claude/hooks/tests/validate-handoff-schema.test.ts` passes the touched manifest test.

## Docs touched

- `.claude/skills/test-audit-satellite-network/SKILL.md` — agent-facing doc edited in place (catalog + process).
- No human docs affected: repo grep shows no `docs/` or runbook reference to the removed scripts or subroutines; `kit/quickref.md` prose describes in-process behavior that remains.

## Implementation notes (2026-10-22)

- Serial-solo: this plan holds one unit in one wave, so A implements directly per the implement-issue serial-solo rule.
- Criterion-1 proof command corrected under the proof-command rule: the planned repo-wide grep matched other skills' `validation/preflight` `LEAF_DECLARED_INPUTS` rows, red for a cause outside the leaf while the criterion holds. Replaced by a grep scoped to this skill's paths and identifiers; a later review correction (2026-10-22, F2) added an explicit skill-directory grep for the relative ids `validation/(preflight|post-audit)`, since the qualified pattern cannot see this skill's own catalog rows. Final command: `test ! -e .claude/skills/test-audit-satellite-network/scripts/preflight.ts && test ! -e .claude/skills/test-audit-satellite-network/scripts/post-audit.ts && test ! -e .claude/skills/test-audit-satellite-network/subroutines/validation/preflight.md && test ! -e .claude/skills/test-audit-satellite-network/subroutines/validation/post-audit.md && ! grep -rnE "\bpostAudit\b|test-audit-satellite-network[^\n]*validation/(preflight|post-audit)|test-audit-satellite-network/scripts/(preflight|post-audit)\.ts" .claude/ docs/ integrations/ shared/ && ! grep -rnE "validation/(preflight|post-audit)" .claude/skills/test-audit-satellite-network/`. Same observation — absent files and zero live references — and a deliberate break (restored catalog rows) fails: `check criterion1-removal-v2-break: 1`. Recorded in `implementation/report.md`.
