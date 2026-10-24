# Review B: audit-ledger-seed

## Re-check after merge repair, 2026-10-24

Verdict: ready. Previous merge finding resolved. No Fixes, Nits or operator actions remain.

Prior reviewed base and handed-off base: `89cec7291cc8107c3fcca6f66991a64593c8451c`. Prior reviewed head: `13fb789d7e5adf34385ad1541f0763323b13fc95`. Reviewed repair head: `a6cd01fc72a87387c64dbeac068c84533d079cc6`. Worktree clean. B computed range-diff between both recorded ranges: original commits unchanged, only a6cd01fc7 added. Review scope is that two-file fixture repair.

The repair replaces the synthetic 'spine' seed in the spine test and case builder. The test reads the committed case config, preserving independence from the mutable seeded config. hashCanonicalContent(.json) and sha256(stableJsonForHash(config)) use the same stableJson implementation. The case builder now supplies ledgerFor the same config that authorSite uses for schema bindings. No assertions, recorded artifact bytes, production code, runner configuration or planned proof commands changed. The calibration quickref was opened again. No documented behavior changed, and no AREA.md or lesson file is in the repair.

The report carries the rejected command, failing output and base/head, the pinned-Bun reproducer's rejected-head red result, and its repaired-head green rerun with command arguments. Using the narrow failing test file with the same pinned runtime follows implement-issue's merge-repair reproducer rule. Full merge checks remain for merge, with no claim that the narrow run replaces them.

Evidence read back through akrogon log:

- `check check-fix-spine-red: 1 implementation/check-check-fix-spine-red-1792848755253-4188899.log`: both distinct-15 stage-4 cases fail with the rejected run's identical schema binding hashes on the rejected head.
- `check check-fix-spine-rerun: 0 implementation/check-check-fix-spine-rerun-1792849126760-329756.log`: same test file and pinned runtime, 3 pass, 0 fail, 56 assertions, after the repair commit.
- `verify cheap: 0 implementation/check-cheap-1792849090780-259950.log`: configured checks from akrogon verify on the repaired committed head. The successful check.fix-to-check.review transition recorded that same head. No known-red exemption used.
- `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792849020680-252581.log`: five identity-binding cases pass.
- `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792849023992-257583.log`: both invalid-field cases pass. These tests and their inputs were unchanged by the repair.
- `check recheck-B-repair: 0 implementation/check-recheck-B-repair-1792849166813-376624.log`: B's clean status, full repair diff, computed range-diff, commit trailers, quickref and canonical-hash implementation.
- `check recheck-B-seed-source: 0 implementation/check-recheck-B-seed-source-1792849188457-391551.log`: builder's actual authorSite binding source, same-config ledger call, current lifecycle head and selected proof PASS lines.

Test-Change trailers in target..HEAD were listed and judged. The original 8f396ac trailer for run-fixtures.ts remains accepted under design D5 as previously reviewed. The two a6cd01fc7 trailers name satellite-review-spine.test.ts and fixtures/unit-outcome/rendered-review/build-review-cases.ts, both matched by src/test-files.ts. Their source is the real case authorSite binding expression and the rejected renderSites output. Both corrections make the fixture ledger describe the artifacts' actual plan-time seed without weakening any assertion. No further test run is needed for this review because the retained runs follow the latest repair and no evidence gap remains.

## Merge pass: repair required

Attempt: `eb38d569-7f60-41e3-a3ad-c84f140efb40`. Rebase target: `89cec7291cc8107c3fcca6f66991a64593c8451c`. Tested head and recorded top: `13fb789d7e5adf34385ad1541f0763323b13fc95`. No code changed or pushed.

The command's red merge run `31eb2212-a958-448b-a0ce-34e09a8d1ba0` has a causal failure in the leaf's changed binding behavior. `.claude/hooks/tests/satellite-review-spine.test.ts:139` writes a synthetic ledger `config_hash: 'spine'` while consuming schema bindings from the recorded fixture. Both stage-4 distinct-15 cases halt in the real renderSites audit because the newly correct ledger-derived seed disagrees with the fixture's binding. The fixture ledger must record the actual plan-time seed hash for those artifacts. A must establish that source and correct the fixture with the required Test-Change trailer. B cannot correct test expectations during merge.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read with `akrogon log`: `implementation/check-verify-1792848441789-3193958.log` (exit 1). Relevant output:

```text
RenderNetworkHalt: site site-1 audit: .../site-1/02-schema/schema.json: 039e16429669269d77785c62c20083a5f2a9df844907b3750a58b6afccf82f95 != 4ccc4561ee50776d39e4f25e68ca96dbb9c63429ece036ae96ecc4549ec6fbdc
(fail) satellite-review spine: distinct-15 > stage 4: verify passes the distinct case with an empty envelope
(fail) satellite-review spine: distinct-15 > stage 4: verify emits the profile repair, real apply redraws, bound and defect halt
```

Other failures in the same log: hooks capture-failure-mode's second-prepareRun cleanup test timed out after git status failed, two satellite-network-plan cases timed out at 5000ms (including a subsequent dilutor-swap assertion), and meta-content-coverage had a hook timeout. These do not explain away the deterministic binding mismatch.

An unchanged-head rerun, `akrogon verify --attempt eb38d569-7f60-41e3-a3ad-c84f140efb40`, was started as run `4d82641f-4e1c-4fe4-a6e9-e95502320bc6` when only the unrelated browser timeout had been inspected. After reading the complete failure list and identifying the causal fixture mismatch, B interrupted this unnecessary rerun with SIGINT (exit 130). It is not green evidence, and no known-red claim is made.

Inspection evidence, retained and read back: `check merge-B-inspection: 0 implementation/check-merge-B-inspection-1792848494994-3963459.log`, `check merge-B-red-cause: 0 implementation/check-merge-B-red-cause-1792848508861-3969050.log`, and `check merge-B-spine-cause: 0 implementation/check-merge-B-spine-cause-1792848517559-3974058.log`. These cover the live diff, documented audit contract, complete red failure list, failing render call, and synthetic fixture ledger seed.

Verdict: return to A through check.fix. Do not weaken the ledger-seed behavior or restore a live-config fallback.

Date: 2026-10-24. Phase: check.review. Verdict: ready.

Base: `89cec7291cc8107c3fcca6f66991a64593c8451c`.
Reviewed head: `13fb789d7e5adf34385ad1541f0763323b13fc95`.

## Scope and judgment

Reviewed the complete two-file diff against brief.md, design.md, plan.md and implementation/report.md. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No Fixes, Nits or operator actions remain.

The planner records the hash used by siteSeed in the ledger. The audit now reads that value through the existing required ledger handoff, rejects missing/non-string config_hash without fallback, and keeps entity intake, persona id and effective geography live. Both renderer audit handoffs supply ledger_path. All entry paths to the binding check pass auditContract first. No migration, planner change, threshold change or additional writer was introduced.

The audit quickref and SKILL.md were opened. The documented calibration-and-rerun workflow now works with the recorded seed. Neither document promises a live-config seed, so no documentation correction is needed. No AREA.md or lesson file is changed.

## Criterion evidence

- C1: two sites with schema and embedded JSON-LD bindings pass per-site and network comparison after calibration/sample-size/drip-cadence edits. The fixture records its binding before editing the live config and uses the independent ledger seed.
- C2: target city, region override, entity intake and persona id edits each halt IDENTITY_BINDING_MISMATCH naming site-1. The existing effective-geography and tampered-binding checks also remain covered.
- C3: missing and numeric config_hash halt naming the field. The numeric case first binds the site under the live hash, proving the old fallback behavior would accept it.
- C4: the check boundary leaves ledger/config/schema bytes identical. The full unedited deterministic audit and renderer-contract cases pass. As plan D7 states, the existing full audit phase-log append is preserved. This leaf adds only a ledger read.

Read back with akrogon log:

- `check audit-ledger-seed: 1 implementation/check-audit-ledger-seed-1792846517165-2222336.log`: pre-fix C1 and C4 fail at the live-seed mismatch.
- `check audit-ledger-seed-config-hash: 1 implementation/check-audit-ledger-seed-config-hash-1792846548948-2263023.log`: missing field produces the wrong diagnostic, and the live-hash-match numeric case does not halt.
- `check audit-ledger-seed: 0 implementation/check-audit-ledger-seed-1792846647832-2370746.log`: all five selected identity-binding cases pass on the reviewed head.
- `check audit-ledger-seed-config-hash: 0 implementation/check-audit-ledger-seed-config-hash-1792846649946-2373236.log`: both selected field cases pass on the reviewed head.
- `verify cheap: 0 implementation/check-cheap-1792846687832-2374213.log`: retained configured-check evidence from akrogon verify on the reviewed head. Runner/config files are unchanged.
- `check review-B-audit-suite: 0 implementation/check-review-B-audit-suite-1792846837554-2427483.log`: B ran the full planned `bun run test:audit-satellite-network`, after locked frozen dependency setup, because A's report only recorded filtered fixture runs. Full fixtures pass, including byte-identical and all new cases, followed by 72 passing tests and zero failures. This supplies the missing full-suite evidence without changing code.

The test file's latest change is commit 8f396ac, before the recorded green proofs and B's full run. No planned test or runner was disabled. The recorded red results establish fail-before/pass-after for the changed outcomes.

## Test-Change trailers

One trailer exists in base..HEAD, on 8f396ac:

> Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts adds the four audit-ledger-seed cases plus ldBinding and expectHalt's messageIncludes; writeRendererArtifacts and the geography case expectation re-derive the seed from the ledger's config_hash per design D5 because the audit must seed from the recorded plan-time hash — the only changed existing expectation is the geography case's expected-binding expression. No other existing expectation changed.

Accepted against the brief's ledger-seed outcome and design's explicit instruction to replace the false live-hash fixture expectation. The path matches src/test-files.ts through its test directory. Existing regression assertions remain. The fixture and audit share the unchanged binding algorithm, while expected seed selection and effective geography are independently written in the fixture.

## Inspection trace

Kept and read back: `check review-B-context: 0 implementation/check-review-B-context-1792846731628-2416771.log` (clean worktree, head, commits and complete diff), `check review-B-contracts: 0 implementation/check-review-B-contracts-1792846741050-2419195.log` (audit contract, binding implementation and docs), `check review-B-flow: 0 implementation/check-review-B-flow-1792846752864-2423161.log` (handoffs and audit writes), `check review-B-source: 0 implementation/check-review-B-source-1792846772677-2435801.log` (planner and existing assertions), `check review-B-fixture-order: 0 implementation/check-review-B-fixture-order-1792846791246-2437942.log` (JSON-LD injection order), and `check review-B-test-revision: 0 implementation/check-review-B-test-revision-1792846818271-2466166.log` (latest test revision and unchanged scope).
