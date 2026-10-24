# Review B

Date: 2026-10-24. Phase: check.review. Verdict: **fix**.

Base: `9586d0127b55be1265cdbf773f6be505c2474ed0`.
Reviewed head: `c1ea057b13c3bc4fe02f3b6afa07422e72378c56`.

Read brief, design, plan, implementation report, skill references, reference index, skills area, renderer skill and quick reference. Debate is disabled, so no positions/rebuttal artifacts are expected. No peer review was read. No code was edited or committed.

## Fixes

### F1 — Quick reference still promises the removed build-time contrast check

Location: `.claude/skills/dev-render-satellite/kit/quickref.md:12`.

The carrier contract still says `AA asserted at build`. The actual renderer no longer asserts every declared carrier pair. The real consumer is the renderer skill's required quick reference (`kit.quickref` in SKILL.md), which tells the rendering agent that emitted carrier combinations already passed AA. That guarantee is false for 1.11.1, as criterion 1's passing low-pair render demonstrates. This is a current documentation-contract gap in the behavior changed by this leaf, not a request to restore the removed gate.

Remove or correctly scope that claim and point contrast responsibility at the measured audit. Keep the earlier-version behavior intact. Evidence: E2 and E3 below.

### F2 — Version bump breaks the existing chrome-parity proof, misreported as an environment failure

Locations: `scripts/render-sites.ts:79` and `test/design-render-e2e.test.ts:297-315`, relative to `.claude/skills/dev-render-satellite/`.

Real source: the repository's configured `test:render-satellite` command, explicitly included in plan wave 1 step 5. The designed branch receives `to_version: 1.11.0` from `designedSeed`. The plain branch invokes `runChild("design-plain", SEED, ["--sites", "site-1"])` without a pin. `resolveRendererVersion` now defaults that branch to 1.11.1, and the renderer version participates in variant selection. The test therefore compares different header variants. Both render calls succeed, then the equality assertion fails: plain has `site-header brand-right bg-surface-card`, designed has `site-header bg-surface-card`.

This failure is caused by the leaf's version bump. It is not `RENDERER_RUNTIME_UNTESTED`, contrary to the report's claim that all ten failures have that cause. The full suite failed again, and the focused test independently reproduces this assertion failure. The consequence today is a red configured renderer suite and false attribution of a leaf-caused failure, violating the planned verification and scoped test-pinning decision.

Keep the parity assertion and make both sides use the same intended renderer, preserving the historical 1.11.0 design contract unless a cited source justifies changing it. Record a `Test-Change:` source for the existing test edit. Correct the report and provide current proof. B's repair split must hand any test-expectation/proof-command correction to A. The other runtime-related reds remain unresolved verification evidence until their disposition is demonstrated, rather than assumed.

## Verification evidence

All cited logs were read back with `akrogon log`. Paths below are relative to this leaf's `implementation/` unless absolute.

- E1: `check review-b-diff: 0 .../check-review-b-diff-1792837419308-2128377.log`. Clean worktree, reviewed commits and diff. No older frozen renderer directory is changed against the base. No AREA.md or lesson file is in the diff.
- E2: `check renderer-pair-release-criteria: 0 .../check-renderer-pair-release-criteria-1792837106789-1965503.log`. Ten tests pass, proving low-pair render/CSS, old-version halt, retained invalid-input halts, module table and freeze seal. The earlier plan-time log `check renderer-pair-release-tests: 1 .../check-renderer-pair-release-tests-1792837027050-1853032.log` shows seven new-version cases red before the freeze and three retained behaviors green. Tests were committed before product code and have not changed since those runs.
- E3: `check review-b-contract: 0 .../check-review-b-contract-1792837446793-2139755.log` and `check review-b-source: 0 .../check-review-b-source-1792837426398-2129207.log`. Source removes only the pair assertion and its unused helpers, retains resolution/parsing, updates version/module table and halt lists, but leaves F1's carrier guarantee. Followed live renderer docs, not just changed lines.
- E4: `check renderer-expectations: 0 .../check-renderer-expectations-1792837278044-2087392.log`. Every version reproduces, current source reproduces 1.11.1, old-pin and removed-module scenarios pass. `check review-b-test-rule: 0 .../check-review-b-test-rule-1792837447100-2140102.log` confirms implementation proof head `e4092a1c` and reviewed head have identical trees. Helpers, runner, fixtures and package scripts were not changed after these proofs. The new bundle additionally captures acceptance parsing already present at the base, as expected from freezing current source.
- E5: Original `check render-satellite-suite: 1 .../check-render-satellite-suite-1792837217094-1979267.log` and exact retry `check review-b-suite-retry: 1 .../check-review-b-suite-retry-1792837545765-2130841.log` both show 1121 pass / 10 fail. The retry is not inconsistent. `akrogon verify --known-red` returns exit 0 by reusing leaf receipt `4606f894-b61d-4377-aa94-b6119c56c93c` for tree `eec4f8d0d119815b401474dee36ecf2dec00acd1`. Its configured scope is cheap checks only, so it performs no head/base renderer-suite comparison and cannot exonerate these reds. The original cheap-check log was read and remains green. No merge_checks were run.
- E6: `check review-b-chrome-parity: 1 .../check-review-b-chrome-parity-1792837531824-2250694.log`. After locked frozen dependency setup, `bun test -t "chrome on the designed homepage" ./.claude/skills/dev-render-satellite/test/design-render-e2e.test.ts` runs one test and fails at line 315 on different header classes. `check review-b-chrome-test-trace: 0 .../check-review-b-chrome-test-trace-1792837517015-2235365.log` traces the two version choices and version-dependent variant selection. This has a direct cause in the diff, so a known-red base exemption does not apply to F2.

The planned criterion commands' cases are covered by the complete ten-test criterion run. The configured cheap checks passed. Plan step 5 says both renderer suites run inside `akrogon verify`, but package scripts place them in merge checks and implementation ran them separately. Those separate logs prove their individual results, not inclusion in the leaf receipt. No planned test or runner was disabled or filtered out of its configured suite.

## Test-Change trailers

Read the path rule in installed akrogon's `src/test-files.ts` and all trailers in base..HEAD:

- `c1ea057b`: `.claude/skills/dev-render-satellite/test/design-render.test.ts` cites the test-pinning fork to re-pin the current frozen-version assertion to 1.11.1. Accepted: brief criteria 3/4 require the new freeze, and the existing current-version assertion must follow it.
- `c1ea057b`: `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.1.json` cites freeze-renderer.ts's recorder for the new version. Accepted: it is a new file, with no existing recorded expectation changed.
- `70721158a`: no trailer. Accepted: it adds a new test file and changes no existing test file.

## Nits and operator actions

None. No reusable Nit is being deferred. No external credentials, live mutations or paid launches were needed.

## 2026-10-24 check.repair

Starting head: `c1ea057b13c3bc4fe02f3b6afa07422e72378c56`.
Repair head: `f6894feffbfa9eaf6bcca8d29a48897e3b03464c`.

Read both initial reviews. A's F1 and B's F1 describe the same documentation defect. Repaired together in the single-defect commit `f6894feff`: the quick reference now assigns rendered-page contrast to the audit's measured check. The adjacent halt list continues to describe the historical version boundary.

Before: `AA asserted at build.` After: `rendered-page contrast is judged by the audit's measured check.` Evidence: `check repair-b-f1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/renderer-pair-release/implementation/check-repair-b-f1-1792837640184-2362290.log`, read back with `akrogon log`. The log contains the exact one-line diff, clean diff check and commit ID.

Only quickref.md changed. No criterion test, product input, helper, fixture, configuration, lockfile or frozen bundle changed, so the earlier green criterion and expectation proofs remain applicable. No new test is needed for this prose correction. No merge_checks were run, and there are no operator actions.

`akrogon verify` on committed head `f6894feffbfa9eaf6bcca8d29a48897e3b03464c` completed green: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/renderer-pair-release/implementation/check-cheap-1792837677742-2364753.log`. Read back with `akrogon log`. Final tree check: `check repair-b-final-tree: 0 .../implementation/check-repair-b-final-tree-1792837675739-2382886.log`, clean worktree and one changed documentation line. This green cheap receipt does not clear F2 or the earlier renderer-suite reds.

### Handed to A

- B F2: correct the existing chrome-parity test's assumed renderer version/fixture pin and the report's attribution of its assertion failure. This meets the check.repair exception for correcting an existing test expectation, including the version under which its parity expectation is valid. Keep the parity assertion and historical designed-site contract, cite the version-bump source in `Test-Change:`, and show the reproducer green on the repair. Any needed correction to the planned proof command also belongs to A under the proof-command rule. Prior red logs and the still-unresolved suite disposition are recorded in E5/E6 above.

## 2026-10-24 re-check after check.fix

Verdict: **ready**.

Original base: `9586d0127b55be1265cdbf773f6be505c2474ed0`.
Prior reviewed head: `c1ea057b13c3bc4fe02f3b6afa07422e72378c56`.
Reviewed repair head: `8fd46243181173a9b29c0aea5c4cb60f33739e81`.
Repair scope: `c1ea057b..8fd46243`, containing B's documentation commit `f6894feff` and A's parity-test commit `8fd46243`. No branch refresh or changed prior commits were reported or observed. No range-diff is required. No code was changed during this re-check.

### Finding resolution

- F1 resolved: the live quick reference assigns rendered-page contrast to the measured audit and no longer promises the removed assertion. The adjacent historical halt contract remains intact.
- F2 resolved: the plain comparison branch reads the designed branch's upgrade version and pins site-1 to it. Both branches therefore use 1.11.0. All parity assertions, inner-page checks and the historical designed-site version remain. The report now distinguishes the original chrome assertion failure from the nine runtime failures. The current focused proof passes with eight assertions, versus the prior head's assertion failure in E6.

No defect introduced by either repair was found. No product behavior beyond the previously reviewed implementation changed. No AREA.md or lesson file changed. No new or reusable Nit is deferred, and no operator action is open.

### Current proof and runtime disposition

R1: `check recheck-b-diff: 0 .../implementation/check-recheck-b-diff-1792838874070-3151777.log` records the complete repair diff, commits, trailers and clean worktree. `check recheck-b-context: 0 .../implementation/check-recheck-b-context-1792838882345-3152456.log` follows the fixture's upgrade version, unchanged assertions and current quick reference. Logs were read back with `akrogon log`.

R2: `check recheck-b-parity-current: 0 .../implementation/check-recheck-b-parity-current-1792838893937-3152977.log`, read back, runs locked frozen dependency setup then `bun test -t "chrome on the designed homepage" ./.claude/skills/dev-render-satellite/test/design-render-e2e.test.ts` on the reviewed head: one pass, eight assertions, zero failures. This removes any uncertainty about proof freshness after the test edit. A's earlier `check repair-parity: 0 .../implementation/check-repair-parity-1792838432219-2810239.log` was also read. The existing test runner and selected case are unchanged, and the original red reproduction establishes that the assertion catches the version mismatch. The test correction does not remove, skip or weaken a case.

R3: `akrogon verify` and `akrogon verify --known-red` both exit 0, reusing current-tree leaf receipt `a3d9f141-d7b5-4aa0-a5ab-0bb1df14f760`, tree `c70d046e7d5d032ec0c5d3e3c93489ca11813a81`. Its kept cheap-check output `implementation/check-cheap-1792838855221-3141910.log` was read back. This receipt covers the configured leaf checks, not the renderer suite. No merge_checks were run.

R4: the report's proposed test-partition explanation is not supported by its comparison: `check-base-suite-1792838047437-2498751.log` actually runs Bun `1.4.3-canary.1 (620b50f6a)`, whereas `check-base-dummy-suite-1792838793226-3087398.log` runs Bun `1.4.4 (38afee6c8)`. Both logs and the standalone base failure were read. To resolve the actual correctness question without modifying the base, B created a temporary detached worktree at `9586d0127`, ran locked setup and the exact original suite command with Bun 1.4.4, and removed that worktree through the command's EXIT trap.

`check recheck-b-base-same-runner: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-check-latitude/renderer-pair-release/implementation/check-recheck-b-base-same-runner-1792838979572-3154422.log` shows **1112 pass / 9 fail** on the unchanged base, with the same nine named failures as the earlier head suite after excluding the now-repaired parity test. The base log contains actual failing test names and the same runtime refusals. The earlier head run and exact retry remain E5's 1121 pass / 10 fail, and R2 independently proves the sole repair to their tenth failure. The other nine tests and their runtime inputs were untouched by this repair. Thus the causal comparison agrees for the pre-existing runtime failures. The supported explanation is runtime mismatch, not added-file partition fragility. This entry supersedes that diagnosis in the implementation report and resolves the previous verification uncertainty. It does not claim a green renderer suite.

R5: `check recheck-b-cleanup: 0 .../implementation/check-recheck-b-cleanup-1792839015309-3200120.log` confirms a clean worktree, clean diff check and removal of B's temporary detached worktree. No iteration helper or fixture was retained by B.

The product criterion proofs and recorded expectations from E2/E4 remain valid: the repair changes only prose and the separate chrome-parity test. None of their inputs, helpers, fixtures, configuration or bundles changed.

### Repair Test-Change trailer

`8fd46243` carries `Test-Change: .claude/skills/dev-render-satellite/test/design-render-e2e.test.ts`, citing the real default-version change and the historical same-version parity contract. Accepted under the path rule in `src/test-files.ts`: the fixture pin corrects the version assumption identified by F2 while preserving every assertion. `f6894feff` changes only documentation and requires no trailer. Original trailers remain accepted as recorded above.

## 2026-10-24 merge attempt 1a5afcc3-7c17-4044-9d1c-1cc379a944f7

Rebase target: `3eb24abf6be57abce434494d3394d8e3d02e0ece`.
Previously reviewed head: `8fd46243181173a9b29c0aea5c4cb60f33739e81`.
Applied/tested top: `2eb7fcf4ab43b4d8a9285f773eb8a7140fc502f9`.
The command applied the rebase. `git range-diff 9586d012..8fd46243 3eb24abf..2eb7fcf4` shows all four commits unchanged. Evidence: `check merge-b-inspect: 0 .../implementation/check-merge-b-inspect-1792839458774-3416811.log`, read back.

### Red run and mechanical repair

Land run `2782f4e4-0b91-4975-a6ec-a75a5ae36df5` failed `bun run framework:verify`, exit 1, at top `2eb7fcf4`. Configured wrapper: `akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`. Kept log: `implementation/check-verify-1792839429914-3201759.log`, read through `akrogon log`. Cheap stage passed. Renderer suite: 1077 pass / 54 fail. The criterion-4 runtime assertion reports `Expected to contain: "1.4.3"`, `Received: [ "1.4.4" ]`; real photo-gate and render paths halt `RENDERER_RUNTIME_UNTESTED: renderer 1.11.1 has no expectations on Bun 1.4.3 (tested: 1.4.4)`.

This red is caused by the leaf: 1.11.1 was frozen under the host Bun 1.4.4, while configured package scripts run pinned Bun 1.4.3. The earlier base exemption concerned older bundles on host Bun 1.4.4 and does not excuse this new bundle's refusal under the configured runtime. No unchanged-head retry or known-red exemption is appropriate for this causal failure.

B used the existing expectation verifier, permitted as a mechanical recording repair, rather than changing any assertion or recorded output expectation. `check merge-b-verify-runtime: 0 .../implementation/check-merge-b-verify-runtime-1792839513545-3418805.log` runs locked setup then `bun run test:renderer-expectations` under the pinned runtime. All frozen versions reproduce, including 1.11.1, current source reproduces 1.11.1, and both historical scenarios pass. The verifier itself appends Bun 1.4.3 to the new version's runtimes.json only after successful verification. Log read back with `akrogon log`.

Commit `89cec7291cc8107c3fcca6f66991a64593c8451c` records that single generated runtimes.json change. No earlier frozen directory, bundle byte, expectation, test or runner changed. The runtime list is outside closure.json by existing contract. The changed path is not a test-file path, so no Test-Change trailer is required. Evidence: `check merge-b-runtime-commit: 0 .../implementation/check-merge-b-runtime-commit-1792839523038-3421987.log`.

Merge verification on repaired head: `akrogon verify --attempt 1a5afcc3-7c17-4044-9d1c-1cc379a944f7` completed green. Receipt `eb4da0a8-22e6-483f-893a-c6910c7e961a` records head `89cec7291cc8107c3fcca6f66991a64593c8451c`, tree `98cf451888c41c2dbcdb23b669a8248ac9171ac3`, and `bun run framework:verify` exit 0. Kept log `implementation/check-verify-1792839910500-3422321.log` was read through `akrogon log`. Both verification stages pass, including all 1131 renderer tests, and the new frozen version and current source reproduce. No advisory failure is open.

`akrogon phase renderer-pair-release merged --slot B --check --attempt 1a5afcc3-7c17-4044-9d1c-1cc379a944f7` returned `ok`. The worktree is clean. Completion-owner context gathered: satellite-check-latitude's ISSUE.md and all three leaf briefs; the other two leaf states are already merged.
