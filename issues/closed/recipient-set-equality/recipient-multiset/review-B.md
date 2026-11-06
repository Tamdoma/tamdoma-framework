# Review B: recipient-multiset

Date: 2026-11-05. Phase: initial `check.review`. Verdict: **ready**.

Base: `d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851`.
Reviewed head: `7584b000eb182ec0b3671036a72924a3cd6d70b7`.

No Fixes, Nits, unresolved questions or operator actions. Reviewed independently without reading A's review. No code edits or commits.

## Scope and behavior

Read the brief, design, full plan and implementation report, then reviewed all six changed files against decisions D1-D7 and criteria C1-C7. The implementation adds the one recipient-specific comparison in `settings.ts`, sorts copies, requires exact strings and equal multiplicities, and routes all six comparisons through it. The positional helper is deleted. Existing parsing, schemas, receipt writes and reconciliation flow remain the source of state handling. No extra abstraction or dependency is introduced.

Traced the real CLI path through `runIntegrationCli`, `runUpdate` and `runProvision`, including PATCH read-back, both reconciliation branches, delta calculation and provision drift. The observed provider reordering in source issue `Tamdoma/tamdoma-framework#556` reaches the shared comparator without changing the stored request order.

Opened `docs/reference-index.md`, `integrations/docs/README.md`, `integrations/docs/integration-contract.md` and `integrations/formspark/README.md`. No documented behavior changed. No `AREA.md`, lesson, runner, config, lockfile, schema or excluded build-wiring-proof file changed.

Diff and commit evidence: `check review-b-diff: 0 implementation/check-review-b-diff-1793876005955-538810.log` (read back with `akrogon log`).

## Criterion evidence

Read the kept proof logs with `akrogon log`; the commands use the planned `bun test --isolate ./integrations/tests/<file>` runner without filters or skipped cases. Reused these completed runs because the reviewed files have not changed since the final runs.

| Criterion | Verified observation |
| --- | --- |
| C1 | Reversed PATCH read-back succeeds, performs one PATCH, saves requested recipient order and removes the intent. |
| C2 | Pending intent reconciles with either request order, saves that request's order, removes the intent and sends zero PATCHes. |
| C3 | Receipt saved in another order still retires the intent without a PATCH or receipt rewrite. |
| C4 | Reorder-only request sends no PATCH, leaves no intent and preserves receipt bytes. |
| C5 | Both update drift branches and provision input/read-back comparisons accept reordering. |
| C6 | Added, removed, changed and duplicate-count changes remain unequal. Conflicting intents and wrong or non-string-array read-backs remain refused. |
| C7 | Comparator inputs, saved receipt bytes and refused intent bytes preserve their order. Successful updates and reconciliation record requested order. |

Passing proof records, all read back:

- V1: `check implement-update-tests-2: 0 implementation/check-implement-update-tests-2-1793875935334-493184.log` — 62 pass, 0 fail.
- V2: `check implement-provision-tests: 0 implementation/check-implement-provision-tests-1793875935497-493287.log` — 40 pass, 0 fail.
- V3: `check implement-domain-tests: 0 implementation/check-implement-domain-tests-1793875935630-493363.log` — 53 pass, 0 fail.

Fail-before evidence was also read back: `check plan-red-update-tests: 1 implementation/check-plan-red-update-tests-1793875802167-460510.log` records the seven reorder failures; `check plan-red-provision-tests: 1 implementation/check-plan-red-provision-tests-1793875806278-462769.log` records the provision reorder failure; `check plan-red-domain-tests: 1 implementation/check-plan-red-domain-tests-1793875806451-463231.log` records the missing new export. These are planned pre-fix failures, not outstanding checks.

Configured verification receipt `2eeb3c4a-6b32-41a8-9711-1c6f519924c7` is completed and green for the reviewed head and tree `680c63d6970d33258d38177e4ca37f28ad827507`, with setup exit 0 and cheap exit 0. Read back `check cheap: 0 implementation/check-cheap-1793875962752-494420.log`. Receipt and timing audit: `check review-b-receipt-audit: 0 implementation/check-review-b-receipt-audit-1793876084729-640470.log`, also read back. No required check is red, blocked or incomplete. No additional test run was needed.

## Test-Change trailers

The installed `src/test-files.ts` path rule matches all three changed test files. The product commit changes no tests. Every test-changing commit carries the required path-specific trailers:

- T1, `174ac39fcf0f8934e31b91d68bc6b493f7b64e33`: `Test-Change: integrations/tests/formspark-update.test.ts brief done-criteria 1-7: reorder reconcile/read-back/intent cases added`
- T2, same commit: `Test-Change: integrations/tests/formspark-provision.test.ts brief done-criteria 5-6: recipient order and non-list remote cases added`
- T3, same commit: `Test-Change: integrations/tests/formspark-domain.test.ts brief done-criteria 5-7: diffApplied order expectation inverted, sameRecipients cases added`
- T4, `7584b000eb182ec0b3671036a72924a3cd6d70b7`: `Test-Change: integrations/tests/formspark-update.test.ts observed run: intent prior defaulted to RECIPIENTS while the receipt held TWO, so appliedMatches reported unexpected-remote-state; the fixture's prior now matches its seeded receipt`

T1-T3 cite the brief outcomes they exercise. The only inverted old expectation is justified directly by C5 and design 1a/2a. T4 fixes a fixture inconsistency without weakening an assertion: `makeIntent` otherwise records a one-recipient prior while this case seeds a two-recipient receipt. The recorded initial implementation run demonstrates the failure (`check implement-update-tests: 1 implementation/check-implement-update-tests-1793875925665-492689.log`, read back). The final update run includes the corrected case and passes after that edit. The report accurately records the correction. It changes test setup, not a proof command, so no command-equivalence exception is needed. No existing regression test was removed.

Correction inspection: `check review-b-plan-rule: 0 implementation/check-review-b-plan-rule-1793876043191-594751.log`, read back.

## Operations and review limits

No grants or live/paid proofs apply. The kept check inventory and leaf timing records show local tests, setup, configured verification and review inspections only. No external operation was launched. The live client rerun remains outside this leaf as the design requires.

Review discovery `review-b-docs` exited 1 because its final file search found no matching paths. This was not a test or configured check failure. One exploratory read also named nonexistent `integrations/docs/architecture.md`; the actual linked integration contract was subsequently opened. The first stdin-fed metadata command produced no audit output and was replaced by the explicit `python -c` receipt audit cited above. None of those discovery commands is used as passing product evidence.

No reusable Nit remains to record as a lesson. Ready for merge.
