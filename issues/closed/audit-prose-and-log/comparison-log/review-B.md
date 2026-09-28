# Review B: comparison-log

Base: `172cdc14c`
Reviewed head: `528b07593`
Mode: blind initial review (debate: no; no peer review read).

## Diff judged

2 files, +59/-4: `scripts/audit-core.ts` (+18), `test/run-fixtures.ts` (+45/-4).

## Decisions vs diff

- D1: wrapper + `runNetworkComparisonStrict` mirrors `runPerSite`/`runPerSiteStrict`; catches `AuditHalt` only, rethrows the same instance via `throw halt`. Strict body byte-untouched. Match.
- D2: failed log has exactly `{status, mode, audit_run_id, halt_code, error}` with `mode network-comparison`, same keys as `failPerSite`. Match.
- D3: failure id formula matches the plan verbatim; reuses `failureConfig`; never reads payloads. Match.
- D4: failure path writes only `outputs.log_path`. Match.
- D5: real-comparison cases for `QA_BODY_LINK_PLAN_VIOLATION` and `MISSING_INPUTS` (empty `payload_paths`), plus full-object success-log assertion. No mocks of the unit under test. Match.
- D6: no doc edits.

## Criteria vs evidence

1. Every halt in `runNetworkComparison` logs failed + rethrows: wrapper covers preflight, payload, QA, and post-audit halts; both new cases assert the log and the rethrown code. Pass.
2. Passing log unchanged: strict body untouched; `canonicalPathFieldCase` asserts the full success log byte-for-byte. Pass.
3. Fixture cases + negative case: present and passing. Pass.
4. Suite: report records `bun run test:audit-satellite-network` exit 0, 118 PASS / 0 FAIL; cited log `/tmp/comparison-log-suite.log` exists with 118 PASS lines including both new cases. Pass.
5. Checks: parity 17/0, contracts ok (backlink-portfolio warnings pre-existing and unrelated). Pass.

Design exclusions hold: `postAudit` and prose-variance untouched.

## Docs

Opened `SKILL.md` and `phases/network-comparison.md` (unchanged): neither claims network halts skip the log, and the Final Step `Log: [path]` holds either way. The only "No file is written on any HALT" line in the skill belongs to `phases/rendered-review-verify.md`, an untouched phase. No documented behavior changed.

No `AREA.md` in the diff. No lesson found.

## Findings

None.

## Verdict

ready
