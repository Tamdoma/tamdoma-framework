# Review B — recorded-fit-pages

Date: 2026-11-02. Phase: check.review. Verdict: **fix**.

Base: `eaa9450f89ef24779ec6143389a6da1c8f0048ec`.
Reviewed head: `5b359aa7a07821578dfecdff9bfa4b8fbce99ef3`.
Reviewed tree: `dada50d260a6c47ae7ea419fe386a3218c97fa86`.

Reviewed the whole initial diff blind against brief, design, plan and implementation report. No code changes or commits made.

## Fixes

### F1 — Criterion 1's byte-preservation condition has no proof

Location: `.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts:414`.

Criterion 1 explicitly requires that no pool, sitemap or config byte changes during the recorded-network preview/freeze/check round trip. Its test checks pages, counts and successful verdicts, but never saves or compares those input bytes. It even reads the expected recorded pages after preview. Thus its green result does not establish the criterion's preservation condition. This is a missing done-criterion proof, not a claim that the implementation currently writes those files.

The existing `site-draws-preview.test.ts` no-write case calls the draw preview on an unplanned network. The `build-pools.test.ts` preservation case exercises pool check. Neither covers the recorded fit producer's CLI round trip. Source and consequence: the criterion-1 recorded network goes through `--preview`, `--freeze`, and `--check` without any assertion that its existing input files survive unchanged, so that required result can regress without this proof failing.

Repair: extend the existing criterion-1 case to snapshot the config, every configured sitemap, and the complete pool file set before preview, then compare paths and bytes after the round trip. Show the added assertion red for a deliberate input mutation and green with that mutation removed. Existing staging and runner suffice. This is a missing case for A under check.repair's handoff rule, not missing proof machinery.

Evidence read back with `akrogon log`:

`check review-b-tests: 0 implementation/check-review-b-tests-1793656076350-1030912.log`

`check review-b-test-timings: 0 implementation/check-review-b-test-timings-1793656128304-1032160.log`

### F2 — The plan's literal test commands run no tests

Location: `plan.md`, Criterion → observation mapping and Verification items 1–2. Related: `implementation/report.md`, Proofs.

Actual source: replaying the plan's commands from the leaf worktree with Bun 1.4.4, the same version shown in the saved criterion and suite logs. Both commands exit 1 before running a test because `.claude/...` is interpreted as a filter. Bun explicitly advises using `./.claude/...` to treat it as a path:

> The following filters did not match any test files

Consequence today: the written verification procedure cannot reproduce the claimed criterion or suite proofs. The report has green output from other invocations, but no recorded proof-command correction describing the old/new commands, reason and equivalence-guard evidence. This hits check-issue's requirement to run the planned commands and plan.synthesis's proof-command correction rule. It is a leaf-owned proof error, not an unrelated base-red test failure, so known-red disposition does not resolve it.

Repair by A: correct the path arguments to `./.claude/...` throughout the proof commands without dropping `--isolate`, tests or cases. Record the old command, replacement, reason, same-case execution and deliberate-break evidence in the report under the affected criteria. Run the corrected commands after F1's latest test edit. This meets the explicit proof-command-correction exception to B repair.

Exact replay evidence, both read back with `akrogon log`:

`check review-b-leaf-tests: 1 implementation/check-review-b-leaf-tests-1793656163248-1033118.log`

`check review-b-leaf-suites: 1 implementation/check-review-b-leaf-suites-1793656163248-1033119.log`

The first replay was `bun test --isolate .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts`. The second was Verification item 2's complete eleven-file invocation, unchanged. Neither result is a product-test failure or a passing proof.

## Other review and verification

- The recorded predicate uses any completed network-plan entry. Recorded loading follows config order, uses `loadSitemap`, returns no appended pages and calculates counts over each recorded seed. The extracted draw formula is identical. All named fit consumers use the shared selection or its recorded loader. The fresh gate reuses its existing draw. `checkDrift`, pagesHash fields and eligibility/facts schemas are unchanged. No additional concrete product defect found.
- Read the reference index, skills AREA, satellite runbook, discovery SKILL and fit/facts subroutines. The runbook's widen-fit commands remain applicable. No AREA.md is changed or deleted, so no changed-AREA path listing is required. No lesson removal is in the diff. Q2 pool validation, Q3 candidates and home-title alignment stay excluded.
- Read back the original criterion red: `check recorded-fit-pages-tests: 1 implementation/check-recorded-fit-pages-tests-1793655466572-954573.log` (7 fail, 2 pass). Read back the implementation green: `check recorded-fit-pages-tests: 0 implementation/check-recorded-fit-pages-tests-1793655854298-993923.log` (9 pass). The new tests were committed before product code.
- Read back `check restaged-suites: 0 implementation/check-restaged-suites-1793655886131-995152.log` (276 pass across 13 files). Its file list includes all eleven planned suites plus verify-network and one-client-link E2E. No test was skipped or runner configuration disabled in the diff.
- Configured cheap check is green for the reviewed tree: receipt `42435fd1-8f7f-4e92-a8dc-26cf37d76707`, sha `696a95a202f39c732668dd9ed0c4c1f085c7ec88`, exit 0, log `implementation/check-cheap-1793656014697-1018888.log`. Read back its output, including completed fixture-network, typecheck and browser-owner checks. `696a95a20` and the reviewed head have identical trees, so the commit-message amend does not invalidate this receipt. Evidence: `check review-b-evidence-map: 0 implementation/check-review-b-evidence-map-1793656115485-1031758.log` and `check review-b-focused: 0 implementation/check-review-b-focused-1793656098027-1031554.log`, both read back. No whole-check rerun needed.

## Test-Change trailers

All changed existing test paths match the installed `src/test-files.ts` rule. The following trailers appear in base..HEAD, as read back from `check review-b-diff: 0 implementation/check-review-b-diff-1793656069075-1030773.log`:

```text
Test-Change: .claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts staged ledger gains a network-plan completed marker (design recorded-fit rule); no existing expectation changed
Test-Change: .claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts staged ledger gains a network-plan completed marker (design recorded-fit rule); no existing expectation changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts byte-identical tests re-fit through writeAllEligible after the first plan (design recorded refit); identical-hash pair moves to runs 2 and 3; no byte-identity expectation weakened
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts both fixture tests re-fit eligibility and facts through the stage entries after the first plan (design recorded refit); no expectation weakened
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts staged ledger gains the network-plan marker and deployedEntry merges it (plan D9 restage; recorded pages are what these tests seed and hash)
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts post-plan refit through writeAllEligible before the byte-stability rerun (plan D9 recorded refit); no expectation changed
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts dilutor-fit-assert step refits through execDilutorFit before asserting (plan D9 recorded refit); assert helper unchanged
```

Judgment: the marker additions preserve the planned-network meaning of the opener fixtures, including phase-log overwrite sites. Producer refits implement the design's recorded-refit requirement. Moving the identical input-hash comparison to runs 2 and 3 accounts for the real changed fit input between runs 1 and 2 while retaining byte-stability assertions. Fixture assertions remain exercised against the staged recorded artifacts. The two additional restage surfaces and the chain step are documented in implementation notes and use the same D9 mechanism. These existing expectation adjustments have a cited design source and are accepted.

## Nits and operator actions

None. Both fixes are verification work within the existing criteria and require no external access. No reusable Nit remains to record as a lesson.

## 2026-11-02 — check.repair

Read both initial reviews, the brief, design, current plan and implementation report. Head remains `5b359aa7a07821578dfecdff9bfa4b8fbce99ef3`, with a clean worktree and no diff from the reviewed head. A has no Fixes. B's F1 and F2 remain open and both meet explicit handoff exceptions. No B-owned repair, code edit or commit is needed. A's cosmetic Nits stay deferred.

Evidence: `check repair-b-findings: 0 implementation/check-repair-b-findings-1793656295117-1035736.log`, read back with `akrogon log`. Existing verification remains as recorded above. No proof inputs changed in this pass and the check.fix transition requires no verification run.

### Handed to A

- F1 — Criterion 1 lacks the byte-preservation case. Existing `recorded-fit-pages.test.ts` staging, `runFit` and Bun runner can snapshot config, sitemap and pool paths/bytes around preview/freeze/check. Exception: a criterion proof missing only a case supported by existing tools goes to A. Add that case and its deliberate-break red/green evidence.
- F2 — Correct the plan's Bun path arguments from `.claude/...` to `./.claude/...`, record the old/new commands, reason and equivalence-guard evidence under the affected criteria in the report, then run the corrected commands after F1's final edit. Exception: proof-command corrections under plan.synthesis belong to A.

No missing machinery, cross-leaf dependency or operator action blocks either handoff. Requested next phase: check.fix.

## 2026-11-02 — check.review after check.fix

Verdict: **ready**. F1 and F2 are resolved. No new Fixes, Nits or operator actions.

Prior reviewed base: `eaa9450f89ef24779ec6143389a6da1c8f0048ec`.
Prior reviewed head: `5b359aa7a07821578dfecdff9bfa4b8fbce99ef3`.
Repair head: `ce0774c7fc3f7e734f6db91de0899c80176faafa`.
Repair tree: `5803b0b29afafeca026b822dc6038ea0568a9982`.

Reviewed only the repair diff, plus the corrected plan and report. The repair is one test-only commit directly on the previous reviewed head. There was no check.fix branch refresh, so no range-diff is required. No product behavior or documented product behavior changed in this repair. No AREA or lesson file changed.

### Findings closed

- F1: `inputBytes` snapshots the config, all four configured sitemaps and every file recursively under pools before preview. `expectSameBytes` compares the full file set and bytes after freeze/check. It catches additions, deletions and byte changes, retaining all existing criterion assertions. B independently repeated the report's deliberate break: temporarily append a space to the loaded sitemap in `recordedFitSites`, then run `bun test --isolate ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts -t 'criterion 1'`. The new byte assertion failed naming site-1's sitemap. The temporary edit was restored in `finally`; the complete criterion file then passed. No temporary file or product edit remains.
- F2: all written Bun proof paths now use `./.claude/...`. The report records old/new command forms, the filter-versus-path cause and the equivalence guard. Its eleven-file suite contains exactly the planned files with `--isolate` retained. The corrected invocation executes every criterion case, and B's deliberate break fails under it. Both saved green runs are after the final test edit, and the current complete-file rerun confirms the new assertion is exercised. Correction accepted under plan.synthesis's proof-command rule.

### Evidence

All cited logs were read back with `akrogon log`.

- Repair and trailer inspection: `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1793656438860-1049053.log`.
- A's current criterion run: `check leaf-tests: 0 implementation/check-leaf-tests-1793656374732-1037829.log`, 9 pass, 174 assertions.
- A's corrected suite run: `check leaf-suites: 0 implementation/check-leaf-suites-1793656390660-1037941.log`, 164 pass across all eleven planned files.
- B's deliberate-break run: `check recheck-b-preservation-red: 1 implementation/check-recheck-b-preservation-red-1793656481043-1049966.log`, one intended failure at `expectSameBytes`: `site-1/03-ia/sitemap.json bytes changed`. This is an intentional sabotage result, not an unresolved failing check.
- B's restored full criterion run: `check recheck-b-preservation-green: 0 implementation/check-recheck-b-preservation-green-1793656484953-1050086.log`, 9 pass, 174 assertions.
- Restoration and whitespace check: `check recheck-b-restored: 0 implementation/check-recheck-b-restored-1793656485154-1050179.log`. Worktree clean, head and tree unchanged.
- Configured cheap check: receipt `e654cf6f-c538-40dc-be3c-62812af5d30e` is green for the exact repair head/tree, setup 0 and cheap 0. Read back `implementation/check-cheap-1793656410414-1038366.log`, including completed fixture-network and browser-owner checks. Receipt lookup: `check recheck-b-receipt: 0 implementation/check-recheck-b-receipt-1793656459945-1049377.log`. No missing required check evidence or reason to rerun the full check set.

### Repair Test-Change trailer

```text
Test-Change: .claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts adds the criterion-1 input-preservation case (snapshot config+sitemaps+pools bytes around preview/freeze/check; review-B F1); no existing expectation changed
```

Accepted: the existing test path matches `src/test-files.ts`; the trailer cites F1 and the exact criterion condition it adds. No existing assertion, fixture or recorded output was changed or deleted. Earlier accepted trailers remain unchanged.

No reusable Nit remains to record as a lesson. Requested next phase: merge.

## 2026-11-02 — merge attempt rejected

Attempt: `78fbf2ef-4935-4a46-9cb9-15a1b8a09bf8`.
Rebase target / built-on base: `eaa9450f89ef24779ec6143389a6da1c8f0048ec`.
Rejected head and unchanged retry head: `ce0774c7fc3f7e734f6db91de0899c80176faafa`.
Tree: `5803b0b29afafeca026b822dc6038ea0568a9982`.

The command applied this top without changing the reviewed commits. Worktree remains clean. No fetch, rebase, code repair, commit, merge gate or push was performed by B in this pass.

### Verification disposition

- E1: command-owned merge run `c83529b7-6463-4211-b43f-672149fdef3b` ran configured command `bun run framework:verify`, exit 1. Read back `implementation/check-verify-1793656803762-1051263.log`. The sole failing test was `capture-verify.ts --case record keeps failure evidence at caller and default holders`, in `.claude/hooks/tests/capture-failure-mode.test.ts`. Output: `caller+default run gained entries: !! seo/`, at `expectNoNew`, line 230. Its actual hook runner was `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`. The assertion watches whole-checkout ignored entries while parallel lanes run. Neither hooks nor runner configuration changes in this leaf, and the leaf's staged network roots are temporary. No plausible cause in the leaf diff was found, so the unchanged-head retry rule applies.
- E2: B ran `akrogon verify --attempt 78fbf2ef-4935-4a46-9cb9-15a1b8a09bf8`, run `a333e1b2-fe40-4a20-b37c-a45312128558`. Configured command remained `bun run framework:verify`, exit 1. Read back `implementation/check-verify-1793657109546-1248081.log`. The E1 hook case passed this time. The new blocking unit is `test:remote-image`, whose actual command is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. Its proxy control completed successfully; the subsequent normal run failed: `[FAIL] no network attempts during build: GET /; GET /`, then `remote-image: 1 assertion(s) failed`. The logged `CONNECT cdn.shopify.com:443` failure is the deliberate negative control, also present in the green base log, and is not the blocking failure. No remote-image code or fixture changes in the leaf. The hook result is inconsistent across runs, but the full required merge command remains red.
- E3: B then ran `akrogon verify --attempt 78fbf2ef-4935-4a46-9cb9-15a1b8a09bf8 --known-red`, exit 1: `verify known-red ce0774c7fc3f7e734f6db91de0899c80176faafa: fail`. The merge-base has a whole-green receipt, so the command correctly reused it without another base run: `476c1090-60f3-4502-a69a-cd7d828265ba`, base tree `87cf5153776dcef2ff607cfd13588bb13626c0d6`, `bun run framework:verify` exit 0. Read back its log at `../fair-share-candidates/implementation/check-verify-1793655182250-696515.log`: the hook case passes and the normal remote-image no-network assertion passes. The red-head failure therefore has no matching red base evidence. B agrees with the fail disposition. No base-red issue is filed because the filing condition is not met.

Run and ancestry records: `check merge-b-rejected-run: 0 implementation/check-merge-b-rejected-run-1793656829603-1247280.log`, `check merge-b-causal-scope: 0 implementation/check-merge-b-causal-scope-1793656841407-1247743.log`, and `check merge-b-known-red-evidence: 0 implementation/check-merge-b-known-red-evidence-1793657134167-1437043.log`, all read back with `akrogon log`.

### Handoff to A

The required merge command is red after its allowed unchanged-head retry and a failing known-red judgment. This is the merge skill's check.fix ending, not an operator-access blocker. B has no justified mechanical fix to this leaf and must not change test expectations or proof commands at merge.

A should reproduce the latest failure on run-check with the narrowest failing command, `node .claude/skills/dev-build-astro/test/remote-image/run.js`, retaining the rejected base/head and the `GET /; GET /` output above. The earlier hook case can be isolated with `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-failure-mode.test.ts -t 'capture-verify.ts --case record keeps failure evidence at caller and default holders'` if needed. Do not rerun the whole merge suite through run-check. A's report must record the reproduction or justified proof-command correction, plus the subsequent current-head proof, under the red-merge repair rules.

All completion-owner leaf briefs were gathered while verification ran. No completion or broadcast is due because nothing merged. Requested next phase: check.fix under this attempt.

## 2026-11-02 — check.review after red-merge check.fix

Verdict: **ready** to return to merge verification. No new Fixes, Nits or operator actions. F1 and F2 remain resolved.

Rejected and current head: `ce0774c7fc3f7e734f6db91de0899c80176faafa`.
Rejected and current base: `eaa9450f89ef24779ec6143389a6da1c8f0048ec`.
Current tree: `5803b0b29afafeca026b822dc6038ea0568a9982`.

A made no commit, product repair, proof-command correction or branch refresh. B confirmed the clean worktree and empty diff from the rejected head. There are no new Test-Change trailers, AREA changes or documented behavior changes to review. No range-diff is needed.

The report's red-merge entry identifies the rejected attempt, base/head, failing `GET /; GET /` output, narrow rerun command and green result on the same head. Read back both new logs:

- E4: `check remote-image-repro: 0 implementation/check-remote-image-repro-1793657216989-1439071.log`. Command: `node .claude/skills/dev-build-astro/test/remote-image/run.js`. The real Astro build completed, the no-network assertion passed, all image assertions ran, and output ended `remote-image: all assertions passed`.
- E5: `check remote-image-proxy: 0 implementation/check-remote-image-proxy-1793657220835-1439342.log`. Command: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js`. The injected fetch triggered the expected `CONNECT cdn.shopify.com:443` failure and the parent confirmed `remote-image proxy control: attempted fetch rejected`. The negative control remains effective.

Compared E4 with E2's kept failing full-run log, read back again: the same remote-image no-network assertion failed with `GET /; GET /` in the parallel suite and passes in the isolated rerun on identical code. Mark that unit **inconsistent**. E1's hook case already passed in E2. No product repair was made, so no product-fix red-before/green-after evidence is required. The exact cause of the stray requests has not been established, and this review does not claim a concurrency defect was fixed.

Scope and current configured leaf receipt: `check recheck2-b-scope: 0 implementation/check-recheck2-b-scope-1793657248144-1440527.log`, read back with `akrogon log`. The unchanged tree still has green cheap receipt `e654cf6f-c538-40dc-be3c-62812af5d30e`; previous criterion and suite evidence remains current because no input changed. No additional run is needed for this re-review.

The isolated green runs do not replace or clear the red full merge receipts E1/E2 or the failed known-red judgment E3. The next merge attempt must obtain its own passing full verification before landing. No base-red filing condition is met. No reusable Nit remains to record as a lesson. Requested next phase: merge.
