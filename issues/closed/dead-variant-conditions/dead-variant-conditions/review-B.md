# Review B: dead-variant-conditions

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`.
Reviewed head: `3f38e5bd8b023d31444c2c0af5bd1d71a9536728`.
Verdict: **ready**. No Fixes, Nits, or operator actions.

## Scope and contracts

Read the brief, design, plan, implementation report, reference index, skills/hooks area entry points, skill-shape contract, and handoff-schema receiving-contract documentation. Inspected the complete base-to-head diff and affected resolver, validator, receiving-manifest, scanner, and test-harness paths. Did not read the peer's review or contact the peer.

- C1: The diff deletes exactly 6 write-content, 7 dev-build-astro, 1 design-create-design-system, and 9 dev-lens-connector dead variants. The blueprint variant is unchanged. Emptied variants keys and the connector's emptied inputs block are removed. No receiver changes or context-loading-map changes occur. Connector Startup step 4 now points at every selected subroutine's own front matter inputs, as D3 requires.
- C2: Receiving contracts remain owned by route subroutines. `resolveReceivingManifest` selects the first route entry's manifest, with the documented skill-manifest behavior when no receiving inputs exist. The validator rejects both handoff.subroutines and inputs.subroutines. The connector's doctor and provision manifests and the design-system apply-change and content service-page manifests corroborate the retained receiver ownership.
- C3: The four manifests remain valid. dev-build-astro loses 39 lines and remains within its 500-line limit. Only the four owned skill documents and the planned test file changed. No AREA.md changed. No documented behavior changed beyond correcting the connector's stale input pointer and deleting unreachable declarations.

## Verification evidence

Read the cited logs through `akrogon log`. Existing evidence is current, so no check was rerun.

| Proof | Kept result under implementation/ |
|---|---|
| C1 when-key listing | `check c1-when-grep: 0`, `check-c1-when-grep-1795009222386-3050655.log`. Only dev-build-astro's blueprint condition remains. |
| C1/C2 focused cases | `check test-dead-variants-green: 0`, `check-test-dead-variants-green-1795009228619-3054579.log`. Both planned cases pass. |
| Manifest validity | `check manifest-validity: 0`, `check-manifest-validity-1795009246373-3081009.log`. Four empty error lists. |
| Skill shape and line limits | `check skills-scan: 0`, `check-skills-scan-1795009246809-3081954.log`. 98 compliant, zero failures or regressions. |
| Complete planned binding test file | `check bindings-test-full: 0`, `check-bindings-test-full-1795009250567-3086608.log`. 26 pass, zero fail, including both new cases. |
| Configured checks | Verify receipt `be0f7dce-1761-4910-8bf8-e9fee53d4b76` in `issues/verify-runs.jsonl` names the exact reviewed SHA and tree `48bc7cc5bf99265fbca1f6791df3a2194fd571ce`. Setup and cheap exit 0. `check cheap: 0`, `check-cheap-1795009283794-3095762.log`. |

The natural-red logs `check-test-manifest-dead-variants-1795008984939-2904633.log` and `check-test-scan-dead-variants-1795008985682-2904870.log` show the forbidden subroutines key and four undetermined design_system_path findings respectively. The earlier missing-js-yaml attempt is not criterion evidence; installation and the completed red/green runs supersede it. Worker greps returning 1 mean no match, not failing configured checks.

The test file was committed at `99071519e5` before implementation, and its committed blob remains the frozen blob `ed0d5cd4d4f8945f8e072357f5e6be03148ff749`. All head proofs ran after the final product commits. No later test, helper, fixture, runner, configuration, or lockfile change invalidates them. No planned test was skipped, disabled, or replaced. The focused run filters to the two cases, while the separate planned full-file run exercises all 26. No proof-command correction was recorded or needed.

## Binding comparison

Independently compared the JSON arrays returned in the saved base and head scans, rather than relying on counts alone:

- Base `check binding-scan-base: 0`, run `96281139-c97c-469d-b060-df8be42de38e`, `check-binding-scan-base-1795008746616-2860068.log`.
- Head `check binding-scan-head: 0`, run `54bb383b-0301-4f60-a37d-11843cd93945`, `check-binding-scan-head-1795009234832-3061078.log`.

| Returned array | Base | Head | Exact difference |
|---|---:|---:|---|
| classes | 185 | 181 | Four design_system_path producer entries removed. |
| walkFindings | 6 | 2 | Four matching PRODUCER_PHASE_AFTER, producer-only-later, undetermined entries removed. |
| violations | 0 | 0 | None. |
| blockedFindings | 0 | 0 | None. |
| operatorFindings | 2 | 2 | None. |
| compositionFailures | 0 | 0 | None. |

For both removed sets, the exact blueprint/phase/route/key/class-or-code/producer prefixes are:

```text
landing-pages/advertising-landing-page|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
website/ecommerce-website|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
website/local-business-website|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
website/national-brand-website|design-system|default|design_system_path|producer / PRODUCER_PHASE_AFTER|design-create-design-system
```

Every head array has zero added entries. Both excluded active content_path operator findings remain unchanged. The selected-phase and producer filtering matches D5 and the live scanner's blueprint-resolution boundary. The eight removals are exactly the dead design-system variant branches named by C2.

## Test-Change trailers

The only trailer in `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4..HEAD`, on `99071519e5d8f63e90e5dfa684871439d3aa95c6`, is:

```text
Test-Change: .claude/hooks/tests/producer-consumer-bindings.test.ts adds two live cases for the dead-variant-conditions done-criteria; no existing expectation changed
```

The path matches `src/test-files.ts` by both its tests directory and .test.ts basename. The cited brief outcomes C1 and C2 justify the two new cases. Existing assertions, fixtures, and expected outputs are unchanged. The import additions expose the existing real registry, front-matter, path, and selectable-phase boundaries. The tests call the real scanner and manifests without mocking the unit under test or judging model-written prose. Startup wording is reviewed by this seat, as planned.

## Grants and lessons

The plan declares no paid or live operations. Leaf check logs and the matching issues/timings.jsonl entries contain only local checks, including worker probes. No covered launch, count line, grant overrun, abandoned capture pair, or unexplained paid activity was found. No lessons were removed, and this review holds no reusable Nit requiring a lesson entry.

## Merge 2026-11-18: red verification, handed to A

Attempt: `4555a2e5-2457-4bf4-a8bc-c1167c97d862`.
Rebase target: `e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e`.
Prior reviewed base/head: `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4` / `3f38e5bd8b023d31444c2c0af5bd1d71a9536728`.
Applied and tested head: `756a31333181643e22b0c88d316c1057b8d69368`.
Tree: `8a53af21ce9d1e05b6540b65d9b211fd43aa754c`.

The command had already applied the rebase. Worktree is clean. Independently ran `git range-diff 2f1ce72a0d4d544b6ef000ca03840a94aa4585e4..3f38e5bd8b023d31444c2c0af5bd1d71a9536728 e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e..756a31333181643e22b0c88d316c1057b8d69368`: all four commits are equivalent (`=`), with no changed patch or conflict resolution.

The land run invoked `akrogon verify --attempt 4555a2e5-2457-4bf4-a8bc-c1167c97d862`. Receipt `927ae84d-d09f-4fc4-8251-e3e3019a8867` records setup 0 and the configured merge command **`bun run framework:verify`**, exit **1**. Read its kept output with `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/dead-variant-conditions/dead-variant-conditions/implementation/check-verify-1795020384769-3726075.log`. The runner completed normally, reporting 14 failed hook tests. The receipt in `issues/verify-runs.jsonl` lists every failed title. No merge gate or push was attempted by this seat.

### Findings

- F1: The gate-test fixtures omit the receiving subroutine manifests. Source: the normal full verification runs `deferred-gates-enable.test.ts` and `gate-route-binding-live-list.test.ts`, whose setup copies dev-build-astro's SKILL.md without its subroutines. `executeVerificationGates` obtains types through `loadDeclaredArgTypes(skillDir)`, which normally reads skill and subroutine declarations. Removing the dead skill-level project_path variant exposes the fixtures' missing declaration. Today twelve tests fail before the intended gate can run, with `GATE_INPUT_UNBOUND: gate "schema-conformance" arg 0 placeholder "project_path" is undeclared` or the equivalent lighthouse-floor diagnostic. The real receiving procedures still declare project_path. This blocks the configured merge check. Repair the fixtures at their real manifest boundary without restoring dead variants or weakening the functional gate expectations.
- F2: The object-input debt snapshot retains a deleted declaration. Source: `validate-handoff-schema.test.ts`, test `input-manifest-vocabulary > live manifests carry no unlisted type: object inputs`. Deleting the connector's dead variants removes its skill-level gallery_presentation object declaration. The retained known-defect entry now fails the stale-entry assertion: `Stale KNOWN_OBJECT_INPUT_DEFECTS entries (remove them): dev-lens-connector:gallery_presentation`. This blocks the configured merge check and needs a cited expectation correction based on brief item 2.
- F3: The manifest conflict lint treats independent receiver requirements as new skill-level conflicts after dead-variant deletion. Source: `validate-handoff-schema.test.ts`, `requiredOptionalConflicts` and test `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts`. Its skillRequiredKeys included dead variants, which previously exempted these fields. Deleting those branches now reports 26 entries: nine dev-build-astro entries involving component_map, offer_slug, mockup_path, and annotations_path, plus unit_spec_path on seventeen write-content unit procedures. The error begins `New subroutine-required keys the owning skill marks optional: dev-build-astro/phases/component-build:component_map`. The documented receiving-procedure contract permits procedure-specific required inputs. A must reconcile this lint/expectation with that contract and brief items 1 and 3, preserving the actual receiver requirements and the deletion. The full failing list is in the kept log at lines 9654–9680. This blocks the configured merge check.

### Disposition

These failures have direct causes in the leaf's deletions, so they do not qualify for the unrelated-red retry or known-red procedure. A second full verification would repeat the same manifest/fixture problems without a repair. No code, test, expectation, or locked decision was changed by B.

Handed to A: F1–F3, together with the red merge receipt. Test expectation corrections belong to A under the merge skill's repair exceptions. The narrow reproducing command is `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/deferred-gates-enable.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts`, run through `akrogon run-check`; A must retain its rejected-head red evidence and repaired-head green evidence in implementation/report.md. This is a reproduction target, not a replacement for the configured full merge check or the planned criterion proofs.

Requested phase result: `check.fix` under this attempt. No covered operation or paid/live launch occurred in this merge pass.

## Re-check 2026-11-18: check.fix repairs

Repair base (rejected rebased head): `756a31333181643e22b0c88d316c1057b8d69368`.
Integration base: `e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e`.
Reviewed repaired head: `f791979bf8236f06301d1f564a7b04a2fac22068`.
Verdict: **ready**. F1–F3 resolved. No new Fixes, Nits, or operator actions.

Read the current skill/references, brief, design, plan and repair report before inspecting the repair. The report records a post-repair refresh with the same integration base. Independently computed `git range-diff 2f1ce72a0d4d544b6ef000ca03840a94aa4585e4..3f38e5bd8b023d31444c2c0af5bd1d71a9536728 e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e..f791979bf8236f06301d1f564a7b04a2fac22068` through run-check: the original four patches remain equivalent and exactly three repair commits are added. Evidence: `check review-repair-range-diff: 0`, `implementation/check-review-repair-range-diff-1795020823880-138951.log`, read back with akrogon log. Reviewed those three added commits only, excluding main's commits.

### Finding resolutions

- F1 resolved by `06070be4af` and `535fa1cdbe`. Each affected fixture now links the real dev-build-astro subroutines directory. `loadDeclaredArgTypes` reads those manifests, so the fixtures again provide the project_path declaration that real dispatches use. Gate execution, expected gate order, and negative assertions remain unchanged. The existing teardown removes the temporary fixture, not the linked source directory.
- F2 resolved by `f791979bf8`. Only the removed skill-level gallery_presentation object-debt entry is deleted. The publish/restyle subroutine entries remain, matching the actual declarations and brief item 2.
- F3 resolved by the same snapshot commit. The 26 added entries match the rejected scan's complete list: nine dev-build-astro and seventeen write-content entries. These requirements already existed in receivers; deleting dead variants merely exposed their skill-optional classification to this lint. The change records those exact existing cases without disabling the rule, stale-entry check, or unlisted-entry check. Brief items 1–3 and the documented receiving-procedure contract justify this expectation update. No receiver or product manifest was changed during repair.

Reopened `.claude/docs/validation.md` and the receiving-manifest section of `handoff-schema.md` and traced the gate binder's declaration loader. No documented behavior changed. No AREA.md, documentation, lesson line, runner configuration, or locked brief/design decision changed in the repair.

### Current verification

The implementation report carries the rejected command `bun run framework:verify`, exit 1 and its failure summary, rejected base/head, the exact three-file narrow reproducing command with arguments, rejected-head red result, repaired-head green result, and unchanged refreshed base. This is a fixture/snapshot repair, not a proof-command correction or product behavior change.

Read the following kept logs through `akrogon log`; all paths below are under `implementation/`:

| Evidence | Result |
|---|---|
| `check-checkfix-repro-red-1795020607772-4177306.log` | Rejected-head reproduction: 316 pass, the same 14 fail, 330 tests across the three named files. |
| `check-checkfix-repro-green-1795020694333-74666.log` | Same command after repair: 330 pass, zero fail. All fourteen formerly failing titles pass, including the functional negative gate cases. |
| `check-c1-when-grep-1795020729153-95980.log` | Only the unchanged blueprint condition remains. |
| `check-binding-scan-head-1795020736434-99187.log` | Independently compared its arrays against the saved base scan: exactly the same four class and four undetermined-finding removals recorded above, zero additions, and both excluded operator findings unchanged. |
| `check-manifest-validity-1795020742759-101047.log` | Four empty error lists. |
| `check-skills-scan-1795020743087-101163.log` | 98 compliant, zero failures or regressions. |
| `check-bindings-test-full-1795020744211-101257.log` | All 26 planned binding tests pass, including the two criterion cases. |
| `check-cheap-1795020775250-102775.log` | Configured leaf verification command completed successfully. |

Receipt `87f1d416-b90f-4879-9cfb-8bd613d2f99d` in `issues/verify-runs.jsonl` binds setup 0 and cheap 0 to the exact repaired SHA and tree `8471b36bc1b23e492cf80e63a97ad5d7e19b2d54`. The original criterion test remains unchanged. The repair report identifies the current runs after the final test edits, and the committed repair diff agrees with those runs. No planned test, assertion, helper, or fixture was subsequently changed or disabled. The full merge suite has not been rerun in this review; merge owns that check.

### Repair Test-Change trailers

All three changed paths match `src/test-files.ts`. The original planned-test trailer is unchanged and was judged above. The added trailers in the integration-base-to-head range are:

```text
Test-Change: .claude/hooks/tests/deferred-gates-enable.test.ts adds a subroutines symlink so the fixture exercises the real receiving-contract boundary; no expectation changed (finding F1: GATE_INPUT_UNBOUND project_path on 12 gate tests)
Test-Change: .claude/hooks/tests/gate-route-binding-live-list.test.ts adds a subroutines symlink so the fixture exercises the real receiving-contract boundary; no expectation changed (finding F1: GATE_INPUT_UNBOUND project_path)
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts removes one stale debt entry and lists 26 debt entries newly visible after the leaf's dead-variant deletion (findings F2/F3, brief items 1-3); no expectation changed
```

The F1 trailers cite the real gate-fixture failures and accurately describe fixture-only changes. The F2/F3 trailer explicitly describes the snapshot expectation changes and cites their brief outcomes and rejected scan; its final phrase leaves the assertion code unchanged. Judged by substance, it supplies the required source and reason for all changed expected entries.

No covered operation, paid/live launch, count overrun, or cleanup obligation was introduced. No reusable Nit is held. Only the independent range comparison was newly run by this seat; current passing evidence made further test reruns unnecessary.

## Merge 2026-11-18: attempt 52c3feb7, unrelated timeout retry

Attempt: `52c3feb7-46e7-4aee-83e1-39b29ab69e40`.
Rebase target: `e5f8edf389f225d0588e51449fb39f9e35b9945c`.
Prior reviewed base/head: `e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e` / `f791979bf8236f06301d1f564a7b04a2fac22068`.
Applied and tested top: `fbc38bcc002140c2a71ec3e4c425aec7c4e1c8f5`.
Tree: `59e33c01dde7248338f8241bb4b19d893d66c194`.

The worktree is clean. Independently inspected range-diff: all seven previously reviewed commits remain equivalent after the command-applied rebase. No new patch or conflict resolution appeared.

Land receipt `319941f3-05c3-402c-93ea-80f5ba7c1e7e` records `bun run framework:verify`, exit 1, with exactly one failing test: `check-site-design render coverage > a sticky-declared package with a sticky or fixed header rule passes`. Read its kept log through `akrogon log implementation/check-verify-1795024240962-1326442.log` (absolute leaf path used). Output reports expected status 0, received 1 at check-site-design.test.ts:190, and `this test timed out after 5000ms`, elapsed 5595.60ms. The test runner finished with its own summary (238 pass, 1 fail in that suite); the full command completed normally.

The test builds temporary site-package CSS/chrome fixtures and invokes check-site-design.ts three times. The leaf changes no site-design script, renderer, fixture, dependency, test runner, or timeout. Its eight changed files are the four dead-variant skill manifests and four hook-test files already reviewed. No plausible causal path connects those declarations to this isolated rendering test. This qualifies for the lifecycle unrelated-red retry, not a product repair.

Retrying `akrogon verify --attempt 52c3feb7-46e7-4aee-83e1-39b29ab69e40` on the unchanged applied top. Result pending below. No source or expectation was changed.

Retry result: **green**, receipt `a80608e2-a202-47a6-ba45-787b952327f8`, exact same SHA and tree as the red run. Setup 0 and `bun run framework:verify` 0; kept output `implementation/check-verify-1795024989306-1828999.log`, read through akrogon log. The previously failing sticky/fixed-header test passed in 988.95ms, the site-design group passed all 239 tests, and hooks:selftest passed 5514 tests with zero failures. All verification groups completed normally. Classify the initial timeout as **inconsistent**, retaining both red receipt `319941f3-05c3-402c-93ea-80f5ba7c1e7e` and this green receipt. No known-red cover or base-red filing applies to a green retry.

Collected the completion owner's ISSUE.md and sole leaf brief. No epic or sibling brief belongs to this standalone issue. The retry terminal finished with exit 0 and was removed. No source, test, timeout, dependency, or expectation changed in this merge pass. Proceeding to the merge gate and command-owned push under the same attempt.

`akrogon phase dead-variant-conditions merged --slot B --check --attempt 52c3feb7-46e7-4aee-83e1-39b29ab69e40` returned `ok`, accepting the tested head and trailers. The completion-owner brief has been read, and broadcast dependencies are installed. Invoking the command-owned merge/push next.
