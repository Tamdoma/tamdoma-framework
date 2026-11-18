# Review B: satellite-prose-pins

Date: 2026-11-17. Phase: check.review. Verdict: **fix**.

Base: `7aa04d702ba1dedc95d59c649c7784e724982570`.
Reviewed head: `f9475f379ff68c8bbff253da060e41439f9bafec`.

Reviewed the brief, design, complete plan, implementation report, standing design, C6 audit source, all five changed files, their harnesses, and preserved proof logs. Initial review was blind. No peer review was read or peer contacted. No code was changed or committed.

## Fixes

### F1. Restore the deleted top-N `start` field assertion

Location: `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts:189` and the deletion of `the top-N writer states the windowed rule and no heading formula`.

The deleted whole test contained `expect(text).toContain('start')` on `page-kind-topn_list.md`. The surviving top-N test checks only `ranked_window`; the remaining `start` assertion reads the separate link-check document. There is no equivalent top-N assertion.

Source and consequence: the actual top-N instruction describes the brief's `ranked_window` object as `{start, length}` and its emitted list's `start`. This diff removes its existing field-token check while claiming to preserve structured assertions. A change dropping that token from the top-N instruction now loses that check. This is the literal contract explicitly retained by plan D1, the cross-site KEEP inventory, and B20, rather than a prose rewording. The brief and design also require structured and behavior assertions to stay.

The report incorrectly groups every assertion in the deleted whole test as a wording proxy and does not account for this field assertion, so criterion 2 is incomplete for this deletion as well. The plan's whole-test deletion entry conflicts with its explicit KEEP entry, but neither the brief nor design authorizes deleting the field check.

Repair: retain the `start` assertion in the existing top-N field test, correct the report's deletion inventory, and show its deliberate break before the final green run. B20's saved run fails only on missing `ranked_window`; its received text still contains `{start, length}` and `start + length - 1`, so it proves no failure of a top-N `start` assertion.

Evidence read with `akrogon log`: `check impl-b20-topn-tokens: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-impl-b20-topn-tokens-1794936814674-1974785.log`.

### F2. Finish criterion 1's deliberate-break proof for the kept assertions

Location: `implementation/report.md`, B7 and L1, and its claim of no unverified done-criteria.

Criterion 1 requires each kept structured or behavior assertion to fail on a deliberate break. The plan expressly includes fixture guards rather than exempting them. Both saved B7 runs fail inside `livePrepRun` before any contact guard executes: the first reports `DIRECTION_INVALID`, the second `PREP_SITEMAP_PAGE_MISSING`. Each executes only the two file-test expectations. Neither proves `contactBriefs.length > 0` or either contact-item guard, and no recorded break demonstrates the thank-you-item guard. L1 correctly acknowledges the gap but cannot waive the criterion.

The same coverage claim also lacks a break for the retained `FINDING_RECORDS.ranked_list_client_link_wrong_item.remedy` `methodology` assertion. B19 changes the retired-code key and the other remedy's `ranked_window` token, then fails on those earlier expectations. It never reaches a failing `methodology` expectation. Its recorded input does not alter that token.

Consequence today: the report declares criterion 1 complete without the outcome the brief requires. This blocks by that criterion, independent of a hypothetical product regression. The normal five-file green run and red tests failing elsewhere do not supply the missing evidence.

Repair: use the existing fixture/runner to exercise the missing assertions, record the actual failing expectations, revert the transient edits, and run the affected tests green on the final tree. Audit the remaining grouped breaks for the same issue rather than treating a test's first failing assertion as proof that every later assertion failed. Any proof-command correction belongs to A under the plan.synthesis equivalence rule and must retain the criterion's observable result. No new proof machinery or live call is needed or requested.

Evidence read with `akrogon log`:

- `check impl-b7-no-contact: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-impl-b7-no-contact-1794936726324-1930892.log`.
- `check impl-b7b-no-contact: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-impl-b7b-no-contact-1794936736538-1935503.log`.
- `check impl-b19-finding-records: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-impl-b19-finding-records-1794936810846-1972963.log`.

## Verification and scope

The diff changes exactly the five owned test files, with no product, guidance, runner, configuration, fixture, lockfile, AREA.md, or lesson edits. Worktree status was clean. No documented behavior changed. Opened the reference index, skills AREA entry, testing guide, and the unchanged chrome and top-N instruction pages describing the affected contracts.

All implementation proof logs were read through `akrogon log`. The reported five-file baseline, reword, and final runs each contain 31 passing tests and 143 expectations. The final run and reword run are after the committed test edits, and no helper or fixture change follows them. Proof invocations use the planned `bun test --isolate` runner without a skip or disabled case. The B6 input correction successfully exercises the retained brief scan after the two ineffective injected-field variants. It changes no runner semantics or acceptance outcome.

- `check impl-e1-reword: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-impl-e1-reword-1794936860573-1997672.log`.
- `check impl-final-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-impl-final-green-1794936867012-2001095.log`.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-cheap-1794936893795-2002467.log`.

The verify record `d5af6a1b-e2d1-4231-9f81-a90aacfe09b1` names the reviewed head and base, the configured cheap command, and completed output `verify leaf f9475f379ff68c8bbff253da060e41439f9bafec: green`. Read the kept cheap output. No check rerun was needed on this unchanged tree. No known-red cover is claimed.

`readiness.yaml` grants no paid or external live operations. The harness runs local fixture producers, and the logs and timing records describe local proof runs. No covered operation was launched by review, and no unexplained paid activity was found. Model-facing input changes committed: none. No recording needs refreshing.

## Test-Change trailers

`src/test-files.ts` in the installed akrogon repository classifies all five changed paths as tests. Commit `f9475f379ff68c8bbff253da060e41439f9bafec` contains one trailer for each:

- `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts`: cites brief criterion 1 and design 1a for removing the docs-number and repeat-sentence pins. Accepted against the explicit D N2 exclusion and C6 batch authority.
- `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts`: cites the same source for removing silence, vendor/privacy, invented-contact and delivery prose pins. Accepted for those deletions. Structured and splice checks remain.
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`: cites the same source for removing window wording, RETIRED prose regex, credit restatements and bare words. Accepted for those deletions, but its claim that field assertions stay is contradicted by F1.
- `.claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts`: cites the same source for removing the paragraph and clause wording assertions. Accepted. Splice counts, references and constant absence remain.
- `.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts`: cites the same source for removing reader-focus, gap, thank-you and other prose assertions. Accepted. References, derived anti-restatement checks, codes and about-page field tokens remain.

The deletion batch is otherwise supported by the brief and design. There are no additional Nits or operator actions. Requested destination: check.repair.

## 2026-11-17 check.repair

Read both initial reviews, the current brief, design, plan and implementation report. The head remains `f9475f379ff68c8bbff253da060e41439f9bafec`, and the worktree is clean. Every Fix falls under an explicit check.repair handoff exception. No product repair, new proof machinery, live action or operator action is required. B changed no code, made no commits and ran no tests in this pass. Existing green verification remains evidence for the unchanged tree, with the reviewed proof gaps still open.

### Handed to A

- **B F1:** Restore the top-N `start` assertion in the existing field test and correct its deletion/coverage report. Exception: correction of a test expectation. Preserve the brief/design's structured assertions despite the plan's conflicting whole-test deletion entry. Prove removal of `start` alone turns that assertion red, then revert the break and run green.
- **B F2:** Complete criterion 1's missing contact/thank-you guard and `methodology` cases using the existing `bun test --isolate`, `live-plan-run.ts` fixture helpers and real finding records. Exception: criterion proof missing cases the existing runner/helpers can run. Record actual failing expectations, audit grouped breaks for assertions hidden behind earlier failures, revert all transient edits, and rerun affected proofs after the final test change. Any needed proof-command correction is also assigned to A under plan.synthesis.
- **A F1:** Complete criterion 1's missing guard, pipeline-success and display-file presence/nonempty cases using the existing fixture helpers, context builder, inject-context CLI and `bun test --isolate`. Exception: criterion proof missing cases the existing runner/helpers can run. Include the contact and thank-you fixture guards, both render exit-code assertions, chrome build/slot success checks including the base comparison, display rule existence/nonempty checks and procedure-file existence check. This overlaps B F2 but its additional cases remain part of the handoff.

No Nit repair is requested. A N1's report correction overlaps B F1. A N2 and A N3 stay deferred and do not open work. Requested destination: check.fix.

## 2026-11-17 check.review after check.fix

Verdict: **ready**. All handed-off Fixes are resolved. No defect introduced by the repair was found.

Prior reviewed base/head: `7aa04d702ba1dedc95d59c649c7784e724982570` / `f9475f379ff68c8bbff253da060e41439f9bafec`.
Handed-off base/head: `e93f59dded1a2524ff48eeaf6857165e8da64ad7` / `17ce94e2db2bd77d9823d80ad0adea689fc0e7d2`.

Computed the required range-diff through run-check. The original deletion commit is unchanged as `6793e1324c2767717653e57ceea03f15025815c6`; the sole added commit is `17ce94e2db2bd77d9823d80ad0adea689fc0e7d2`. Reviewed that repair, not main's commits. It restores the top-N `start` expectation and moves the display procedure-file existence check before the context build, preserving every existing expectation. No conflicts, new machinery, product edit, runner/configuration change or AREA.md change appears in the repair. No documented behavior changed. Reopened the top-N instruction and testing guide.

Range evidence, read back with `akrogon log`: `check review-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-review-b-range-diff-1794938131191-2691414.log`.

### Earlier findings

- **B F1 resolved:** the top-N test again checks both `ranked_window` and `start`. `fix-start-token2` reaches and fails the restored expectation at line 192 while the preceding field expectation passes. The ineffective first attempt is disclosed rather than counted as proof. The report's check.fix entry records the restoration and supersedes its original whole-test deletion description. Criterion 2's inventory is complete in substance.
- **B F2 resolved:** the new contact-break runs reach the intended guards rather than failing inside prep: contact-brief count at line 56, contact-item guards at lines 70 and 128, and thank-you-item guard at line 72. `fix-remedy-tokens` reaches the previously masked `methodology` expectation at line 197. Read the additional grouped-break audit and saved logs, including retired-code absence, article-contract delivery, repair pointers, exemption restatement and checker overlength behavior.
- **A F1 resolved:** `fix-render-exit` fails both render exit-code expectations; `fix-missing-chrome-doc` fails the prep, chrome-batch and slot success expectations; the display missing/empty-file cases fail the actual existence/nonempty expectations. After the reorder, `fix-missing-procedure` fails the procedure existence expectation itself. `fix-delta-live-fail` exercises the comparison's build-failure check and `fix-delta-mismatch` its byte-comparison check. The paired base/live success assertions call the same unchanged context builder over the same arguments and files on this test-only branch. Their shared failure mechanism is traced, so a duplicate assertion need not manufacture an independent base-only product defect. The report explicitly records this limit rather than claiming a second observed failure.

All `check-fix-*.log` files were read through `akrogon log`. Representative closing evidence:

- `check fix-start-token2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-fix-start-token2-1794937734691-2435950.log`.
- `check fix-no-contact-units: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-fix-no-contact-units-1794937746041-2437129.log`.
- `check fix-no-contact-items: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-fix-no-contact-items-1794937770455-2440181.log`.
- `check fix-no-thankyou-item: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-fix-no-thankyou-item-1794937781221-2442797.log`.
- `check fix-remedy-tokens: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-fix-remedy-tokens-1794937791245-2443627.log`.
- `check fix-missing-procedure: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-fix-missing-procedure-1794937889251-2469435.log`.

### Current verification

The final five-file run follows the repair commit and all transient break edits, and passes 31 tests with 144 expectations. No later test/helper/fixture change invalidates it. Read the current-head cheap log and verify record `c35f32b3-0d6b-430e-a838-4effca9f9755`: the configured check completed green on the handed-off head with the handed-off base. No known-red cover or skipped configured check is used.

- `check fix-final-five: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-fix-final-five-1794938044957-2649731.log`.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-cheap-1794938076892-2652496.log`.

The saved E1 run preceded the repaired test, so B supplied a fresh current-head run with the exact planned reword and the same five-file `bun test --isolate` command. Changed only `a string of 4 or more words may never repeat across any site pair` to `a run of four or more words never appears on two network sites` in `chrome-copy-instruction.md`, ran the proof, and restored the original file bytes in `finally`. All 31 tests and 144 expectations passed. `git status --porcelain` was empty afterward, so the preserved final green and verify still describe the restored tree. The required locked dependency setup ran first and made no changes. Both new logs were read back with `akrogon log`.

- `check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-review-b-setup-1794938190301-2721654.log`.
- `check review-b-reword: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-prose-pins/implementation/check-review-b-reword-1794938203119-2727967.log`.

No proof command changes its runner semantics, filters a case or weakens an outcome. New break inputs target the existing producers and existing test files. No covered paid/live operation was launched, no recording was changed, and no grant-bound discrepancy or unexplained paid activity was found.

### Repair trailers and disposition

The unchanged deletion commit retains the five previously reviewed `Test-Change` trailers. Repair commit `17ce94e2db` adds:

- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`: cites B F1 and brief criterion 1 for restoring the typed `start` assertion. Accepted against the actual restored field check.
- `.claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts`: cites A F1 for moving `existsSync(PROCEDURE_FILE)` before `build()`, with no expectation changed. Accepted against the diff and the direct missing-file failure.

No reusable Nit is held by B. A N1 is corrected by the restoration and appended evidence. A N2 is a hypothetical wording concern with no present failure, and A N3 is harmless existing redundancy, so neither is adopted as a reusable finding. No operator actions remain. Requested destination: merge.
