# Review B: pre-page-evidence

Date: 2026-11-18. Phase: check.review. Verdict: **fix**.

- Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
- Reviewed head: `cd46f69437a550f43e702dcf3dc53ac76400ec42`.
- The reported proof head `927538fcd135ce23098d1195b6b2f28fffdda837` has an identical tree to the reviewed head. The final commit only adds a commit message trailer, so the proofs remain current.
- Reviewed the brief, design, plan, report, complete diff, shared dist-root contract, documented pre-page/post-build commands, prohibitions, verification gate and configured test runners. No peer review was read. No code was changed or committed.

## Fixes

### F1. Skipped check results crash the source-failure summary

Location: `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:1574` and `:1580`, with skipped results introduced at `:1466` and `:1540`.

Real source: the documented pre-page CLI runs before a build, and Check 1 explicitly handles a developer creating the prohibited `src/data/pages.json`. That is both the brief's intended pre-page workflow and the plan's named `pre-page-source-checks-still-run` scenario. The same failure-summary path is reached by any blocking source violation.

Both built-output results are now `null` in this mode, but the failure summary still reads `fontDeliveryCheck.ok` and `rasterCheck.ok` unconditionally. A no-dist fixture with `src/data/pages.json`, invoked with the documented mockup/component-library flags, reaches the source checks, prints the three skips, then throws at line 1574. It loses the remaining violation summary and correction guidance. The skipped count is also printed only in the successful branch, so merely fixing the null reads still leaves failed source runs without the count required by brief criterion 1 and plan D1.

Evidence: `check review-B-source-failure-corrected: 1 implementation/check-review-B-source-failure-corrected-1794988626535-937114.log` (read back with `akrogon log`). Short excerpt:

```text
TypeError: Cannot read properties of null (reading 'ok')
    at main (.../verify-astro-architecture.js:1574:28)
```

The existing `pre-page-source-checks-still-run` case remains green because it checks only status 1 and the earlier Check 1 failure marker. Repair both nullable-result consumers and preserve complete diagnostics/counts on the failing path. Add the boundary regression that distinguishes the intended failure from an uncaught exception, with red-before/green-after evidence.

### F2. A prose matcher replaces review of the documentation's meaning

Location: `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:1034-1041` (`doc-prohibitions-directs-modes`).

Real source: the model-written `prohibitions.md` edit produced by this leaf. The configured source-check runner now decides whether that explanation correctly directs pre-page and post-build usage by requiring `before Phase 10`, `after Phase 15`, and `dist-root` somewhere in a broad prose suffix. These are narrative instructions, not an executable command. The check substitutes phrase matching for the reviewer's choice about whether the instructions convey criterion 4. It can accept the phrases even when their relationship is wrong and imposes wording on later valid edits.

This is a Fix under check-issue's standing-design model-choice rule and explicit prohibition on tests of prose wording. No failed run is needed for that rule. Plan C4's description of this assertion as a property does not change its function. Remove the prose assertion and record criterion 4's documentation reading in review. Keep the distinct check of the literal post-build command and its CLI behavior. The current two documentation edits do convey the required non-strict pre-assembly and strict `--dist-root` post-build instructions. This finding concerns the mechanical judge, not those edits. Correcting this existing expectation belongs to A under the repair split.

### F3. No test verifies the required numeric skip count

Location: `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:967-973`.

Brief criterion 1 requires each of the three skips to be counted in the summary. The planned proof explicitly promises count 3. Instead, `summaryLine` is only the matched word `skipped`, and `skipLines >= 3` counts markers across the whole output, not the summary number. No other added assertion reads that number. Thus this done-criterion's numeric behavior has no test that catches its failure.

Evidence: `check review-B-skip-count-coverage: 0 implementation/check-review-B-skip-count-coverage-1794988682423-989517.log` (read back). An in-memory probe ran the unchanged source-check suite while replacing the child CLI's `3 check(s) skipped` with `0 check(s) skipped` before assertions received it. It reports one corrupted output and all 19 cases still pass. This is evidence of a missing mechanical criterion check, not a claim that current green-path output has the wrong count.

Assert the numeric count against the three required skip records and show that a deliberate wrong count fails. Numeric checks are permitted function checks. This existing-expectation correction belongs to A under the repair split.

## Verification evidence

- Existing current source proof: `check impl-sb-arch-source-checks: 0 implementation/check-impl-sb-arch-source-checks-1794988430039-848480.log`, read back. All 19 cases pass, subject to F1-F3.
- Existing regression proof: `check impl-sb-arch-selftests: 0 implementation/check-impl-sb-arch-selftests-1794988442523-848980.log`, read back. The configured runner includes the full source-check driver without skips or filters.
- Frozen file proof: `check impl-criterion5: 0 implementation/check-impl-criterion5-1794988447878-849718.log`, read back. The complete reviewed diff also leaves `pre-page-gate.md` unchanged.
- Required check: `check cheap: 0 implementation/check-cheap-1794988493367-852464.log`, read through `akrogon log`; `issues/timings.jsonl` records its normal exit 0. The report records green `akrogon verify`. No implementation changes followed that run, so no full-suite rerun was needed for this review.
- Setup before the dependency-using probe: `check review-B-setup: 0 implementation/check-review-B-setup-1794988588028-881968.log`, read back. It ran the configured install under the git-path install lock.
- The first ad-hoc reproduction (`check review-B-source-failure: 1 implementation/check-review-B-source-failure-1794988608411-910592.log`, read back) failed in my fixture setup because `src/data/` did not exist. It is not product evidence. The corrected run creates that directory and establishes F1. Both runs removed their temporary fixture in `finally`.
- Planned natural-red and strict/legacy deliberate-break logs were read back: `check-plan-red-confirm-1794988362017-832859.log`, `check-plan-break-strict-1794988311832-828491.log`, `check-plan-break-legacy-1794988349618-831670.log`. They show the planned failures before the product change. No proof-command correction, disabled runner, changed fixture dependency, or stale post-test-edit proof was found.
- All review run-check invocations produced a `check <label>:` line. No abandoned capture recovery is required. F1 is caused by this diff, so it is not a known-red candidate.

## Test-Change trailers

Listed from `def6a2465a33cdb69451fb8209fbc2a269073b07..HEAD`:

1. `cfbe3e3e730d7c8d4cc352622fea9286948c168b`: `Test-Change: new CLI-boundary cases in runSourceChecksSelfTest for the pre-page no-dist-root skip mode; natural red at planning (DIST_ROOT_MISSING early exit and missing --dist-root in doc command).`
2. `cd46f69437a550f43e702dcf3dc53ac76400ec42`: `Test-Change: .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js added pre-page no-dist-root CLI cases to runSourceChecksSelfTest for #647; no existing expectation changed; later commit adds the product skip-mode logic in the same file`

The cited source matches seed #647 as carried in the brief, and the natural-red log confirms it. The diff adds cases without changing or removing existing expectations. The production script does not match `src/test-files.ts`'s test-path rule, so there are no changed old matched test files requiring path trailers. These additions still need F1-F3 corrected.

## Documentation and bounds

The changed documented behavior is the non-strict no-dist pre-page invocation plus the explicit post-build `--dist-root`. The relevant unchanged pre-page page and changed post-build/prohibitions pages were opened. The architecture-compliance gate already passes `--strict --dist-root`, as the design states. No `AREA.md` or index changed, and no new dead pointer was introduced in the changed lines.

No model/outside stage, paid launch, live operation or grant is part of this leaf. Count audit: zero paid/live launches, consistent with the local test logs and this leaf's timing entries. No operator actions or retained resources. No Nits.

Requested destination: `check.repair`, verdict `fix`. The phase command determines the aggregate destination after both initial verdicts.

## check.repair — 2026-11-18

Read both initial reviews at `cd46f69437a550f43e702dcf3dc53ac76400ec42`. A reported no Fixes. B's F1 is repaired. F2 and F3 remain for A under the test-expectation exception.

### F1 repaired

- Reproduction commit: `13dd652eb486474e217a7d6f2f8b4f346c5dff8e`. Adds the single CLI-boundary regression `pre-page-source-failure-summary`, using the existing no-dist fixture/helpers. It requires the intended exit 1, empty stderr and numeric skip count 3 for the real prohibited `src/data/pages.json` scenario. The helper now exposes stderr. The commit carries a `Test-Change` trailer citing F1's actual pre-page workflow and brief criterion 1.
- Fix commit: `22af4a0424b4ab1c6b3e543f53fe9d1eccc90b89`. Both summary consumers respect the permitted skipped/null result. The skip count is emitted once in the shared summary before the success/failure branch, so failing runs also report it.
- Searched every `fontDeliveryCheck` and `rasterCheck` use in the script. The two summary reads were the only consumers lacking the skip branch already present at the primary reporting sites. No other affected consumer remains. This is the first repair of F1.
- Red before product repair: `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1794988850543-1105791.log`. The new regression alone fails, showing `summary=null` and the uncaught null `.ok` access. The regression was committed before changing product behavior.
- Green after product repair: `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1794988877657-1118857.log`. All 20 source-check cases pass, including A's planned proofs and the new regression. Both logs were read back with `akrogon log`.

### Current proof and scope

- Setup: `check repair-B-setup: 0 implementation/check-repair-B-setup-1794988815128-1093945.log`, read back. Used the configured frozen install under the git-path lock before dependency-using proof.
- Committed-head regression proof: `check repair-B-arch-selftests: 0 implementation/check-repair-B-arch-selftests-1794988909035-1134313.log`, read back. Runs the existing configured self-test aggregate on `69cfc2ab9e762c0e5eb353a6a50e41212a7c8b13`, including all 20 source cases, head-slot, motion, raster, markdown, scan-helper and composition/page-map cases. This reruns every changed script-dependent criterion proof through the planned runner. No filters, disabled cases or runner changes.
- The first phase move refused the product commit because the frozen-file guard requires a `Test-Change` citation on that file's latest touch. Amended only its commit message to cite F1's real source and criterion, producing final head `22af4a0424b4ab1c6b3e543f53fe9d1eccc90b89`. Its tree is identical to tested head `69cfc2ab9e762c0e5eb353a6a50e41212a7c8b13`, so proof remains current.
- C5's prior empty-diff proof remains applicable: `pre-page-gate.md` and its proof inputs were not changed. No docs, fixtures, lockfile or shared dist-root helper changed in this repair.
- Worktree clean after the two commits. `git diff --check cd46f69437a550f43e702dcf3dc53ac76400ec42..HEAD` passes. No temporary helper files were created, and the self-test fixture cleanup ran normally.
- No paid/live launches, operator actions, missing machinery, abandoned run captures, known-red claims or proof-command corrections. The expected regression red is caused by F1 and went green after its repair. No full configured verification was run for this `check.fix` handoff, as the repair skill requires.

### Handed to A

- **F2:** Remove the prose-matching `doc-prohibitions-directs-modes` expectation and record criterion 4's documentation reading. Exception: correction/deletion of an existing test expectation belongs to A. The literal post-build-command test remains relevant.
- **F3:** Correct `pre-page-skip-mode` to verify criterion 1's numeric summary count on the successful pre-page run, then demonstrate a deliberate wrong count turns it red using the existing `test:sb-arch-source-checks` runner. Exception: correction of an existing test expectation belongs to A. F1's new failure-path regression does not replace this successful-path proof.

Requested destination: `check.fix` with F1 repaired and F2/F3 handed to A.

## check.review re-check — 2026-11-18

Verdict: **ready**. All earlier Fixes resolved. No new Fixes, Nits or operator actions.

### Reviewed scope

- Prior reviewed base: `def6a2465a33cdb69451fb8209fbc2a269073b07`. Prior reviewed head: `cd46f69437a550f43e702dcf3dc53ac76400ec42`.
- Handed-off base remains `def6a2465a33cdb69451fb8209fbc2a269073b07`. Reviewed repair head: `8c861a5519250e2ca2616c5944556b7f6c812172`.
- Independently computed `git range-diff <prior base>..<prior head> <handed-off base>..<handed-off head>` through run-check. The original three commits are unchanged, and only the three recorded repair commits are added. No rebase, main commits or conflict resolutions to review.
- Evidence: `check recheck-B-range-diff: 0 implementation/check-recheck-B-range-diff-1794989135782-1218425.log`, read back with `akrogon log`. Inspected the entire repair diff and A's narrower `22af4a042..8c861a5519` diff. Worktree clean, head unchanged, diff whitespace check passes.

### Findings resolved

- **F1:** Both nullable built-output results are excluded from failure-summary reads when skipped. The numeric skip count is emitted once before the result branch. The retained `pre-page-source-failure-summary` regression passes on the current head, requiring exit 1, empty stderr and count 3 for the prohibited centralized-file scenario. The earlier red-before/green-after evidence remains applicable to the product repair, which A did not change.
- **F2:** The prose-matching case is deleted with its reason cited in the repair commit, plan implementation notes and report. Read the actual `prohibitions.md` enforcement lines again: they direct non-strict verification before Phase 10/page assembly and strict verification with `--dist-root` after Phase 15/the build. This satisfies criterion 4's documentation meaning. The literal post-build command still carries `--strict --dist-root` and retains its CLI-boundary check. Removing the model-choice proxy is the required correction, not disabling a valid planned functional check.
- **F3:** `pre-page-skip-mode` now requires exactly three skip markers and parses the summary's numeric field as 3. A's deliberate wrong-count proof turns both the success-path test and F1's failure-path test red with a reported count of 0. The restored current-head source suite passes. The assertions verify mechanical counts rather than model-written prose.

### Proof audit

- Deliberate break: `check fix-break-count: 1 implementation/check-fix-break-count-1794989015531-1186652.log`, read back. It ends with the runner's own two failing cases and shows the intended numeric mismatch, not a killed or incomplete run.
- Current planned source proof: `check fix-sb-arch-source-checks: 0 implementation/check-fix-sb-arch-source-checks-1794989022595-1192047.log`, read back. All 19 retained cases pass after the latest expectation changes. The case count is the previous 20 minus the invalid prose matcher, with F1's regression retained. The configured runner and all remaining cases are unchanged.
- Current required check: `check cheap: 0 implementation/check-cheap-1794989056590-1196296.log`, read through `akrogon log`; the corresponding `issues/timings.jsonl` entry confirms exit 0. A records green `akrogon verify` on the exact reviewed head. No code or proof inputs changed afterward, so no redundant suite rerun is needed.
- The earlier full architecture self-test proof remains relevant to unchanged product behavior. The source group whose expectations changed has a later complete green run, so no changed test relies on a stale proof.
- Criterion 5 remains satisfied: direct comparison of `def6a2465a...HEAD` for `pre-page-gate.md` is empty. Opened its unchanged documented commands again. No documented behavior changes in this repair, no AREA/index changes, no new doc pointers.
- No proof-command correction or red-merge recovery applies. No check was skipped, filtered or disabled beyond the explicitly rejected prose assertion. No known-red claim, abandoned capture, paid/live launch or retained fixture. Local log and timing entries agree with zero paid/live use. No reusable Nit remains held by B.

### Additional Test-Change trailers

All three repair trailers name `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`:

- `13dd652eb486474e217a7d6f2f8b4f346c5dff8e`: `review-B F1: the documented pre-page CLI must report a prohibited src/data/pages.json without an uncaught exception and count all three skips, per brief criterion 1`.
- `22af4a0424b4ab1c6b3e543f53fe9d1eccc90b89`: `review-B F1: preserve source-violation diagnostics and three counted skips for the documented pre-page CLI when src/data/pages.json exists, per brief criterion 1; existing test expectations are unchanged`.
- `8c861a5519250e2ca2616c5944556b7f6c812172`: `corrected two expectations handed to A in review-B F2/F3; removed case is a model-choice proxy, numeric count assertion cites brief criterion 1`.

Each citation matches its actual change and the named finding/criterion. The removed expectation has the required reason, and the numeric correction has the required deliberate-break evidence. No changed path newly matches the test-path rule. The frozen production file's latest touch also carries its explicit citation.

Requested destination: `merge`, verdict `ready`.

## merge — 2026-11-18, attempt 1b964816-85d5-428b-aa2d-3385c79a5b39

- Applied top and tested head: `8c861a5519250e2ca2616c5944556b7f6c812172`. Rebase target/batch built-on: `def6a2465a33cdb69451fb8209fbc2a269073b07`. Worktree clean and at the recorded top. No fetch, rebase, code change or push performed by B.
- Land wake: `red`, verify run `5fb5f808-d84b-4441-8825-794ca5788124`. Failing configured command exactly: `bun run framework:verify` (merge receipt label `verify`, exit 1).
- Evidence: `check verify: 1 implementation/check-verify-1794990009223-1274054.log`, read through `akrogon log`, plus the run receipt and timing entry. Sole recorded failed test: `design-prep rerun sequence > one two-cycle sequence: display-copy redispatch after a DONE log, pending upgrade members kept through repairs, at-target drop beside a later admission` in `.claude/skills/design-satellite-homepage/test/design-prep.test.ts:1493`. The runner reports `this test timed out after 5000ms` at 5020.18ms, with child statuses 1 in legs 3-7, and ends with its own suite verdict.
- Causal judgment before retry: the diff changes only `verify-astro-architecture.js` and two dev-build-astro docs. It touches no homepage-design test, dispatcher or runner config and shows no plausible cause for this timeout. This is eligible for the one unchanged-head merge retry under lifecycle-rules, not a repair or a known-red claim yet.
- Next operation: `akrogon verify --attempt 1b964816-85d5-428b-aa2d-3385c79a5b39` on the unchanged head.
- Retry run `089132f6-52e5-4ac2-8c33-3526f6261e6f` finished red on the unchanged head: `verify verify: 1 implementation/check-verify-1794990756925-1654407.log`. The original homepage-design test passed in 2012.21ms, so its original timeout did not recur. The retry instead fails four EmDash route cases, including `(unnamed)`, during fixture dependency installation. The served-rest-routes and add-offer-sitemap output explicitly reports `GET https://registry.npmjs.org/js-base64/-/js-base64-3.9.7.tgz - 404`. The runner completed normally with `framework:verify:core`/`framework:verify` exit 1. The leaf changes no EmDash code, fixture or dependency configuration, so this new red also has no plausible cause in its diff.
- Next operation under the persistent-red rule: `akrogon verify --attempt 1b964816-85d5-428b-aa2d-3385c79a5b39 --known-red`. No repair or accepted baseline claim yet.
- Known-red result: `verify known-red 8c861a5519250e2ca2616c5944556b7f6c812172: fail`, exit 1. The base already has a completed whole-green merge receipt: run `78a7da24-5079-4465-bdf2-0955186829a7`, base SHA `def6a2465a33cdb69451fb8209fbc2a269073b07`, command `bun run framework:verify`, exit 0. The tool therefore did not launch a new base pass. That green base does not cover the current red head. B agrees the known-red clearance is unavailable. No matching red-base claim is made or filed.

### Merge red handed to A

The rejected command and its arguments are exactly `bun run framework:verify`, run by `akrogon verify --attempt 1b964816-85d5-428b-aa2d-3385c79a5b39` on head `8c861a5519250e2ca2616c5944556b7f6c812172`, built on `def6a2465a33cdb69451fb8209fbc2a269073b07`. Retry run/log: `089132f6-52e5-4ac2-8c33-3526f6261e6f` / `implementation/check-verify-1794990756925-1654407.log`. Read the final kept log through `akrogon log`, including each failure's context and the normal completion summary. It reports:

- **T1:** `route-buckets conversion writes the handler, removes rest files, keeps the prerendered storefront file and writes the record`. `route-buckets.test.ts:110`: write-profile exit expected 0, received 1.
- **T2:** `route-buckets legacy fixture keeps today's routes and writes dir-parent record rows`. Same route-buckets fixture/write-profile boundary returns a failing status.
- **T3:** `(unnamed) test:emdash-routes`. `served-rest-routes.test.ts:46` setup fails with `WRITE_PROFILE_FAILED: bun install failed`, then `GET https://registry.npmjs.org/js-base64/-/js-base64-3.9.7.tgz - 404`.
- **T4:** `a later published offer is committed to the served-route record and listed in the sitemap`. `add-offer-sitemap.test.ts:8`, through `helpers/offer-hub.ts:55`, fails on the same explicit tarball 404 during `write-profile.ts`.

The relevant suite's final summary is 3 pass / 4 fail across 3 files. T1/T2 expose only status 1, while T3/T4 expose the dependency error directly. A must establish their complete causal fit with the narrow configured command `bun run test:emdash-routes` through `akrogon run-check`, never the whole merge suite. The initial homepage-design failure is recorded above for history and passed in the retry. Any necessary proof-command correction belongs to A under plan.synthesis's equivalence rule.

No code, test expectation, fixture or dependency was edited at merge. Worktree remains clean on the rejected head. No manual push, merge-check clearance or broadcast occurred. Gathered the completion owner `pre-page-architecture/ISSUE.md` and both leaf briefs. The second full verify remains red and known-red failed, so the merge skill's Shared endings requires `check.fix`; this is a verification handoff, not an operator-only blocker.

## check.review re-check after merge red — 2026-11-18

Verdict: **ready**. No repair diff, new commits, new Fixes, Nits or operator actions.

- Prior reviewed/rejected head and current reviewed head are identical: `8c861a5519250e2ca2616c5944556b7f6c812172`. Base remains `def6a2465a33cdb69451fb8209fbc2a269073b07`. `git diff --exit-code <rejected head> HEAD` is empty and the worktree is clean. No branch refresh, conflict resolution, test change or additional `Test-Change` trailer to audit.
- The report now records the rejected configured command (`bun run framework:verify`), merge attempt, rejected base/head, EmDash failing output, narrow reproducing command (`bun run test:emdash-routes`, no added arguments), rerun base/head and green result. The narrow rerun is the same configured suite named in the merge handoff, not a proof-command correction or a reduced set of its cases. No product repair was made, so a new red-before-fix reproduction is not required.
- Read `check fix-emdash-routes: 0 implementation/check-fix-emdash-routes-1794991101198-2121867.log` with `akrogon log`. It completed normally: 15 pass, 0 fail, 122 assertions across the three configured files. T1, T2 and T4 now pass explicitly. The setup that previously produced T3's unnamed failure succeeds, allowing all served-route cases to execute and pass. This establishes that the observed external installation failure no longer reproduces on the unchanged head. The earlier homepage timeout also passed in the full merge retry already recorded above.
- Audited the incomplete first narrow run `d77a1d56-948c-4ded-b615-bf9f71a32931`: read its capture pair and the existing `cleared-d77a1d56-948c-4ded-b615-bf9f71a32931.md`. It ended before the final case and is not accepted as proof. Independently confirmed absence of its server PIDs and listening fixture ports, plus no matching run owner in the real `/var/tmp` leaf temp root: `check recheck-B-abandoned-absence: 0 implementation/check-recheck-B-abandoned-absence-1794991247531-2289906.log`, read back. Appended that read-back to its cleared record. No live/paid resources or grants are involved, and nothing required deletion. The later complete green run does not substitute for this cleanup evidence.
- F1-F3 remain resolved on the identical tree. Their accepted criterion proofs and the leaf-scope green required-check receipt remain current. No documented behavior changed, no AREA/index/path changes, no disabled test or changed runner/config/lockfile. No further test rerun is warranted during this evidence-only review.
- The narrow green run clears the repair handoff. It does **not** claim a green merge receipt: the next merge attempt must still run its configured verification. The previous rejected full runs and known-red failure remain recorded, with no red-base claim.

Requested destination: `merge`, verdict `ready`.
