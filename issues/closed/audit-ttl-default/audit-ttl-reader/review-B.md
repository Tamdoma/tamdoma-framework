# Review B: audit-ttl-reader

Date: 2026-12-02
Phase: check.review, initial blind review
Base: `650ef456267dd88c9f4ff160bf20ce7f11358bc0`
Reviewed head: `c87d6f386fb81877da6bb54c757ae6ac1918ef42`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed all six changed files against the brief, design, plan and implementation report. The worktree was clean and `git diff --check <base>...HEAD` passed. No code was changed or committed during review.

## Behavior and contracts

The exported reader resolves only an absent TTL through the existing nested schema-default reader, validates a positive integer, and throws a plain Error naming the field. Its `configured === undefined` test preserves the existing audit refusal of explicit null, as required by the existing test and the brief's refusal rule. This is correct despite the plan's nullish-coalescing pseudocode.

The approval path schema-validates config before calling the reader, uses the resolved days in the stale message, and refuses NaN date arithmetic with the specified comparison. Both normal and recorded-intent approvals reach this shared approval function. The audit deletes its private helper and translates only the shared reader call's refusal to the existing AuditHalt contract. The optional field and necessary strategy index-signature adjustment match raw config behavior. Repository search found no remaining `attestationTtlDays`; other raw TTL reads belong to test fixtures and their verifier, not additional production callers.

Opened `docs/reference-index.md`, the hooks and skills AREA entry points, `admin-satellite-approve/SKILL.md`, the satellite runbook's approval/attestation sections and `validation/check-dilutor-liveness.md`. No documented contract changed: these pages already require freshness enforcement and schema-default resolution for omitted attestation TTLs. No AREA.md changed. No schema, config, frozen hash, unrelated raw-default reader or lesson file changed.

## Verification evidence

Read the following kept output with `akrogon log`; paths below are relative to this leaf. All three final proof commands match the plan. The test commit precedes product implementation, and `13bb1efb91..HEAD` changes only the three product files, so the recorded final runs cover the latest tests, helpers and product code. No planned test or runner was skipped, filtered or disabled in the final proofs.

1. E1, C1/C3: `check c1-gate-proof: 0 implementation/check-c1-gate-proof-1796209150454-3199274.log`. `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts`: 42 pass, 0 fail. The new tests use the shipped-example fixture with TTL explicitly removed, refuse the 31-day audit naming `ttl_days=30`, retain the pending gate and ledger state, approve at 29 days, and refuse an unparseable completion timestamp. Base-red logs `check-c1-gate-stale-1796207793470-2421360.log` and `check-c3-gate-unparseable-1796207797814-2422433.log` show each approval incorrectly succeeding before the fix.
2. E2, C2: `check c2-reader-proof: 0 implementation/check-c2-reader-proof-1796209155985-3201223.log`. `bun test ./.claude/workspaces/seo/satellite-network/test/audit-ttl-reader.test.ts`: 5 pass, 0 fail. Covers omitted field/strategy, configured override, plain-error refusal and schema-first refusal of 0, -1, 1.5 and a string. Read the missing-export base red and `check-c2-schema-violation-1796208003535-2445648.log`: the deliberate permissive reader/validation bypass makes override, refusal and schema cases red.
3. E3, C2/C5: `check c2-c5-audit-proof: 0 implementation/check-c2-c5-audit-proof-1796209157081-3201362.log`. `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`: 30 pass, 0 fail, including explicit null, the extended refusal inputs, configured TTL boundary and omitted-TTL default. Read `check-c2-audit-halt-violation-1796207853184-2430924.log`: removing validation produces DILUTOR_LIVENESS_UNVERIFIED instead of MISSING_INPUTS, turning the assertion red. Pre-existing TTL-setting expectations remain unchanged.
4. E4, C4/configured checks: the implementation records `akrogon verify` green on the reviewed committed head, including setup and cheap. Read `implementation/check-cheap-1796209216790-3203444.log`; both exact planned commands `hooks:typecheck` and `skills:typecheck` complete successfully. The optional field is present in the diff and the removed helper has no repo matches. No known-red cover was needed. Wider hook suites are left to merge verification as the plan states, not claimed as having run in cheap.

These current-head proofs provide sufficient evidence. No rerun was needed. No paid sessions, live operations or grants were used by this review or the leaf proofs.

## Test-Change trailers

Inspected `<base>..HEAD` and the installed `src/test-files.ts` path rule. Commit `13bb1efb9188778ba62c6961c3b9cb716102445a` carries:

- `Test-Change: .claude/hooks/tests/resolve-gate.test.ts brief done-criteria 1 and 3: new red tests for omitted-TTL stale refusal and unparseable timestamp refusal`
- `Test-Change: .claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts brief done-criterion 2: extend refusal inputs with -1 and a string TTL`

Both citations match the brief and their diffs. The gate change adds cases without changing existing expectations. The audit change adds refusal inputs without removing or relaxing prior cases. The new reader test file needs no prior-expectation source. Product commit `c87d6f386f` changes no test-classified path. No trailer defect found.
