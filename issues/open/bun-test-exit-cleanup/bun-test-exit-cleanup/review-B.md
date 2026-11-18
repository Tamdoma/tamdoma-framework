# Review B: bun-test-exit-cleanup

Date: 2026-11-18
Phase: check.review, initial blind review
Base: `d96cde15e4dd56df4be5aad6db93b954631658f8`
Reviewed head: `6bc88ee8e17ee3db28f328dd7b9acfc84861c374`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions.

The complete diff matches D1–D4 and changes only the five owned files. The three root-drain bodies are unchanged and now run through file-level `afterAll`. Every root factory records its directory before subsequent writes. The other exit registrations were redundant with existing teardown. The route-fixture path is assigned before the `try`, which now encloses setup and the first fixture write, and its catch removes the route fixture before disposing the project and mirror. Existing successful teardown remains present. No assertions, expectations, test selection, runner configuration or production code changed.

No documented behavior changed. Read `.claude/guides/testing.md`, `docs/reference-index.md`, `.claude/hooks/AREA.md` and `.claude/skills/AREA.md`; no AREA file or index pointer changed. The fixture helper and lesson files remain untouched, as required by the exclusions. Read the named lesson history and chart decision, not `learnings/LESSONS.md`.

## Verification evidence

Read the brief, design, plan, implementation report, standing design and the kept logs through `akrogon log`. Existing evidence covers the unchanged reviewed head, so no suite rerun was necessary.

1. **C1:** `check c1-pre: 0 implementation/check-c1-pre-1794997842639-1500506.log` and `check c1-post: 0 implementation/check-c1-post-1794998035461-1552769.log` both complete with 34 pass and 0 fail using the planned three-file command. The plan/report record the private scratch changing from 35 leaked roots before the fix to an empty before-listing and 0 entries afterward. `check c1-probe: 0 implementation/check-c1-probe-1794998040113-1634181.log` completes with 1 pass; the report records the exit-only probe leaving `exit-probe-8L6ohX` and subsequent scratch removal. The observed cleanup result and unchanged drain bodies satisfy criterion 1 without a committed cleanup test, per the design.
2. **C2:** `check c2-tests: 0 implementation/check-c2-tests-1794998058699-1640869.log` completes with 303 pass, 0 fail and 1436 assertions across the two planned hook files. `check c2-grep: 1 implementation/check-c2-grep-1794998044760-1640688.log` is empty, the expected no-match result. The diff removes all six targeted exit registrations. Together with C1, all five files pass.
3. **C3:** `check c3-post: 1 implementation/check-c3-post-1794998067170-1669087.log` completes normally with 167 pass and the single intended setup failure. Its stack reports `PLANTED THROW after first route-fixture write` through the expanded catch. The report records the plant after the first `mkdirSync`, no remaining `test-route-fixture` directory, and removal of the plant. The final worktree is clean. The plan explicitly records that the earlier afterAll already removed this fixture at process exit, so the pre-fix absence is not misrepresented as a failing cleanup observation. The changed catch establishes the requested cleanup ordering.
4. **Configured checks:** the report records `akrogon verify` green on the reviewed head. Read `check-cheap-1794998115132-1679479.log`; the install, ownership guard and `framework:verify:cheap` complete. `issues/timings.jsonl` records the matching setup and cheap runs ending with exit 0. No planned test or runner dependency was skipped, filtered or disabled by this diff.
5. **Scope observation:** `check repo-grep-post: 0 implementation/check-repo-grep-post-1794998072617-1677458.log` contains only the named exit handler inside the plain-Bun child script in `effort-evidence-reconcile.test.ts:566`. This is the excluded case described by the design.

The commit precedes the post-change proofs. No added or changed test case relies on evidence from before its change. There are no proof-command corrections, covered operations, paid calls or live grants to audit. The leaf's kept check logs match its timing records, including the deliberately red grep and planted-failure commands. No known-red disposition applies to those expected outcomes.

## Test-Change trailers

Read the path rule in installed `src/test-files.ts`. All five changed files match it, and commit `6bc88ee8e17ee3db28f328dd7b9acfc84861c374` supplies these trailers:

- `Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts criterion 1 mechanism fix, no expectation changed`
- `Test-Change: .claude/skills/dev-build-astro/test/css-layer-imports.test.ts criterion 1 mechanism fix, no expectation changed`
- `Test-Change: .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts criterion 1 mechanism fix, no expectation changed`
- `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts criteria 2-3 dead-code removal and cleanup ordering, no expectation changed`
- `Test-Change: .claude/hooks/tests/context-embed.test.ts criterion 2 dead-code removal, no expectation changed`

Each cited criterion directly authorizes the corresponding teardown change. No existing expectation was changed or deleted. No reusable Nit remains to record as a lesson.

## Merge attempt 2026-11-18

Attempt: `970d8f58-db5e-45b5-ab9f-a9be1011c23e`.
Rebase target: `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`.
Tested head: `07c71ab3a1649e72997fae009e22291f6fca0930`.
Prior reviewed head: `6bc88ee8e17ee3db28f328dd7b9acfc84861c374`.
The applied rebase is clean. `git range-diff d96cde15e4dd56df4be5aad6db93b954631658f8..6bc88ee8e17ee3db28f328dd7b9acfc84861c374 2f1ce72a0d4d544b6ef000ca03840a94aa4585e4..07c71ab3a1649e72997fae009e22291f6fca0930` shows the sole implementation commit unchanged (`=`).

The command-owned run `7a0e9268-8ee5-4926-8e5e-1754960039a3` failed `bun run framework:verify`. Read its kept output through `akrogon log implementation/check-verify-1795008295575-2242910.log`. Actual failures:

- `bun test --isolate ./.claude/skills/admin-satellite-discard/test/`: `whole-network reject on 0.4.0 records an intent over all open sites and returns reenter review-prep (L1)` exceeded 5000 ms, followed by an unhandled assertion (expected exit 0, received -1); `all-open reject returns reenter null` expected exit 0, received 1. The runner completed with 50 pass, 2 fail and 1 error.
- `node .claude/skills/dev-build-astro/test/remote-image/run.js`, reached through `bun run test:remote-image`: `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `remote-image: 1 assertion(s) failed`.

The variant-parity FAIL lines are intended negative-fixture results and are followed by fixture PASS lines. No leaf change touches either failing suite or its helpers. The five-file diff only changes cleanup of each test's own roots, and the form-delivery roots are uniquely created by `mkdtempSync`. There is no plausible causal path to the discard operations or remote-image build requests.

Started the one required unchanged-head retry with `akrogon verify --attempt 970d8f58-db5e-45b5-ab9f-a9be1011c23e`, run `39b716f2-85b6-46b3-8712-5f66ae91b4fb` (verify command capture `635abbe0-a796-4eae-bf52-15322597f318`). No code repair or push performed.

### Retry and ending

The unchanged-head retry completed red: `verify verify: 1 implementation/check-verify-1795009025008-2586823.log`; `verify merge 07c71ab3a1649e72997fae009e22291f6fca0930: red`. Read the kept log with `akrogon log`.

The discard suite recovered (52 pass, 0 fail). The remote-image build assertion repeated unchanged. Two additional failures came from `bun run test:meta-content-coverage`, whose first command is `bun test --isolate ./.claude/skills/test-verify/test/`:

- `image evidence records size, srcset choice, lazy state, bytes and remote flags`: `srcset image not recorded`, received `undefined`, `.claude/skills/test-verify/test/storefront-evidence.test.ts:173`.
- `scroll-0 evidence is identical with and without card measurement`: equality assertion at `storefront-evidence.test.ts:266`, 7 expected/received field differences. The suite completed with 71 pass and 2 fail.

Both failing runs invoked the configured merge command exactly as `bun run framework:verify`, from `akrogon verify --attempt 970d8f58-db5e-45b5-ab9f-a9be1011c23e`. Both used rebase target `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4` and tested head `07c71ab3a1649e72997fae009e22291f6fca0930`. These failures remain outside the leaf's changed files and helpers, with no plausible cause in the cleanup diff.

Ran `akrogon verify --attempt 970d8f58-db5e-45b5-ab9f-a9be1011c23e --known-red`: exit 1, `verify known-red 07c71ab3a1649e72997fae009e22291f6fca0930: fail`. The base already has a completed whole-green merge receipt, run `95d9a4ad-a327-4c78-beb5-1f6aa8b67768`, for `bun run framework:verify` on `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4` in `issues/verify-runs.jsonl`. Consequently the command ran no new base pass. A green base cannot cover this red head. No known-red agreement or base-red filing is justified.

Handed to A through `check.fix` under the merge skill's red-check ending. Reproduce the failing units using `akrogon run-check`, without rerunning the full merge command:

- `node .claude/skills/dev-build-astro/test/remote-image/run.js` for the repeated `CONNECT cdn.shopify.com:443` failure.
- `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts` for the two evidence failures.

The first run's discard failures and recovery remain recorded above. No product or test expectation was changed in this merge pass. No push or merged gate was attempted. The retry's slowest group was `framework:verify:rest-b` at 640.34 s, compared with 634.97 s in the rejected run.

## Re-check after check.fix round 1, 2026-11-18

Base: `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`.
Prior rejected and current reviewed head: `07c71ab3a1649e72997fae009e22291f6fca0930`.
Verdict: **ready**. No Fixes, Nits or operator actions.

`git diff 07c71ab3a1649e72997fae009e22291f6fca0930..HEAD` is empty and the worktree is clean. There was no repair commit or further branch refresh, so no changed commit, conflict resolution or new trailer needs review. The original five `Test-Change:` trailers remain present in `2f1ce72a0d..HEAD` with the same criterion sources listed above. No documented behavior changed. The original done-criterion proofs remain valid for the unchanged implementation.

Correction to the merge record above: the remote-image FAIL diagnostic was not an actual suite failure. Read `proxy-control.js`: it injects a fetch, forwards the resulting child failure, asserts child exit 1 and itself succeeds. Both rejected aggregate logs also contain `remote-image proxy control: attempted fetch rejected` and the successful ordinary run. My earlier attribution of a remote-image lane failure was incorrect.

Read the report's check.fix entry and its kept logs through `akrogon log`:

- `check repro-remote-image: 0 implementation/check-repro-remote-image-1795009139601-2961062.log` proves the complete `bun run test:remote-image` command passes. `check repro-proxy: 0 implementation/check-repro-proxy-1795009269041-3115897.log` confirms the negative control's own success. `check repro-runjs: 0 implementation/check-repro-runjs-1795009390554-3167354.log` confirms the ordinary child passes.
- `check repro-storefront: 0 implementation/check-repro-storefront-1795009382007-3149029.log` completes the exact failing test file with 9 pass, 0 fail and 146 assertions. Both names red in the merge retry now pass on the same rejected head. The earlier discard failure already recovered with 52 pass and 0 fail during B's unchanged-head retry.
- Configured leaf verification is green on the current head: receipt `cc4adae2-1f01-437d-b2c0-aacf29f534ce`, setup 0, cheap 0, log `implementation/check-cheap-1795009427217-3172385.log`, read back through `akrogon log`.

The report retains the rejected merge command, output, base and head, and records the narrow rerun commands, arguments, identical base/head and green results. The implement-issue check.fix rule explicitly permits returning without repair when the narrow reproducer is green. No product repair or proof-command correction occurred, so neither a new fail-before test nor a correction record is needed. The prior red aggregate receipt remains red and is not represented as green; a new aggregate run belongs to the next merge attempt.

Recorded the reusable nested-output review lesson in the registered akrogon checkout, `learnings/history/2026-11-18-nested-negative-output.md` and its active lesson line, left uncommitted for the operator. This is a judgment lesson about B's attribution, not a defective mechanical gate, and needs no seed filing. No further proof runs or covered operations were launched in this re-check.
