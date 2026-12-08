# heavy-out — slot B check.review

Date: 2026-12-06. Verdict: **fix**.

Reviewed head: `ef1ab8c86cc6111c83bfd8db2c1ece75ba44f753`.
Implementation comparison: `99ef7a789d..ef1ab8c86c`, the reported lanes stack point.
Registered base / merge-base with `origin/main`: `6f89ef285546c28b75016fefb41aa4e246d1f5d1`.
Target inspected: `origin/main` at `237c756647`.

Read the brief, design, plan, report, binding forks, scoped-verify C/D protection lists, classifier output and nomination artifact. Reviewed the three heavy-out changed paths. The registered-base diff also contains the unmerged lanes changes, addressed in F6. No peer review was read. No code was changed or committed.

## Findings

### F1 — Two explicitly protected only-catchers were moved off verify

`slots/scoped-verify-C.md:52` names `dev-build-astro/test/emdash-kit/worker-response.test.ts` under login/access and Worker contract, and `_shared/libraries/form-delivery/verify-form-delivery.test.ts` under outside services. Brief What and plan D7 require these named files to stay wired whole until their cut leaves supply replacements.

Both instead appear in `heavy-list.json.removed` and `verify-on-demand.txt`. `package.json:56` makes `test:form-delivery` `true`, and `package.json:65` ignores `worker-response.test.ts` in the emdash-kit directory run. The real merge paths are `framework:verify:core -> framework:core-lane-b -> test:form-delivery` and `framework:verify:core -> framework:verify:rest-a -> test:emdash-kit`. Their contract checks no longer execute today. This contradicts the required protection input to the nomination, not a different preference about which tests deserve protection. Restore their wiring and record them as kept with the cited risk areas.

### F2 — Two unprotected heavy runners remain in the merge run and outside the list

The real merge paths still include:

- `framework:verify:core -> test:audit-satellite-network:fixtures -> .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`. Its unconditional case at lines 5403–5428 resolves Chrome and calls `prepareRenderedReview(networkId)` without the capture stub, then reads real PNGs and measurements. The nominated land log records `PASS rendered-review prep captures real pages through headless chrome` at line 2182. The classifier itself marks this runner heavy, but neither removed nor kept records account for it.
- `framework:verify:cheap -> test:satellite-fixture-network -> .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`. The normal entry runs all steps twice (lines 1783–1788). The `chain-per-site-site-render` executor at line 1473 calls `execChainSiteRender`, which calls `chainRunBuild` at line 1256. That helper calls the real `renderSites` at lines 983 and 1027. Recorded audit inputs do not bypass the site renders. The implementation cheap log confirms the runner executed for 24.24 seconds. Plan D6 explicitly includes this runner in the deferred area to finish, but it was omitted.

Neither runner is a protected only-catcher in C/D's protected-file lists. They continue the exact browser/render work the brief requires removed. This breaks brief What, criteria 1–2 and the completeness reading in D4. Correct the nomination and their script bodies, preserving unrelated lane lines. No fresh browser/render run is needed to establish these traced calls.

### F3 — Three fast emdash unit files were classified heavy solely by lane membership

`heavy-list.json.removed` labels `dev-build-emdash/test/unit/{capture,compare,emdash-api}.test.ts` as boot tests, with evidence only saying “emdash lane member.” `implementation/finalize-heavy-list.py` shows that membership was the reason used to append them. The real code contradicts that decision: capture and compare use in-process port-0 HTTP doubles and `capturePage` is a fetch/HTML parser (`scripts/lib/compare.ts:323`), while emdash-api uses a port-0 fake REST server (`unit/emdash-api.test.ts:23`). There is no dev server, site render, workerd or browser launch on these paths. Their recorded seconds are 0.1, 0.6 and 0.1.

The new root ignores and reduced serial script remove these small deterministic checks from every merge today, including API method/body checks and comparison mismatch checks. Scoped-verify Taken Q1 explicitly exempts these doubles, and this leaf authorizes removal of build/boot/browser files, not unrelated fast files. Restore these three files and redo the deferred nomination against actual calls rather than serial membership. This is a contradicted recorded classification, not a request for more coverage.

### F4 — The nomination artifact lacks required call references and available runner times

The field audit finds 35 removed entries without any `path:line` reference and 22 with `seconds: null`. For example, `lead-trigger/run.js` has no call line and a null timing even though the same artifact records `runner_times["test:lead-trigger"] = 15.5`. `motion-probe/run.js` likewise has null seconds with an available 168.2-second runner timing. Several emdash entries cite only lane membership, which identifies no build/boot/browser call.

The cut leaves consume this artifact as their deletion checklist. Missing call references prevent checking the nomination against the executing operation, and absent available runner timings prevent the requested cost attribution. This fails criterion 1 and D3/D4. Supply actual direct/helper call locations and recorded times, explicitly mark genuinely unmeasured entries, and keep the planned field-validation run. No `heavy-list-check` run or equivalent validation evidence appears in the report or implementation logs. This finding does not require the JSON to preserve the plan's exact key spelling.

### F5 — The reported true-runner deliberate break has no corresponding failing output

The report says removing `lead-trigger/run.js` from the on-demand list made `missingNames` name `test:lead-trigger`. Reading `implementation/break-true-excuse-red.log` through `akrogon log` shows the closure case **passing**. Its actual failure is the same `site-capture-by-unit.test.ts` directory exclusion failure as `break-on-demand-red.log`. The alleged `missingNames` result is appended prose after the runner summary, not observed runner output.

This matters because `missingNames` only calls `trueBodyExcused` when `!reached.has(name)` (`verify-aliases.test.ts:659`), while plan D2 leaves `test:lead-trigger` reached in its lane. The named plant therefore does not establish that the new excuse rejects an invalid removal. Plan criterion 2 identifies this as a never-red case requiring a deliberate break, and the skill requires the corresponding observed failure. Record a meaningful deliberate break of the intended behavior through `akrogon run-check`, its actual red output and the same current test green after restoration. Correct the report to distinguish observed output from a claimed result.

### F6 — The branch and its proof depend on another leaf's unmerged implementation

The report explicitly bases this leaf on lanes tip `99ef7a789d`, calls lanes unmerged, and skips the refresh on that basis. At review, `verify-area-lanes/state.yaml` is still `phase: check.fix`, and the head's merge-base with `origin/main` is `6f89ef2855`, not the lanes tip. Against that registered base the branch also modifies `rerun-named-failures.test.ts`, contrary to criterion 4's permitted-test-file result. That path is absent only when the unmerged prerequisite commits are treated as the base.

Cut-order's 2026-12-06 correction requires stage 2 only after lanes lands and a rebase onto it, and forbids entering merge first. The current wiring proof and scope proof assume that unavailable landed prerequisite. This meets check-issue's mandatory stop for proof depending on another leaf's unmerged work. Wait for lanes to land, refresh onto the landed result and repeat affected proofs against the actual base. No routing or repair is performed before that stop.

## Verification evidence

- Existing receipt `718f064a-ad92-400a-8846-dcd600e957ad` is green for cheap on `65d11ffcac`; reviewed HEAD adds only an empty trailer commit, so its tree matches that proven tree. Read `implementation/check-cheap-1796591912533-2455382.log` with `akrogon log`. The wiring cases pass there. This does not resolve F1–F6.
- Read the three reported red logs with `akrogon log`. `break-on-demand-red.log` supports the directory exclusion plant. `wiring-scratch-red.log` supports criterion 3's unwired-file negative half. The true-runner log does not support its reported plant, as F5 explains. These manually named artifacts lack the report's planned `check <label>: ...` receipts, so repair should retain new evidence through the configured keeper.
- `check review-B-record-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-review-B-record-audit-1796592130702-2935939.log`. Read back with `akrogon log`. This read-only audit records the 122 removed / 14 kept entries, protected removals, omitted runners, missing reference/timing fields and registered-base changed paths. Exit 0 means the audit ran, not that those facts satisfy acceptance.
- No suite or heavy/browser proof was launched in review. No paid sessions or covered operations were launched. Existing green evidence suffices for unchanged checks, and the findings do not need an additional suite run.
- `framework:verify:rest-*` and `framework:core-lane-a/b/c` lines are unchanged in the heavy-out-only diff. No new test file was added. No AREA.md changed. No documented behavior changed in the affected testing guide or on-demand-list header.

## Gap decisions and trailer judgment

D1/D2's exact-path ignores and retained inert tokens fit the brief. D3's recorded timing source is suitable but not fully populated (F4). D4's classifier-plus-read method is suitable but its final judgments omit real calls and contradict unit-file contents (F2/F3). D5's wired-only scope fits the criterion. D6/D9's post-land staging was not honored (F6). D7's whole-file protection was not honored (F1). D8's record has functional omissions (F4). D10's browser-spec treatment fits the requested class.

The heavy-out trailers cite criteria 2–3 for the wiring-test changes and criteria 1–2 for the on-demand additions. Those are valid sources for the intended changes, but do not authorize the F1/F3 misclassifications. Repeated wiring citations identify one distinct path under the command's deduplication rule in plan D9. The inherited lanes trailers cite that leaf's ownership, rerun-resolution and operator worker-count outcomes. They remain prerequisite work rather than new heavy-out scope, and cannot be accepted as a landed base yet (F6). Exact trailers from `origin/main..HEAD` follow below.

## Disposition

No Nits. No Operator actions. Verdict **fix**. F6 requires the skill's `failed` stop before repair routing. F1–F5 remain recorded for recovery after the prerequisite lands. No branch edit or repair commit was made.

## Test-Change trailers

```text
ef1ab8c86c
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out criteria 2-3 implement-pass reshape: directory-run expansion joins the on-demand violation case, library and area ownership cases accept on-demand files, serial and core-heavy pins accept the reduced end state
Test-Change: .claude/hooks/tests/verify-on-demand.txt heavy-out criterion 1-2: 122 build/boot/browser files and runners join the on-demand list as the leaf's whole mechanism; no existing entry changed

65d11ffcac
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out criteria 2-3: post-rebase pin cases accept on-demand files in place of lane ownership, serial true bodies and the reduced core-heavy token, and the on-demand violation case extends to directory-run expansion

ccbdd48a7f
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out criteria 2-3: a runner whose work moves onto verify-on-demand.txt keeps an invocable true line without tripping missingNames, and no framework:verify step may name an on-demand file outside an ignore pattern

99ef7a789d
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: the shared --parallel=4 shape assertion corrected to per-area approved worker counts (emdash --parallel=4, satellite --parallel=1) after review-B F4 showed the earlier commit had wrongly raised satellite too; lanes-timing.md Taken Q2 and the door note are the source

c86397f739
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: the serial scripts' --parallel=1 assertion changed to --parallel=4 following the operator-approved watch directive 2026-12-06 (herdr t1xw), which overrides the design's one-test-at-a-time serial shape; evidence implementation/check-wiring-p4-1796572606448-1370396.log

7b9c08b615

793b45d823

1de748bdec
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: corrected the planned exactly-one-sequential-member assertion, which contradicted brief criterion 2's lock that the other core members stay as they are (lane-a/b/c and rest-a..d are pre-existing sequential members); the pin is now the chain's direct core membership plus its exact body

c77619042a
Test-Change: .claude/hooks/tests/rerun-named-failures.test.ts verify-area-lanes: conversion case now pins title resolution to the owning area script, never the chain
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: rewritten emdash ownership and shape cases pin area pair ownership, serial/light alignment and the heavy-chain shape

```


# 2026-12-06 — check.fix re-check

Verdict: **fix**. Reviewed head `940e083cae26f4545b2635b2787048acd9d7ef68`, handed-off base and current `origin/main` `396c2a3b7d2a18e618b7cebf9f5ccbde292164ad`. Prior reviewed head `ef1ab8c86cc6111c83bfd8db2c1ece75ba44f753`, prior stack base `99ef7a789d`.

## Repair scope and earlier findings

Computed `git range-diff 99ef7a789d..ef1ab8c86cc6111c83bfd8db2c1ece75ba44f753 396c2a3b7d2a18e618b7cebf9f5ccbde292164ad..940e083cae26f4545b2635b2787048acd9d7ef68` myself, through run-check. The planning commit and citation commit are equivalent. The implementation replay carries the landed per-area worker assertions and satellite light-root setting. Its temporary dropped journey-diffusion definition is restored by `fe85cced99`, so it is absent from the final base-to-head diff. Reviewed these conflict resolutions and added repair commits `a2f6b471f7`, `fe85cced99`, `940e083cae`. Main's changes were not re-reviewed as repairs.

- F1 closed: the two protected catchers are back in their original verify scripts, absent from the on-demand list and recorded kept with their risk areas.
- F2 closed: both missed runners are now listed, with their scripts reduced to `true` and tokens retained.
- F3 closed: the three named fast unit files are restored to the emdash serial run. The same correction restores served-page-proof, script-execution-base-url and route-cli using their documented mock/stub behavior.
- F5 closed for the original missing true-runner evidence: the latest retained red actually names `test:motion-probe (true while reached)`, and its restored green runs all 42 wiring cases. The new implementation has a separate regression, F7 below.
- F6 closed: lanes is merged and is the actual merge-base. The base-to-head diff changes only package.json, verify-on-demand.txt and verify-aliases.test.ts. No other test implementation is changed. The required dependency stop no longer applies.

F4 remains open. F7 and F8 concern the repair or its required current evidence.

## Open Fixes

### F4 — Call references and timing provenance are still incorrect

The repaired list now has numeric line references and non-null timing fields, but several new references are not the required call locations. `lead-trigger/run.js:1`, `action-activation/run.js:1`, `hero-small-h1/run.js:1`, `version-migration/run.js:1`, `hero-first-paint/run.js:5` and `motion-probe/run.js:6` point to imports of `spawn`, rather than the call that builds or drives the browser. `renderer-sweep-gate.ts:25` points to a comment saying `exit 0`, not its spawn. This leaves the original criterion-1 call-trace omission unresolved. The fix is to locate the executing call or a cited helper/spawn chain, not add a line-number suffix to a description.

The list also retains nomination run `7a164046-9ada-4e8a-bc62-5c4b78eb1185` after rebasing onto a newer landed base. The newest completed land before the repair is `fd76d3cc-4900-4114-becb-e047d0fa584f`, base/head `396c2a3b7d`, completed 21:53:03Z, with 12,011 tests in its full first leg at `verify-area-lanes/implementation/check-verify-1796593982300-3904682.log`. The artifact's fixture-network time is 24.24, taken from this leaf's earlier cheap run, while the latest land's runner is 23.66 seconds. The artifact's audit fixture runner is 369.8 while that land records 177.24 seconds. These are concrete provenance mismatches, not a request for fresh timing runs. Criterion 1 and D3 require the latest full-first-leg land source, with D3 explicitly requiring the emdash/satellite post-land re-read.

The cut leaves consume this list as their deletion and cost checklist. They still lack accurate call pointers and the stipulated cost source. The report's claim of zero validation errors cites `/tmp/heavy-list-check.py` without a kept `heavy-list-check` receipt. Retain the planned validation of the corrected current artifact through run-check. B can repair these record fields and evidence while product code stays unchanged.

### F7 — The new reached-true check rejects valid new wired scripts

Introduced by `fe85cced99` and retained by `940e083cae`: `verify-aliases.test.ts:668–672` iterates every current effective step and calls `script(base, stepName)` before testing whether its current body is `true`. `script` throws on an absent base key (`:62–65`), so the `?? ''` never runs. Adding a live, correctly wired script that was not present at base now makes cheap throw `Missing package script`, instead of judging a transition to `true`.

Real source: repository commit `adee520916195ecc624bde8137ade25e864bb979` (wire retained suites into merge verification) adds and wires `test:journey-diffusion` with a live Bun test body. Replayed that commit's actual parent/current package manifests through the exact current `script`, `isCompositionAlias`, `effectiveSteps`, `reachableScriptNames` functions and the entire newly added loop, extracted verbatim from the reviewed files. No fabricated manifest or mocked unit-under-test was used. The recorded result is exit 1, `Missing package script: test:journey-diffusion`, on the new base lookup. The replay executes only the guard logic, not the historical test suites or any heavy runner.

Today this guard blocks the repository's supported operation of adding a wired check, although that step has not collapsed to `true`. It breaks the closure case's new-file wiring contract and the required cheap verification path. Restrict base comparison to the transition the check means to judge, and prove that a new live wired script is accepted while the existing unexcused-true plant still fails. No existing unchanged proof exercises this new-script boundary, so code plus its acceptance proof must go to A under the repair split.

### F8 — Criterion 3 still cites the pre-repair scratch proof

The report's criterion-3 negative proof is still `implementation/wiring-scratch-red.log`, produced before the rebase and both edits to the closure test. The repair adds the reached-true loop inside that same tested closure and changes its base semantics. Plan criterion 3 explicitly requires repeating the scratch red/green observation after any wiring-test edit. The latest red2 run proves missingNames, not detection of an unlisted tracked file whose verify coverage was dropped. Current cheap supplies the green half only.

Keep a fresh scratch run of the current wiring test, with one real tracked non-on-demand file made unwired and named in the orphaned/unwired result, plus the restored green, through run-check. Use the existing runner and scratch method. This is a missing current proof of an explicit done-criterion, introduced by keeping the old proof after changing its test and base, not a demand for additional coverage. B can record it with unchanged product code. Refresh after F7 is repaired if that changes the same closure again.

## Evidence and checks

- `check review-B-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-review-B-repair-range-1796596233548-1922265.log`, read back with `akrogon log`.
- `check review-B-new-script-source: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-review-B-new-script-source-1796596412588-1980156.log`, read back with `akrogon log`. This reproduces a leaf-caused regression, so no known-red retry applies. The temporary source replay directory was created under TMPDIR and removed in finally. The wrapper printed the run-check exit as 1, preserving the failing result.
- `check review-B-repair-record-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-review-B-repair-record-audit-1796596438888-1981330.log`, read back with `akrogon log`. Records the two nomination run IDs, actual 118 removed / 16 kept entries, erroneous reference lines and timing values. The report's 116-entry summary is stale but is not a separate blocker.
- Read latest red plant `check-break-true-reached-red2-1796596094867-1750019.log`: 41 pass, 1 fail, missingNames names test:motion-probe. Read `check-wiring-green-restored-1796596096581-1752489.log`: 42 pass, 0 fail on restored inputs. Read scope log `check-test-file-scope-1796595652368-1245610.log`, and independently inspected the current base-to-head file list.
- Receipt `9280d7f5-6045-485e-99f7-05c664c37ecd` has cheap exit 0 on the exact reviewed head. Read `check-cheap-1796596148816-1764860.log`, including the release consumer case passing. The earlier red receipt `49df3939-c1f1-4eda-9b5b-f9cbd0c25a91` at `fe85cced99` names that consumer case; the final fix and current green cover it without relying on the unkept /tmp probe. No configured checks were rerun in review because current green exists. It does not exercise F7's new-script input.
- Read the latest land's first-leg log through `akrogon log`: fixture-network 23.66s, audit fixtures 177.24s. No full verify, browser, build or paid operation was launched in this review. Read-only guard replay and record audit only.
- The testing guide and on-demand header remain accurate. No AREA.md or lesson file is changed. No added test file. No documented behavior changed.

## Trailer judgment and routing

The new trailers cite F1–F5 and the real release-consumer failure. Those sources justify the protected-file restoration, missed-runner removals, fast-file restoration and the base-true consumer correction. The latter does not justify rejecting a newly added live script (F7). The rebase carries a trailer-only lanes citation commit, with no added product diff. All current trailers are listed below. No reason requires a new test file.

B owns the record corrections/current proof in F4 and F8. F7 requires a code-plus-proof pair, so B must hand it to A before editing code. Since some Fixes are B's own, the next phase is check.repair, rather than a direct check.fix handoff. No Operator actions, no missing machinery or unmerged dependency, and no Nits. No branch changes or commits made in review.

## Re-check Test-Change trailers

```text
940e083cae
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out consumer-lane correctness: the true-while-reached check skips steps already true at base or release consumers fail their own cheap lane

fe85cced99
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out review F5: the closure case flags verify steps holding unexcused true lines; previously the fileCoveredScripts skip hid every runner script
Test-Change: .claude/hooks/tests/verify-on-demand.txt heavy-out review F1-F5: two protected only-catchers leave the list, two missed heavy runners and two D10/derived files join it

a2f6b471f7
Test-Change: .claude/hooks/tests/verify-on-demand.txt heavy-out triage correction: five light emdash files leave the list and return to the serial script

dbd80149d5
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out criteria 2-3 implement-pass reshape: directory-run expansion joins the on-demand violation case, library and area ownership cases accept on-demand files, serial and core-heavy pins accept the reduced end state
Test-Change: .claude/hooks/tests/verify-on-demand.txt heavy-out criterion 1-2: 122 build/boot/browser files and runners join the on-demand list as the leaf's whole mechanism; no existing entry changed

6121e3d9f2
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out criteria 2-3: post-rebase pin cases accept on-demand files in place of lane ownership, serial true bodies and the reduced core-heavy token, and the on-demand violation case extends to directory-run expansion

6468dc86b6
Test-Change: .claude/hooks/tests/verify-aliases.test.ts heavy-out criteria 2-3: a runner whose work moves onto verify-on-demand.txt keeps an invocable true line without tripping missingNames, and no framework:verify step may name an on-demand file outside an ignore pattern

4f325cefa1
Test-Change: .claude/hooks/tests/verify-aliases.test.ts verify-area-lanes: the serial scripts' --parallel=1 assertion changed to --parallel=4 following the operator-approved watch directive 2026-12-06 (herdr t1xw), which overrides the design's one-test-at-a-time serial shape; evidence implementation/check-wiring-p4-1796572606448-1370396.log

```


# 2026-12-06 — check.repair routing

Starting head: `940e083cae26f4545b2635b2787048acd9d7ef68`. B owns F4 artifact/reference/timing corrections and F8 current scratch proof. Product and test code remain unchanged in this pass.

## Handed to A

- F7: valid newly wired scripts fail the new reached-true guard. Exception: a code-plus-proof pair with no existing unchanged acceptance proof for the new-script boundary. Repair the guard and record the real source replay red before/green after plus the unchanged unexcused-true plant.

F8 is being proven now on the handed-off head. A must refresh that same scratch proof after F7 changes the closure, because plan criterion 3 explicitly names that rerun trigger.


## User routing override

The operator asked “why not fix it yourself?” during this repair. B will finish the remaining code-plus-proof pair and redo the contradicted nomination choices here. This overrides only the skill's A/B routing and proof-authorship split. The earlier Handed to A list is withdrawn. No brief/design outcome or test requirement changes.


# 2026-12-06 — check.repair completed

Verdict: **ready**. Final head `52ecc7e9dd064ab23b017dcf9a08ebfea30f9a81`, base `396c2a3b7d2a18e618b7cebf9f5ccbde292164ad`. The operator's routing override above let B finish the code-plus-proof pair and recorded choices. All earlier Fixes are closed.

## F4 correction and repeated-cause audit

The earlier repair checked whether references had a numeric suffix, not whether that location was the executing call, and retained an older nomination log. B inspected every removed entry's cited line and followed its named helper/spawn path, replacing other imports, comments, test titles and declarations with actual calls. The old/new values are retained in `check-heavy-list-correct-B-1796596885289-2374642.log`; follow-up corrections use site-capture-reuse:404 and Playwright defineConfig:32. The original classification of check-site-design-network and drift-meta contradicted their invoked control paths, so the operator-authorized redo removes both from the cut and restores their prior coverage in `52ecc7e9dd`.

The nominated receipt is now the latest completed full-first-leg land at the base, `fd76d3cc-4900-4114-becb-e047d0fa584f`. All entry times were recomputed from that log. Fixture-network changes from 24.24 to 23.66 seconds; audit fixtures change from 369.8 to 177.24 seconds. Independent file timing absent from that log is explicitly unmeasured rather than borrowed from an entire runner. Shared group measurements are marked to prevent double counting. Membership is 116 removed and 16 protected entries.

The same functional validation command was red before the correction for wrong run/log references and green afterward. Final `check heavy-list-complete-B: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-heavy-list-complete-B-1796597328822-2897491.log` reports zero errors. It checks tracked entries/references, bounded lines, valid seconds, on-demand membership and protected-record separation. Actual call meaning and nomination remain the reviewing agent's judgment, not a text-match gate. The artifact stays under the registered leaf per D8, so no issues-path commit was added to the code branch.

## F7 repair

Commit `aec8ab6bad` fixes the source domain of the guard: iterate effective base steps that remain reached. This makes a nonexistent base definition for a new live step unreachable, while still comparing a surviving step's old and current bodies. It adds no optional lookup fallback or extra helper. The real adee520916 manifest pair is red before this fix and green afterward, through the same extracted guard replay:

- `check new-script-before-B: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-new-script-before-B-1796597111422-2645880.log`.
- `check new-script-after-B: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-new-script-after-B-1796597119909-2654372.log`.

Both logs were read back. The unchanged unexcused-true plant remains red on the final code, as the proof below shows. No new test file was required for this fixed bug's recorded red/green proof.

## F8 and current proof

On final head 52ecc7e9dd, a fresh shared-object scratch clone ran the same 42-case wiring file for each plant. Ignoring run-fixtures-aggregation without listing it yields orphaned, dropping site-capture-by-unit's ignore yields an on-demand violation, and unlisting motion-probe's runner yields missingNames while its script remains true. Each run exits 1 with 41 pass/1 fail. Restoring those inputs produces 42 pass/0 fail. This repeats F8 after the last guard and wiring changes.

Retained lines, read back with akrogon log:

- `check on-demand-final-red-B: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-on-demand-final-red-B-1796597216844-2764249.log`.
- `check true-body-final-red-B: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-true-body-final-red-B-1796597218551-2766981.log`.
- `check unwired-final-red-B: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-unwired-final-red-B-1796597220880-2769312.log`.
- `check wiring-final-green-B: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-wiring-final-green-B-1796597223972-2771848.log`.
- `check final-test-scope-B: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation/check-final-test-scope-B-1796597232245-2782980.log`: only verify-aliases.test.ts among test implementation paths.

The two restored light files also ran individually: network six cases pass; drift prints PASS and exits 0 with no Bun cases. Setup ran first through the configured install lock. Final `akrogon verify` returned `verify cheap: 0` and `verify leaf 52ecc7e9dd064ab23b017dcf9a08ebfea30f9a81: green`; receipt `ca19acec-738a-4079-a7ff-5721f650a021`, log `check-cheap-1796597280582-2783538.log` read back, release-consumer check included. No known-red cover was needed. No full verify, heavy live proof or paid session was launched.

The branch has no uncommitted changes. Temporary scripts/clones and this seat's finished terminals were cleaned. No lesson or AREA file changed, and no Nits or Operator actions remain. No documented behavior changed. The post-land wall-time reading remains the door's task, not a seat check.

## Handed to A

None. The operator-directed B repair completed the previous handoff.

## Repair trailers

```text
52ecc7e9dd
Test-Change: .claude/hooks/tests/verify-on-demand.txt review F4 and brief heavy-only scope: drift-meta.test.mjs invokes a planted refusal before build (mpa-navigation/run.js:123-160); check-site-design-network.test.ts invokes the network-only branch (check-site-design.ts:89-139), which never reaches package rendering

aec8ab6bad
Test-Change: .claude/hooks/tests/verify-aliases.test.ts review F7, real package addition adee520916195ecc624bde8137ade25e864bb979: test:journey-diffusion is a valid new wired step absent from its parent manifest; recorded source replay fails before this repair and passes after it

```
