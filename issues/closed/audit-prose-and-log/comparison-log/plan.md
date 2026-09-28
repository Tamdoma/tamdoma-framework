# Plan: comparison-log

Direct synthesis (debate: no). Brief + locked design + live surface only.

## Acceptance (from brief, before tests)

1. Every halt raised inside `runNetworkComparison`, including input halts before comparison starts, writes `{status: "failed", mode: "network-comparison", halt_code, error}` to `outputs.log_path` and rethrows the same halt, matching `failPerSite`'s log shape.
2. A passing comparison writes the same log as today.
3. Fixture cases: link-plan violation halt and missing-input halt each leave a log naming the halt code. Negative: passing comparison still writes its success log.
4. `bun run test:audit-satellite-network` passes; report records command and exit code.
5. Configured `checks` from `issues/config.yaml` pass.

## Decisions

- D1: Split `runNetworkComparison` into wrapper + `runNetworkComparisonStrict`, mirroring `runPerSite`/`runPerSiteStrict` (`audit-core.ts:393-400`). Wrapper catches `AuditHalt` only, calls `failNetworkComparison(handoff, halt)`, which writes the failed log and rethrows the same halt instance. Non-halt errors propagate with no log write.
- D2: Failed log shape is `{status: 'failed', mode: 'network-comparison', audit_run_id, halt_code, error}`: same keys as `failPerSite` (`audit-core.ts:478`), mode swapped. Covers preflight halts (`MISSING_INPUTS`, threshold/version), payload halts (`PAYLOAD_SCHEMA_VERSION_MISMATCH`, `STALE_PAYLOAD_DETECTED`), `networkQAChecks` halts (`QA_BODY_LINK_PLAN_VIOLATION`, etc.), and `validatePostAudit` halts.
- D3: Failure `audit_run_id` is derived without touching payloads: `sha256('network-comparison|' + networkId + '|' + auditInputHash + '|failed')` where `networkId` is `handoff.inputs.network_id ?? failureConfig(handoff).network_id ?? 'network'` and `auditInputHash` is `sha256(stableJson({inputs: handoff.inputs, config}))`. Reuses existing `failureConfig` (`audit-core.ts:498`). Success-path id formula is untouched (criterion 2).
- D4: Failure path writes only `outputs.log_path`. No comparison/readiness artifacts, no phase-log append, no audit-dir rename. Criterion 1 requires only the log; more surface risks existing halt-case tests and post-audit ledger validation.
- D5: Fixtures in `run-fixtures.ts` run the real comparison (no mocks): (a) `runLocalQaNetwork({falseMarkedBody: true})` variant catching `QA_BODY_LINK_PLAN_VIOLATION`, asserting the network log names the halt code; (b) `networkHandoff([], 'missing-inputs')` (empty `payload_paths` → `MISSING_INPUTS` in preflight) asserting the same log shape; (c) negative case asserting the full success-log object, not just `status`.
- D6: No doc updates. Grep verified no doc claims network halts skip the log (`SKILL.md` Final Step holds either way; `phases/per-site.md:33` covers the untouched per-site path; `phases/network-comparison.md` makes no halt-log claim). Matches design owned surfaces (code, fixtures, tests).

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`runNetworkComparison` ~595-648, `failPerSite` 452-496, `failureConfig` 498-504, `preflight` 327-360)
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` (`writeJson`, `resolveRepoPathField`, `sha256`, `stableJson`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`networkHandoff`, `runPassingNetwork`, `runLocalQaNetwork`, `expectHalt`)
- `docs/reference-index.md`, `learnings/LESSONS.md` (grounding)

## Needed interfaces

- `AuditHalt(code, message)` (plus `CheckResultHalt` subclass): catch `AuditHalt` only, rethrow the same instance.
- `AuditHandoff.inputs` (`payload_paths`, `network_config_path`, `network_id`) / `outputs` (`log_path`, `network_dir`).
- `failPerSite` log object as the shape precedent; `runCli('network-comparison')` dispatch unchanged.

## Checklist

1. `scripts/audit-core.ts`: wrapper split + `failNetworkComparison` per D1-D4 (criteria 1, 2).
2. `test/run-fixtures.ts`: halt-log cases (a)(b) + full success-log assertion (c) per D5 (criterion 3).
3. Run `bun run test:audit-satellite-network`, record command and exit code (criterion 4).
4. Run `bun run hooks:parity && bun run contracts:verify` (criterion 5).
5. Docs: none affected (D6).

## Verification

- `bun run test:audit-satellite-network` exits 0; failing-case logs contain `status failed`, `mode network-comparison`, the halt code, and non-empty `error`; the caught halt code equals the log `halt_code`.
- Success log object after the change equals the pre-change object (full-object assertion in the negative case).
- `bun run hooks:parity && bun run contracts:verify` exits 0.

## Open limitation

Non-`AuditHalt` throws (bugs, OOM, unwritable `log_path`) still leave no log, and a failure-write error masks the original halt; both match `failPerSite` semantics and are out of scope.

## Credentials

None. All proof runs offline on fixtures. No env check needed.
