# Review B: contact-vendor-line

Date: 2026-10-29
Phase: check.review
Base: `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`
Reviewed head: `abe9efba5252d7f700640944e77591cc85664ce1`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions.

The two-file diff implements the brief and corrected design. The contact subroutine states both prohibited topics in its template and checklist. Its existing `contact_form_fact` paragraph is unchanged. The brief producer and form wiring are untouched.

The live consumer contract in `write-satellite-batch/SKILL.md` maps contact units to this subroutine. `context-build.ts` selects the unit subroutine alongside the repair subroutine. `verify-network.ts` supplies the contact unit type to repair entries, and `batch-lane.ts` preserves entry fields. The new repair test uses the planned paragraphs-repair shape and renders through the real injector. Both tests isolate the contact section, so another subroutine cannot supply the asserted clauses.

Read the changed instruction page, the batch writer contract, the content skill catalog, and the reference index/skills area entry. No other documented behavior changed. No AREA.md, index, or lesson file is in the diff.

## Verification evidence

Read back the following kept logs with `akrogon log`:

- `check contact-vendor-render: 1 implementation/check-contact-vendor-render-1793273487525-3798454.log`: both create and repair renders fail on the missing vendor clause before the product edit. The received contact sections contain neither new clause.
- `check contact-vendor-render: 0 implementation/check-contact-vendor-render-1793273574447-3845819.log`: 3 pass, 0 fail, 28 assertions. Covers both rendered modes and the unchanged existing fact sentence.
- `check contact-fact-value: 0 implementation/check-contact-fact-value-1793273577449-3847063.log`: the exact planned filtered command passes the existing brief-value test, 1 pass, 0 fail.
- `check contact-fact-sentence-break: 1 implementation/check-contact-fact-sentence-break-1793273499575-3805595.log`: the deliberate sentence truncation fails its new assertion.
- `check contact-fact-value-break: 1 implementation/check-contact-fact-value-break-1793273507858-3808879.log`: the deliberate brief-value change fails the existing pinned-value assertion.
- Reported `akrogon verify` receipt: `verify leaf abe9efba5252d7f700640944e77591cc85664ce1: green`. Read its kept `implementation/check-cheap-1793273603478-3848500.log`; configured checks completed successfully. Existing lint warnings are non-failing.

The report uses both proof commands named in the plan, including the planned brief-test filter. No runner configuration, test selection, helper, or fixture changed in this diff. The test commit is `7ed589efe392bf27be15249450e99dcc713c5303`, followed by the product-only commit `abe9efba5252d7f700640944e77591cc85664ce1`; the green proof logs postdate both. No proof-command correction is needed. Existing completed evidence is sufficient, so no test rerun was needed.

Independent inspection: `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1793273675864-3921953.log` records the context-selection implementation, unchanged producer value, commit timestamps, clean worktree, and successful `git diff --check`.

Model adherence remains unproven, as the locked design explicitly permits. No paid model or external operation was performed. `readiness.yaml` has no grants or retained resources.

## Test-Change trailers

`7ed589efe392bf27be15249450e99dcc713c5303`:

> Test-Change: .claude/skills/write-satellite-content/test/contact-no-reply.test.ts — adds create-mode and repair-mode vendor/privacy clause assertions plus the locked contact_form_fact sentence check; no existing expectation changed.

Accepted against brief criteria 1 and 2 and plan U1. The path matches `src/test-files.ts` through its `test` segment and `.test.ts` basename. The diff only adds assertions, a section slicer, and the repair case. No existing assertion, fixture, or recorded output was changed or deleted. The other commit changes no test path and needs no trailer.

## Disposition

Ready for merge. No reusable Nit remains to record.
