# Slot B review, 2026-10-29

Verdict: **nits**. No blocking Fixes or operator actions.

Base: `bacdbf1eb5f85955dfe70cc0c971b2fab101701a`.
Reviewed head: `db9805045a025fe37d9c5f995696af4aeddcee00`.
Initial review, performed blind without reading slot A's review.

## Findings

N1. `implementation/report.md`, Known limitations, claims that a window dispatch reaches document listeners through capture. It does not: the event path starts at the dispatch target and follows parents, and window has no document parent ([DOM event dispatch](https://dom.spec.whatwg.org/#concept-event-dispatch)). The existing EmDash fixture registers `document.addEventListener('consent_update', ...)`, so that listener will not receive this gate's window dispatch. The stub recognizes the event name without modeling event propagation. This is deferred because the locked design explicitly requires a window listener, limits external-CMP proof to the stub, and tests provider execution rather than delivery to a document listener. First-paint providers can still pass as required. Promote this to a Fix if a required supported consumer defers its provider behind that document listener, or if a done-criterion requires live document-bridge compatibility. No test or new issue requested. Recorded as a judgment lesson in the registered checkout's `learnings/history/2026-10-29-event-target-proof-scope.md`.

## Contract and scope review

The product grants immediately after successful navigation and before creating the poll deadline. Both grant expressions match the locked design. Consent absence and accept-marker absence return named failures, and `finally` stops the browser adapter. Granted/noop/retry behavior remains in its existing branches. Provider polling is unchanged apart from reporting the consent step on failure.

Opened the affected behavior contract, `subroutines/analytics/consent-lifecycle.md`, plus the skill/index pointers, provider instructions and EmDash wrapper. Section 3 declares the window listener, `event.detail`, and banner accept marker as criterion 4 requires. `verification-gates.json` describes the grant path. No `AREA.md`, lifecycle verifier, runner configuration, lockfile, or lesson removal is in the reviewed diff. No unrelated code changes or new dependency.

## Verification

All cited logs were read with `akrogon log`. Paths below are relative to this leaf.

| Evidence | Result |
|---|---|
| `check selftest-base-red: 1 implementation/check-selftest-base-red-1793270554816-1644118.log` | Deferred banner and external bridge fail before the product change. Missing marker and missing consent incorrectly pass before the change. This supplies fail-before evidence for the new cases. |
| `check selftest-green: 0 implementation/check-selftest-green-1793270703142-1760936.log` | All fixture cases and adapter assertion pass, including both loading patterns, named failures, bridge reporting, granted defaults, noops and retries. |
| `check emdash-gate-tests: 0 implementation/check-emdash-gate-tests-1793270707380-1778307.log` | 3 pass, 0 fail. Dist binding and live-base-URL verdicts remain green. |
| `check simple-banner-live: 0 implementation/check-simple-banner-live-1793270776904-1816662.log` | Real EmDash banner conversion and all gates pass, 1 test with 34 assertions. |
| `check consent-lifecycle-selftest: 0 implementation/check-consent-lifecycle-selftest-1793270709810-1787942.log` | Existing lifecycle fixtures pass. |
| `check cheap: 0 implementation/check-cheap-1793270801221-1888055.log` | Required configured checks pass. |

The two `node ... --self-test` commands are exactly the commands behind the plan's `bun run test:script-execution-gate` and `bun run test:sb-consent-lifecycle` scripts. Other proof commands match the plan. No planned test is skipped, filtered, or disabled. All green proof runs follow the final code/test/helper/fixture edits at `a0f2d13265`. The final commit is empty, confirmed by `git diff a0f2d13265 HEAD --stat`, so those proofs remain current. `akrogon verify` reused receipt `db9f6946-bd79-48f3-8b50-b2f4fe2d0781`, tree `82f217acb299cac40ef6d0c2b08b5e8375093ecf`.

Independent inspection traces:

- `check review-b-context: 0 implementation/check-review-b-context-1793270883738-1942760.log` records head, clean worktree, commit trailers, changed files and readiness proof limits.
- `check review-b-details: 0 implementation/check-review-b-details-1793270908792-1954634.log` records the test-file rule, stub and actual document-listener consumer.
- `check review-b-proof-files: 0 implementation/check-review-b-proof-files-1793270915689-1958882.log` confirms tree equivalence and reads the wrapper tests.
- `check review-b-scope: 0 implementation/check-review-b-scope-1793270963325-1970638.log` includes a clean diff whitespace check and the contract/stub inspection.

External-CMP event delivery remains outside the recorded real-browser probe. It is covered through the planned stub and direct expression inspection, not a live CMP transition. No new live operation or paid launch was performed.

## Test-Change trailers

Inspected `<base>..HEAD` using the installed command's `src/test-files.ts` path rule. The trailers are:

1. `f1390d8f35`: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js self-test section gains consent/ops assertions and six new fixture cases; unchanged-path cases keep their expectations.` Accepted against brief criteria 1–3. The gate file itself does not match the path rule, but hosts its self-test.
2. `f1390d8f35`: `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs models consent state from served HTML and logs ops to SCRIPT_EXECUTION_STUB_OPS; existing eval/network semantics unchanged.` Accepted against the design's explicit stub model and criteria 1–3. Loader logic was extracted without changing the existing first-paint semantics.
3. `f1390d8f35`: `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts written config gains the privacy.consent block the gate requires; expectations unchanged.` Accepted against design Q3 config and criterion 3.
4. `f1390d8f35`: `gtm-pass/ga4-pass/gtm-missing-fail fixture configs gain explicit privacy.consent; gtm-missing-fail keeps failing on the missing loader.` This collective trailer is supplemented by the following exact-path trailers.
5. `f9e113f2c4`: `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/gtm-pass/analytics-config.yaml gains privacy.consent mode none / default granted — the gate now requires the block on container configs.` Accepted against design Q3 config and criterion 3.
6. `f9e113f2c4`: `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/ga4-pass/analytics-config.yaml same consent block for the granted path.` Accepted against the same source.
7. `f9e113f2c4`: `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/gtm-missing-fail/analytics-config.yaml gains privacy.consent mode none / default denied so the case keeps failing on the missing loader, not the consent read.` Accepted against criterion 3 and the plan's config inventory. The invalid lifecycle mode/default combination is deliberate here to isolate the separate provider-execution gate.
8. `db9805045a`: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js — commit a0f2d13265 changed the product gate (consent read, grant evals, report keys); the file also hosts the self-test whose cases cite the brief's done-criteria.` Accepted as a supplemental citation. No files changed in this commit.

Existing assertions were retained. Reason assertions were strengthened, and report assertions and cases were added. No real regression expectation was removed or weakened.

## Merge attempt, 2026-10-29

Attempt: `8d43fe75-c7bd-4302-9851-efeb04ad010d`. Applied rebase target: `0d3236aebd5dafbff4207fab69ed8dc8fc863b91`. Tested head: `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`. `git range-diff bacdbf1eb5f85955dfe70cc0c971b2fab101701a..db9805045a025fe37d9c5f995696af4aeddcee00 0d3236aebd5dafbff4207fab69ed8dc8fc863b91..66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a` shows all four commits unchanged. Trace: `check merge-b-owner-context: 0 implementation/check-merge-b-owner-context-1793272275925-2956689.log`.

The command-owned merge verification run `e398faa5-14be-4565-b862-7a966a0a0b54` failed. Invocation: `akrogon verify --attempt 8d43fe75-c7bd-4302-9851-efeb04ad010d`; the full `framework:verify` pipeline's `test:satellite-network` command is `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`. Kept log, read with `akrogon log`: `implementation/check-verify-1793272222974-2694561.log`.

The sole failed test was `recapture checks changed package fonts even when a recording trio exists`, at `chain-capture-refresh.test.ts:42`: expected `CHAIN_FONT_REFUSED`, received `send: Target page, context or browser has been closed`. Satellite suite result: 184 pass, 1 fail. The font-capture implementation launches a browser and queries CDP font information; it does not call the changed script-execution gate or its stub. Neither that implementation, its test, nor its dependencies are changed by this leaf. Cause judgment: unrelated browser interruption, with no plausible cause in the leaf diff. Trace: `check merge-b-red-cause: 0 implementation/check-merge-b-red-cause-1793272265565-2947299.log`.

The skill's one unchanged-head retry used the same `akrogon verify --attempt 8d43fe75-c7bd-4302-9851-efeb04ad010d`, run `d67f2763-7995-45b9-8ef4-9fce2903c5b4`, and passed: `verify verify: 0 implementation/check-verify-1793272516907-2947227.log`; `verify merge 66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a: green`. Read that log with `akrogon log`: the previously failing font-capture test passes, and its suite records 185 pass, 0 fail. Disposition: **inconsistent**, not a known-red baseline failure. Both original and retry logs are retained above. No baseline filing is required for a green retry.

`akrogon phase consent-script-execution merged --slot B --check --attempt 8d43fe75-c7bd-4302-9851-efeb04ad010d` returned `ok` for the tested head, including trailer validation.

Gathered the completion owner's five leaf briefs from `website-checkers` before any landing call. Trace: `check merge-b-owner-briefs: 0 implementation/check-merge-b-owner-briefs-1793272288046-2970294.log`. No product repair, test expectation change, new live proof, or paid launch was made.
