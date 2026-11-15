# Review B: phase-contract-tables

- Date: 2026-11-13
- Phase: check.review, initial blind review
- Base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`
- Reviewed head: `98ad29994948a008feb50b750cec1397f5935f98`
- Verdict: **fix**
- Scope: whole initial diff. No peer review read or peer coordination. No code edits or commits.

## Fixes

### F1: Remove the remaining instruction about deleted contract artifact cells

Location: `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md:140`.

The instruction still says “do not place unresolved `<run-id>` templates in contract artifact cells.” This diff only removes “Phase Contracts” from that sentence. The base text identifies those cells as the Phase Contracts table's artifact columns, and the same diff removes their entire table. This is still an instruction about authoring the retired table, with its name removed.

Real source and consequence today: an author updating the campaign blueprint's Browser Run Recording Evidence follows an instruction to populate artifact cells that no longer exist. The required authoring-duty deletion is incomplete even though the name-based sweep passes.

Contract hit: brief criterion 4 and design 5a require deleting the tables **and** their authoring duty. Remove the obsolete artifact-cell clause while keeping the statement that the runtime `PCC-DLPR-009` handoff supplies resolved recording paths.

Evidence: `check review-b-surface-audit: 0 implementation/check-review-b-surface-audit-1794603264918-4043713.log`, read back with `akrogon log`, records the base/current sentence and absence of its table. The other blueprint edits match whole-section deletion plus the two planned journey-strategy prose corrections.

### F2: Complete the equivalence proof for corrected T06

Locations: `implementation/report.md:23`, `:31`; `.claude/hooks/tests/scan-section-shape-alignment.test.ts:125`.

The correction's reason is valid: `scanFixtures` reports an observed `SECTION_SHAPE_MISMATCH` in `fixture_results`, and only unexpected findings become a blocking `FIXTURE_EXPECTATION_MISMATCH`. Commit `3d05612642` changes the fixture's expected findings to an empty list and asserts that actual boundary. The corrected eight-test run is green.

However, the report invokes the plan-issue proof-correction rule without its required evidence that a deliberate break still fails the corrected test. The planning red is an unrelated missing-blueprint `ENOENT`. The worker red is the old test expecting exit 1 for a fixture that correctly expects its mismatch. Neither runs the corrected test against a broken shape detector. There is no such kept run among the leaf's logs or timings.

Verification consequence today: criterion 3's changed proof lacks the equivalence guard required to accept that correction. This is a material verification gap, not a claim that the preserved scanner is broken.

Required action: A records a temporary deliberate break of the actual section-shape mismatch detection, shows the corrected T06 red through `akrogon run-check`, restores the source, and records the restored planned test command green. Add the correction's unchanged command, old/new fixture/assertion semantics, reason, and red/green evidence beside criterion 3 in the report. Keep the current correct assertions. This is a proof-correction/evidence item for A under the check.repair exception.

Read-back evidence:
- `check-t06-mismatch-red-1794602405480-3383195.log`: T06 throws `ENOENT` from `validateBlueprintRows`.
- `check-u1b-test-1794602572378-3557927.log`: the uncorrected T06 fails “Expected exit 1, got 0”.
- `check-t06-corrected-1794602843206-3733924.log`: 8 pass, 0 fail after the correction.

## Verification and contract audit

1. **V1:** Read brief, design, full plan and implementation report, the check-issue references, the plan-issue correction rule, standing design, `docs/reference-index.md`, linked hooks/workflow areas, testing guide, extension docs and changed authoring docs. No `AREA.md` changed, so there is no changed-area path listing to perform. Documentation now describes rationale-only extension docs and no table authoring, apart from F1.
2. **V2:** `check c1c2-tests: 0 implementation/check-c1c2-tests-1794602849126-3734359.log`, read with `akrogon log`: 67 pass, 0 fail across the full contracts verifier and extension gate test files. Includes T69 no-section success, the six blueprint/extension bad-route cases, extension no-table pass and existing non-table gate refusals. No route assertions were deleted or weakened.
3. **V3:** `check t06-corrected: 0 implementation/check-t06-corrected-1794602843206-3733924.log`, read with `akrogon log`: all 8 scanner tests pass after the latest T06 edit. Its observation is correct, subject to F2's missing deliberate-break proof.
4. **V4:** `check c4-final-sweep: 0 implementation/check-c4-final-sweep-1794603005513-3775450.log`, read with `akrogon log`: only the retained infrastructure filename import and T69 absence assertion match. Independent repository search found no remaining Phase Contracts table, Coverage table, table parser, retired kind or `PHASE_CONTRACT_UPDATE_REQUIRED` halt on the owned live surfaces. That exact-name sweep misses F1's renamed duty.
5. **V5:** Configured checks already ran through `akrogon verify`: `check cheap: 0 implementation/check-cheap-1794603033478-3775984.log`. The verify record `/home/ivan/.akrogon/verify-passes/755d92ce-44fc-45c8-9cb9-02193fcf60df/record.yaml` identifies base and verified SHA `8f7858ccd350ca5a35983d4e73f77a65d1c8dc9c`. Its tree equals reviewed HEAD's tree, `8a4c049b48a58cbc25db79b2c1636799ff05dfe3`. Final commit `98ad29994` changes only commit metadata. No planned test was skipped, filtered or disabled in the final proof runs, and no runner/config changed. No full-check rerun was warranted.
6. **V6:** `check review-b-surface-audit: 0 implementation/check-review-b-surface-audit-1794603264918-4043713.log`, read back: 13 blueprint and 16 extension-doc sections removed. `checkPhaseRoutes`, `checkMockupPublicationRoute`, `validateSectionCase`, `validateCompositionFixtures` and `scanFixtures` have identical bodies at base and head. The three route kinds remain the entire finding union. The other verifier and runtime enforcement exclusions are untouched.
7. **V7:** Green focused tests use the latest test/helper/fixture contents. The report labels focused runs with final doc commit `8f7858ccd3`, although timings show them just before that documentation-only commit. There was no later edit to those tests, helpers or fixtures, so the proof remains current. Required cheap verification includes the final doc changes.
8. **V8:** No covered/live/paid operation, credential use or grant count applies. No abandoned run lacking its `check` result was encountered. No known-red disposition is needed. Existing intended planning reds and the old incorrect T06 are superseded by current green runs, subject to F2.

## Test-Change trailers and judgments

The following are every `Test-Change:` trailer in `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7..98ad29994948a008feb50b750cec1397f5935f98`. The installed `src/test-files.ts` path rule includes test files and all files under fixture segments, so fixture Markdown/YAML are included.

### 00af3a1a42

> Test-Change: .claude/hooks/tests/contracts-verify.test.ts adds T69 proving criterion-1 no-section pass; no existing expectation changed

> Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts adds T06 proving criterion-3 mismatch refusal survives row-machinery removal; no existing expectation changed

Adds criterion 1 and criterion 3 proof cases without changing old assertions. Accepted source: brief criteria 1/3 and locked removal 5a. T06 was subsequently corrected, assessed in F2.

### 7d63e2cead

> Test-Change: .claude/hooks/tests/contracts-verify.test.ts delete T01-T29 table tests and table-only helpers; routedTree/T59/effortFixture build blueprints without a Phase Contracts section

> Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts delete phaseContractFindings, the phase-contracts check member and its fixture test

Accepted against design 5a and brief criteria 1/4. Every deleted contracts case expects the retired table behavior or validates table grammar. The deleted extension case exercises only its retired Coverage scan. Existing route, frontmatter and non-table gate checks remain.

### a8dec77f59

> Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts removes blueprintRows() helper and its fixtureTree spread; no test expectations changed

Accepted against D3/D4 and criterion 4. The helper exists only to supply retired blueprint table rows. No pre-existing scanner test assertion changes here.

### e080186877

> Test-Change: deletes the extension-verify-gates fail-contracts fixture (quality-audit extension.md and extension.yaml) still referenced by .claude/hooks/tests/extension-verify-gates.test.ts; the test-side update is owned by the sibling test unit

Accepted in substance against criterion 4 and D6. The removed fail-contracts fixture serves only the retired table finding. The later trailer-only commit names every changed fixture path; no strict wording objection.

### 3d05612642

> Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts corrects T06's expectation: an unexpected observed mismatch is refused via FIXTURE_EXPECTATION_MISMATCH and exit 1; no existing expectation changed

The source for the correction is the existing scanFixtures output contract: expected violations are observations, not failing report.violations. The corrected assertions match that actual source and retain mismatch refusal. Accepted assertion correction, but its proof-correction equivalence evidence is incomplete (F2).

### 98ad299949

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-attach/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-contracts/.claude/extensions/quality-audit/extension.md fixture deleted with the deleted phase-contracts check it proved

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-contracts/.claude/extensions/quality-audit/extension.yaml fixture deleted with the deleted phase-contracts check it proved

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-ext/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-ext/.claude/extensions/quality-extra/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-phase/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-merge-input-self/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-subroutine/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/fail-target-absent/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/pass-input-dedupe/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/pass-mixed-attach/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

> Test-Change: .claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.md Phase Contracts Coverage section removed per brief criterion 4; fixture still exercises its named gate

Accepted against criterion 4 and D5/D6. The listed fixture docs lose only their retired Coverage section; fail-contracts is deleted with its only consumer. All other named fixture gate assertions remain and pass in the 22-case extension run.

## Nits and operator actions

None. No reusable Nit is held, so no lesson write is required.

## check.repair — 2026-11-13

- Starting reviewed head: `98ad29994948a008feb50b750cec1397f5935f98`.
- Repaired head: `19c6c70fde0b1a5e32538948e3ba974cedb223a2`.
- Read both initial reviews. A has no Fix or operator action. Its four Nits remain outside this repair.

### F1 repaired

Commit `19c6c70fd` removes only the obsolete clause from `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md:140`.

Before: “verifier; do not place unresolved `<run-id>` templates in contract artifact cells.”

After: “paths for the deterministic final-review verifier.”

The runtime handoff and resolved recording-path requirements remain. The diff contains one changed line in one blueprint. No test or runtime code changed. No other instance of the artifact-cell instruction remains in the live framework text.

The planned criterion 4 authoring sweep passed on the repaired committed head:

`check repair-b-c4-authoring: 0 implementation/check-repair-b-c4-authoring-1794603459022-4152788.log`

This replays the plan's `! grep -rln` pattern for `Phase Contracts|PHASE_CONTRACT_UPDATE_REQUIRED|phase-contracts` over all blueprint directories, extension definitions, extension-gate fixtures, the three authoring skills, compact-boundary-resume and framework docs. Output is empty. The quoted before/after text also confirms removal of the renamed duty that the original exact-name sweep missed. No prose-coupled test was added.

### Verification and remaining proof correction

Dependency setup ran through the configured lock and frozen install:

`check repair-b-setup: 0 implementation/check-repair-b-setup-1794603451507-4151815.log`

Criterion 1/2 tests read blueprint inputs, so the blueprint edit triggered their rerun. The literal planned command, `bun test .claude/hooks/tests/contracts-verify.test.ts .claude/hooks/tests/extension-verify-gates.test.ts`, launched no tests. Bun 1.4.4 interprets these arguments as filters and reports that neither matches. Its diagnostic explicitly directs callers to prefix paths with `./`. The required same-command retry also ended red without running tests:

- `check repair-b-c1c2-tests: 1 implementation/check-repair-b-c1c2-tests-1794603459022-4152787.log`
- `check repair-b-c1c2-retry: 1 implementation/check-repair-b-c1c2-retry-1794603489833-4163365.log`

Both logs were read back with `akrogon log`, as was the green criterion 4 log. The earlier implementation log `check-contracts-verify-tests-1794602783490-3697831.log` contains the same filter error, establishing that this runner-command defect predates the repair. The command ended normally with exit 1. It was not killed, timed out or abandoned. There is no product-code change causing this diagnostic, and no passing test or known-red cover is claimed for these runs. A proof-command correction remains with A under the skill's explicit exception.

Criterion 3's code, test, helpers and fixtures are unchanged by this repair. Its earlier eight-test green run remains current, while F2's equivalence guard is still missing. No configured full checks or merge checks ran during this handoff pass. The prior cheap verification is evidence for the prior tree only, and A must obtain any receipt required by its later move.

### Handed to A

- **F2:** Criterion 3 lacks the deliberate-break case for corrected T06. This meets the proof-correction/evidence exception. Use the existing Bun runner and current scanner test to show broken mismatch detection red and restored behavior green, then record the equivalence evidence beside criterion 3. No new machinery or assertion change is required.
- **F3:** Correct the criterion 1/2 proof command's path semantics under the plan-issue proof-command rule. Use `bun test ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/extension-verify-gates.test.ts`, and explicit `./` paths for the criterion 3 invocation. Record old/new commands, the runner diagnostic, equivalence of the full cases, current green runs and the required deliberate-break guard. Existing tests and runner suffice. B leaves the command correction to A.

No operator actions remain. F1 is complete. F2 and F3 require `check.fix`; no merge-ready verdict is claimed.

## Re-check after check.fix — 2026-11-13

- Prior reviewed base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`.
- Prior reviewed head: `98ad29994948a008feb50b750cec1397f5935f98`.
- Handed-off base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`.
- Reviewed repaired head: `19c6c70fde0b1a5e32538948e3ba974cedb223a2`.
- Verdict: **ready**. F1, F2 and F3 are resolved. No new blocking defect, Nit or operator action.

### Repair scope

Reviewed only the repair diff and updated proof artifacts. The independently computed range-diff shows all eight original commits unchanged and only `19c6c70fd` added. There are no changed conflict resolutions or new main commits to inspect:

`check review-b-repair-range: 0 implementation/check-review-b-repair-range-1794603783395-191214.log`

Its command was `git range-diff cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7..98ad29994948a008feb50b750cec1397f5935f98 cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7..19c6c70fde0b1a5e32538948e3ba974cedb223a2`. Read back with `akrogon log`.

The sole repair commit changes the one blueprint sentence reviewed in F1. No runtime code, tests, helpers, fixtures, runner configuration, lockfiles or AREA files changed. No new Test-Change trailer is present or required for that blueprint path. The initial trailer judgments remain applicable. The workspace is clean, and the temporary deliberate break is absent from the saved scanner.

### Findings resolved

1. **F1 resolved:** The Browser Run Recording Evidence section no longer names artifact cells. Its runtime `PCC-DLPR-009` and resolved-path requirements remain. The existing criterion 4 sweep on this exact repaired head is green: `check repair-b-c4-authoring: 0 implementation/check-repair-b-c4-authoring-1794603459022-4152788.log`. Read back. No other documented product behavior changed in the repair, and no index pointer changed.
2. **F2 resolved:** The report records the deliberate break `if (false && detected !== expected)` in `validateSectionCase`, its restoration, and the old/new fixture semantics. Read back `check t06-deliberate-break: 1 implementation/check-t06-deliberate-break-1794603611652-5731.log`: corrected T06 fails because exit 0 replaces its required refusal. T01 and T05 also fail, consistent with disabling real mismatch detection. The report says T06 reaches its observed-violations assertion, but the log actually stops at its earlier exit-code assertion. This does not change the evidence or its acceptance. Read back `check t06-restored-green: 0 implementation/check-t06-restored-green-1794603616863-7414.log`: all 8 cases pass after restoration. Current scanner bytes match the restored head. The correction now has its required deliberate-break guard.
3. **F3 resolved:** The report records the failed unprefixed commands, Bun's path/filter diagnostic and explicit `./` replacements. Read back `check c1c2-tests-corrected: 0 implementation/check-c1c2-tests-corrected-1794603619136-8095.log`: all 67 contracts/extension cases run and pass, including the original route refusals and no-section success. The scanner's corrected command runs all 8 cases, with deliberate-break red and restored green above. Tests, cases and assertions are unchanged by the command correction, so the equivalence guard holds. The earlier no-test filter errors are superseded by accepted corrected proofs, not treated as known-red cover.

### Configured checks and freshness

The repaired head has completed configured cheap verification: `check cheap: 0 implementation/check-cheap-1794603644634-8458.log`, read back with `akrogon log`. Verify record `/home/ivan/.akrogon/verify-passes/6beb159c-9c1f-410e-8f3e-5609d2a85a18/record.yaml` identifies this leaf's check.fix run, exact reviewed SHA, base, command and tree `d6d5d3482bdc1231453989151f5ec1781215be99`; status is 0 and pending is false. That tree equals current HEAD's tree. No file used by the proofs changed afterward. No additional test or full-check rerun is warranted.

No merge checks, covered operation, paid launch, credential access or code mutation occurred in this re-check. No reusable Nit is held, so no lesson write is required. All three findings are closed and the leaf can move to merge.

## Merge attempt 31e92691-d133-458e-ae21-002e17b2f30e — 2026-11-13

- Wake: `red`; rejected verify run: `04e581a3-c112-48bb-896f-a0862ff55e66`.
- Prior reviewed base/head: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7` / `19c6c70fde0b1a5e32538948e3ba974cedb223a2`.
- Applied rebase target: `048383df936e0e4031a137472ba9aef0713990dc`.
- Rejected tested head and B's recorded rebased review head: `7f5ec51e60c44b0442db8f81f1bd8c46899a3ec2`.
- Rejected tested tree: `e442f05c32f2d720c973ad48886811a0c41823d3`.

The command already applied the rebase. B did not fetch, rebase, modify code, commit or push. Independent range-diff shows all nine leaf commits replayed unchanged, with no conflict resolution or extra repair:

`check merge-b-range: 0 implementation/check-merge-b-range-1794607152759-2020095.log`

Read back with `akrogon log`. Command: `git range-diff cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7..19c6c70fde0b1a5e32538948e3ba974cedb223a2 048383df936e0e4031a137472ba9aef0713990dc..7f5ec51e60c44b0442db8f81f1bd8c46899a3ec2`.

### Red verification and cause

The land run executed `akrogon verify --attempt 31e92691-d133-458e-ae21-002e17b2f30e`. Its configured merge command was exactly `bun run framework:verify`. Receipt record `/home/ivan/.akrogon/verify-passes/04e581a3-c112-48bb-896f-a0862ff55e66/record.yaml` identifies the base/head/tree above, completed status 1 and pending false. Kept result:

`verify verify: 1 implementation/check-verify-1794607079711-1691718.log`

The log was read through `akrogon log`. The runner ended with its own verdict: `framework:verify:core` and `framework:verify` exited 1. It was not killed or abandoned. There are three failing test titles, recorded below.

### F4: Analytics contract test still requires the deleted table rows

Real source: the configured full merge verification runs `hooks:selftest`, whose command is `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`.

Failure: `.claude/hooks/tests/analytics-config-contracts.test.ts`, test `analytics config contracts hold`, fails at line 245 in `assertLandingOfferImportWiring`:

> landing blueprint must define the landing-offer-import-verify gate row

The leaf deletes precisely that Phase Contracts row from `advertising-landing-page.md`, together with `OIV-LAND-001`, the table's script citation and the two table-only handoff rows that the next assertions also require. Lines 242–253 continue checking the retired table text. The function's preceding assertions already check the actual phases, routes, checkpoints and order.

Consequence: this leaf's approved table deletion makes the required full merge check red. Contract: design 5a and brief criteria 1/4 remove the table obligation. Correct the outdated assertions without restoring a table or weakening the actual route, phase, ordering or runtime-gate checks. This is a test-expectation correction, so B cannot repair it at merge and hands it to A.

Narrow reproducer for A on the rejected head: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts`, through `akrogon run-check`. Record its red-before and green-after results and cite the approved table removal in the test-change trailer. Do not rerun the entire merge suite in check.fix.

### Other observed red tests

The same configured merge command also ran `test:meta-content-coverage` as exactly `bun test --isolate ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`. Its first command failed two tests in `.claude/skills/test-verify/test/storefront-evidence.test.ts`:

- `image evidence records size, srcset choice, lazy state, bytes and remote flags`: line 173, `srcset image not recorded`, received undefined.
- `scroll-0 evidence is identical with and without card measurement`: line 266, image equality fails. One capture reports the gallery image unobserved with `current_src: /product` and natural size 0; the other reports loaded `/assets/gallery-640w.png`, bytes 7923 and natural size 360×360.

The leaf changes neither that test nor its measurement scripts. No causal claim, flake label or known-red cover is made. The chained cases script did not execute after the first command's nonzero exit. Narrow reproducer for A: `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts`, through `akrogon run-check`, preserving all cases. Apply the lifecycle retry/base judgment to any reproduced failure with no leaf cause.

### Handoff

The full red has a direct cause in the leaf: F4's obsolete table expectations. Therefore this is the test-correction ending, not the no-leaf-cause full-verify retry path. No redundant full merge run was launched, no known-red status was claimed, and no merged/check/push call was made.

A's check.fix report must retain the rejected command, failing output and base/head above, plus each narrow reproduction and rerun command with arguments, base/head and outcome. Any branch refresh must record its old/new ranges for B's next review. No operator action or covered launch applies.

## Re-check after red-merge repair — 2026-11-13

- Prior reviewed/rejected head: `7f5ec51e60c44b0442db8f81f1bd8c46899a3ec2`.
- Prior and handed-off base: `048383df936e0e4031a137472ba9aef0713990dc`.
- Reviewed head: `284b3c4f8f440ccb180636dd9ec00dd7215c1446`.
- Verdict: **ready**. F4 is resolved. F1–F3 remain resolved, and no new blocking defect is introduced.

### Scope and assertion correction

Independently computed the reported refresh's range-diff:

`check review-b-f4-range: 0 implementation/check-review-b-f4-range-1794607424269-2258723.log`

Command: `git range-diff 048383df936e0e4031a137472ba9aef0713990dc..7f5ec51e60c44b0442db8f81f1bd8c46899a3ec2 048383df936e0e4031a137472ba9aef0713990dc..284b3c4f8f440ccb180636dd9ec00dd7215c1446`. Read back with `akrogon log`. All nine previous commits are unchanged; the only addition is `284b3c4f8f`, changing one test file. No conflict resolution, runtime code, fixture, helper or runner change is present.

The removed assertions require the retired Phase Contracts row ids, failure-code text, script citation and row producer/target cells. Their removal is authorized by design 5a and criterion 4. The existing phase, resolved-route, checkpoint, input-mode and order assertions remain, along with the actual gate reference and diagram-phase assertion. The repaired function therefore continues checking live analytics wiring without requiring the deleted table.

The new trailer is:

> Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts removes assertions requiring deleted table rows (landing-offer-import-verify row, OIV-LAND-001, gateRow produced_by/target, two handoff rows, verify-offer-import.js citation); keeps phase, route, checkpoint, ordering and negative-row checks; source: design 5a approved table deletion, handed by B's merge re-check F4

Accepted against the cited source and actual diff. The file matches the installed test-path rule. No other new Test-Change trailer needs judgment. No product documentation behavior changed in this test-only repair, and no AREA/index file changed.

### Red-merge evidence

The implementation report's round-2 entry retains the rejected attempt, configured command `bun run framework:verify`, rejected base/head, three failure titles, correction source and narrow red/green evidence. The preceding merge entry records the full original commands and failing output. The scoped reproduction uses the analytics test identified in F4, rather than rerunning the whole merge suite.

Read back:

- `check f4-analytics-red-before: 1 implementation/check-f4-analytics-red-before-1794607265420-2087231.log`: on rejected head `7f5ec51e60`, the same landing-offer-import-verify table-row assertion fails. Four cases pass and one fails.
- `check f4-analytics-green-after: 0 implementation/check-f4-analytics-green-after-1794607275318-2100287.log`: after the assertion correction, all 5 cases pass. No later test/helper change appears in the repair diff or timings. The full case set still runs.
- `check f4-storefront-repro: 0 implementation/check-f4-storefront-repro-1794607322684-2103615.log`: all 9 storefront evidence cases pass, including both titles that failed during merge. The test and measurement scripts remain unchanged. This is a successful narrow rerun with inconsistent earlier evidence, not proof that parallel merge execution is now reliable. The report's attribution to parallelism is an inference. No base-red cover or issue filing is justified by this green rerun; the next merge still needs its own full verification.
- `check f4-c4-sweep-proper: 0 implementation/check-f4-c4-sweep-proper-1794607336430-2165979.log`: the authoring sweep shows only the already accepted verifier import and T69 absence-test references. Its earlier diagnostic sweep printed the same two allowed paths, so it adds no unresolved content failure.

### Current configured checks

Read back `check cheap: 0 implementation/check-cheap-1794607381284-2167070.log`. Verify record `/home/ivan/.akrogon/verify-passes/a6c25cfb-d532-46cd-88ec-225b516b1d25/record.yaml` identifies this leaf's check.fix run at exact reviewed SHA `284b3c4f8f440ccb180636dd9ec00dd7215c1446`, base `048383df936e0e4031a137472ba9aef0713990dc` and tree `7f4191ea0c86f2de7c5fb0e016a750177b99f32b`. Status is 0, pending false, and that tree equals HEAD. The workspace is clean. No proof input changed afterward.

No full merge suite was rerun during this review. No new Nit, operator action, paid/live operation, code edit or commit applies. No reusable Nit is held, so no lesson write is required. The repaired leaf can return to merge.

## Solo merge attempt 3825801b-6639-4663-8333-be042fed35bf — 2026-11-13

- Prior reviewed base/head: `048383df936e0e4031a137472ba9aef0713990dc` / `284b3c4f8f440ccb180636dd9ec00dd7215c1446`.
- Fetched rebase target: `origin/main`, `1ad01e58c08fd12d4262a66594b996fd457cf9c4`.
- Resolved head: `2e6bbfe34baa7ea609bba5495d4c7d1382467a72`.

Rebased the clean leaf worktree onto the fetched target. The sole conflict was the landing blueprint's Phase Contracts block: main added the development-build-verify handoff row inside the block this leaf deletes. Resolved by deleting that entire retired section, preserving main's actual development-build-verify phase and deployment-prep form-check instructions outside it. No test expectation changed during merge.

Before running merge checks, inspected `git range-diff 048383df936e0e4031a137472ba9aef0713990dc..284b3c4f8f440ccb180636dd9ec00dd7215c1446 origin/main..HEAD`:

`check merge-solo-range: 0 implementation/check-merge-solo-range-1794609241709-3341518.log`

All other commits replay unchanged. The only changed patch deletes main's newly added table row with its containing section. The landing blueprint diff against main contains only that section removal. Read back with `akrogon log`.

Ran the installed lesson re-removal helper after rebase: `check merge-solo-retired-lessons: 0 implementation/check-merge-solo-retired-lessons-1794609251314-3343028.log`, result `none`. No lesson fixup commit is needed. Frozen dependency setup completed under the configured lock: `check merge-solo-setup: 0 implementation/check-merge-solo-setup-1794609241417-3341412.log`. No lockfile change or outstanding worktree change remains.

Next operation: `akrogon verify --attempt 3825801b-6639-4663-8333-be042fed35bf` on the resolved head. No push or merged gate has run for this attempt yet.

### Completed red verification

`akrogon verify --attempt 3825801b-6639-4663-8333-be042fed35bf` completed red on head `2e6bbfe34baa7ea609bba5495d4c7d1382467a72`, target/base `1ad01e58c08fd12d4262a66594b996fd457cf9c4`, tree `c023ce81c2d23f01334ba2c7947cfb1d163dd473`:

`verify verify: 1 implementation/check-verify-1794609888682-3345546.log`

Read the kept log with `akrogon log`. Verify record `/home/ivan/.akrogon/verify-passes/8b5152b5-08e6-4961-a17c-6213aa0f9bb7/record.yaml` identifies this attempt and exact head/base; status is 1, pending false. Configured command: `bun run framework:verify`. Cheap checks passed. The full core stage ended by its own verdict after 588 seconds. The run was not killed or abandoned. No covered/live/paid operation applies.

The earlier `analytics config contracts hold`, image-evidence and scroll-0 equivalence tests all pass in this full run. There is one failing test title, recorded below.

### F5: New main test still requires the retired landing handoff rows

Real source: configured merge verification runs `hooks:selftest`, invoking `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`.

`.claude/hooks/tests/blueprint-phase-split.test.ts:260` fails test `(g) advertising-landing-page orders forms-declaration < build-verify < render-verify and its tables agree` with:

> Phase Contracts must carry landing-forms-build-verify-handoff forms-declaration -> build-verify

The next assertion, line 261, also requires the deleted `landing-page-render-handoff` row. These assertions came with main's new build-verify phase and describe the table block removed by this leaf. The first fails today and blocks merge. The preceding assertions for the real phase, skill, scope, route, checkpoint, three inputs, phase order and Phase Index row all remain valid and passed before this failure.

Contract hit: design 5a and brief criteria 1/4 delete Phase Contracts tables and their obligation. This is the same retired-table-expectation mechanism as F4, newly exposed by the fetched main changes. Correct only these obsolete table assertions while retaining the actual wiring, phase-order and Phase Index checks. Do not restore the table or remove main's development-build-verify phase. B cannot correct test expectations at merge, so this goes to A.

Narrow reproducer for A on rejected head `2e6bbfe34baa7ea609bba5495d4c7d1382467a72`: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-phase-split.test.ts`, through `akrogon run-check`. Record red-before and green-after with the command, arguments, base and head. Cite design 5a/F5 in the Test-Change trailer. Search for any other test assumptions about the removed table at this refreshed base. B's focused text search found this positive table requirement plus the already valid absence assertions in the analytics/contracts tests; it does not prove there are no differently worded assumptions.

The red has a direct leaf cause and requires A's expectation-correction exception, so no unchanged full-verify retry or known-red cover is appropriate. No mechanical B repair, merged gate, push or broadcast ran. Workspace is clean. Return to `check.fix` under attempt `3825801b-6639-4663-8333-be042fed35bf`, with the current base/head above retained for the next review.

## Re-check after F5 repair — 2026-11-13

- Prior reviewed/rejected head: `2e6bbfe34baa7ea609bba5495d4c7d1382467a72`.
- Prior and handed-off base: `1ad01e58c08fd12d4262a66594b996fd457cf9c4`.
- Reviewed head: `00dca692dca56da8f29ea21f4153a04b1dab33a8`.
- Verdict: **ready**. F5 is resolved. F1–F4 remain resolved. No new blocking defect, Nit or operator action.

Independent range-diff: `check review-b-f5-range: 0 implementation/check-review-b-f5-range-1794610043564-3888175.log`, read back with `akrogon log`. Command: `git range-diff 1ad01e58c08fd12d4262a66594b996fd457cf9c4..2e6bbfe34baa7ea609bba5495d4c7d1382467a72 1ad01e58c08fd12d4262a66594b996fd457cf9c4..00dca692dca56da8f29ea21f4153a04b1dab33a8`. All ten prior commits are unchanged. The only added commit is the two-line test correction `00dca692dc`. No runtime, fixture, helper, runner, doc or AREA change accompanies it.

The correction deletes exactly the two assertions requiring the retired landing handoff rows. The existing phase-existence, skill, scope, route, checkpoint, three inputs, phase-order and Phase Index checks remain. This matches design 5a and F5 without weakening actual build-verify wiring. No documented product behavior changed in this repair.

New trailer:

> Test-Change: .claude/hooks/tests/blueprint-phase-split.test.ts removes two assertions requiring the deleted landing Phase Contracts rows (landing-forms-build-verify-handoff, landing-page-render-handoff); keeps phase existence, skill/scope/route/inputs, checkpoint, phase order and Phase Index row checks; source: design 5a approved table deletion, handed by B's merge re-check F5

Accepted against its cited source and the diff. This existing test path matches the installed test-file rule. No other new trailer requires judgment.

The implementation report's round-3 entry retains the rejected merge attempt/command, rejected base/head/tree, failure location and narrow red/green results; the preceding merge entry records the exact command arguments and failing output. Read back:

- `check f5-split-red-before: 1 implementation/check-f5-split-red-before-1794609945520-3779309.log`: rejected head reproduces the same table-row failure at line 260; 6 pass and 1 fail.
- `check f5-split-green-after: 0 implementation/check-f5-split-green-after-1794609954401-3785189.log`: all 7 cases pass after the correction, including the real landing workflow checks. No later test/helper edit appears in the handed-off diff. The test case is retained, and only its false table expectations are removed.

The report records the search for other table assumptions. B's current focused search independently finds only T69's legitimate absence-test references for `Phase Contracts|must.*handoff row|gateRow|phase-contracts` under hook tests. No remaining positive obligation is shown by that search.

Configured checks are green on the exact reviewed head: `check cheap: 0 implementation/check-cheap-1794610002153-3786380.log`, read back with `akrogon log`. Receipt record `/home/ivan/.akrogon/verify-passes/501ac98f-b9a3-4776-a740-c855b8967439/record.yaml` identifies SHA `00dca692dca56da8f29ea21f4153a04b1dab33a8`, base `1ad01e58c08fd12d4262a66594b996fd457cf9c4` and tree `efbad8516f8433a33b0f2ac8295bbbe5378f7697`, equal to HEAD. Status is 0 and pending false. Workspace is clean. No input changed after proof.

No additional test/full-suite run is needed for this re-check. Full merge verification remains the next merge attempt's responsibility. No paid/live operation, code mutation, commit, held reusable Nit or lesson write applies. The leaf can return to merge.


## Merge attempt 3fa3ff1b-4f9a-463a-bf56-4b3860e55ea8 — 2026-11-14

The command applied the rebase and handed this attempt to B with `wake=red red=8dc7de93-a779-4941-8b03-ebcce2a0088f`.

- Prior reviewed base/head: `1ad01e58c08fd12d4262a66594b996fd457cf9c4` / `00dca692dca56da8f29ea21f4153a04b1dab33a8`.
- Rebase target: `25067ae595254ea1b3bd5c7bddaf7d204270800c`, equal to the configured tracking ref and live remote main at inspection.
- Tested head: `78358faf2eeac6a961302712f7607517f26eaed3`.
- Tested tree: `1b285a1d343996479a67579de85e2f97e1287a23`.

Workspace is clean. No fetch, rebase, code edit, commit or push by B. Independent `git range-diff 1ad01e58c08fd12d4262a66594b996fd457cf9c4..00dca692dca56da8f29ea21f4153a04b1dab33a8 25067ae595254ea1b3bd5c7bddaf7d204270800c..78358faf2eeac6a961302712f7607517f26eaed3` shows all eleven leaf commits replayed unchanged:

`check merge-b-applied-range: 0 implementation/check-merge-b-applied-range-1794616358521-2725323.log`

Read back through `akrogon log`. Prior trailer and done-criterion judgments still apply to those identical patches. No new Test-Change trailer needs judgment.

### Original red and unchanged retry

Original command: `akrogon verify --attempt 3fa3ff1b-4f9a-463a-bf56-4b3860e55ea8`; configured merge command exactly `bun run framework:verify`.

`verify verify: 1 implementation/check-verify-1794616263892-2315703.log`

Receipt `8dc7de93-a779-4941-8b03-ebcce2a0088f` completed with status 1 on the head/tree/base above. Read back through `akrogon log`. The framework runner ended with its own verdict after 660.9 seconds. Cheap checks passed. Two red entries are recorded:

1. `hooks:selftest`, exactly `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`, reports an unhandled load error in `check-satellite-live-replay.test.ts:28`. `git -C <verify-worktree> rev-parse HEAD` exits 128: `fatal: bad boolean config value 'core.fsyncObjectFiles' for 'core.autocrlf'`. Summary: 5104 pass, 4 skip, 1 fail, 1 error.
2. `test:satellite-network`, exactly `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`, fails `chain recorded audit > the chain builds replay recorded evidence with tool stubs on PATH`. Output: `CHAIN_TEST_FAILED: the chain builds replay recorded evidence with tool stubs on PATH exit null`; child output ends at the test-file heading. The test wrapper's 16000 ms timeout kills its child. Parent test ends after 16114.61 ms and the suite gives its own summary: 205 pass, 1 skip, 1 fail.

No plausible cause in the leaf diff: no Git configuration, environment handling, chain runner, recorded evidence, build script or timeout changed. The satellite blueprint change only deletes its retired table. Both original failures require an unchanged retry under lifecycle-rules, not an expectation correction or a B repair. The chain child was killed, so that output alone cannot establish a known-red causal match.

Started the required unchanged `akrogon verify --attempt 3fa3ff1b-4f9a-463a-bf56-4b3860e55ea8` retry, run `c3401c1e-7ed3-489a-95c7-b98a980dc032`, in helper terminal `t1tc`. Its receipt identifies the same head/tree/base and exact configured merge command. No paid/live launch, grant count, credential read or fixture cleanup applies.


### Retry result: green, original run inconsistent

The unchanged retry completed status 0:

`verify verify: 0 implementation/check-verify-1794616968945-2717383.log`

`verify merge 78358faf2eeac6a961302712f7607517f26eaed3: green`

Receipt `c3401c1e-7ed3-489a-95c7-b98a980dc032` identifies the exact same SHA, tree, base and configured `bun run framework:verify` command. Read the final kept log back through `akrogon log`. Setup and both framework stages passed; the core stage completed in 594.95 seconds. Hook suite: 5129 pass, 4 skip, 0 fail. Satellite-network suite: 206 pass, 1 skip, 0 fail. The original chain replay case now passes in 7235.96 ms, and the Git configuration load error is absent. The current done-criterion cases, including T69, blueprint/extension route refusals, T06, analytics wiring and landing phase ordering, pass in this full run.

Disposition under lifecycle-rules: the original red is `inconsistent`. Both logs are retained above. No known-red comparison or base-red filing is justified. Existing suite skips are retained and do not replace any leaf done-criterion proof. No advisory failure is present. No code, tests, expectations, helpers or input changed between runs. Worktree remains clean. Proceed to `merged --check` on this head under the current attempt.


### Merge gate

`akrogon phase phase-contract-tables merged --slot B --check --attempt 3fa3ff1b-4f9a-463a-bf56-4b3860e55ea8` returned `ok` (exit 0), accepting the green receipt, rebased ancestry and test-change citations for head `78358faf2eeac6a961302712f7607517f26eaed3`. No repair or trailer-only commit was needed. Re-read the completion owner's brief: this is the standalone `phase-contract-tables` issue, source `Tamdoma/tamdoma-framework#626`, with no epic owner in its state. Its completed outcome removes the duplicate phase tables and their authoring duty while retaining the real route and section-shape refusals. Helper terminal `t1tc` exited 0 and was removed. Worktree is clean. Next operation is the command-owned push and completion move.


### Completion result and owner correction

The merged call exited 0 and printed `moved merged`, `issue complete check-review`, and `deployed 25067ae59525..78358faf2eea`. Live remote main now equals `78358faf2eeac6a961302712f7607517f26eaed3`. The command moved the owner to `issues/closed/check-review`; all six child states are `merged`.

Correction to the pre-push owner inference above: absence of an epic field on this leaf did not make it a standalone issue. The command identifies `check-review` as the completion owner. Read its `ISSUE.md` and all six leaf briefs from the closed folder before preparing its one required completion broadcast. No further phase call applies.
