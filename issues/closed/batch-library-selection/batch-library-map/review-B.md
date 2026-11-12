# Review B: batch-library-map

Date: 2026-11-11. Phase: `check.review`, initial blind review.
Base: `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc`.
Reviewed head: `3877c9534c6ad7d61ddd30a9df04033853fcac4f`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Read the installed check-issue skill and its ponytail, lifecycle and lesson references, registered configuration, authoritative leaf brief, design, plan and implementation report before reviewing all 22 changed files. The authoritative open tree contains one matching leaf. No peer review was read and no peer was contacted.

The builder now uses the parent's always libraries followed by each selected subroutine's libraries. Existing selection supplies both unit-type and repair subroutines, and the existing Set preserves first-met order while removing duplicates. Empty batches select always only. Non-batch selection and parents without context_loading keep their existing branches. Replay uses the same selection. All nine worker declarations and affected fixture declarations lose the old key. The Astro map changes match the planned entries and inventory addition. No unrelated runtime surface changed.

Traced the real consumers through buildSlotRender, handoff admission, batch-size-fit's probeFit/fitSlot and batch-lane's staged publication. The empty probe now measures always only, and the candidate render measures selected libraries before publication. Existing finally blocks remove both fitting and publication staging directories. Current tests exercise both refusal reasons and absence of published handoffs and fitting leftovers.

Opened docs/reference-index.md, .claude/skills/AREA.md and the injection and Default-Load Libraries sections of .claude/workflow/orchestrator/handoff-schema.md. The worker SKILL.md Work sections already describe parent-provided libraries. The general route description remains applicable to routed non-batch runs. The internal empty-batch probe exception is established by this leaf's brief, design and tests. Coverage is regenerated and checked. No AREA.md changed and no affected index pointer was deleted.

## Verification

The report's committed head bb243aa0d1 and reviewed head have identical trees. The final 3877c9534c commit contains only a coverage Test-Change trailer. However, timings show the earlier blm-tests-final and byte comparisons preceded the final Astro inventory formatting change. I did not rely on the report's attribution of that test run to bb243aa0d1. I reran all planned affected tests, both exact render comparisons and the coverage scan on the reviewed head to close that evidence gap.

Current kept result:

`check blm-review-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-library-selection/batch-library-map/implementation/check-blm-review-current-1794417931071-1863529.log`

Read back with akrogon log. The command first ran the configured frozen install under the repository install lock, then:

```sh
bun test ./.claude/hooks/tests/batch-library-map.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts ./.claude/hooks/tests/context-paging-walk.test.ts ./.claude/hooks/tests/slot-render.test.ts ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/handoff-fit.test.ts ./.claude/hooks/tests/step-commit.test.ts
bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json | cmp - /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-library-selection/batch-library-map/implementation/base-render-assemble.txt
bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1 .claude/hooks/tests/fixtures/writer-proof/recordings/extract/handoff.json | cmp - /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-library-selection/batch-library-map/implementation/base-render-extract.txt
bun .claude/hooks/tests/scan-context-loading.ts --check
```

The shell used `-euo pipefail`. Result: 116 pass, zero fail across seven files, both cmp commands exit zero, scan PASS for 100 skills. This proves criteria 1–9 on the reviewed head, including repair selection, mixed check kinds, empty batches, removal scans, three MATCH replays with empty TMPDIRs, paging and oversized-library refusal. No planned tests, cases or runner configuration were skipped, filtered or disabled in the product diff. The intentional deliberate-break run alone filtered to the criterion-4 case.

Reviewed the kept base-red log `implementation/check-blm-tests-base-1794417455888-1062089.log` and the deliberate-break log `implementation/check-c4-deliberate-break-1794417691722-1505640.log` through akrogon log. The former shows the relevant new outcomes failing before the product change. The latter restores the obsolete batch-wide output through targets.full and makes universal show all six packs, turning its test red. Although D7 proposed the removed batch.libraries expression, targets.full supplies the same six-pack regression after removal of that key. This is an equivalent deliberate behavior break, not a replacement of the planned tests or criterion proof command.

Configured checks have an existing green akrogon verify result: timings run `5476b190-b06d-4501-bab2-1fbf97119476`, cheap exit zero, log `implementation/check-cheap-1794417797525-1646092.log`, read through akrogon log. That run follows bb243aa0d1 and covers the identical reviewed tree. The earlier skills:scan size failure was caused by this leaf and repaired by bb243aa0d1. No known-red exception is needed. No full configured check set or merge_checks was launched during this review.

Criterion 10 was independently checked against base worker frontmatter, current actual rendered library headers, and statSync file byte sizes. Kept result:

`check blm-review-bytes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-library-selection/batch-library-map/implementation/check-blm-review-bytes-1794417977793-2031889.log`

Read back with akrogon log. Values match the implementation report:

| Case | Before | After |
|---|---:|---:|
| Assemble create | 84,102 | 84,102 |
| Extract create | 35,793 | 35,793 |
| Universal check | 32,535 | 0 |
| Quality-criteria check | 32,535 | 0 |
| Category-rules check | 32,535 | 32,535 |
| Typed site-annotations repair | 84,102 | 84,102 |
| Untyped site-annotations repair | 84,102 | 54,340 |

These are selected file bytes, separate from whole-render comparisons. No token claim is made. Base-to-head changes no library file contents, so measuring those same files on the current tree also measures their base sizes.

## Test-Change trailers

Inspected every trailer in base..HEAD against its cited source and the installed akrogon src/test-files.ts path rule, which includes all tests/ and fixtures/ descendants, including Markdown coverage. All old-test changes preserve assertions or have the brief's explicit replacement source.

| Commit | Trailer path | Source and judgment |
|---|---|---|
| cd561bfbd4 | .claude/hooks/tests/batch-size-fit.test.ts | Brief 6 and 8 move the fat library to always and add selected-entry refusal. The shared-overhead assertion remains intact. Accepted. |
| cd561bfbd4 | .claude/hooks/tests/context-paging-walk.test.ts | Brief 6 removes the old field and walk entry. The parent's inventory and map retain declared-file coverage. Accepted. |
| cd561bfbd4 | .claude/hooks/tests/slot-render.test.ts | Brief 6 removes synthetic libraries: []. No assertion changed. Accepted. |
| cd561bfbd4 | .claude/hooks/tests/step-commit.test.ts | Brief 6 removes synthetic libraries: []. No assertion changed. Accepted. |
| cd561bfbd4 | .claude/hooks/tests/batch-scripts.test.ts | Brief 6 removes synthetic libraries: []. No assertion changed. Accepted. |
| cd561bfbd4 | .claude/hooks/tests/handoff-fit.test.ts | Brief 6 removes synthetic libraries: []. No assertion changed. Accepted. |
| cd561bfbd4 | .claude/hooks/tests/fixtures/size-fit/size-fit-batch/SKILL.md | Brief 6 deletes the old declaration. The parent retains the same pad. Accepted. |
| cd561bfbd4 | .claude/hooks/tests/fixtures/size-fit/size-fit-parent/SKILL.md | Brief 6 and 8 place size-pad.md on always, preserving probe and candidate bytes. Accepted. |
| 82553fed3 | .claude/hooks/tests/batch-library-map.test.ts | Live dev-extract-batch batch.reads.repair contract supplies missing synthetic keys. The shape regex excludes subroutine-target tokens ending in -batch, which are not batch keys. No expectation weakened. Accepted. |
| 82553fed3 | .claude/hooks/tests/batch-size-fit.test.ts | Comment rewording prevents the removal scan from treating discussion of the deleted spelling as a reader. No assertion changed. Accepted. |
| 82553fed3 | .claude/hooks/tests/fixtures/size-fit/size-fit-parent/SKILL.md | Same obsolete-spelling prose correction, with behavior unchanged. Accepted. |
| 3877c9534c | .claude/hooks/tests/context-loading-coverage.md | Brief 9 explicitly requires scanner regeneration. The current scan proves the generated file matches. Accepted. |

The new test file exercises real builder and CLI boundaries without mocking the unit under test. Existing regression assertions remain. All changed tests and their fixtures have a current green run in blm-review-current.

## Limits and operations

The design explicitly excludes a model call and does not claim check-worker judgment quality is preserved. The recorded disagreement therefore remains a stated limit, not an implementation defect. No live or paid operation was launched. readiness.yaml grants and retained resources are empty. Leaf logs and timing records describe local checks only, so there is no covered-operation count or fixture cleanup to reconcile. The local proof processes completed normally, scratch files were removed, and git status remains clean. No code was edited or committed in check.review. No reusable Nit remains to record as a lesson.

## Merge attempt d81a7039-fd9b-4a3a-8b71-04013b66be48, 2026-11-11

The command applied the rebase onto `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`. Prior reviewed head: `3877c9534c6ad7d61ddd30a9df04033853fcac4f`. Applied and tested top: `c4c0a819c9e88c80cd15e2d2ac2a6574bd8d4cc6`. Working tree is clean. My range-diff of old-base..reviewed-head against rebase-target..applied-top shows all four commits unchanged. No fetch, rebase or code repair was needed.

The automatic land run's verify `aca981e4-1297-4767-b0fd-9196ae7b351e` failed. The exact configured command was `bun run framework:verify`, invoked through `akrogon verify --attempt d81a7039-fd9b-4a3a-8b71-04013b66be48`. Kept result: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-library-selection/batch-library-map/implementation/check-verify-1794418955737-3100564.log`, inspected with akrogon log.

Its failing unit is `test:satellite-network`, command `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`. Five cases in chain-capture-font-gate.test.ts failed: missing visible glyphs, unused fallback, valid used font, corrupt bytes, and unused face. The recapture case in chain-capture-refresh.test.ts also failed. Representative output: `Timeout: Target.getTargets`, `send: Target page, context or browser has been closed`, `net::ERR_ABORTED`, and `evaluate: Target page, context or browser has been closed`. The runner completed with 187 pass and 6 fail in that unit and framework:verify exited 1.

The failing tests call assertSiteFonts and collectSiteEvidence directly through capture-chain-evidence.ts and the renderer, not the changed context builder. Neither tests, capture/browser implementation nor their fixture inputs are in the leaf diff. The 22-file rebased diff holds no plausible cause for these browser errors. Under the lifecycle rule for a red with no leaf cause, I launched one unchanged-head retry: `akrogon verify --attempt d81a7039-fd9b-4a3a-8b71-04013b66be48`. Its result remains pending here until completion. No test expectation or runner scope was changed.

Retry completed green: verify run `f7b9a4f0-fa60-4660-98e2-897269f7260d`, same command, arguments, scope, base and head. Kept result: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-library-selection/batch-library-map/implementation/check-verify-1794419341263-3750242.log`, read through akrogon log. All six previously failing browser cases passed, satellite-network completed with 193 pass and zero fail, and framework:verify:core completed with exit zero. Disposition: **inconsistent** first run, green unchanged-head retry. No known-red claim or filing is warranted. No product code, expectation, dependency or runner change was made. The completion owner's ISSUE.md and its sole leaf brief were gathered before landing.

`akrogon phase batch-library-map merged --slot B --check --attempt d81a7039-fd9b-4a3a-8b71-04013b66be48` returned `ok`, recording the verified top and accepting the trailer and merge gates.
