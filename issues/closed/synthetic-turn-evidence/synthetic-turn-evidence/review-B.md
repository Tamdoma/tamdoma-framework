# Review B: synthetic-turn-evidence

Date: 2026-11-18. Phase: check.review, initial blind review.

Base: `bba2d70e530493012504b32ba094eb2a33ba05f1`.
Reviewed head: `785582d1f00739080da0f98d679a3337e6f48699`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Read the brief, design, plan, implementation report, readiness, installed standing design and check-issue references. Reviewed both commits and the whole base-to-head diff. Did not read or contact the peer review.

`collectObserved` has exactly two callers: fork evidence receives assistant entries after the existing attribution/completeness decisions, and inline evidence receives assistant entries after interval scanning. The literal `<synthetic>` filter removes entries before collecting models, efforts and versions, and the same filtered array supplies the denominator. Real entries with missing fields or disagreements remain counted. The classifier, raw readers, fork completeness and child terminal inspection are unchanged. This implements the locked collector-only decision without widening scope or reclassifying stored evidence.

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, the relevant validation documentation and the module header. No human-documented counting behavior changed. The updated module header accurately describes the new counting rule. No AREA.md or index file is changed, so no changed-area path listing applies.

## Verification evidence

Read the cited output through `akrogon log`. The criterion runs occurred after the final test/helper changes and product commit. No planned test, runner configuration, fixture or helper was skipped, disabled or changed by the implementation beyond the planned additions. No proof-command correction was needed.

| Proof | Evidence and judgment |
| --- | --- |
| C1 | `check c1-red: 1 implementation/check-c1-red-1795028045122-3733135.log` shows both builders incorrectly returning mismatch before the fix. `check c1-verified: 0 implementation/check-c1-verified-1795028165357-3803944.log` shows both passing, with two real requests and matching arrays. |
| C2 | `check c2-mismatch: 0 implementation/check-c2-mismatch-1795028165562-3804054.log` shows all four model/effort disagreement cases passing. Read `check-c2-base-1795028049536-3743108.log`: all mismatch status assertions already pass, while the two effort-reason pins fail because the synthetic model masks that reason at base, as the plan records. `check c2-break: 1 implementation/check-c2-break-1795028088831-3772579.log` shows all four protection cases rejecting the temporary over-filter. |
| C3 | `check c3-red: 1 implementation/check-c3-red-1795028054750-3753593.log` shows both closed synthetic-only cases failing before the fix and the open interval staying unverified. `check c3-nomodel: 0 implementation/check-c3-nomodel-1795028168188-3805408.log` shows all three passing afterward. Completeness remains computed from raw entries before collection. |
| C4 | `check c4-base: 0 implementation/check-c4-base-1795028056715-3757480.log` and `check c4-ended-synthetic: 0 implementation/check-c4-ended-synthetic-1795028168397-3805498.log` show the explicit synthetic terminal case passing before and after. `check c4-break: 1 implementation/check-c4-break-1795028062283-3761329.log` shows that filtering in the raw reader would break this case. Existing child proofs pass before and after in `check-c4-ended-existing-1795028097451-3777262.log` and `check-c4-ended-existing-1795028172564-3806688.log`, five cases each. |
| Whole test file | `check synth-all: 0 implementation/check-synth-all-1795028156115-3800285.log`: 52 pass, zero fail. |
| Configured checks | `check cheap: 0 implementation/check-cheap-1795028205157-3808832.log`, produced by `akrogon verify` on the reviewed head. The log identifies base and head and includes successful hooks typechecking. The report records the green receipt for this head. No check is known-red or blocked. |

All log paths above are relative to this leaf. Existing evidence is current and sufficient, so no checks were rerun. The working tree is clean and `git diff --check` found no whitespace errors.

Readiness has no grants or retained resources. The 15 check logs match the 15 completed launches in this leaf's `issues/timings.jsonl` records. There are no abandoned captures, unexplained paid/live operations or covered-launch counts to reconcile. No covered operation was launched during review.

## Test-Change trailers

`bba2d70e530493012504b32ba094eb2a33ba05f1..HEAD` contains one trailer, in commit `085dc194f4616bd5636dd8d68dfcf0fbc6568463`:

```text
Test-Change: .claude/hooks/tests/effort-evidence.test.ts — synthetic-turn cases added for done-criteria 1-4; no existing expectation changed.
```

The path matches the installed `src/test-files.ts` rule through both the `tests` segment and `.test.ts` basename. The diff only adds the import, fixture helper and criterion cases. No existing assertion or fixture is changed or deleted. The cited criteria justify the additions, whose synthetic shape is grounded in the host observations recorded in the chart's `forks/repair-shape.md` and readiness. Status, count, model, effort, reason keys and terminal shape assertions check literal product contracts, not a model's choice or prose quality.

The reported all-synthetic fork limitation follows the unchanged completeness contract and is explicitly accepted by the plan. No reusable Nit or lesson was found.
