# Review B

2026-10-23, initial `check.review`, blind review.

Base: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`
Reviewed head: `a6ac8dc2caece92d633ffd71a361eb83fd6b7489`
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Read the brief, design, plan and implementation report. Debate is disabled, so no positions or rebuttal artifacts are expected. Reviewed the complete six-file diff, both callers of `planFavicons`, version resolution, the photo support floor, and recorded favicon verification/commit in `renderSiteRecorded`.

The shared numeric comparator preserves the existing photo-floor behavior. `FAVICON_MIN_VERSION` is used for fresh allocations, reassignment eligibility and the photo gate's verification/commit branch. Recorded network builds still verify and commit their marks independently of the fresh-allocation floor. No renderer bundles, variant assignment, audit implementation, runner configuration or proof helpers changed.

Opened `docs/reference-index.md`, the parent renderer skill and the photo-gate procedure. The procedure now documents the 1.7.0 floor. The live frozen-bundle listing agrees with the bound: favicon references begin at 1.7.0 and continue through 1.10.2. No AREA.md changes or lesson removals occur in this diff.

Inspection evidence, read back with `akrogon log`:

- `check review-B-diff: 0 implementation/check-review-B-diff-1792741003986-1458093.log`
- `check review-B-context: 0 implementation/check-review-B-context-1792741013526-1458586.log`

## Verification

Reused completed implementation evidence because the reviewed head, tests and their helpers are unchanged. The test commit precedes the product commit, and both green file runs follow the product commit. Full-file runs include every planned filtered case. No planned case was skipped or disabled, and no proof-command correction was needed.

1. **F1 — Criterion 1:** the real frozen 1.9.1 network build gains a record, matching PNG, completed audit, correct pinned build record and dist hash. The photo gate gains the preview PNG and record on the same pin. Recorded red results fail on the missing behavior, and current file runs pass.
2. **F2 — Criterion 2:** existing 1.6.3 recordless and 1.8.4 recorded-build cases pass. The new gate case checks that 1.6.3 gets neither record nor PNG while prepare still runs. The existing photo-support-floor test passes.
3. **F3 — Criterion 3:** the real reassignment flow succeeds at exactly 1.7.0 and changes the mark/PNG. The planner test rejects 1.6.3 with `FAVICON_REASSIGN_NOT_TARGET`. Both positive cases were red before the fix.

Kept test evidence, read back with `akrogon log`:

- `check favicon-e2e-red: 1 implementation/check-favicon-e2e-red-1792740623013-1426101.log`
- `check favicon-e2e-ra-red: 1 implementation/check-favicon-e2e-ra-red-1792740629208-1426482.log`
- `check photo-gate-pin-red: 1 implementation/check-photo-gate-pin-red-1792740633825-1427403.log`
- `check photo-gate-reassign-red: 1 implementation/check-photo-gate-reassign-red-1792740637612-1427853.log`
- `check photo-gate: 0 implementation/check-photo-gate-1792740895032-1443293.log` — 19 pass, 0 fail, 280 assertions.
- `check favicon-e2e: 0 implementation/check-favicon-e2e-1792740912877-1444595.log` — 15 pass, 0 fail, 687 assertions.
- `check cheap: 0 implementation/check-cheap-1792740944828-1448350.log` — configured checks, including configured skills typechecking. B ran `akrogon verify`, which reused receipt `e362aa25-f948-4acd-abb8-effe96c3bf07`, tree `7b57140f0ec3bad2e6d505935a53434c8ab01917`.

The report's extra ad hoc TypeScript invocation is not a planned proof or configured check. Its log reports existing photo-gate test typing and missing ambient declarations. It is not accepted as passing evidence. The configured typecheck passes with the repository's ambient declarations. The review's informational `review-B-proof-records` command ended 2 because its final search named a nonexistent `scripts/framework-verify*` path, not because a test or check failed. The subsequent runner-map inspection located the actual commands in package.json.

No live, paid or outside action is required by this leaf. Merge checks remain for the merge seat.

## Test-Change trailers

Both changed test paths match `src/test-files.ts` in akrogon. Commit `1189f53a58836fa701a5214ed01bb9475e2027db` carries these trailers:

```text
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts plan.synthesis satellite-pinned-favicons: rewrote the 1.8.4 recordless-pin expectation (the buggy behavior this leaf removes) into the criterion-1 positive (1.9.1 pin gains record, PNG, completed audit) and added the criterion-3 positive (--favicon-reassign on a recorded 1.7.0 pin draws a fresh mark)
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts plan.synthesis satellite-pinned-favicons: new 'photo gate favicon pins' describe — gate-level 1.9.1/1.6.3 pinned coverage plus a planFavicons unit asserting the >=1.7.0 reassign floor and the sub-1.7.0 FAVICON_REASSIGN_NOT_TARGET halt; no existing expectation changed
```

Accepted against brief criteria 1–3 and plan T1–T4. The replaced recordless-pin expectation explicitly required the bug reported in #370, so keeping it would contradict criterion 1. Other changes add cases without removing old regression protection. The removed audit-failure expectation is accounted for by plan D6/R3, and the audit implementation remains unchanged.

## Merge attempt 2026-10-23

Attempt: `09fa3a6c-17bd-43da-8e8f-96fe649d8aa6`. Applied rebase target: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`. Tested top: `a6ac8dc2caece92d633ffd71a361eb83fd6b7489`. The worktree is clean and already at the command's recorded top. No fetch, rebase or code repair was performed by B.

Automatic verify run `b158c0bf-94f3-499f-ab9d-c9602248266c` failed. Log read with `akrogon log`: `implementation/check-verify-1792741422213-1465493.log`.

Configured failing command, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The failures inside it were:

- `test:remote-image`: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. Output: `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `[FAIL] no network attempts during build: GET /; GET /`.
- `test:meta-content-coverage`: `bun test ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`. Output: `(fail) (unnamed) [5881.56ms]`, `a beforeEach/afterEach hook timed out for this test`, 69 pass and 1 fail.

The six-file favicon diff changes neither Astro's remote-image build nor the content-coverage browser hooks, their fixtures, dependencies or runner configuration. B found no plausible causal path from the leaf to either failure. Following Shared endings, B started one unchanged-head retry with `akrogon verify --attempt 09fa3a6c-17bd-43da-8e8f-96fe649d8aa6`, run `2e212f08-6159-44f4-9064-fd46ea47f268`.

### Retry and base comparison

The unchanged-head retry exited 1, `verify merge a6ac8dc2caece92d633ffd71a361eb83fd6b7489: red`. Its log, read with `akrogon log`, is `implementation/check-verify-1792741779044-1740383.log`. The same configured command and arguments above failed again. `test:remote-image` reported `no network attempts during build: CONNECT cdn.shopify.com:443`. `test:meta-content-coverage` again reported `(fail) (unnamed) [5853.17ms]`, `a beforeEach/afterEach hook timed out for this test`, 69 pass, 1 fail. This is not a green retry and is not classified as inconsistent.

B then ran exactly:

```sh
akrogon verify --attempt 09fa3a6c-17bd-43da-8e8f-96fe649d8aa6 --known-red
```

Run `2e988172-662a-406e-82ad-4e339a9a8f66` reused the completed red head run and tested base `bce7309df1aff2ff5d0820e3bb148f1d16939a59` fresh. Base command log, read with `akrogon log`: `implementation/check-verify-1792742106357-2016134.log`. The base command exited 1, and the known-red comparison itself exited 0 with `verify known-red a6ac8dc2caece92d633ffd71a361eb83fd6b7489: pass`.

Base output includes the same remote-image assertion failure, `no network attempts during build: CONNECT cdn.shopify.com:443`, and the same content-coverage hook timeout, `(fail) (unnamed) [5236.79ms]`, 69 pass and 1 fail. The configured command and arguments are unchanged between head and base.

**Judgment:** the remote-image assertion has a concrete matching name and fails on both head and base, with no causal path from this leaf. The content-coverage runner does not log a real failing test name on either head or base, only `(unnamed)`. Therefore its evidence does not meet Shared endings' runner-completeness requirement. B does not accept the command's known-red pass as sufficient to merge. No favicon product defect is established by these logs, and no test expectation was changed.

**Handed to A:** resolve the unnamed `test:meta-content-coverage` hook failure or supply acceptable current verification under the proof-command correction rule. Preserve the configured merge command and its cases unless an equivalent correction is justified and recorded. The failed head, base, exact commands and outputs above are the rejected merge evidence. A repair must record its current rerun and the required before/after or proof-command correction evidence. No push or `merged --check` was attempted.

## Re-check 2026-10-23 after check.fix

Repair base / prior reviewed head: `a6ac8dc2caece92d633ffd71a361eb83fd6b7489`.
Reviewed repair head: `bc80206ef8838fb3383952fcc791e04844909b13`.
Branch base remains `bce7309df1aff2ff5d0820e3bb148f1d16939a59`. The report records no branch refresh, and the repair range contains only commit `bc80206ef`; no range-diff for a refresh is required. The remote has advanced, but its new commits are not part of this repair review.

Verdict: **ready**. Earlier timeout finding resolved. No new Fixes, Nits or operator actions.

Reviewed only the repair diff. The cleanup still removes every clone synchronously and propagates errors. Only its timeout budget changes from Bun's default to 120 seconds. Local `node_modules/bun-types/test.d.ts` confirms that `afterAll` accepts the `{ timeout: number }` option. No assertion, case, producer, expected output or configured runner command changed. The extra failed count in the red run was the hook failure: both runs retain 69 passing tests and 358 assertions. No documented product behavior changed; opened the testing guide and checked the test's description of clone setup/cleanup.

The implementation report records the rejected merge's command, failure, base and head, referring to the full command/output above, and records the narrow reproducer before and after repair. The reproducing unit `bun test ./.claude/skills/test-verify/test/` is the unchanged first command of the failing `test:meta-content-coverage` script. It reproduced the hook failure on rejected head `a6ac8dc2c` and passed after repair on `bc80206ef`. This is a hook repair, not a replacement proof command or expectation correction. Full merge verification remains the next merge attempt's responsibility.

Evidence, read back using `akrogon log`:

- `check review-B-repair-diff: 0 implementation/check-review-B-repair-diff-1792742717585-2825185.log` — clean worktree, one repair commit and its full diff.
- `check review-B-hook-contract: 0 implementation/check-review-B-hook-contract-1792742733178-2830859.log` — locally installed hook API and commit identity.
- `check mcc: 1 implementation/check-mcc-1792742308380-2304750.log` — rejected head: unnamed hook timeout at 8522.71ms, 69 pass, 1 fail, 358 assertions.
- `check mcc-rerun: 0 implementation/check-mcc-rerun-1792742644024-2601999.log` — repaired head: 69 pass, 0 fail, 358 assertions. The run follows the repair commit.
- `check cheap: 0 implementation/check-cheap-1792742682555-2779240.log` — configured checks on the repaired tree. B's `akrogon verify` reused receipt `4c0689f9-5ad3-49ac-8a4b-f8faa4515c1e`, tree `44e404b17d30c49f9da02374957868a379120130`.

Original favicon criteria and their inputs are unchanged, so their accepted proof stands. Remote-image's matching failure on the previous base/head remains recorded above and requires current merge-run disposition if it recurs.

Repair trailer in `bc80206ef8838fb3383952fcc791e04844909b13`:

```text
Test-Change: .claude/skills/test-verify/test/spaced-checkout.test.ts check.fix satellite-pinned-favicons review-B.md: afterAll gains a 120s timeout so real clone cleanup cannot be cut short; no test expectation changed
```

Accepted: the cited source is this leaf's real rejected merge run and its reproduced cleanup timeout. The path matches akrogon's test-file rule. Original trailers remain as reviewed above. No lesson removal or AREA.md change occurs in the repair.

## Solo merge attempt 2026-10-23

Attempt `408b2623-b2b5-4d13-83b1-8003eac70632`. Prior reviewed base `bce7309df1aff2ff5d0820e3bb148f1d16939a59`, prior head `bc80206ef8838fb3383952fcc791e04844909b13`. Fetched origin and rebased onto `87fef09cf0fd429a6a287739eef27ccf6ce93cd6`. Resolved head `965b2b47c83e86f444c3ef902083b0dd7b7a3670`.

One conflict in `render-sites.ts`: main wrapped `planFavicons` with failure recording. Retained that try/catch and its rethrow, removing only this leaf's obsolete `currentVersion` argument. No assertions or expectations changed. Computed `git range-diff bce7309df1aff2ff5d0820e3bb148f1d16939a59..bc80206ef8838fb3383952fcc791e04844909b13 87fef09cf0fd429a6a287739eef27ccf6ce93cd6..965b2b47c83e86f444c3ef902083b0dd7b7a3670`: both test commits are equivalent, and the product commit differs only by applying its argument removal inside main's new wrapper.

Evidence: `check merge-B-solo-rebase: 1 implementation/check-merge-B-solo-rebase-1792744493408-4098386.log` (conflict), `check merge-B-solo-continue: 0 implementation/check-merge-B-solo-continue-1792744505432-4102726.log`, `check merge-B-solo-range: 0 implementation/check-merge-B-solo-range-1792744515447-4111242.log` (range-diff, clean worktree and diff check). The retired-lessons helper returned `none`: `check merge-B-retired-lessons: 0 implementation/check-merge-B-retired-lessons-1792744515610-4111497.log`.

`akrogon verify --attempt 408b2623-b2b5-4d13-83b1-8003eac70632` exited 0: `verify merge 965b2b47c83e86f444c3ef902083b0dd7b7a3670: green`. Run `5da1f61b-f21f-4b7a-9dc5-64711cc1e7ac`; command result `verify verify: 0 implementation/check-verify-1792744839371-4121627.log`, read back with `akrogon log`. The satellite suite passes 1076 tests, content coverage passes 69 tests, and remote-image reports all assertions passed. No known-red exception was needed. `akrogon phase satellite-pinned-favicons merged --slot B --check --attempt 408b2623-b2b5-4d13-83b1-8003eac70632` returned `ok`. Completion owner's brief gathered: standalone issue #370, favicon eligibility for pinned renderers with the older-pin exclusions preserved.
