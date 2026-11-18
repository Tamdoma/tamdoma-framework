# Slot B review — architecture-source-checks

Date: 2026-11-17
Phase: check.review (initial, blind)
Base: `e8ba3d4cd99c3b7392a037bd1f0b69979798b8e2`
Reviewed head: `69c1231c6f94fcf320a257aca9f8fa680a47b939`
Verdict: **fix**

## Fixes

### F1 — Extraction writer prescribes invalid coverage-choice records

Location: `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:625`.

Realistic source: the omitted-target whole-build route injects `phases/whole-skill-default` (SKILL.md routes and subroutine row). Its new Step 5 directs the extraction model to emit `EVIDENCE-CHOICE <page> choice=<extract|omit|defer>` for a page below 100% coverage. These are product instructions, not an invented unsupported caller.

Trace: plan D6 and the report claim this is the existing record consumed by `check-extracted-entries.js --coverage-log`. That CLI calls `checkCoverageChoices` at lines 1044–1047. The implementation in `design-create-compositions/scripts/lib/candidate-binding.js:1035–1065` accepts only `kept` or `missing`, even when there are no evidence rows. `finalize/coverage.md` prescribes those same states and comma-separated evidence target references. The new writer instead prescribes three invalid states and free-form mockup evidence.

Consequence today: a record written exactly as instructed cannot pass the claimed function check. It produces `INVALID_COVERAGE_CHOICE` when consumed, so a valid extraction choice requires rewriting the record. This breaks done-criterion 3's record contract and contradicts D6/D7's reuse of the landed consumer. The report's claim that its record shape is consumed is unproven and demonstrably incompatible.

Evidence: `check review-b-coverage-record-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-review-b-coverage-record-contract-1794944323908-1371131.log` (read back with `akrogon log`). The proof reads the allowed states from the actual changed writer instruction and passes each to the existing consumer with valid reason/evidence fields. The wrapper succeeds only when it reproduces the mismatch, and checks a valid control record:

```
extract -> home: invalid choice=extract
omit -> home: invalid choice=omit
defer -> home: invalid choice=defer
kept -> []
```

Repair: align the writer with the existing coverage record states and evidence-reference contract. Preserve the model's choice. Do not widen the consumer states or test the model's chosen value. Exercise the record's function contract using the planned consumer proof and correct the report's evidence. No paid call is needed.

### F2 — Live build-verify instructions retain the removed JSON budget

Location: `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md:123,168–186,233`; its live route pointer is `dev-build-astro/SKILL.md:343,383`.

Realistic source: dispatching the `build-verify` route injects `phases/build-verify` followed by `phases/post-build-gate`. For a real project with public JSON or JSON endpoints, Step 3 is REQUIRED. It still declares `max_json_kb` with a default 200KB maximum, invokes the deleted `--max-json-kb 200` option, instructs the model to split any JSON above budget, and requires the report's count above 200KB to be zero.

Consequence today: a build model following this route still treats a large JSON file as requiring a split, although this leaf deliberately removes that source-free decision from the verifier and gate registry. A 201KB public JSON can pass the script but still trigger the workflow's prescribed repair solely because of its size. This is an incomplete removal, not cosmetic obsolete documentation. The plan/report describe these lines as examples, but they are an active required step, an input maximum, and a zero-count report expectation.

Criterion/gap: done-criterion 5's removal of the 200KB cap, D1/D8's sizes-as-evidence decision, and the design's rule that removed checks lose their rule text. Under the standing model-choice rule, the source is the build model's output and the replaced choice is whether size warrants splitting the JSON. No paid run or model-output wording test is needed to establish this defect.

Repair: remove the budget-driven split requirement, deleted option, obsolete input and zero-count expectation from this affected route and its SKILL.md input row. Keep reporting sizes and the sourced centralized-bundle prohibition. This does not request changes to the neighboring mockup-coverage rule.

## Verification and scope

- Read brief, design, plan including implementation notes, implementation report, reference index, skills AREA entry point, affected contract/prohibition pages, build-verify, and finalize/coverage. No AREA.md is changed or deleted, so the per-changed-AREA path listing requirement is not applicable. No lesson line is changed or deleted.
- Reviewed the whole base-to-head diff, including removed implementations and fixture batches, all rule-text changes, generator/caller wiring, gate registry and package runner changes. Did not read the peer's current review or contact the peer. No product code was edited or committed.
- Checks 1, 4 and 9 retain their named prohibition sources. Check 17 retains accordion and accessible readmore markup while deleting the literal split/sanitization proxies. Checks 10/11/12/13/24 are removed from dispatch, exports and fixtures. Check 7 prints its ratio in strict and normal runs. Granularity reports sizes without comparing them. The new generated default 404 uses a route-local JSON import, layout noIndex binding and StatusPanel body. These match the plan apart from F1/F2.
- Criterion 6 is satisfied by the report's explicit statement that no mechanical gate detects dropped/truncated content. Markdown-leak detects visible markdown, not missing copy. The 50% HALT is absent. Criteria 2/3's model choices remain explicitly unproven as the brief permits without an available recording. No paid call was made to fabricate that proof.
- Initial planned reds were read back: `check source-checks-selftest: 1 .../implementation/check-source-checks-selftest-1794943190595-1023857.log` (five missing-behavior cases), `check status-pages-selftest: 1 .../implementation/check-status-pages-selftest-1794943242163-1094024.log` (empty-entry and 404 cases), and `check granularity-selftest: 1 .../implementation/check-granularity-selftest-1794943251967-1106923.log` (removed configurable budget). These are intended reds, not an unexplained current check failure.
- Final planned evidence was read with `akrogon log`: `check source-checks-final: 0 .../implementation/check-source-checks-final-1794944070225-1343589.log` (all 11 cases), `check status-pages-final: 0 .../implementation/check-status-pages-final-1794944083442-1344243.log`, `check granularity-final: 0 .../implementation/check-granularity-final-1794944083585-1344310.log`, `check markdown-leak-final: 0 .../implementation/check-markdown-leak-final-1794944085910-1344463.log`, and `check verify404-final: 0 .../implementation/check-verify404-final-1794944086083-1344530.log`. Each `...` expands to this leaf's absolute path above.
- Also read `check composition-page-map-final: 0 .../implementation/check-composition-page-map-final-1794944087499-1344597.log` (10 pass), `check deferred-gates-final: 0 .../implementation/check-deferred-gates-final-1794944091731-1344827.log` (16 pass), and `check sb-arch-selftests-final: 0 .../implementation/check-sb-arch-selftests-final-1794944096978-1345747.log` (markdown fields, new source checks, head slot, motion, raster, scan helpers and composition tests all complete). The existing markdown-leak negative corpus still detects leaks.
- Configured check evidence: `check cheap: 0 .../implementation/check-cheap-1794944120012-1346514.log`, read back. It is the configured cheap command, run through `akrogon verify` per the report. The timings rows corroborate the final runs and exits. All final proofs start after the product/test commits at `7283e9e4cc`. The later `69c1231c6` is an empty trailer commit: both heads have tree `b07702dffbe4bc45028dec090d2e6e68c8baafe4`. No newer helper/fixture/config edit invalidates the evidence. No skip/filter or runner disablement beyond removal of the retired check-24 suite was introduced. No proof-command correction was recorded or needed for these green proofs.
- No full-suite rerun was needed on the unchanged tree. The one additional proof addresses the specific missing record-contract evidence in F1, runs through run-check, and first runs the configured locked setup command. It consumes no live or paid grant. No covered operation was launched during review, no external resources were created, and no grant count/cleanup is due. The report records three implementation workers, not three product paid calls.

## Nits

None retained. No reusable Nit lesson is due for this fix verdict.

## Operator actions

None.

## Test-Change trailer audit

The path rule was read from the installed akrogon source `src/test-files.ts`. Every changed old test/fixture path has an exact-path trailer in the branch range, including the final empty citation commit. Directory-only and shortened script entries in earlier commits are not relied on for exact-path coverage.

Judgment by source batch:

- The removed markdown-field/check12 fixture paths and runner cases test retired check-12/13 proxies. Their cited reason matches brief criterion 1 and plan D1. The nested-md/mdInline fixtures and check-8 regression remain. Accepted.
- The removed route-source fixture paths, runner, export and implementation test the retired check-24 proxy. Their cited reason matches criterion 5 and D1. The built href gate remains the named real-output protection. Accepted.
- The composition-page-map split-case deletion matches D1's removal of the check-17 literal split detector. The remaining ten composition tests still cover sourced map/order/import/file contracts. Accepted.
- The deferred-gates break changes from the removed substring detector to the retained RichBlocks prohibition. Its cited source matches D1 and the live registry's architecture gate. Both hook and procedure negatives still run. Accepted.
- Status-pages self-test expectation changes follow criterion 4 and D3's unconditional 404 emission. Granularity's flipped expectation follows criterion 5 and D1's cap removal. The architecture self-test additions cover criteria 1/2/4/5 at the CLI. Package runner changes remove only the retired check-24 suite and add the new source-check suite. Accepted.

The following is the complete `Test-Change:` list from `e8ba3d4..HEAD`, grouped by its commit. All entries are judged under the corresponding batch above.

### `33ee200cef`

```text
Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts drops the .split break test — the check-17 split arm is removed
Test-Change: .claude/hooks/tests/deferred-gates-enable.test.ts breakArch injects a RichBlocks import (kept check 9) replacing the removed check-10 .substring injection
Test-Change: scripts/generate-status-pages.mjs self-test — empty-entries now expects the generated default 404; new fixture N block
Test-Change: scripts/verify-astro-data-granularity.js selfTest — over-budget renamed large-json-passes expecting exit 0 (200KB cap removed)
Test-Change: package.json — test:sb-route-source removed (runner deletes with check 24); test:sb-arch-source-checks added
```

### `8760ee46c6`

```text
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/ deleted — fixtures covered removed check 24 (inline URL synthesis)
Test-Change: .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js deleted — fixture runner for removed check 24
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass deleted — fixture covered removed checks 12/13
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail deleted — fixture covered removed checks 12/13
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail-missing-map deleted — fixture covered removed checks 12/13
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail deleted — fixture covered removed check 12
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-legacy-pass deleted — fixture covered removed check 12
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass deleted — fixture covered removed check 12
```

### `69c1231c6f`

```text
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/component-library/_component-map.json deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockCondExpr.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockCondObj.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockMissing.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-fail/project/src/components/blocks/BlockSlaList.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-legacy-pass/project/src/components/LegacyObjectTrue.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/component-library/_component-map.json deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockCondTrue.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockGtAfter.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockGtExpr.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/BlockId.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/blocks/BlockGtBefore.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/blocks/BlockPrefix.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/blocks/LegacyList.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/sections/BlockBare.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/check12-pass/project/src/components/sections/SectionRel.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail-missing-map/component-library/.gitkeep deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail-missing-map/project/src/components/blocks/BlockSlaList.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail/component-library/_component-map.json deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail/project/src/components/blocks/BlockPrefixed.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail/project/src/components/blocks/BlockSlaList.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/fail/project/src/components/sections/BlockBare.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass/component-library/_component-map.json deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass/project/src/components/blocks/BlockSlaList.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass/project/src/components/sections/BlockBareOk.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/markdown-field-fixtures/pass/project/src/components/sections/SectionServiceGrid.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/fail-replace-in-href-attr/project/src/components/DirectHref.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/fail-replace-sibling-slug/project/src/components/LocalHref.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/fail-template-href-from-slug/project/src/components/LocalTemplateHref.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/fail-template-href-from-slug/project/src/components/TemplateHref.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/pass-alt-text-replace/project/src/components/AltTextOnly.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/pass-canonical-route-prop/project/src/components/RouteList.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/pass-css-class-replace/project/src/components/ClassNameOnly.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/test/route-source-fixtures/pass-per-route-data-href/project/src/components/RelatedServices.astro deleted — fixture for removed checks 10-13 or 24 (sourceless proxies)
Test-Change: .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js deleted — fixture runner for removed check 24
Test-Change: .claude/skills/dev-build-astro/scripts/lib/architecture/url-synthesis-check.js deleted — implementation of removed check 24
Test-Change: .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs edited by U2 — 404 emit joins the self-test expectations T1 wrote
Test-Change: .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js edited by U1 — check deletions join the self-test runner T1 added
Test-Change: .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js edited by U1 — cap removal joins the flipped fixture expectation T1 wrote
```


## 2026-11-17 — check.repair (slot B)

Repair base: `69c1231c6f94fcf320a257aca9f8fa680a47b939`.
Repaired head: `03017ccc1`.

Read both initial reviews for this head. A has three nonblocking Nits and no Fixes. B's F1/F2 are the complete blocking repair list. Neither repair changes a locked decision, an existing test expectation, a proof command, a live authorization or a recorded model choice. No handoff to A or operator action remains.

### F1 repaired — `b44ab8b2f`

The whole-build extraction step now points to finalize/coverage.md Step 4 as the single record contract instead of defining incompatible states and free-form evidence. It explicitly reruns the existing function check with the same inputs and `--coverage-log`. No consumer code or allowed states changed.

Before: `choice=<extract|omit|defer> ... evidence=<what the mockup shows>`.
After: `Reuse that step's EVIDENCE-CHOICE states and evidence target references`, then validate with `scripts/check-extracted-entries.js ... --coverage-log <log_path>`. The referenced contract remains `choice=<kept|missing>` with nonblank reason and comma-separated evidence target references. The ratio report and nonblocking warning remain, with no 50% HALT.

The review's kept invalid-state proof establishes the original mismatch. On the repaired head, replayed the planned existing CLI consumer against the tracked `fail-dropped-block` fixture and a temporary copy of its extraction log carrying a schema-valid record for its actual `prices#table-row-3` evidence. This proves record acceptance only, not a model's semantic choice:

`check repair-coverage-record: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-repair-coverage-record-1794944583328-1402689.log`

Read back with `akrogon log`. The consumer emitted its original EVIDENCE row and exited 0 without INVALID_COVERAGE_CHOICE. The configured setup ran under the install lock first. The temporary log directory was removed by an EXIT trap. This is the existing planned consumer, not a new validator or a test of model prose. No model recording was made, so the semantic choices remain explicitly unproven as the brief permits.

### F2 repaired — `03017ccc1`

Removed the build-verify route's obsolete `max_json_kb` input, deleted CLI option, threshold-driven split instructions, fixed-size report expectations, size-budget checklist item and large-JSON failure-recovery instruction. Its SKILL.md row no longer advertises the deleted input. Largest-JSON reporting remains, and no verifier or centralized-bundle prohibition changed.

Before: `Maximum allowed JSON file size (default: 200KB)`, `--max-json-kb 200`, `If any single JSON exceeds budget ... Split by page`, `Files > 200KB ... (SHOULD BE 0)`, and `No JSON files exceed size budget`.
After: Step 3 lists largest files using `verify-astro-data-granularity.js . --dist-root <dist-root>`; the report keeps `Largest JSON: [filename] ([size])`. Read the complete repaired route and checked the SKILL.md row. The budget no longer supplies a pass/fail or repair decision on that route.

Planned unchanged granularity self-test:

`check repair-granularity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-repair-granularity-1794944583263-1402688.log`

Read back with `akrogon log`. Large JSON passes, sizes print, and the centralized-bundle negative still fails inside the successful self-test. Subsequent changes before the final F2 commit remove only the remaining documentation checklist/recovery references and do not change that command's inputs, helper, fixtures or script.

### Scope and proof disposition

Each docs Fix has its own commit. No tests were added or changed, so no Test-Change trailer is needed. A dated implementation note was appended before the edits, naming criterion 3 and the design's removed-rule text requirement. No other plan text or design was changed.

The other done-criterion proofs retain their reviewed green evidence because their exercised files, helpers, fixtures, configs and commands are unchanged. F1 reruns criterion 3's affected record proof with the existing consumer; F2 reruns criterion 5's planned granularity self-test. The 404 and architecture sources are unchanged. No paid/live operation, grant consumption or external fixture was needed. No additional reusable Nit is held by B, and A's nonblocking cleanup Nits were left outside these repairs.

### Final verification

`akrogon verify` completed on committed head `03017ccc1b9ec8fc57b736b569fe3d261e93781f` with `verify leaf 03017ccc1b9ec8fc57b736b569fe3d261e93781f: green`.

`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-cheap-1794944647915-1403677.log` (read back with `akrogon log`; timing row exit 0). No merge_checks were run. Worktree is clean and the repair diff passes `git diff --check`. Both Fixes are repaired. Ready for merge.

## 2026-11-17 — Merge wake=red

Attempt: `576c557d-2e84-4f33-9bc1-544b2614b6a8`.
Rejected verify run: `28daa7e9-4c26-4387-b65e-11b310412ce8`.
Rebase target / merge-base: `90ce3d5eb9c9ece0e054c21fa18850f18e66b236`.
Tested head / applied top: `ec371f9e114679cbb3ced3c6c6922b2821ccefb6`.
Prior reviewed/repaired head: `03017ccc1b9ec8fc57b736b569fe3d261e93781f`.

The command applied the rebase. HEAD matches the supplied top, the worktree is clean, and merge-base with origin/main equals the recorded target. No fetch, rebase, product repair, commit or push was performed by this seat.

### Red command and cause

The authoritative merge receipt in `issues/verify-runs.jsonl` records the exact failing command as `bun run framework:verify`, exit 1, with configured setup exit 0. It ran through `akrogon verify --attempt 576c557d-2e84-4f33-9bc1-544b2614b6a8`. The receipt names `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names` and `(script) test:lead-trigger`.

Kept output, read through `akrogon log`:

`/home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-verify-1794945874947-1729357.log`

The configured cheap stage completed with exit 0. The core run completed with exit 1. These failures have direct causes in this leaf's diff, so they are not an unexplained base-red eligible for the unchanged-head retry/known-red path. No known-red exemption is claimed.

### F3 — Retired node runner is rejected by the verify-closure guard

Source: the real merge invocation above, comparing this leaf's package.json against the rebase target. The leaf deletes `test:sb-route-source` and its actual runner/fixtures as required by plan D1 and criterion 5.

Failure output: `missingNames: ["test:sb-route-source"]`; assertion at `.claude/hooks/tests/verify-aliases.test.ts:454`.

Trace: the guard's existing `runsOnlyDeletedFiles` at line 275 recognizes `bun` and `python3`, but the retired base command is `node .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js`. It therefore fails to recognize the legitimate deleted-runner case. The remaining coverage arrays (`missingCheap`, `orphaned`, `unwired`) are empty.

Consequence: the full merge suite refuses the requested check-24 removal even though its runner and fixtures were retired together. Preserve coverage for surviving test files. Correct the runner-recognition defect rather than restoring a deleted proxy or adding an unconditional allowed script name.

Narrow reproducer for A, run through akrogon run-check on the rejected head with the recorded base:

```
env AKROGON_BASE=90ce3d5eb9c9ece0e054c21fa18850f18e66b236 bun test --timeout=30000 --isolate ./.claude/hooks/tests/verify-aliases.test.ts
```

### F4 — Lead-trigger fixtures still expect pre-404 generator output

Source: `test:lead-trigger` in the real merge core suite. The unchanged fixture runner calls the generator this leaf changed, then checks exact emitted-page lists at `.claude/skills/dev-build-astro/test/lead-trigger/run.js:34,45,61`.

Failing output (all three cases):

```
shared-gtm generator report check failed: written=["src/pages/404.astro","src/pages/thank-you.astro","src/pages/form-error.astro"]
distinct-ga4 generator report check failed: written=["src/pages/404.astro","src/pages/merci/contact.astro","src/pages/merci/devis.astro","src/pages/form-error.astro"]
owned-none generator report check failed: written=["src/pages/404.astro","src/pages/info-thanks.astro","src/pages/form-error.astro"]
```

The arrays still omit the new default 404, and the fixture setup's `generated` lists and no-findings assumptions also predate its seeded route-local data. This contradicts criterion 4 and plan D3's unconditional 404 emission. A must adapt only the obsolete generator expectations/setup, preserving the lead-trigger behavior assertions and project-authored overrides. Narrow reproducer: `bun run test:lead-trigger` (expands to `node .claude/skills/dev-build-astro/test/lead-trigger/run.js`), through akrogon run-check. No full merge-suite reproduction is requested in check.fix.

### R1 — Additional remote-image diagnostic, not cleared

The same log also contains `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` under `test:remote-image`, followed by `remote-image: 1 assertion(s) failed`. This diagnostic is absent from the receipt's two extracted failure names. No remote-image product, fixture or helper path is changed by this leaf, and no base equivalence or flake judgment is established here. Do not report it as passing or known-red. If it remains relevant, A should use the narrow configured `bun run test:remote-image` and the lifecycle retry judgment, without widening to its live variant.

### Handed to A

- F3: repair the verify-closure guard's real retired-node-runner case alongside the leaf's legitimate check-24 removal.
- F4: correct the old lead-trigger fixture expectations/setup against criterion 4 / D3. Test-expectation corrections are an explicit check-issue repair exception, so B cannot make this correction at merge.

Record the rejected command, log, base and head above in the implementation report. Reproduce the affected commands on the rejected head, keep their red output, repair the tests/guard with cited sources and Test-Change trailers, then run the same narrow commands green on the repaired head. No product change is requested merely to satisfy stale expectations. The next merge attempt owns the full merge check rerun.

Disposition: check.fix. No green merge receipt exists for this top, and no merged --check or merged call was made. No operator action is required.

## 2026-11-17 — B re-check after check.fix

Reviewed base / rejected merge target: `90ce3d5eb9c9ece0e054c21fa18850f18e66b236`.
Prior reviewed rebased head / rejected top: `ec371f9e114679cbb3ced3c6c6922b2821ccefb6`.
Repaired head reviewed: `5b87a929bd1ddc5a024d63fc9cd058cd24d93968`.
Verdict: **ready**.

### Repair scope

Read the current brief, design, plan, implementation report and prior B handoff. The report records an opening refresh that was a no-op. Independently computed:

```
git range-diff 90ce3d5eb9c9ece0e054c21fa18850f18e66b236..ec371f9e114679cbb3ced3c6c6922b2821ccefb6 90ce3d5eb9c9ece0e054c21fa18850f18e66b236..5b87a929bd1ddc5a024d63fc9cd058cd24d93968
```

`check review-b-repair-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-review-b-repair-range-diff-1794946346864-2083090.log` (read back with akrogon log). All seven previously reviewed commits are unchanged. Only `de35ca3fba` and `5b87a929bd` are added. Reviewed their full eight-file diff, including fixture data and ignore entries. No main commits or unchanged product implementation were re-reviewed. The worktree is clean and the repair diff passes git diff --check.

No AREA.md or lesson history is changed. Read the hook AREA entry point and the existing finalize page/status-generator contract describing the affected fixture behavior. No documented product behavior changed in this repair.

### Findings closed

- F3 closed by `de35ca3fba`: the deleted-runner helper recognizes node as well as bun/python3. Added cases cover a deleted node target, a surviving node target and a mixed node/bun chain with a surviving target. Existing coverage assertions remain unchanged, including refusal to orphan surviving tests. There is no name-based exemption or restored proxy suite.
- F4 closed by `5b87a929bd`: all three lead-trigger projects include the unconditional 404 in generated-file cleanup and exact emitted-page assertions. Route-local fixture JSON satisfies each existing layout's required props without weakening no-findings assertions. The emitted page is ignored consistently with its sibling generated pages. Event attribution, consent, deferred GTM and authored-page preservation assertions remain unchanged.
- F1/F2's earlier repairs are unchanged in the range-diff.

### Red/green and current evidence

The implementation report identifies the rejected full command `bun run framework:verify`, its exit 1, named failures, run/attempt, rejected base and head. It then records the two narrow reproductions on that rejected head and the corresponding green reruns. Read the kept output for all four:

- `check fix-verify-aliases-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-fix-verify-aliases-red-1794946059463-2062137.log`: 29 pass / 1 fail, missingNames includes test:sb-route-source.
- `check fix-verify-aliases-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-fix-verify-aliases-green-1794946176768-2067752.log`: 30 pass / 0 fail / 222 assertions, including the three new node cases.
- `check fix-lead-trigger-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-fix-lead-trigger-red-1794946069104-2062314.log`: all three old emitted-page expectations fail while browser cases still run.
- `check fix-lead-trigger-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-fix-lead-trigger-green-1794946188431-2068041.log`: all three generation/build/browser cases plus deferred GTM complete and lead-trigger reports ok. The authored 404 data is consumed (written_data is empty) and the intended project-authored thank-you repair finding remains.

The commands are the narrow verify-aliases bun test invocation with AKROGON_BASE set to the rejected target, and `bun run test:lead-trigger`. These green outputs cover the final added cases and fixture data. No subsequent helper/fixture/test edit is evidenced by the repair diff or report. No suite, case or configuration was skipped or disabled, and no proof-command correction is needed. The test expectation changes cite the real rejected output and criterion 4 / D3.

Configured checks: receipt `b02f5331-9a16-4343-8f64-65f062ee033d` binds the exact reviewed head/tree to setup exit 0 and `bun run framework:verify:cheap` exit 0. Kept log `/home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-cheap-1794946237403-2070193.log` was read with akrogon log. This is the required leaf check, not a full merge-suite run. Prior unrelated criterion proofs remain applicable because the repair changes no product source, gate registry or proof helper they consume. The next merge attempt owns the full integration rerun.

### R1 corrected and closed

The report's claim that the cheap fresh-checkout verify reran remote-image is incorrect: that receipt lists only the cheap command, which does not contain test:remote-image. Its inconsistent label is also unnecessary. The separate `check fix-remote-image-red: 0 .../implementation/check-fix-remote-image-red-1794946071542-2063679.log` already proves the normal command succeeds.

Read that command's control/probe/normal-run output and the unchanged `test/remote-image/proxy-control.js`, `probe-ignore.js` and package script. The first script deliberately injects a build-time fetch, requires its child to exit 1, and prints `remote-image proxy control: attempted fetch rejected`. The probe then passes, followed by the normal run's `[PASS] no network attempts during build` and `remote-image: all assertions passed`. The failing diagnostic comes from that deliberate control child and is flushed into the kept stderr. It is expected negative-test output, not an unaccounted red, flake or known-red exemption. My earlier merge diagnostic did not distinguish the control from the normal run. No additional repair, paid/live operation or full-suite run is warranted for R1.

### Repair Test-Change trailers

Listed all new trailers below. F3's existing-file trailer cites the actual merge guard refusal and matches the added runner cases. F4's run.js trailer cites the observed extra 404 and matches criterion 4/D3. Its three new data files and three existing ignore-file trailers accurately describe the fixture changes. All matched old paths are covered, and no old behavior expectation is changed without that source.

`de35ca3fba`

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts runsOnlyDeletedFiles recognizes 'node' runner words — rejected merge run 28daa7e9 logged missingNames:["test:sb-route-source"] for the retired check-24 node runner
```

`5b87a929bd`

```text
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/run.js expected written lists include the unconditional 404 — rejected merge run 28daa7e9 logged report-check failures naming written=[404,...]
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/projects/shared-gtm/src/data/pages/404.json authored route-mirrored 404 data so findings stays clean
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/projects/distinct-ga4/src/data/pages/404.json authored route-mirrored 404 data so findings stays clean
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/projects/owned-none/src/data/pages/404.json authored route-mirrored 404 data so findings stays clean
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/projects/shared-gtm/.gitignore ignores generated 404.astro
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/projects/distinct-ga4/.gitignore ignores generated 404.astro
Test-Change: .claude/skills/dev-build-astro/test/lead-trigger/projects/owned-none/.gitignore ignores generated 404.astro
```

No new blocking defect was introduced by the repair. No Nit, operator action or missing proof remains. No covered operation was launched during this review. Move requested: merge.

## 2026-11-17 — Merge attempt 0d48f793, initial red assessment

Attempt: `0d48f793-a4e6-422c-a204-7e8e6688b30d`.
Applied top / tested head: `4f9cd10780cf0789ed15303728db7688f15fca6d`.
Rebase target: `d7797f48acdb6e4e0058dd5237e7d25f1629b242`.
Initial red run: `36517ff4-f398-4d0a-9094-d5823410a0e5`.
Exact failing command: `bun run framework:verify`, exit 1.
Log read through akrogon log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-verify-1794947026308-2085080.log`.

The receipt names two real tests: `c2: form-action block is a distinct finding` (expected true, received false at form-delivery/verify-form-delivery.test.ts:122), and `session-ended close refuses when a new file lands under a declared directory mid-window` (expected exit 1, received 0 at stop-excluded-worker.test.ts:746). Both runners completed their own summaries and exited 1. Prior leaf-related failures are absent.

HEAD matches the supplied applied top, merge-base with origin/main is the recorded target, and the worktree is clean. Examined the leaf's base-to-head path diff and both failing test inputs: the form test serves its own literal form/CSP fixture, and the stop test spawns a delayed file writer against its own declared-output directory. Neither uses the changed status generator, architecture verifier, gate descriptions or lead-trigger fixtures. The changed verify-aliases helper is local to its own test file. No touched file or plausible direct cause for either failure was found in this leaf. This qualifies for the lifecycle unchanged-head retry rather than a product repair or an immediate handoff.

Retry authorized by the lifecycle rule: run the same merge verify on the unchanged head using `akrogon verify --attempt 0d48f793-a4e6-422c-a204-7e8e6688b30d`. No paid/live grant or code change is involved. Outcome pending below.

### Unchanged-head retry result

`akrogon verify --attempt 0d48f793-a4e6-422c-a204-7e8e6688b30d` completed with exit 1 on the same head. Retry run `99f7b26d-133b-47e0-b9dd-c55d58093c1d` kept `/home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-verify-1794947688457-2434136.log` (read through akrogon log).

Both originally failing tests passed in the retry. The retry instead records one real failing title: `emitted code decode > an assembly-only finding needs a record to compile`, at `.claude/skills/write-satellite-content/test/finding-records.test.ts:213`. Its TypeScript subprocess produced empty output before Bun's 5000ms test timeout. The test runner still produced its own 924-pass / 1-fail summary and the full configured command completed with exit 1. This is a test timeout inside a completed runner, not a killed or incomplete verify run.

The leaf changes no write-satellite-content finding record, assembly source, type-check fixture or compile helper; the rebase range-diff shows all nine leaf commits equivalent to the reviewed branch (`check merge-rebase-range: 0 .../implementation/check-merge-rebase-range-1794947123308-2476098.log`, read back). The retry has no plausible cause in the leaf's diff. No repair or known-red exemption is inferred from the varying failure titles. Proceeding with the required `akrogon verify --attempt 0d48f793-a4e6-422c-a204-7e8e6688b30d --known-red` head/base comparison.

### Completed head/base judgment — merge refused

Known-red comparison command: `akrogon verify --attempt 0d48f793-a4e6-422c-a204-7e8e6688b30d --known-red`, exit 1, printed `verify known-red 4f9cd10780cf0789ed15303728db7688f15fca6d: fail`.

The command reused the completed red head run `99f7b26d-133b-47e0-b9dd-c55d58093c1d` and ran the same `bun run framework:verify` on base `d7797f48acdb6e4e0058dd5237e7d25f1629b242`. Base run `811f8499-52ee-427f-8d8c-72e68723d6bc` completed setup and the configured command with exit 0. Its receipt explicitly compares against that head run.

Base kept log, read with akrogon log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-verify-1794948340629-2746154.log`.

The base log shows `(pass) emitted code decode > an assembly-only finding needs a record to compile [1227.41ms]`. Both initial failing tests also pass on base. The head and base runners completed their own summaries, with no killed or incomplete whole-command run. The retry head's sole real failing title does not fail on base, so I cannot agree to any known-red cover. A green base never covers a red head. No base-red filing is due, and no green merge receipt exists for the top.

### F5 / Handed to A — Compiler proof times out in the full merge run

Realistic source: the configured merge suite's `test:satellite-content` invocation under the full parallel core runner on the applied top. Its existing `finding-records.test.ts` case invokes the TypeScript compiler against a linked fixture with one finding record removed, then requires the expected missing-record diagnostic. The relevant code and proof fixture are unchanged by this leaf, but the merge check is red and cannot be exempted.

Observed consequence: the retry runner reports the test timed out after 5000ms, kills its compiler child, receives empty compiler output, and fails the diagnostic assertion. The merge cannot proceed. This is a mechanical proof/runtime failure, not evidence that a product finding record is missing.

Rejected head: `4f9cd10780cf0789ed15303728db7688f15fca6d`.
Rejected base: `d7797f48acdb6e4e0058dd5237e7d25f1629b242`.
Exact failed full command: `bun run framework:verify`.
Failed test: `emitted code decode > an assembly-only finding needs a record to compile`.
Failure: `Expected to contain: "evidence_draft_missing"; Received: ""`, followed by `this test timed out after 5000ms` at `finding-records.test.ts:213`.
Red retry log: `implementation/check-verify-1794947688457-2434136.log` under this leaf.

A should investigate using the narrowest existing command, through run-check:

```
bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts
```

Keep the compile-time contract and diagnostic assertion. If the fix is a proof-command correction, use plan.synthesis's equivalence guard and record the original/new command and evidence. Do not rerun the whole merge suite in check.fix. Preserve the original two failing tests and their passing retry evidence rather than changing their expectations without a demonstrated defect. A narrow green alone does not make this rejected full run green; the next merge attempt owns the integration rerun.

No code, test, dependency, authorization or locked decision was changed by this merge seat. The worktree remains clean at the supplied top. No operator action, live/paid grant or broadcast is due. Disposition: check.fix under the current attempt; no merged --check, merged call or push was performed.

## 2026-11-17 — B re-check of F5 timeout repair

Base: `d7797f48acdb6e4e0058dd5237e7d25f1629b242`.
Prior reviewed/rejected merge head: `4f9cd10780cf0789ed15303728db7688f15fca6d`.
Reviewed repaired head: `23f5eca7a288589a2dd518b617c2e967fd873420`.
Verdict: **ready**.

Read the current brief, design, plan, implementation report and F5 handoff. Independently ran and read back `check review-b-f5-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-review-b-f5-range-1794948541153-3229493.log`: range-diff of `d7797f48..4f9cd107` against `d7797f48..23f5eca7` shows all nine old commits unchanged and only the timeout repair added. Reviewed that one-file diff. No AREA.md, lesson, config, product source or documented product behavior changed. Read the testing guide and the existing compiler-proof contract in the test file.

### F5 closed

`23f5eca7a` adds a shared `{ timeout: 120000 }` option to the two existing tsc-subprocess tests. The default 5000ms deadline demonstrably killed a compiler under the real parallel merge run. The new bound uses the repository's existing per-test SLOW pattern and remains limited to the two compiler cases. Commands, fixture mutations, cleanup, all diagnostic assertions and all other test budgets remain identical. No test is skipped or filtered, no product behavior is changed to satisfy the proof, and the finding-record completeness checks still require the same compiler errors.

This is a test-runner time-budget correction. The same 12 cases run under the same narrow command, `bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts`, before and after. There is no changed CLI proof command or corrected product expectation. The original failing compile mutation is still present in both compiler tests, which continue to assert nonzero tsc status and the deleted finding's diagnostic. The equivalence guard is satisfied by the unchanged compiler invocations, inputs and assertions, not by the name of a passing suite.

### Evidence checked

The report records the rejected merge command `bun run framework:verify`, rejected base/head, the real 5000ms timeout with empty compiler output and the failed head/base comparison. This is the actual red source, retained in `implementation/check-verify-1794947688457-2434136.log` and the preceding merge entry above.

Read both narrow logs through akrogon log:

- `check fix-finding-records-red: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-fix-finding-records-red-1794948409809-3067776.log`: 12 pass / 215 assertions on the rejected code. Despite its label this is green, as the report explicitly states. It confirms the defect was the parallel-run timeout rather than missing product records; it is not misrepresented as fail-first evidence.
- `check fix-finding-records-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-fix-finding-records-green-1794948436244-3096444.log`: all same 12 tests / 215 assertions pass with the corrected per-test budget. Both compiler cases actually ran. No further test/helper/fixture edit follows that run in the repair diff or report.

The recorded red full merge is the before evidence for this runner-bound correction. A product repair is not claimed, and no synthetic deterministic red was invented for an intermittent timing failure. The report correctly leaves the integration rerun to merge. The narrow green does not retroactively clear the rejected full run.

Configured checks: receipt `2fe3ff46-91ea-4fe1-ae3d-646dbc9e33c5` binds exactly `23f5eca7a288589a2dd518b617c2e967fd873420` to setup exit 0 and `bun run framework:verify:cheap` exit 0. Read its kept output via akrogon log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/architecture-proxies/architecture-source-checks/implementation/check-cheap-1794948475507-3111866.log`. No full merge suite was rerun during review. Earlier criterion proofs remain applicable because their exercised product files and inputs are unchanged.

### Test-Change trailer

```
Test-Change: .claude/skills/write-satellite-content/test/finding-records.test.ts both tsc-subprocess tests take a 120s timeout — merge retry run 99f7b26d timed out at 5000ms with empty compiler output on the same unchanged code the narrow run passes
```

Accepted. It names the exact changed old test file and the actual rejected-run source, and describes the complete change. No unrelated test expectation changed. Earlier trailers were already reviewed and are unchanged.

The repair diff passes git diff --check and the worktree is clean. No new blocking defect, reusable Nit, missing proof, operator action or covered operation remains. F1–F4 and R1's earlier dispositions are unchanged. Move requested: merge, whose next attempt owns the full integration rerun.
