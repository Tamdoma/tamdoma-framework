# Review B: purchase-account-deploy

Date: 2026-11-05. Slot B, initial check.review.

Base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`.
Reviewed head: `155e9a11379874e23fd349ef66f6aa9d77cb751b`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Reviewed the brief, design, plan, implementation report and entire 12-file diff against the current deploy callers, preflight boundary, account resolver, purchase-log schema and live-transition writer. Worktree remained clean at the reviewed head. No peer review was read.

- **DC1:** Network and per-site deploy plus pending reconciliation all enter `prepareRun`. It uses the first pool entry matching the purchase account id. The network regression leaves site-1 unready and unlabeled while site-2/site-4 use acc-2 and site-3 uses acc-1. Assertions cover live ledger state, matched labels, receipts, pending removal and the account-scoped API URL. The separate acc-2 per-site test exercises that entry point directly.
- **DC2:** Missing pool membership, env identity mismatch and ledger identity mismatch halt `POOL_ACCOUNT_DRIFT` before the Wrangler runner or Cloudflare request is used. Errors name the absent id or both conflicting ids. Tests assert these identities and absence of external calls.
- **DC3:** Ledger membership is checked before reading the purchase log. Read/parse errors, invalid consumed fields and incomplete propagation halt `DOMAIN_NOT_READY` before pool selection. Missing-id and empty-id tests also remove credentials to detect wrong ordering. The existing missing-credentials test retains `MISSING_ENV`.
- **DC4:** Account selection reads the purchase id and pool account ids only. No rotation, override or label participates. Sticky-without-label and renamed-label cases pass, and purchase fixtures omit the optional purchase label.
- **DC5:** `pickHostingAccount` and its pre-purchase callers have no behavior changes. Its existing suite remains intact. `makeDeployLog` takes the matched pool entry and `transitionToLive` records its label and resolved id.
- **DC6:** Opened the deploy SKILL, quickref and affected subroutine pages. They describe purchase-log binding, identity drift and pre-purchase allocation. The retained subroutine token passes the existing contract test. Reference index and skills area entry were followed. No AREA.md is changed or deleted, and no affected index pointer needs an update.

No second account derivation, fallback, new halt code, dependency, client-network edit or live operation was introduced. The separate pre-purchase undercounting defect stays outside this leaf.

## Verification evidence

Read the cited logs back through `akrogon log` and matched the proof order to commit times and `issues/timings.jsonl`.

- `check dc1-network-binding: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-dc1-network-binding-1793867792085-1136929.log` proves the original account shift: site-2 and pending site-4 halt `DOMAIN_NOT_READY` with acc-2 versus acc-1.
- `check dc2345-deploy-core-r2: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-dc2345-deploy-core-r2-1793867879205-1139839.log` records nine expected base failures, including sticky selection, drift identities, malformed-log crashes and credential-before-log ordering.
- Deliberate-break logs `check-v1-ledger-membership-order-1793867907417-1141427.log`, `check-v4-log-guards-1793867919916-1141982.log`, `check-v4b-propagation-guard-1793867927204-1142936.log` and `check-v6-label-selection-1793867949004-1143903.log` under `implementation/` each record exit 1 for the corresponding ordering, read-error, propagation or label-selection violation. All were read back and the edits are absent from HEAD.
- `check deploy-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-deploy-suite-1793868274216-1161688.log`: the planned `bun run test:cf-pages-deploy` ran all 174 tests across 11 files, with 0 failures and 911 assertions. This includes the unchanged picker suite. The run started after the final commit and after every test/helper change.
- `check u3-landed-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-u3-landed-docs-1793868253824-1161513.log`: planned `bun run skills:scan --json`, no violations or scanner errors.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-cheap-1793868293511-1164953.log`: required checks passed. Verify receipt `79b92834-8865-4b16-926b-7e4b95f9fa4a` records scope leaf, this exact head/tree, setup 0 and cheap exit 0, completed at 08:44:53 UTC.

The two earlier network launch failures were test-path resolution and missing installed dependencies. They provide no behavioral evidence. The subsequent complete red run and final complete green suite run the planned cases. No test or runner configuration changed after planning, no required proof was filtered or disabled, and no proof-command replacement needs adjudication. Review reused current green evidence, so no test rerun was needed.

No grants, paid launches or live proofs apply. Recorded activity is local fixture testing and scans. No abandoned review capture needs recovery.

## Test-Change trailers

All trailers occur on test-first commit `ef5978c45149427e4c0386a0faa6dcbc11b43156`, before product code. These are exactly the three changed existing files matched by `src/test-files.ts`.

```text
Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts deploy binds the purchase log account — wrongAccount becomes an acc-2 success case, sticky-missing-label becomes a successful sticky-strategy deploy on the purchase account, pool-account-drift asserts both ids, invalid-log variants and INVALID_HANDOFF ordering join domain readiness cases, and POOL_ACCOUNT_DRIFT cases cover absent-from-pool, env-mismatch and renamed labels
Test-Change: .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts three-lane binding case — two-pool fixture proves an unlive earlier site cannot shift site-2 (acc-2), site-3 (acc-1) or the acc-2 pending reconcile off their purchase accounts
Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts adds SiteSpec.purchaseAccountId/ledgerAccountId and setupNetwork poolExtra plus CF_TEST_*_B env for multi-account fixtures
```

The deploy-core expectation changes follow brief criteria 1, 2 and 4 and design decisions 1a/2a. The removed deploy-level sticky failure remains covered for the pre-purchase picker by `sticky strategy requires explicit label`. The network addition follows criterion 1 and issue #555. The fixture additions supply its second account without changing existing default fixtures. No regression expectation was removed without a cited outcome.

No reusable Nit is held, so no lesson entry is required.

## Merge attempt 2026-11-05

Attempt: `4e66a56a-4371-40a6-bdd2-d815445e4c1c`. Applied rebase target: `5f400c0e5fd073fc3c6d6df19f184eb585939779`. Recorded top and tested head: `155e9a11379874e23fd349ef66f6aa9d77cb751b`. Worktree clean. No fetch, rebase or code repair performed.

The command handed over red merge run `d9b00ab0-fbc9-45a0-adfc-28460b98aab6`. Exact configured command: `bun run framework:verify`, exit 1. Log read through `akrogon log`: `implementation/check-verify-1793868792122-1185965.log`.

The sole failing test is `capture waits for the current document load after a previous document loads during goto` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10333`. Expected the SHA-256 of `loaded`, received `undefined` for a recorded browser response. Its suite completed with 574 pass / 1 fail. The leaf changes only Pages deploy binding, its tests/docs and a purchase comment. The failing test exercises Workers `captureSite` from its unchanged `scripts/libraries/unchanged-output` module, so there is no plausible cause in this leaf's diff. Negative variant-parity fixture messages are expected failures and their fixture checks pass.

The required single retry on the unchanged head ran as `akrogon verify --attempt 4e66a56a-4371-40a6-bdd2-d815445e4c1c`, run `293f2ae2-9a59-4feb-aa0a-9c12eb70998f`. It completed red. Exact configured command: `bun run framework:verify`, exit 1. Log read through `akrogon log`: `implementation/check-verify-1793869159228-1392408.log`.

The original Workers capture test passed on retry in 884.46 ms. The full command remains red with three different failing tests:

- **F1:** `print-plan builds the recorded research inputs before planning`, `.claude/hooks/tests/satellite-live-replay-cases.test.ts:126`: expected child exit 0, received 1. The isolated replay consumer's `bun install --frozen-lockfile` failed in `ffmpeg-static` with `Failed to download ffmpeg b6.1.1`. This failed before the replay outcome under test.
- **F2:** `capture-verify.ts --case record keeps failure evidence at caller and default holders`, `.claude/hooks/tests/capture-failure-mode.test.ts:425`: expected the stub failure `claude exited 1`, instead received the same ffmpeg installation failure before reaching the stub.
- **F3:** `post-step crashes rerun the remaining finishing steps with no second deploy`, `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts:325`: timed out at the existing 5000 ms limit (5015.03 ms). Its interrupted child reported exit 143. The suite finished with 173 pass / 1 fail / 1 error. This case passed in the first merge run and the implementation suite. Its default single-account fixture still receives the same account, label and credentials after this leaf's fixture additions. The output establishes a timeout, not a demonstrated account-binding defect.

Ran `akrogon verify --attempt 4e66a56a-4371-40a6-bdd2-d815445e4c1c --known-red` on the same head. It exited 1: `verify known-red 155e9a11379874e23fd349ef66f6aa9d77cb751b: fail`. The merge-base tree already has a whole-green merge receipt, so no new base run was needed. Receipt `5010666b-eb24-4f97-aa34-09555b0a14a2` ran `bun run framework:verify` with exit 0 at base `5f400c0e5fd073fc3c6d6df19f184eb585939779`, tree `eac315c80df40e41213d7f28e3f22fbd048cc240`.

Read that base log through `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-home-bindings/home-rebind-repair/implementation/check-verify-1793811827345-3578439.log`. It records the original Workers test and all three retry failures passing, including F3 at 1236.63 ms. Runner completeness and test names agree. The fail judgment is correct: there is no evidence that these same tests fail on the base. No base-red issue is filed, and no green leaf receipt substitutes for the red merge result.

Required next step: A reproduces and resolves the remaining red units through narrow `akrogon run-check` commands, preserving the existing expectations. Relevant test files are listed in F1–F3. The original Workers case also has inconsistent evidence in the two head logs. A must record the rejected base/head, reproducing command and output, and current green rerun under the red-merge repair rules. No mechanical repair was justified in this merge pass. HEAD and rebase target remain unchanged, with no code edits or commits. No push or merged call was made.

Disposition: hand off to `check.fix` under attempt `4e66a56a-4371-40a6-bdd2-d815445e4c1c` because both full merge runs are red and known-red comparison failed.

## Re-check after check.fix, 2026-11-05

Verdict: **ready**. No repair defect or missing evidence found.

Prior reviewed base and handed-off base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`. Prior reviewed head, rejected merge head and handed-off head: `155e9a11379874e23fd349ef66f6aa9d77cb751b`. Worktree clean. The report records a fetch with no rebase. Independently ran `git range-diff` over those base/head pairs: all three original commits are identical. The repair diff is empty. No new Test-Change trailer, changed test input, documentation change or AREA.md pointer needs review. The initial criteria assessment remains valid.

Confirmed `implementation/report.md` records the rejected command `bun run framework:verify`, its exit and failure descriptions, rejected base/head, the narrow rerun commands with arguments, their unchanged head context and green results. Read all three kept rerun logs through `akrogon log` and matched their completion records to `issues/timings.jsonl`:

- **F1, inconsistent:** `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`. `check repro-f1-replay: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-repro-f1-replay-1793869334771-1605423.log`. All 8 tests pass, including the formerly failing print-plan case at 9089.77 ms.
- **F2, inconsistent:** `bun test --isolate ./.claude/hooks/tests/capture-failure-mode.test.ts`. `check repro-f2-capture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-repro-f2-capture-1793869345354-1606155.log`. All 3 tests pass, including the formerly failing capture-evidence case at 10316.10 ms.
- **F3, inconsistent:** `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`. `check repro-f3-redeploy: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-repro-f3-redeploy-1793869321129-1603527.log`. All 24 tests pass, including the formerly timed-out post-step case at 1161.07 ms under its unchanged 5000 ms bound.

The corresponding red evidence remains in `implementation/check-verify-1793869159228-1392408.log`, described in the merge entry above. The original Workers capture failure remains inconsistent between `implementation/check-verify-1793868792122-1185965.log` and that retry log, where it passed. These green narrow reruns resolve the repair handoff without claiming the full merge command is green. No product repair or proof-command correction occurred, so neither a red-before-fix product reproduction nor an equivalence correction record applies.

The required leaf checks retain green receipt `79b92834-8865-4b16-926b-7e4b95f9fa4a` for this exact head/tree and unchanged configuration. No tests were skipped, filtered, disabled or edited. No additional review rerun was warranted. The next merge attempt must obtain its own acceptable merge receipt before pushing.

No live or paid operation, new grant use, operator action or reusable Nit is held in this re-check. No code was edited or committed by B.

## Merge attempt c082e737, 2026-11-05

Attempt: `c082e737-8923-4554-94b2-1b211580b233`. Rebase target: `5f400c0e5fd073fc3c6d6df19f184eb585939779`. Applied top and HEAD: `155e9a11379874e23fd349ef66f6aa9d77cb751b`. Worktree clean, no code changes or rebase performed.

Initial run `1a9ce3ba-9cfc-4287-875e-c6ff38f80082` failed during configured setup `bun install --frozen-lockfile --backend=copyfile`, exit 1. Read `implementation/check-setup-1793869463560-1616553.log` through `akrogon log`: ffmpeg-static reported `Failed to download ffmpeg b6.1.1`, with HTTP 504 for `https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/linux-x64.LICENSE`. The receipt marks `bun run framework:verify` as blocked by setup, so no merge check ran. Dependencies, lockfile and install configuration are untouched by this leaf. This is an external download failure with no cause in the leaf diff.

The single unchanged-head retry ran with `akrogon verify --attempt c082e737-8923-4554-94b2-1b211580b233`, run `d94b763e-6ddd-4fd1-b5ea-54003dfc9941`. It also failed during `bun install --frozen-lockfile --backend=copyfile`, exit 1. Read `implementation/check-setup-1793869538783-1623226.log` through `akrogon log`: the same ffmpeg-static install script received HTTP 504, this time for `https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-linux-x64.gz`. The receipt again records setup 1 and `bun run framework:verify` blocked by setup. Neither attempt executed a test command.

Ran `akrogon verify --attempt c082e737-8923-4554-94b2-1b211580b233 --known-red` on the same head. Exit 1: `verify known-red 155e9a11379874e23fd349ef66f6aa9d77cb751b: fail`. The existing base merge receipt `5010666b-eb24-4f97-aa34-09555b0a14a2` is whole-green with setup 0 at `5f400c0e5fd073fc3c6d6df19f184eb585939779`; its complete verify log was read back again. Head logs contain no real failing test name because setup prevented execution, so there is no matching base-red test evidence and no basis for accepting known-red or filing a base-red test issue.

**F4:** Verification setup is blocked by ffmpeg-static release downloads returning HTTP 504. The realistic source is the fresh dependency installation required by the merge runner. Its current consequence is that no merge checks execute, leaving no acceptable merge receipt. Resolve this setup failure before attempting blocked tests. This is not evidence of an account-binding defect and does not justify changing test expectations or removing the dependency in this leaf.

Disposition: `check.fix` under attempt `c082e737-8923-4554-94b2-1b211580b233`, with the setup command and both download failures recorded for A. No code edits, commits, rebase, push, live proof or paid launch occurred.

## Re-check after check.fix round 2, 2026-11-05

Verdict: **ready**. F4's setup failure now has a passing reproduction. No repair defect found.

Prior and current base: `5f400c0e5fd073fc3c6d6df19f184eb585939779`. Prior reviewed, rejected and current head: `155e9a11379874e23fd349ef66f6aa9d77cb751b`. Independently computed `git range-diff` over the recorded base/head pairs: all three original commits remain identical. The repair diff is empty and the worktree clean. No test expectations, runner configuration, lockfile, dependencies or documentation changed. Existing Test-Change trailers and the initial criteria assessment remain applicable.

Read the report's round-2 entry and both recorded fresh-install logs through `akrogon log`. It records the rejected setup command, HTTP 504 failures, base/head, environmental cache repair and passing fresh-install outcome. `check repro-fresh-install: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/check-repro-fresh-install-1793869683296-1629066.log` reproduces the README download failure before repair. `check repro-fresh-install-r2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/check-repro-fresh-install-r2-1793869928591-1701753.log` records 807 packages installed in 785 ms after repair. Timing records agree with both exit statuses.

Reviewed the installed ffmpeg-static downloader and its FileCache implementation. A populated response cache is consumed by the existing installer without changing the install command. B independently checked that each cached body matches the existing installed binary, README or LICENSE, decompressing the gzip body before comparing. The binary reports `7.0.2-static`. Evidence: `check recheck2-b-cache-integrity-r2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-recheck2-b-cache-integrity-r2-1793870062524-1709185.log`. This proves agreement with the working installed copies, not an independent upstream checksum. The earlier stdin-fed helper emitted no proof and is not used as evidence.

To verify the exact configured setup arguments, B created a temporary detached worktree under TMPDIR at the reviewed head and ran `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then `node_modules/ffmpeg-static/ffmpeg -version`. It installed 807 packages in 3.79 seconds and the binary executed successfully. Evidence: `check recheck2-b-fresh-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deploy-account-binding/purchase-account-deploy/implementation/check-recheck2-b-fresh-setup-1793870117622-1711998.log`, read back through `akrogon log`. The cleanup trap removed that temporary worktree, and the subsequent worktree listing confirms its absence. A's temporary install worktree is also absent.

The environmental repair changes no criterion proof command or product behavior. Required leaf-check receipt `79b92834-8865-4b16-926b-7e4b95f9fa4a` still matches this head/tree. F1–F3 retain the narrow green reruns recorded above. No additional product-test rerun is needed for cache population alone. The next merge still requires its own acceptable full merge receipt. No merge success is inferred from setup success.

No new Fix, reusable Nit, operator action, grant use, live proof or paid launch is held. No code edits or commits made by B.

## Merge attempt 0b120a7c, 2026-11-05

Attempt: `0b120a7c-62c0-426a-bfc1-b51d805b86dc`. Rebase target: `5f400c0e5fd073fc3c6d6df19f184eb585939779`. Applied top and tested head: `155e9a11379874e23fd349ef66f6aa9d77cb751b`. Worktree clean. No code edits, commits, fetch or rebase performed.

Initial verify run `c85420c1-d61b-4021-932e-24a0d0478de5` completed setup successfully, then `bun run framework:verify` exited 1. Read `implementation/check-verify-1793870450801-1714453.log` through `akrogon log`. The sole failure is `capture fails its settle bound naming route, width and a load-blocking request`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10201`. Expected the timeout message to contain the local `/hang.img` URL; received `capture did not settle for route "/" at 390px within 1000ms; unfinished requests: ` with no URL. The Workers suite completed with 574 pass / 1 fail.

This test exercises the unchanged Workers capture helper against a local HTTP server and a real browser. The leaf changes Pages account binding, its tests/docs and a purchase comment, with no plausible cause for a Workers request-tracking failure. F4's dependency setup blocker is cleared in this merge run.

The required unchanged-head retry `akrogon verify --attempt 0b120a7c-62c0-426a-bfc1-b51d805b86dc`, run `37b9cb18-0387-4fef-94ef-99bf51d6a2f6`, completed **green**. Exact command `bun run framework:verify` exited 0 after successful setup. Receipt matches this head and tree `e6e31d68a01367ec8b8c13d941f5f9f4eda6c166`, completed 09:27:13 UTC. Read `implementation/check-verify-1793870832653-1929751.log` through `akrogon log`: the formerly failing capture case passes at 1052.86 ms, the Workers suite has 575 pass, and the Pages suite has 174 pass. Both kept logs establish the initial failure as **inconsistent**. No base-red comparison or filing is needed after a green retry. The interim progress search's exit 1 indicated no match in the stdout capture, not a test failure.

Proceeding to `merged --check` under the same attempt. Completion owner is standalone issue `deploy-account-binding`; its sole leaf brief has been gathered. No repair, changed assertion, proof-command correction or additional live action occurred.
