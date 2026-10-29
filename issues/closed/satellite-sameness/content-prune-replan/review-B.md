# Review B: content-prune-replan

Date: 2026-10-28. Phase: `check.review`, initial blind review.
Base: `7ed70ac92334aa2478378b756869d587391290cf`.
Reviewed head: `43f45c670113c47d8db77117aa2f206dcacef02b`.
Verdict: **fix**.

## F1 — Fix: pruning invalidates the choice brief prep just emitted

Location: `prepare-briefs.ts`, `resolveSiteIdeas` dilutor source collection around lines 502–542 and the new `pruneSiteContent` call in `main`.

Realistic source: the re-plan described by #468 leaves the old weave manifest and page files on disk. A pending `dilutor_refresh` can target a URL linked by both a kept page and a dropped page. The real `predeploy-dilutor-swap.ts` producer scans current sitemap page bodies and creates that pending idea (lines 104–139, 175–201), so a kept page linking the failed URL is sufficient to create it. Prep then scans the *old weave manifest*, collecting both pages as choice sources before the new pruning step deletes the dropped page.

The documented worker contract in `subroutines/units/dilutor-choice.md` requires copying every source slug/hash from the brief into `judged_sources`. After prep, a worker following that contract produces an invalid choice: `choiceSourceState` returns `unknown` for the deleted page, `isValidChoiceFile` rejects the choice, and `resolveDilutorEntry` returns no choice. Finalize's `resolveCycleSite` consequently skips the whole update, including the replacement for the kept page. The idea remains pending and needs another prep/choice round. An already-present choice can likewise be accepted before pruning, suppress its unit, and become invalid immediately afterward.

This breaks criterion 3's preserved choice handling and the live worker-to-finalize contract. It is caused by the new removal step, not an unrelated base failure.

Concrete proof reused the existing prepare test fixture helpers and real `prepareBriefsMain`, then constructed exactly the choice the worker instructions require and called the real `isValidChoiceFile` against the post-prep files. Sitemap: `home`, `page-01`. Old weave manifest: `page-01`, `dropped-page`. Both page bodies link the idea's `replace_url`.

```text
head: emitted_sources=[dropped-page,page-01], removed_page_exists=false, worker_choice_valid=false
base: emitted_sources=[dropped-page,page-01], removed_page_exists=true, worker_choice_valid=true
```

- `check B-choice-prune-proof: 1 implementation/check-B-choice-prune-proof-1793226197514-398915.log`
- `check B-choice-prune-base: 0 implementation/check-B-choice-prune-base-1793226218012-409422.log`

The base comparison substituted only the base `prepare-briefs.ts`, resolving its imports/schema path to the unchanged checkout dependencies. Both logs were read with `akrogon log`. Temporary diagnostic files were removed. The producer/consumer and worker-document trace is kept in `check B-choice-trace: 0 implementation/check-B-choice-trace-1793226160775-384454.log`, also read back.

Repair: resolve dilutor sources and existing-choice validity against the pages that will survive this prep, before snapshotting briefs or suppressing units. Keep the choice files' existing lifecycle. Add a reproduction covering kept plus dropped sources and the existing-choice suppression path.

## Verification

The implementation otherwise follows the shared keep-set, validation-before-removal, resume, first-build and finalize admission decisions. Opened the skill route table and unchanged prep/finalize phase documentation, plus the affected choice-worker contract. No `AREA.md` is changed and no index pointer is deleted.

Read the saved criterion logs through `akrogon log`: C1/C2/C5/C6 demonstrate the required failures before implementation and green outcomes afterward. The temporary negative proof demonstrates that removing kept files fails C1/C2. C3/C4's existing choice/resume cases and C7's pending/applied survival case are green. Tests contain additions only, with no deleted or weakened assertions. No runner, check configuration or helper changed after planning, and no test changed after the recorded current proofs. The report's separately grouped C1 and existing choice/resume runs exercise the same cases as the plan's combined filters.

The recorded `akrogon verify` result is green on the reviewed head. Read its kept cheap-check log: `check cheap: 0 implementation/check-cheap-1793225966589-187747.log`. It does not exercise F1.

Captured the report's otherwise unlogged full-file regression result on the reviewed head, using the configured locked setup first:

`check B-content-regression: 0 implementation/check-B-content-regression-1793226101373-355559.log`

Both affected test files pass: **56 tests, 0 failures, 1716 assertions**. Read back with `akrogon log`. Existing choice cases keep all source pages in the sitemap, so they miss F1. The head and worktree remain unchanged and clean (`check B-final-state: 0 implementation/check-B-final-state-1793226120232-367314.log`, read back).

## Test-Change trailers

Commit `f82cfe5d53267c228b591f3d04cff54bf0048d3f` carries:

- `Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts content-prune-replan plan.synthesis — new C5/C7 cases proving criteria 5 and 7`
- `Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts content-prune-replan plan.synthesis — new C1/C2/C6 cases proving criteria 1, 2, 6`

Both paths match `src/test-files.ts`. Their cited leaf outcomes justify the added cases, and the diff preserves all existing tests. The product commit changes no test file. No other trailers exist in base..HEAD.

## Operator actions

None. F1 is a product repair within the existing scope. No nits retained.

## 2026-10-28 — check.repair B

Repaired **A F1 and B F1**, the same source-lifetime defect. Repair starts at reviewed head `43f45c670113c47d8db77117aa2f206dcacef02b` and ends at `551646e67238bb2022bbf4d8fb8aa55b6c1382ca`. No branch refresh or rebase occurred.

Commits:

- `f67c067f22a9944563168a3e488b321b56ac61c2`: one reproduction test, committed red before product changes. It covers absent and existing choices when a kept page and a removed page both link the replacement target. Its `Test-Change` trailer cites A/B F1, #468 and the real predeploy producer.
- `551646e67238bb2022bbf4d8fb8aa55b6c1382ca`: two-line product repair. Source collection admits only keep-set pages. Existing-choice validation treats a source outside the keep-set as missing, so that choice follows the existing stale-choice deletion/re-emission path before its file would become invalid through pruning.

Added the required dated implementation note to `plan.md`, citing criterion 3 and the preserved-choice design decision. No existing test expectation, locked decision or live action changed. A's suggested orphan `dilutors.json` write does not occur: the real validator rejects the choice, as B's reproduction established. The repair addresses that actual consumer failure and A's shared source-selection finding.

Reproduction command: `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'F1: re-plan choice'`.

```text
check B-F1-red: 1 implementation/check-B-F1-red-1793226383294-594914.log
check B-F1-green: 0 implementation/check-B-F1-green-1793226395395-600749.log
```

The red run emitted `dropped-page` in the new brief after deleting its page. The green run checks both initial-choice states, stale-choice removal/re-emission, and acceptance of a choice copied from the surviving-source brief. The current committed head also passes that reproduction in the full-file regression below.

All affected criterion proofs were rerun through the plan's commands after the final commit, including the original proofs written by A. Each command used the configured locked dependency setup first. The unchanged C1/C2/C5/C6/C7 filters and the planned combined C3/C4 filters all pass:

```text
check B-repair-C1: 0 implementation/check-B-repair-C1-1793226423892-611105.log
check B-repair-C2: 0 implementation/check-B-repair-C2-1793226423705-611106.log
check B-repair-C3: 0 implementation/check-B-repair-C3-1793226423881-611111.log
check B-repair-C4: 0 implementation/check-B-repair-C4-1793226423829-611107.log
check B-repair-C5: 0 implementation/check-B-repair-C5-1793226423762-611110.log
check B-repair-C6: 0 implementation/check-B-repair-C6-1793226423765-611109.log
check B-repair-C7: 0 implementation/check-B-repair-C7-1793226423841-611108.log
check B-repair-regression: 0 implementation/check-B-repair-regression-1793226424911-611112.log
```

Regression command: `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`. Result: **57 pass, 0 fail, 1728 assertions**.

`akrogon verify` on committed head `551646e67238bb2022bbf4d8fb8aa55b6c1382ca` completed green, including the required cheap check and typechecks: `check cheap: 0 implementation/check-cheap-1793226446748-613432.log`. No merge checks were run. All cited evidence logs were read back with `akrogon log`.

The worktree is clean and the repair changes only the prep script and its reproduction test: `check B-repair-final-state: 0 implementation/check-B-repair-final-state-1793226453256-634562.log`. No temporary files remain. No retained nits, operator actions or items handed to A. Both F1 findings are resolved. Ready for merge.

## 2026-10-28 — merge B, rejected attempt

Attempt: `867146cc-5d64-4d2a-95d4-10e45ceb5348`, wake `red`.
Rebase target: `a61f027e07314309da5a2f4254ea571cad140dcc`.
Prior reviewed/repaired head: `551646e67238bb2022bbf4d8fb8aa55b6c1382ca`.
Applied and rejected top: `1df213e35718ea7122a05cce5440d342bdd72940`.

The command already rebased the leaf. B did not fetch, rebase, modify code or commit. Computed `git range-diff 7ed70ac92334aa2478378b756869d587391290cf..551646e67238bb2022bbf4d8fb8aa55b6c1382ca a61f027e07314309da5a2f4254ea571cad140dcc..1df213e35718ea7122a05cce5440d342bdd72940`: all four commits are equivalent, with no conflict-resolution changes. Receipt and range-diff: `check B-merge-red-receipt: 0 implementation/check-B-merge-red-receipt-1793227852508-1710775.log`.

The command's `akrogon verify --attempt 867146cc-5d64-4d2a-95d4-10e45ceb5348` run `5e7bb280-f1a1-4643-9d67-973592d2f5b1` completed red on that top. Setup passed. Its recorded failing command is exactly `bun run framework:verify`, exit 1, log `implementation/check-verify-1793227802814-1505288.log`. The failure is in `framework:verify:rest-d` → `test:satellite-content`, whose package command is `bun test --isolate ./.claude/skills/write-satellite-content/test/`. That suite completed **465 pass, 5 fail**. Read the failing log through `akrogon log` and inspected every failing assertion and fixture source.

### F2 — Fix: existing finalize regression fixtures omit the page from the keep-set

Real source: the required merge build's existing content suite. The leaf's new `loadSite(..., keepSet)` filtering excludes the fixtures' evidence, causing `FINALIZE_EVIDENCE_MISSING` before the tests reach their intended regression behavior. This is causally within the leaf's diff, not an unrelated or inconsistent check. No unchanged-head full-suite retry or known-red exemption applies.

In `expected-work.test.ts`, `writeSiteArtifacts` copies `writer-handoff-no-layout-key/sitemap.json`. Its real slug list is `[home, furnace-repair, about]`, but the two failing cases create selected content/evidence for `walking-back-after-a-knee-injury`, with no pending new-article idea. They receive `FINALIZE_EVIDENCE_MISSING` instead of the intended page-kind and link-plan errors.

In `verify-network.test.ts`, the default sitemap created by `writeWeaveManifest`, and the explicit sitemaps in the other two cases, contain the home/topics/about pages without `page-01`. The three cases assemble `page-01` and then expect finalize success, although that page is outside the keep-set. They now receive `FINALIZE_EVIDENCE_MISSING`.

The five failed cases are:

```text
expected-work.test.ts:371 — invalid page input stops before the content manifest is rewritten
expected-work.test.ts:403 — a site with evidence but no link-plan.json stops LINK_PLAN_MISSING
verify-network.test.ts:880 — AC7.4 unknown proper noun plus stale judgments is one paragraphs entry; repair, finalize, verify rerun clean
verify-network.test.ts:944 — a parenthesized dilutor URL survives assembly, finalize and verify end to end
verify-network.test.ts:1299 — R1.1 a refused client link assembles, finalizes without it, and verifies clean
```

Representative failing output:

```text
Expected to contain: FINALIZE_PAGE_KIND_MISSING
Received: FINALIZE_EVIDENCE_MISSING: site=site-1 slugs=walking-back-after-a-knee-injury
error: finalize: FINALIZE_EVIDENCE_MISSING: site=site-1 slugs=page-01
```

Confirmed fixture membership and product cause with `check B-merge-fixture-contract: 0 implementation/check-B-merge-fixture-contract-1793227882374-1744402.log` and `check B-merge-missing-slugs: 0 implementation/check-B-merge-missing-slugs-1793227888410-1746969.log`, both read back.

B reproduced all five failures on the rejected top with configured locked setup first, using this narrower command rather than rerunning the merge suite:

```bash
bun test --isolate ./.claude/skills/write-satellite-content/test/expected-work.test.ts ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'invalid page input stops|a site with evidence but no link-plan|AC7.4 unknown proper noun|a parenthesized dilutor URL survives|R1.1 a refused client link'
```

`check B-merge-F2-red: 1 implementation/check-B-merge-F2-red-1793227922219-1768745.log` — **0 pass, 5 fail**, same failures, log read back. No files were changed by this proof.

### Handed to A

F2: correct these existing fixture/test contracts for the brief's sitemap-plus-pending-idea membership rule. Preserve the regression outcomes for invalid page kind, missing link plan, repair/finalize, parenthesized URLs and refused client links by making their intended current pages actual keep-set members. Do not weaken the keep-set or replace those outcomes with evidence-missing assertions. This is a substantive correction of existing test inputs/expectations, outside B's mechanical merge-repair scope. The merge skill states: “B corrects no test expectation at merge.”

A should reproduce the narrow command above on the rejected top, record the correction's brief source in `Test-Change` trailers, run it green after repair, rerun the full affected files/content suite and required verification, and update `implementation/report.md` with the rejected command/output, rebase target/head and corrected run evidence. No operator action is needed. No merge gate or push was attempted. B routes this attempt to `check.fix`.

## 2026-10-28 — check.review B, F2 repair re-check

Base: `a61f027e07314309da5a2f4254ea571cad140dcc`.
Repair starts at rejected merge head `1df213e35718ea7122a05cce5440d342bdd72940`.
Reviewed head: `e6c603c41f73f5d26175d24c6a5f38ce9de851e6`.
Verdict: **ready**. F1 remains resolved and F2 is resolved. No new Fix or Nit.

Computed the refresh comparison from the report's commits:

```bash
git range-diff 7ed70ac92334aa2478378b756869d587391290cf..551646e67238bb2022bbf4d8fb8aa55b6c1382ca a61f027e07314309da5a2f4254ea571cad140dcc..e6c603c41f73f5d26175d24c6a5f38ce9de851e6
```

The four prior commits remain equivalent. Only `e6c603c41` is added; reviewed that commit and the diff from the recorded rejected head. Evidence: `check B-recheck-repair-diff: 0 implementation/check-B-recheck-repair-diff-1793228153070-1993315.log`, read back.

The repair changes only fixture setup in `expected-work.test.ts` and `verify-network.test.ts`. The planned page joins the partner-business sitemap as a valid blog-post entry, and the three verify cases add their existing `page-01` article to their sitemaps. Every original regression assertion stays intact. All three callers of `writePlannedPage` use a fresh fixture and call it once, so the helper does not append duplicate entries. No production code, runner, planned proof, or check configuration changes. No documented behavior changed by this repair; reopened the finalize phase contract. No AREA/index or lesson changes.

The report records the rejected `bun run framework:verify` command, failing evidence-missing outcome/log, rejected base/head, the exact narrow reproducing command and arguments, and its green rerun on the repaired head with the same base. A also reproduced the original five failures before changing their inputs. Read the saved logs:

```text
check A-F2-repro: 1 implementation/check-A-F2-repro-1793227997456-1818359.log
check A-F2-repro-head: 0 implementation/check-A-F2-repro-head-1793228122806-1975033.log
check A-F2-regression: 0 implementation/check-A-F2-regression-1793228086195-1939779.log
check A-criteria-rerun: 0 implementation/check-A-criteria-rerun-1793228124265-1975440.log
check cheap: 0 implementation/check-cheap-1793228113653-1949619.log
```

The five formerly failing cases pass on the committed head. Both changed test files pass **78 tests, 0 failures, 672 assertions**, after the final helper/fixture changes. The original criterion rerun passes eight cases. The required `akrogon verify` receipt `cc650f3b-31f2-4f57-956c-5ea28050408f` is green for the reviewed head and current check configuration. No evidence rerun is needed. The receipt, helper callers, clean worktree and whitespace check are kept in `check B-recheck-fixtures: 0 implementation/check-B-recheck-fixtures-1793228175782-2003398.log`, read back.

Repair commit trailers:

```text
Test-Change: .claude/skills/write-satellite-content/test/expected-work.test.ts content-prune-replan check.fix F2 — writePlannedPage appends PLANNED_SLUG to the fixture sitemap as blog_post; no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts content-prune-replan check.fix F2 — three cases add a page-01 sitemap root; no existing expectation changed
```

Both paths match `src/test-files.ts`. The cited F2 is the required merge build's concrete failure, and the brief's keep-set outcome justifies these fixture corrections. The trailers accurately describe the diff. No retained nits, operator actions or further work for A. Ready to return to merge.
