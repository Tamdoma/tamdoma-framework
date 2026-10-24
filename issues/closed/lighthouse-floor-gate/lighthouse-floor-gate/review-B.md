# Review B: lighthouse-floor-gate

Date: 2026-10-23. Phase: check.review. Verdict: **fix**.

Base: `965b2b47c83e86f444c3ef902083b0dd7b7a3670`.
Reviewed head: `f13c807c2662879a9a113b07243fbe20d6765d9a`.
Initial blind review. No peer review read. No code changes or commits.

## Fixes

### F1: Failed Lighthouse runs omit required environment details

Location: `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js:141-155`.

Source: the brief's criterion-3 no-report scenario, reproduced with the same real `display:none` page used by the committed NO_FCP test, the framework-installed Lighthouse and Playwright Chromium. The gate exits at line 145 before printing the metadata at lines 152-155.

Consequence: failed runs print the CLI path and Lighthouse stderr but omit the Lighthouse version, Chrome version and throttling method. This violates brief criterion 5 and design D7, which require those details on every run. The existing criterion-3 test does not assert them.

Proof: `check review-b-no-report-metadata2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-review-b-no-report-metadata2-1792745949204-854565.log`, read back with `akrogon log`. The proof checks the expected real failure and reports:

```text
status: 1
LIGHTHOUSE_RUN_FAILED:/:exit=1
Runtime error encountered: ... (NO_FCP)
{"versionPrinted":false,"chromePrinted":false,"throttlingPrinted":false}
```

Required result: preserve Lighthouse's exit code and stderr while also printing the required environment details on failure. Add a reproduction assertion for this failure path and show red before the fix and green afterward.

### F2: Criterion 4 lacks the real Lighthouse proof required by the design

Location: `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts:154-182`, `plan.md` C4, and `implementation/report.md` C4.

Gap: the locked design's Standing design paragraph explicitly requires criteria 1, 2, 4 and 5 to run the real pinned Lighthouse and Playwright Chromium inside the existing suite. C4 instead sets `LIGHTHOUSE_FLOOR_BIN` to a stub that only writes synthetic reports and URL records. It never fetches or measures any selected page. The saved final proof confirms this case completes in 0.36 seconds.

Consequence: the report claims all criteria verified, but there is no real five-page measurement/determinism proof for a dist with more than five HTML pages. This is a missing required criterion-4 proof, not a claim that the selection algorithm is currently wrong. The one- and two-page real runs do not close it.

Required result: run the >5-page case twice through the real gate with the pinned Lighthouse and Chromium, assert home plus exactly four identical other measured page paths, and retain the current-head result. The existing runner and fixture helpers suffice. This needs a missing case/capture and correction of the plan's stub proof, so the repair handoff belongs to A under the check.repair rules.

Trace: `check review-b-proof-lines: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-review-b-proof-lines-1792745926911-857779.log`, read back with `akrogon log`.

## Verification and scope

- Reused the current-head planned proof: `check lighthouse-floor-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-lighthouse-floor-final-1792745761621-776484.log`. Read back: 5 passed, 0 failed, 33 assertions. It runs after the final test/helper changes. Its passing result does not close F1 or F2.
- Reused the report's committed-head `akrogon verify` receipt: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-cheap-1792745794655-826443.log`, read back. No code changed and no reason to repeat cheap checks. Full merge checks remain with merge.
- Reviewed the whole diff, registry routes, dependency pin/lockfile, local-business route binding and hook spawn contract. Async spawn is necessary for the shared in-process HTTP server. Raw-score comparison preserves the 85 floor. No satellite runner or first-paint change.
- Opened the affected behavior docs: `dev-build-astro/SKILL.md`, `subroutines/phases/post-build-gate.md`, and `.claude/docs/browser-default.md`, plus the reference index and skills/hooks area entry points. The added browser exception has all four required fields. The recovery checklist exists. No `AREA.md` changed and no lesson removal appears in this diff.
- `debate: no`, so no positions-B/rebuttal-B artifacts were expected or present.
- Local proof fixture removed in `finally`. No external fixtures, paid calls or grant-covered operations.
- Two review command errors were tooling/lookups, not product test failures: a nonexistent glob lookup in `review-b-proof-audit`, and unsupported `bun -` in `review-b-no-report-metadata`. The corrected proof above completed successfully. No configured check failed during this review.

## Test-Change trailers

- `817f0dbc57d81e51455a586587965b184d167c04`: `Test-Change: new test file asserts the lighthouse-floor gate contract; fails red on missing verify-lighthouse-floor.js and missing registry entry.` This adds new tests, so the old-test-file path rule does not require a per-path justification. The brief supplies their source.
- `f13c807c2662879a9a113b07243fbe20d6765d9a`: `Test-Change: .claude/skills/dev-build-astro/test/lighthouse-floor.test.ts compare measured pathnames instead of whole URLs; ephemeral port per run is the design's serveStatic behavior, determinism criterion covers page selection.` Accepted: design D4 requires the shared server, which allocates an ephemeral port, and criterion 4 compares pages. The replacement home assertion is also stronger (`/` specifically). The subsequent final proof covers the changed test. This justified expectation correction does not address F2's separate real-run requirement.

Diff/trailer evidence: `check review-b-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-review-b-inspect-1792745839149-848470.log`, read back with `akrogon log`.

## Nits and operator actions

None.

## 2026-10-23 check.repair

Starting head: `f13c807c2662879a9a113b07243fbe20d6765d9a`.
Repaired head: `d49c29fb55be87260c2f0dc33823db2018864565`.
Read both initial reviews. A has no Fixes or operator actions. B's F1 is repaired. F2 remains assigned to A below.

### F1 repaired

- Reproduction commit `6e86bba59`: added environment assertions to the existing real NO_FCP test without changing any old expectation. Its `Test-Change` trailer cites F1 and brief criterion 5.
- Fix commit `d49c29fb5`: print the version from the installed Lighthouse package, the actual selected Chromium binary's `--version` output and the locked simulated throttling method before invoking Lighthouse. Thus no-report and nonzero Lighthouse exits retain their existing exit-code/stderr handling and carry environment details. Per-page report metadata remains intact.
- Appended the dated implementation note to `plan.md` required by the repair skill, citing brief criterion 5 and design D7. No other plan text changed.
- Red: `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-repair-b-f1-red-1792746143029-957398.log`, read back with `akrogon log`. The planned suite had four passes and the real NO_FCP case failed because stdout contained only the CLI path, with no version. This is the expected leaf-caused reproduction failure.
- Green: `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-repair-b-f1-green-1792746227183-1095764.log`, read back with `akrogon log`. Same planned command, `bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`: five pass, zero fail, 36 assertions, 67.29 seconds. This reruns every criterion proof affected by the script/test change. Existing A-authored slow/small/registry/selection assertions pass, and the original NO_FCP failure assertions still pass alongside B's reproduction assertions. F2's real-run proof remains open despite the stub case passing.
- `akrogon verify` on committed head `d49c29fb55be87260c2f0dc33823db2018864565`: green. Receipt: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-cheap-1792746220323-1116132.log`, read back with `akrogon log`. No unrelated red or inconsistent checks.
- Final diff check passed and the worktree is clean. Reproduction test and product fix are separate commits. No temporary helper files created.

### Handed to A

- **F2 / criterion 4**: add the missing real >5-page measurement/determinism case using the existing `bun:test` runner, `makeProject`/`runGate` helpers and installed Lighthouse/Chromium. Correct the plan/report's stub-only proof. Exception: missing criterion case/capture and proof correction belong to A. No new proof machinery or widened live action is needed.

No operator actions. No reusable Nit held by B. No merge checks run.

## 2026-10-23 check.review after check.fix

Verdict: **ready**. F1 and F2 closed. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `965b2b47c83e86f444c3ef902083b0dd7b7a3670` / `f13c807c2662879a9a113b07243fbe20d6765d9a`.
Handed-off base: `200f6b96c631dfeabecf87a004775751d4a7f6b1`.
Reviewed head: `185ca1c903332620c44dcfbf1a4c2cd5bd34f3be`.

### Repair scope

Computed `git range-diff 965b2b47c83e86f444c3ef902083b0dd7b7a3670..f13c807c2662879a9a113b07243fbe20d6765d9a 200f6b96c631dfeabecf87a004775751d4a7f6b1..185ca1c903332620c44dcfbf1a4c2cd5bd34f3be` myself. All four original commits are unchanged after rebasing. Added commits are B's F1 reproduction/fix (`341f07095`, `73e71af24`), A's F2 proof correction (`de3165358`) and the empty trailer-only commit (`185ca1c90`). No conflict resolutions or main commits needed review as repair.

Trace: `check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-recheck-b-repair-diff-1792747119500-1965299.log`, read back with `akrogon log`.

- **F1 closed:** pre-invocation metadata and the NO_FCP reproduction assertions survive the rebase unchanged. The latest full suite passes the real failure test.
- **F2 closed:** criterion 4 now invokes the real gate twice over the unchanged eight-page fixture and compares the actual report-derived route lines to `['/', '/alpha/', '/beta/', '/delta/', '/epsilon/']`. Both gate exits must succeed. Exact array equality proves count, home inclusion, sorted selection and 404 exclusion. The second route set must equal the first. Removed stub/seam have no remaining consumers and their replacement covers the same selection outcome through the real boundary.
- Accepted the recorded proof correction: unchanged planned runner and all five criterion tests still run. The trailing-slash expectation correction matches real directory-index route output and the brief's page-identity outcome. The earlier wrong-expectation red was a test error, not product evidence. A's green real-run proof plus B's deliberate-break result below establish the equivalence guard.
- Opened the behavior description in `post-build-gate.md` again. No additional documented product behavior changed in A's repair. No AREA.md or lessons edits in the repair diff.

### Verification

Current-tree full planned suite: `check lighthouse-floor-recheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-lighthouse-floor-recheck-1792746990685-1753694.log`, read back. Five pass, zero fail, 35 assertions, 160.02 seconds; criterion 4's ten real measurements take 94.71 seconds. This run follows the latest test/helper/product changes. `git diff de3165358..185ca1c90 --exit-code` confirms the subsequent trailer-only commit has identical file contents, so this proof remains current.

Deliberate break: temporarily changed only `PAGE_LIMIT = 5` to `PAGE_LIMIT = 1` and ran the existing criterion-4 test. `check recheck-b-c4-deliberate-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-recheck-b-c4-deliberate-break-1792747192068-2021123.log`, read back. Both real runs completed, but the selection assertion failed with only `/` measured instead of the five required paths. This intentional red confirms the corrected proof catches broken selection and is not an unrelated check failure. The original file was restored in `finally`; `check recheck-b-restored: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-recheck-b-restored-1792747197406-2052113.log` confirms no diff and a clean worktree.

Configured check evidence: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-cheap-1792747025620-1932720.log`, read back. Invoked `akrogon verify` after restoration on reviewed head: exit 0, `reuse receipt 72f66764-a0fc-4184-812c-ed7b0ad44242 tree=bc20ce9f4012c7d4131f0173da4acc521e17cd64`. No missing check, stale changed-input proof or unrelated red remains. No merge checks run and no commits created in this review.

### Repair Test-Change trailers

- `341f07095`: `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` cites review B F1 and brief criterion 5 for adding metadata assertions to the real criterion-3 NO_FCP failure. Accepted, unchanged from B's reproduction.
- `de3165358`: `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` cites F2 and the locked real-stack design, identifies the two real runs and corrected trailing-slash routes. Accepted: preserves the selection outcome while removing synthetic proof.
- `185ca1c90`: `.claude/skills/dev-build-astro/test/lighthouse-floor/stub-lighthouse.js` cites F2 and its sole consumer's replacement with real runs. Accepted as the deletion's missing source citation. This commit changes no files, and deletion is justified by its real replacement, not merely by a trailer.

The rebased original trailers retain the earlier review's judgments. B holds no reusable Nit requiring a lesson entry.

## 2026-10-23 merge attempt d1ae9afa-83c9-42e2-9566-06ce5da2b872

Outcome: red merge verification, handed to A for test-expectation correction. No merge, push or code change by B.

Rebase target: `246f42f36a484ba7aa3cc4a7103b67c90abb1100`.
Rejected tested head/top: `8b7263f7f32e597f97d531411ec1f6a2f405bf79`.
Prior reviewed head: `185ca1c903332620c44dcfbf1a4c2cd5bd34f3be`.
Command-applied rebase, attempt `d1ae9afa-83c9-42e2-9566-06ce5da2b872`, red run `dac077d6-4c92-4c76-b095-e95042d7c718`. Computed `git range-diff 200f6b96c..185ca1c90 246f42f36..8b7263f7f`: all eight commits unchanged after rebasing.

### F3: Historic gate-dispatch replay expects the newly registered gate

Source: configured full verification runs `.claude/hooks/tests/gate-route-binding-replay.test.ts` against the live Astro gate registry and the committed historical child transcript. Brief criterion 6 adds `lighthouse-floor` to the build-verify route. The historical transcript predates that addition, but the replay's `enabledOrder` expectation at lines 148-152 includes the new gate. Its existing `deferred` set excludes six other gates enabled after the recording, but not Lighthouse.

Consequence today: configured merge verification fails in `gate-route-binding build-verify recording > enabled route-bound gates ran exactly once each, in list order`. The leaf cannot land. The recorded list lacks exactly `scripts/verify-lighthouse-floor.js`. This is causally tied to this leaf's registry addition, so no unrelated-red retry or known-red disposition applies.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-verify-1792748563115-2634243.log`, read through `akrogon log`. It ends with `error: script "framework:verify:core" exited with code 1` and `error: script "framework:verify" exited with code 1`. Failing excerpt:

```text
-   "scripts/verify-lighthouse-floor.js",
at .../.claude/hooks/tests/gate-route-binding-replay.test.ts:152:22
(fail) gate-route-binding build-verify recording > enabled route-bound gates ran exactly once each, in list order
4567 pass
1 fail
```

Cause/rebase trace: `check merge-b-red-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-merge-b-red-cause-1792748616451-2873331.log`, read back with `akrogon log`. The full log shows only this failing test. The historical replay file itself documents that later-enabled gates require a corrected expectation and that current launch coverage lives in gate-route-binding-live-list tests.

Required repair: A corrects the historical replay's expectation with brief criterion 6 as its source while preserving current gate-launch coverage, records rejected base/head and red output, and reruns the reproducing command with its exact arguments on the repaired head. This is a test-expectation correction, which merge-issue explicitly excludes from B's merge repairs and routes through `check.fix`. No paid recording or widened live action was attempted. A must include the applicable `Test-Change` trailer.

## 2026-10-23 check.review after check.fix round 2

Verdict: **ready**. F3 closed. F1/F2 remain closed. No new Fix, Nit or operator action.

Base: `246f42f36a484ba7aa3cc4a7103b67c90abb1100`.
Rejected merge head / repair diff start: `8b7263f7f32e597f97d531411ec1f6a2f405bf79`.
Reviewed head: `f1475b4e9dd1e42038e94c4e62fc27be1b53cb81`.
No branch refresh in this repair pass. Reviewed only the one repair commit, `f1475b4e9`; worktree clean and diff whitespace check passes.

F3's repair adds `scripts/verify-lighthouse-floor.js` to the historical replay's existing post-recording exclusion set and updates its explanation. It preserves the replay assertions, transcript and gate registry. Accepted expectation correction: brief criterion 6 adds this gate after the captured dispatch, as the rejected merge's concrete missing-script diff proves. Existing `gate-route-binding-live-list.test.ts` still derives the current enabled list directly from the registry and asserts complete launch order on default, build-verify and page-assembly-finalize. The real Lighthouse criterion suite remains enabled. No documented product behavior changed, and no AREA.md or lesson edit is in the repair.

`Test-Change` trailer on `f1475b4e9` names `.claude/hooks/tests/gate-route-binding-replay.test.ts`, cites brief criterion 6 and the rejected merge log, describes the historical exclusion, and identifies retained live-list coverage. Accepted. Earlier trailer judgments remain unchanged.

Repair evidence: `check recheck-b-f3-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-recheck-b-f3-diff-1792749132812-3122315.log`, read back with `akrogon log`.

The implementation report's round-2 entry identifies the rejected base/head/run and failing replay mismatch, then records the same full reproducing command rerun on repaired base/head with a green result. The exact configured invocation and failing output remain recorded in the merge entry immediately above. This was a test-expectation correction, with the rejected run itself proving the failure, not a product or proof-command change.

Read the rerun log through `akrogon log`: `check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-verify-1792749074396-2897764.log`. The full `framework:verify` run follows the repair commit. All five historical replay tests pass, including the previously failing order assertion, and all five real Lighthouse tests pass (165.38 seconds). No failed test appears. Current-launch coverage remains in the unfiltered full hook suite.

Focused evidence extraction and live-list source inspection: `check recheck-b-f3-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-recheck-b-f3-evidence-1792749154615-3124119.log`, read back with `akrogon log`.

Configured checks: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lighthouse-floor-gate/lighthouse-floor-gate/implementation/check-cheap-1792749114161-3114354.log`, read back. `akrogon verify` on reviewed head exits 0 and reuses receipt `d7929bef-4412-4bef-97c7-74c10d8fad3e`, tree `8cbb581c3b5744661f701ca3eff6d835e542bd09`. No changed inputs since these green runs, so no additional test run was needed. B changed no code and created no commit in this re-check. No reusable Nit held.
