# review-A — satellite-plan-test-audit

Base: e6e6ec18ec0797941731736245c6675730b4d8dc. Reviewed head: f7e0f3835a (3 executor commits: 13d5da9956, 376e54f30c, f7e0f3835a).

## Verdict: ready

## Diff shape

25 files changed, 18 insertions, 1059 deletions. Every touched path is test-classified; zero non-test paths in the diff. Insertions inspected individually: import-line reshapes (multi-name imports collapsing to their surviving names after orphaned-import removal) and one array-continuation reshape in about-title-catalog.test.ts where deleting the terminal row forced the prior row onto the closing line. No new test/it/describe additions anywhere in the diff — verified by scan. No AREA.md, no docs, no package.json, no fixtures data, no verify-on-demand.txt in the diff.

## Consistency checks run by this seat

1. Verdict-table arithmetic: final codes across all tables KEEP 729 / DUP 24 / CAUGHT 18 / TEXT 13 / NOFAIL 16 / GONE 2 = 73 delete-codes; executor reports X1 24 + X2 12 + X3 37 = 73 executed. Exact agreement — every final-table delete verdict was executed exactly once, nothing more, nothing less.
2. Reversal handling: 5 rows reversed to KEEP by objections carry catcher fields as reversal markers; all 5 probe-verified still present in the live test files (they must not have been deleted — they were not). The one reversal in the delete direction (edge-cases.test.ts 'leaves no deploy_pending.json' KEEP→DUP) probe-verified absent from the live file — executed correctly.
3. Protected invariant: network-plan.test.ts diff is zero lines — byte-unchanged across all three commits.
4. Trailer audit: git log %(trailers:key=Test-Change) over the range yields exactly the 25 touched paths; comm -3 against the diff path list is empty both directions. F1's verification independently reproduced.
5. Deletion-shape spot check: link-allocator.test.ts per-type loops survive restricted to the partner_business keeper iterations (the deletion form the tables demanded); live runs confirm 19 pass on link-allocator and 1 pass 0 fail on fixtures-verify.test.ts (the file red since 9646c4ba88 is green on this head because its broken-harness cases are gone).
6. Proof suite: implementation/report.md carries run-check citations for every audit baseline, every plant, every executor post-edit run, and F1's final checks; akrogon verify receipt green on the reviewed head (verify setup 0, verify cheap 0). No planned test was skipped, filtered or disabled; nothing mocks the unit under test. No model-choice steps in this leaf's diff (the leaf is a test-deletion audit; verdicts are the plan's mechanical product).
7. Docs: no documented behavior changed by the diff (deletions remove redundant or broken test cases only; no product surface moved). F1 greps for stale pointers (AREA.md, README, runbooks) found nothing staled.

## Findings

### Nits (non-blocking)

- N1: file-header comment lines in some edited files (business-name.test.ts criterion-6 paragraph, about-title-catalog.test.ts formula list) still describe cases the leaf deleted. Deferred: the deletion brief's keep-everything-else-byte-identical rule deliberately scoped comments out, and the consequence is reader confusion inside test files only. Would promote to a Fix if a header comment directs a future author to restore or depend on a deleted case.
- N2: pathWithFirst in run-satellite-update-replay.ts is orphaned product code after the GONE verdict executed. Deferred: product source is outside this leaf's ownership (audit leaf owns tests; the runner-owning leaf owns the helper cleanup), recorded in the X3 return and report.
- N3: verdict rows for the two replay: runner lines exist as binding prose in t1-u5 rather than table rows; F1 treated the prose as the verdict. Deferred: the format deviation is recorded and the substance (both runners KEEP with evidence) is unambiguous; the A6(c) reading is a judgment call, not a correctness defect.

### Operator actions

None.

## Verification evidence citations

- akrogon verify receipt on f7e0f3835a: green.
- Live spot runs by this seat: link-allocator 19 pass; fixtures-verify 1 pass 0 fail.
- Verdict tables: implementation/verdicts/t1-u1..t2-u5.md; executor and plant logs under implementation/check-*.log.
