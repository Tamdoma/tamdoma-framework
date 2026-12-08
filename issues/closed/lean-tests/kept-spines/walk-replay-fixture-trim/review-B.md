# Review B: walk-replay-fixture-trim

Date: 2026-12-05
Phase: check.review
Mode: inline, B reviews alone
Base: `731cdf04a876a6430e3aa5c07cfd8aaea2fb4932`
Reviewed head: `7d2f7978bbde96ca4aa64236db05be5491d21ed7`
Verdict: **fix**

## Fixes

### F1 — Restore the four protected manifests and correct the exclusions proof

The deletion commit `91a68471d19c20da73c4a9d501afcdfb32adb92c` removes these files under `.claude/hooks/tests/fixtures/unit-outcome/`:

- `ordinary-batch/manifest.yaml`
- `rendered-review/photo-carry/case/sites/site-1/04-content/weave-manifest.json`
- `rendered-review/photo-carry/case/sites/site-2/04-content/weave-manifest.json`
- `rendered-review/photo-carry/case/sites/site-2/06-images/image-manifest.json`

Source and consequence today: these are existing committed fixture manifests, present at the reviewed base and absent at the head. The ordinary-batch file contains the batch units, the weave manifests contain the generated page records, and the image manifest contains the image inventory. The trim has discarded four artifacts the brief explicitly requires retaining. This is a direct violation of brief criterion 1, “every manifest, transcript and manifest-named path stays,” and design Exclusions, independently of whether a current reader needs these particular manifests.

The recorded `exclusions-audit2` says `manifest files touched: 0` and `EXCLUSIONS AUDIT: CLEAN`, while the real deletion list contains all four above. Thus that audit does not establish the manifest-retention part of criterion 1. The report repeats its false zero. Green reader tests prove criterion 2 but do not override the separate retention requirement.

Evidence: `check review-B-contract-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-review-B-contract-audit-1796502043475-1285175.log`, read back with `akrogon log`. This is an inspection command with a successful exit, not a passing criterion-1 proof. It compares the actual base/head deletion list and reads each deleted manifest from the base. The kept output reports:

```text
Deleted manifests: 4
Other protected-path deletions (mirrors, captures, transcripts, seed manifests): 0
```

Repair: restore these manifests byte-for-byte, correct the candidate/exclusions audit so it covers the protected manifest class rather than only the seed/capture manifests, and refresh the report and affected criterion proofs on the repaired tree. Keep the existing recorded-run proof form. No new permanent test is required.

## Verification and criterion judgment

The review inspection ran through `akrogon run-check --name review-B-contract-audit -- python3 -c <inspection>`. Its kept log above records the base/head, all four missing manifests, scope, trailer coverage, byte totals, and the before/after reader comparisons. It uses only Python's standard library, Git and `akrogon log`; no dependency-using proof or covered operation was launched.

I read the six before and six final reader logs through `akrogon log` and compared their pass/fail case rows, preserving duplicate rows, plus their assertion counts. All six agree before and after:

| Reader | Passing cases each side | expect() calls each side |
|---|---:|---:|
| unit-outcome-spine | 39 | 113 |
| check-unit-outcome-proof | 42 | 310 |
| satellite-review-spine | 3 | 30 |
| photo-carry | 31 | 176 |
| rendered-review-case-labels | 1 | 15 |
| removal-pins | 31 | 84 |

The full log filenames for both sides are in the review inspection log. There are 147 passing case occurrences on each side. The report's 146 normalized rows do not indicate dropout: comparing the original rows with multiplicity shows equality. No reader, helper, fixture or configuration change occurred after these final runs other than committing that tree and adding an empty trailer commit. Criterion 2 is satisfied on the reviewed tree. No test source, test runner or configuration changed.

Criterion 3 is satisfied on this head: Git's base blob sizes sum to 67,784,346 bytes; current tracked file sizes sum to 67,251,991 bytes; savings are 532,355 bytes. These independently match the kept size-before and size-after logs, read through `akrogon log`. Restoring F1 will require updating those after totals.

The implementation reports `akrogon verify` green on this exact committed head, with `setup: 0` and `cheap: 0`. I read its setup log and inspected the cheap log through `akrogon log`; the latter completes its configured lanes. No evidence is stale due to a subsequent code change, and no configured check needs another run for this review. No merge_checks command was run.

There are exactly 400 deleted files, all inside the owned fixture folder, with no additions or other modifications. No recording mirror entry, capture-directory file, transcript or seed manifest was deleted. Criterion 1 remains **failed** because of F1.

## Plan, contracts and docs

- D1's deletion-run proof is appropriate for the no-reader condition. Its protected-manifest precondition was violated in implementation, as F1 records. Green readers cannot permit deleting a manifest.
- D2's whole-file before/after case comparison proves the required retained-reader outcome. The existing recorded runs are accepted.
- D3's `stat --printf=%s` to `stat --format='%s'` correction preserves the input files and intended byte-sum operation. Newline-separated file lengths repair the measurement. Independent Git blob/current file sums confirm the result. No test cases were weakened or filtered.
- D4's README deletions fit the authorized fixture scope. The capture stamps remain in the protected recordings.

Grounding read: the brief, design, plan, implementation report, installed standing-design, `docs/reference-index.md`, the affected reader/seed contracts and `.claude/guides/testing.md`. The design's historical release path no longer exists; the installed standing-design supplies the same applicable proof/retention rules. No documented behavior changed. No AREA.md file changed or was deleted.

No lessons file changed. No model-choice gate, paid launch, external mutation, new machinery, new test file or new test case is introduced. `grants: []`. No Operator actions. No Nits.

## Test-Change trailer judgment

`src/test-files.ts` in the akrogon source treats fixture paths as changed/deleted test paths. The two commits in `731cdf04a876a6430e3aa5c07cfd8aaea2fb4932..7d2f7978bbde96ca4aa64236db05be5491d21ed7` contain 400 Test-Change trailers, all on the empty follow-up commit `7d2f7978bb`. There is exactly one trailer per deleted file and no unmatched path. No ledger exception or added-test-file reason is used.

All 400 cite the same deletion-run evidence: the six readers pass with identical per-case output. That evidence supports the unread-file batch deletions, except the four manifests in F1, whose explicit retention contract overrides the absence of a reader failure. The other 396 have the cited brief outcome and current before/after evidence. The verbatim trailer list follows.

<details>
<summary>All 400 Test-Change trailers</summary>

```text
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/ordinary-batch/README.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/ordinary-batch/manifest.yaml deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/tucson-s1-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/tucson-s1-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/bodies/tucson-s1-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/tucson-s1-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/tucson-s1-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/evidence/tucson-s1-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-1/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/flagstaff-s10-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/flagstaff-s10-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/flagstaff-s10-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/flagstaff-s10-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/flagstaff-s10-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/flagstaff-s10-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/prescott-s11-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/prescott-s11-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/prescott-s11-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/prescott-s11-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/prescott-s11-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/prescott-s11-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-11/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/yuma-s12-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/yuma-s12-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/bodies/yuma-s12-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/yuma-s12-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/yuma-s12-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/evidence/yuma-s12-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-12/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/casa-grande-s13-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/casa-grande-s13-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/casa-grande-s13-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/casa-grande-s13-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/casa-grande-s13-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/casa-grande-s13-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-13/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/maricopa-s14-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/maricopa-s14-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/maricopa-s14-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/maricopa-s14-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/maricopa-s14-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/maricopa-s14-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-14/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/sierra-vista-s15-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/sierra-vista-s15-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/sierra-vista-s15-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/sierra-vista-s15-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/sierra-vista-s15-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/sierra-vista-s15-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-15/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/mesa-s2-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/mesa-s2-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/mesa-s2-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/mesa-s2-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/mesa-s2-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/mesa-s2-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-2/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/chandler-s3-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/chandler-s3-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/chandler-s3-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/chandler-s3-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/chandler-s3-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/chandler-s3-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-3/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/gilbert-s4-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/gilbert-s4-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/gilbert-s4-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/gilbert-s4-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/gilbert-s4-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/gilbert-s4-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-4/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/tempe-s5-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/tempe-s5-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/tempe-s5-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/tempe-s5-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/tempe-s5-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/tempe-s5-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-5/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/peoria-s6-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/peoria-s6-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/peoria-s6-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/peoria-s6-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/peoria-s6-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/peoria-s6-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-6/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/surprise-s7-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/surprise-s7-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/surprise-s7-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/surprise-s7-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/surprise-s7-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/surprise-s7-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-7/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/goodyear-s8-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/goodyear-s8-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/goodyear-s8-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/goodyear-s8-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/goodyear-s8-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/goodyear-s8-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-8/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/avondale-s9-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/avondale-s9-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/avondale-s9-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/avondale-s9-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/avondale-s9-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/avondale-s9-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-9/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/README.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case/sites/u7-judge/08-review/prior-review.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/README.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/01-persona/persona.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/02-schema/schema.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/tucson-s1-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/tucson-s1-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/bodies/tucson-s1-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/chrome.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/tucson-s1-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/tucson-s1-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/evidence/tucson-s1-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/pages/contact.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/pages/downtown.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/pages/thank-you.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/pages/tucson-s1-about.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/pages/tucson-s1-areas.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/04-content/weave-manifest.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-1/05-design-system/tokens.yaml deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/01-persona/persona.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/02-schema/schema.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/03-ia/chrome-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/03-ia/sitemap.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/contact.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/downtown.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/drain-clear.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/index.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/mesa-s2-about.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/mesa-s2-areas.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/mesa-s2-jobs.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/bodies/thank-you.body.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/chrome.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/dilutors.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/contact.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/downtown.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/drain-clear.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/index.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/mesa-s2-about.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/mesa-s2-areas.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/mesa-s2-jobs.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/evidence/thank-you.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/link-plan.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/contact.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/downtown.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/drain-clear.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/index.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/mesa-s2-about.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/mesa-s2-areas.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/mesa-s2-jobs.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/pages/thank-you.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/04-content/weave-manifest.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/05-design-system/tokens.yaml deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/06-images/.bootstrap-stamp.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/06-images/background.svg deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/06-images/image-manifest.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/06-images/logo.svg deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/06-images/og-card-template.svg deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/build-record.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/404.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/background.a20a4fb75681b875.svg deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/fonts/licenses.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/fonts/licenses/merriweather.txt deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/fonts/licenses/source-sans-3.txt deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/fonts/merriweather-latin-400-normal.woff2 deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/fonts/merriweather-latin-700-normal.woff2 deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/fonts/source-sans-3-latin-400-normal.woff2 deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/fonts/source-sans-3-latin-700-normal.woff2 deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/og-card.689ddd20b414bb44.svg deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/assets/site.71e9e6b841367e56.css deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/contact/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/contact/thank-you/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/favicon.png deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/mesa-s2-about/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/mesa-s2-areas/downtown/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/mesa-s2-areas/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/mesa-s2-jobs/drain-clear/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/mesa-s2-jobs/index.html deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/robots.txt deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/dist/sitemap.xml deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case/sites/site-2/07-build/variant-assignment.json deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/recording/README.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/README.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/satellite-update/README.md deletion run: all six readers pass with identical per-case junit output, evidence implementation/check-after-final-* logs
```

</details>

## 2026-12-05 check.repair — routing

F1 stays with B. It restores existing fixture bytes and corrects a recorded proof command. No product code, test source, locked decision, model choice or live action changes. The brief's criterion 1 and design Exclusions are the source. The existing runner can record all required evidence; no new permanent test or proof machinery is needed. The four restored paths are not added test files under namedTestFile because they are fixtures.

Before repair: `7d2f7978bbde96ca4aa64236db05be5491d21ed7`. The original reader records remain the before-side evidence; the six final reader runs will be refreshed because fixture inputs change. The old audit claimed zero deleted manifests on that head, but F1 identified four. The corrected audit must reject that same head, pass after restoration, and reject a deliberate manifest removal.

## 2026-12-05 check.repair — F1 repaired

Verdict after repair: **ready**. Repaired head: `812509a281adf3a2a3739a1277259547ed6d7387`. Commit `812509a281` restores exactly F1's four manifests from base `731cdf04a8`; no other branch files change in repair. All restored blobs match the base. Its four Test-Change trailers cite brief criterion 1 and design Exclusions. No source test or product code changed, so the recorded proof-command correction and fixture restoration stay with B.

The old proof claimed zero deleted manifests while F1's four were missing. The corrected proof enumerates 128 base manifests, including manifests outside recording/capture inventories. The same command rejects the broken reviewed head (exit 1, four missing), accepts the restored tree (exit 0), and rejects deliberately moving ordinary-batch/manifest.yaml away (exit 1, one missing). The EXIT trap restored the file. Kept evidence, all read with `akrogon log`:

- `check repair-B-F1-before: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-repair-B-F1-before-1796502210845-1661448.log`
- `check repair-B-F1-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-repair-B-F1-after-1796502223602-1671090.log`
- `check repair-B-F1-deliberate-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-repair-B-F1-deliberate-break-1796502230487-1673667.log`

The corrected final audit passed on the clean committed repair head: `check repair-B-final-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-repair-B-final-audit-1796502370927-1734967.log`. It records every survivor's protection class and unchanged base blob, verifies the full manifest class plus every seed/capture-named path and transcript, and reports zero candidates and zero protected deletions.

All six planned readers were rerun after fixture restoration with the original whole-file Bun/JUnit commands. Their 147 case occurrences and assertion counts equal the original before-side records, with multiplicity preserved. Current JUnit files remain in `implementation/repair-B-*.xml`. Current commands, logs and counts are in implementation/report.md. The final size is 67,263,080 bytes, saving 521,266 bytes over 396 deleted files. The report's false exclusion claim and rejected-head totals have been corrected.

`akrogon verify` on `812509a281adf3a2a3739a1277259547ed6d7387` is green, setup exit 0 (`check-setup-1796502298000-1691187.log`) and cheap exit 0 (`check-cheap-1796502337136-1691187.log`). Logs were read back. No merge_checks ran.

No Fix remains, nothing is Handed to A, and no Operator action or Nit remains. No paid/live operation occurred and no lasting test was added. Temporary proof source follows for reproducibility; the scratch files are removed before the merge handoff.

<details>
<summary>Recorded manifest-retention command source</summary>

Run with `akrogon run-check --name <label> -- python3 <fresh-TMPDIR>/manifest-retention.py`.

```python
from pathlib import Path
import subprocess

base: str = "731cdf04a876a6430e3aa5c07cfd8aaea2fb4932"
root: str = ".claude/hooks/tests/fixtures/unit-outcome/"
paths: list[str] = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", base, "--", root], text=True).splitlines()
manifests: list[str] = [p for p in paths if "manifest" in Path(p).name or Path(p).name == "seeded-files.json"]
missing: list[str] = [p for p in manifests if not Path(p).is_file()]
print(f"base manifests: {len(manifests)}; missing: {len(missing)}")
for path in missing:
    print(path)
assert not missing, "criterion 1: every manifest stays"
print("criterion 1 manifest retention: PASS")
```

</details>

<details>
<summary>Recorded final audit command source</summary>

Run with `akrogon run-check --name <label> -- python3 <fresh-TMPDIR>/final-audit.py`.

```python
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

base = "731cdf04a876a6430e3aa5c07cfd8aaea2fb4932"
root = ".claude/hooks/tests/fixtures/unit-outcome/"
leaf = Path("/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim")
head = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
assert not subprocess.check_output(["git", "status", "--porcelain"], text=True)
base_rows = subprocess.check_output(["git", "ls-tree", "-rl", base, "--", root], text=True).splitlines()
base_blobs = {row.split("\t")[1]: row.split("\t")[0].split()[2] for row in base_rows}
base_sizes = {row.split("\t")[1]: int(row.split("\t")[0].split()[3]) for row in base_rows}
current_rows = subprocess.check_output(["git", "ls-files", "-s", root], text=True).splitlines()
current_blobs = {row.split("\t")[1]: row.split("\t")[0].split()[1] for row in current_rows}
assert all(base_blobs[p] == blob for p, blob in current_blobs.items()), "survivor bytes changed"
current = set(current_blobs)
deleted = set(base_blobs) - current
manifests = {p for p in base_blobs if "manifest" in Path(p).name or Path(p).name == "seeded-files.json"}
transcripts = {p for p in base_blobs if p.endswith(".jsonl")}
mirrors = set()
captures = set()
for p in sorted(manifests):
    if Path(p).name == "seeded-files.json":
        for entry in json.loads(Path(p).read_text())["files"]:
            mirrors.add(str(Path(p).parent / "files" / entry["path"].lstrip("/")))
    if p.endswith("/08-review/capture/manifest.json"):
        for page in json.loads(Path(p).read_text())["pages"]:
            for capture in page["captures"]:
                captures.add(str(Path(p).parent / capture["png"]))
                captures.add(str(Path(p).parent / capture["measured_json"]))
protected = manifests | transcripts | mirrors | captures
missing = protected - current
assert not missing, sorted(missing)
initial_scan = subprocess.check_output(["akrogon", "log", str(leaf / "implementation/check-scan-before-1796500445831-3420032.log")], text=True)
initial_candidates = {root + line for line in initial_scan.splitlines() if root + line in base_blobs}
assert len(initial_candidates) == 1145
restored_read = initial_candidates & current - protected
candidates = current - protected - restored_read
assert not candidates, sorted(candidates)
classes = [("mirror-entry", mirrors), ("capture-named", captures), ("manifest", manifests), ("transcript", transcripts), ("restored-read", restored_read)]
remaining = set(current)
print(f"base {base}\nhead {head}\ntracked: before {len(base_blobs)}, after {len(current)}, deleted {len(deleted)}")
print(f"All {len(manifests)} base manifests retained; {len(mirrors)} mirror paths, {len(captures)} capture-named paths, {len(transcripts)} transcripts retained.")
for label, paths in classes:
    members = remaining & paths
    print(f"{label}: {len(members)}")
    for p in sorted(members):
        print(f"  {label}: {p}")
    remaining -= paths
assert not remaining
print("candidates remaining: 0; protected deletions: 0; every survivor byte-identical to base")
print(f"keyed byte-sum: before {sum(base_sizes.values())}, after {sum(base_sizes[p] for p in current)}, saved {sum(base_sizes[p] for p in deleted)}")
print(subprocess.check_output(["du", "-sb", root], text=True).strip())
print(subprocess.check_output(["du", "-sb", "--apparent-size", root], text=True).strip())
for label, before_label in [
    ("unit-outcome-spine", "unit-outcome-spine"),
    ("check-unit-outcome-proof", "check-unit-outcome-proof"),
    ("satellite-review-spine", "satellite-review-spine"),
    ("photo-carry", "photo-carry"),
    ("rendered-review-case-labels", "case-labels"),
    ("removal-pins", "removal-pins"),
]:
    before_log, = (leaf / "implementation").glob(f"check-before-{before_label}-*.log")
    after_log, = (leaf / "implementation").glob(f"check-repair-B-{label}-*.log")
    texts = [subprocess.check_output(["akrogon", "log", str(p)], text=True) for p in [before_log, after_log]]
    rows = [Counter(re.sub(r" \[[\d.]+ms\]$", "", line) for line in t.splitlines() if re.match(r"^\((pass|fail|skip|todo)\) ", line)) for t in texts]
    assert rows[0] == rows[1], label
    assert all(line.startswith("(pass)") for line in rows[0]), label
    assertions = [re.search(r"^\s*(\d+) expect\(\) calls$", t, re.M).group(1) for t in texts]
    assert assertions[0] == assertions[1], label
    xml = ET.parse(leaf / f"implementation/repair-B-{label}.xml")
    cases = xml.findall(".//testcase")
    assert len(cases) == sum(rows[0].values()), label
    assert not xml.findall(".//failure") and not xml.findall(".//skipped"), label
    print(f"reader {label}: {len(cases)} passing cases, {assertions[0]} assertions, before/after rows identical with multiplicity; retained JUnit agrees")
    print(f"  {before_log.name} / {after_log.name}")
print("C1, C2, C3: PASS")
```

</details>
