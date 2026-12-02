# Slot B review

- Phase `check.review`, 2026-12-01
- Base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f` (`origin/main`)
- Reviewed head `31ee3de9cc146d390491f5608c9651bfc2f2e5bd`
- Verdict `fix`

## Fixes

### F1. Criterion 4 fails when a page prints only the wrong price

The brief requires a page printing `$1,900` against a `$1,800` fact to fail with `CLAIM_BINDING_MISSING`. A provider review carrying that substitution passes at `assertClaimBindings`, both with an empty binding list and with a valid binding to the `$1,800` fact. This is the page check called by satellite content validation and `verify-network.ts:788`. At `content-weaver-contract.ts:1257–1261`, normalized 1900 is absent from the dossier set and skipped. The base matched the shared fragment 1. This is a scenario named by the brief, so it blocks even though normalizing away that fragment is correct.

The committed case at `content-weaver-contract.test.ts:1691–1692` also prints the unbound `$1,800`. The review probe shows that removing `$1,900` yields the same `CLAIM_BINDING_MISSING: 1800`. That is proof of coverage for the dossier number from criterion 1. The repair needs to reconcile the brief's observable result with the reader-only design and prove the agreed outcome at the page contract. Plan D4 documents the conflict, but the mixed-price case leaves the required result unverified.

### F2. The criterion 3 test observes only one number in each two-number case

At `content-weaver-contract.test.ts:1683–1686`, the dossier for `1,8000` contains only 8000, so losing 1 leaves the assertion green. The dossier for `1, 2` contains both figures, but the contract throws at the first missing figure, so losing 2 leaves the assertion green. Neither value has another test on its stated input. The review probe confirms the existing contract can observe each missing value independently by putting only that value in the dossier for the same page text. Add independent evidence for 1 in `1,8000` and 2 in `1, 2`. The logged M3 run does not demonstrate a list-specific failure. It stops at the preceding `1,8000` assertion on line 1684 before the list assertion runs.

## Evidence

- Read the planned `akrogon run-check --name content-weaver-contract -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` result in `implementation/check-content-weaver-contract-1796139890311-2283338.log`. All 95 tests passed. The run exercises the final test and product files and the diff preserves the existing cases and runner. No proof-command correction. Base red in `implementation/check-content-weaver-contract-base-red-1796139596401-2231988.log` shows five failing cases. The C4 failure there is the message difference in the mixed-price case.
- Read setup and cheap check logs `implementation/check-setup-1796139912424-2289298.log` and `implementation/check-cheap-1796139944102-2289298.log`. The implementation report records the green leaf receipt at the reviewed head. The targeted test is current and the separate review probe addresses the gaps above.
- `check claim-number-reader-review-b: 0` in `implementation/check-claim-number-reader-review-b-1796140077334-2345276.log`. Both wrong-price-only cases passed. The mixed-price case and its control both refused 1800. The independent criterion 3 cases refused 2 and 1 respectively. The diagnostic exits 0 after printing observed contract results.
- Read M1, M3 and M4 logs in `implementation/`. M1 catches loss of 8000. M3 also stops at the 8000 assertion. M4 catches the of-scan diverging from the review-text scan. The shared pattern reaches all six sites and the masking path keeps the original text offsets.
- Opened the skills area and reference index, the satellite citation and display-copy rules, and the review-copy satellite lane. Numeric normalization changes no documented rule. No AREA.md changed. No paid runs. `git diff --check origin/main...HEAD` passed.

## Test-Change trailers

- `a790782758873cee31e73b4bd4034221b613805c` — `Test-Change: .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts added the claim-number-reader describe block (criteria 1-4 cases, the comma-total masking case and the structural one-reader case); no existing expectation changed`. The file qualifies under the `test` segment and `.test.ts` basename in `src/test-files.ts`. The diff adds the stated block and preserves existing expectations. The brief and plan are the cited sources for the new block. F1 and F2 record the remaining proof gaps.
- `31ee3de9cc146d390491f5608c9651bfc2f2e5bd` has no Test-Change trailer and touches only the product file.

## 2026-12-01 check.repair

Started at reviewed head `31ee3de9cc146d390491f5608c9651bfc2f2e5bd`. Slot A's initial review has no additional Fixes. F2 is a missing-case repair using the planned Bun contract test and its existing `assertExactFailure`, `commaGeo`, and `commaFact` helpers.

### Handed to A

- F1 (criterion 4). The wrong-price-only page passes at the reviewed head, and the mixed-price test fails on the separate unbound `$1,800`. Resolving the brief and reader-only design conflict needs a decision on the product behavior and proof for that behavior. The current proof cannot accept that repair.

### Repaired by B

- F2 (criterion 3), commit `bb206613480a08a095716e36dcc13c51856624ed`. Added two independent cases at `assertClaimBindings`. One isolates the leading 1 of `1,8000` and expects `CLAIM_BINDING_MISSING: 1`. The other isolates the trailing 2 of `1, 2` and expects `CLAIM_BINDING_MISSING: 2`. Both values come from the brief's criterion 3 and the design's Q1. All 95 previous cases and their expectations were preserved.
- Deliberate break on `31ee3de9cc` with the two new cases present. Temporarily omitted those two members from the text passed to `readNumbers` in `printedNumbers`. The full unfiltered command `akrogon run-check --name claim-number-reader-f2-deliberate-break -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` returned `check claim-number-reader-f2-deliberate-break: 1` in `implementation/check-claim-number-reader-f2-deliberate-break-1796140800422-2679158.log`. Only the two new cases failed (95 pass, 2 fail).
- Restored the product file and ran the exact planned command on the committed head. `check content-weaver-contract: 0` in `implementation/check-content-weaver-contract-1796140812327-2808714.log` shows 97 pass, 0 fail. Both logs were read back. The branch diff for this repair contains only the two tests and passes `git diff --check`. The green test run covers F2, and F1 remains open for `check.fix`.

## 2026-12-01 check.review after check.fix, round 1

- Prior reviewed base/head `15ff5c808d1f9a94c70761a7dccebdf3c403e31f` / `31ee3de9cc146d390491f5608c9651bfc2f2e5bd`.
- Handed-off base/head `23162c44c96739942bba14afff98dd7305821a87` / `dc46292f2e804f3c5f2d296028e30aef315526f4`.
- Verdict `fix`.

### Fixes

**F1 remains open.** Brief criterion 4 requires `claim_binding_missing` when the page prints `$1,900` against the `$1,800` fact. The contract product file is byte-identical to the prior reviewed head, where B reproduced acceptance with the same provider named in the page, both with and without a binding. The repair adds two passing expectations for a competing spa's wrong-price-only page at `content-weaver-contract.test.ts:1707–1708`. Those expectations cannot prove the required rejection, and naming a competitor changes the scenario from the same-provider substitution. The mixed-price assertion still refuses the separate unbound `$1,800`. The control in the original review log already showed that the refusal remains when `$1,900` is removed.

The repair's base-red log `implementation/check-cnr-f1-base-red-1796141848999-3338259.log` fails at the first new `assertPass`, line 1707, with `CLAIM_BINDING_MISSING: 1`. It never reaches the mixed-price assertion on line 1709. That contradicts the plan note and repair report's explanation that the prices share no fragment and the wrong-price-only case passed at base. The groups share 1. The base refusal was incidental, but the brief explicitly names its observable outcome. Q1 locks atomic parsing and comma stripping. It does not specify that a wrong-price-only page should pass. The design's no-new-machinery clause concerns proof infrastructure. The planning note documents the tension with the reader-only scope. It cannot change the criterion. Resolve which outcome is in scope and make the test and report match it. Preserve atomic parsing in either case.

### Confirmed repair and checks

- F2 is closed. `4b1f44049f` rebases B's `bb20661348` without patch changes. The independent cases for 1 in `1,8000` and 2 in `1, 2` both pass on the handed-off head. The earlier deliberate break failed exactly those two tests.
- `check claim-number-reader-recheck-range: 0` in `implementation/check-claim-number-reader-recheck-range-1796142000801-3391616.log`. Range-diff shows the original test and product commits patch-equivalent after rebase. The two added commits change only the contract test. No conflict resolution changed product code.
- The planned unfiltered contract command is green at the handed-off head, 97 pass, 0 fail in `implementation/check-content-weaver-contract-1796141902764-3348773.log`. The report's `akrogon verify` receipt is green for that head and the setup and cheap logs were read back. The separate F1 deliberate-break run failed criterion 3 and left the changed criterion 4 case green. No paid runs. `git diff --check bfdc47e638..HEAD` passed. No documented rule or AREA.md changed in the repair.

### Test-Change trailers

- `dfba9ba226` and `bfdc47e638` carry the same trailer status as their initial-review equivalents. The original test commit lists the added cases and no existing expectation changed. The product commit touches no test.
- `4b1f44049f` cites brief criterion 3 and design Q1 for the two added cases. The trailer names the exact changed test path, and the diff preserves prior expectations.
- `dc46292f2e` cites B's mixed-price control for the same path. The source supports the claim that the unbound real price is sufficient for the mixed-price refusal. It does not support treating acceptance of a wrong-price-only page as satisfying criterion 4. F1 accounts for the changed expectation and the evidence mismatch.

## 2026-12-01 check.repair, round 2

Reviewed head remains `dc46292f2e804f3c5f2d296028e30aef315526f4`. F1 is the only open Fix. The root is the dossier membership gate in `assertNumberCoverage`, which skips the normalized 1900 because the dossier contains 1800. Round 1 kept the gate as-is and made competitor-price acceptance an expected test outcome. A search for `1,900`, `1900`, and the wrong-price case in the contract scripts and tests found the criterion 4 fixture as the only test of that price pair. Its two new assertions expect acceptance. Its third assertion throws for the separate unbound 1800. No existing proof at this head accepts a repair that rejects the wrong price in the brief's scenario.

### Handed to A

- F1 (criterion 4). This requires the product behavior and its proof together. Use the same-provider substitution from B's kept probe: dossier fact “A chemical peel costs $1,800”, page “Peel Co lists a chemical peel at $1,900.”, empty bindings. Assert `CLAIM_BINDING_MISSING` for that body alone and demonstrate red on the reviewed head, then green with the repair. Keep the atomic reader and fix the plan/report account of the base evidence. The base-red log shows a refusal on the shared fragment 1. If retaining the rejection needs a change to the locked scope, surface that conflict for a scope decision.

B made no branch changes. The previous planned run on this head still has 97 pass, 0 fail. Its criterion 4 test encodes the wrong outcome for the brief scenario as described above.

## 2026-12-01 check.review after check.fix, round 2

- Reviewed base `23162c44c96739942bba14afff98dd7305821a87`.
- Prior reviewed head `dc46292f2e804f3c5f2d296028e30aef315526f4`. Reviewed head `96100f7b4ec0849fe85fff27d63798b7de33fc1b`.
- Verdict `fix`. F2 remains closed. F1 is the scope decision below.

### Operator actions

- F1 (criterion 4). Decide whether this leaf must reject a wrong-price-only page. To keep the leaf focused on normalization, revise criterion 4 to require rejection of the unbound normalized dossier price, with the expected outcome for a wrong-price-only page stated separately. To keep the current criterion, explicitly authorize value-mismatch validation and define how the check associates the printed price with the dossier fact when bindings are empty. The brief still requires refusal. The design specifies atomic number reading and the current contract gates on membership in the dossier-number set. An unbound price has no existing link to a particular fact. Scope that association before another product or test repair.
- Evidence for the decision: as slot B, reviewed the planned run and the exact same-provider case at `content-weaver-contract.test.ts:1708`. The current head accepts the wrong price. The real-base run refuses it at that line with `CLAIM_BINDING_MISSING: 1`. The refusal comes from the shared digit fragment. The new head test expects acceptance with and without a binding to the $1,800 fact and expects refusal of the distinct, unbound $1,800 print. This proves normalization and dossier coverage. It leaves the brief's wrong-price refusal unmet. Round 2 corrects the round-1 fragment account and uses the requested same-provider case. The branch still has the same product code as the prior reviewed head.

### Verification and trailer

- Read the base-red log `implementation/check-cnr-r2-base-red-1796142533709-3879698.log`. Criterion 4 fails at its first `assertPass`. That run does not reach either later exact-message assertion. Read the green rerun and the planned unfiltered run at the reviewed head, `implementation/check-content-weaver-contract-1796142554528-3885985.log`. All 97 tests passed, including both criterion 3 cases added for F2.
- Read setup and cheap logs `implementation/check-setup-1796142556707-3886341.log` and `implementation/check-cheap-1796142583790-3886341.log`. The report records a green leaf receipt for the reviewed head. The base is the same as the prior review. The only repair commit is `96100f7b4e`. `git diff --check dc46292f2e..HEAD` passed. No documented rule or AREA.md changed. No paid runs.
- The repair's `Test-Change:` trailer names the exact test path and describes the new same-provider assertions. The cited fragment behavior supports the normalization checks. The two pass expectations still encode the opposite of criterion 4's stated result. An operator scope decision is required to accept them as criterion 4 proof. The earlier trailers retain their prior judgments.

## 2026-12-01 check.repair, round 3

The only open item is the operator scope decision for F1. Criterion 4 still requires refusal of the wrong-price-only page. The current head `96100f7b4ec0849fe85fff27d63798b7de33fc1b` accepts that page, and the existing coverage check has no way to associate its unbound price with a particular dossier fact. F2 remains closed. The 97-test run and green leaf receipt cited above are current on this head.

Stopped at `failed` pending an operator decision. Keep this leaf limited to number normalization and revise criterion 4 accordingly, or explicitly authorize price-mismatch validation and define how to pair unbound page prices with dossier facts. The branch is clean and this pass made no commit.

## 2026-12-01 check.review after operator scope decision

- Base `23162c44c96739942bba14afff98dd7305821a87`. Prior reviewed head `96100f7b4ec0849fe85fff27d63798b7de33fc1b`. Reviewed head `10d86136d0ed5b87cf5ad8366653fd6a0ae9601f`.
- Verdict `ready`. F1 and F2 are closed.

### Scope and proof

- The closed consult `claim-number-reader-1` records the operator's choice to keep normalization in scope. The revised brief requires the page printing the dossier's unbound `$1,800` to fail on normalized 1800. A page printing only `$1,900` is outside that coverage check. Both outcomes are exercised as separate calls in the criterion 4 case. The consult ID is the scope decision record.
- The initial base-red contract log `implementation/check-content-weaver-contract-base-red-1796139596401-2231988.log` reaches the equivalent unbound `$1,800` assertion and reports `CLAIM_BINDING_MISSING: 1` against expected `CLAIM_BINDING_MISSING: 1800`. The round 2 base-red run stops on the distinct wrong-price-only assertion, so the initial run is the base evidence for the actual dossier price.
- The planned unfiltered contract command ran on the reviewed head, 97 pass, 0 fail in `implementation/check-content-weaver-contract-1796143868615-505058.log`. Both F2 assertions passed. Read the green setup and cheap logs `implementation/check-setup-1796143871147-506277.log` and `implementation/check-cheap-1796143897720-506277.log`. The implementation report records a green leaf receipt for the exact head.
- The only repair commit since the prior review changes the test comment. Its `Test-Change:` trailer names the exact path and cites the recorded scope decision. The assertions and product code are unchanged. The earlier criterion 4 trailers are now evaluated against the amended brief, which permits the wrong-price-only control. Earlier trails for criterion 3 and the original tests retain their prior judgments. No AREA.md or documented product rule changed. `git diff --check 96100f7b4e..10d86136d0` passed. No paid runs.
