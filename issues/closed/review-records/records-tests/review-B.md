# records-tests — slot B initial review

Date: 2026-11-12
Base: `25b9ba5ad3f090dc8980720babc44c53b1b164c1`
Reviewed head: `26510a19b87e4f5e7df4270440e615cfc8477820`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed independently without reading slot A's review.

The sole changed file is `.claude/skills/_shared/libraries/satellite-review-records.test.ts`. The production module, schema, package hashing implementation and `package.json` are unchanged. The base fixture now matches the P1-only writer contract. The deleted assignment/profile, P2 page-kind and peer-manifest cases exercise behavior removed by `dcf95e7bf8eddb555c729e087918fe1b317042f3`; that commit's actual diff confirms each removal. The implementation report names the deleted cases and their reasons.

Criterion 1 is covered by the complete by-path suite and explicit assignment-kind and legacy-p2 rejection cases. Criterion 2 retains real filesystem/parser/writer coverage for own build, dist and capture freshness, pass/fail records, round-trip, unknown-kind and invalid-record rejection. The three new package cases bind captures with the actual `sitePackageHash`, exercise both freshness twins, and test fresh, drifted and unbound captures. In the unbound case, the review-result capture hash is recomputed after removing the package binding, so ordinary capture-byte staleness cannot hide a missing package guard. No unit under test is mocked.

No documented behavior changed. Read `docs/reference-index.md`, `.claude/skills/AREA.md`, the audit skill, `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` and `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`. The documented P1-only record, allowed finding kinds, schema-validated write boundary and package freshness match the tests and unchanged code. No AREA file or index pointer changed. Script wiring remains explicitly excluded by the locked design and is not a finding.

## Test-Change trailers

One commit in base..HEAD, `26510a19b87e4f5e7df4270440e615cfc8477820`, carries:

> Test-Change: .claude/skills/_shared/libraries/satellite-review-records.test.ts records-tests: base fixture drops p2 (record is P1-only since dcf95e7bf8); deleted assignment finding acceptance/validation cases, peer-manifest freshness cases and the p2 page_kind rejection (removed behaviors); added unknown-kind refusal naming assignment, write-schema p2 refusal, and packaged-site freshness cases for the dcf95e7bf8 package-hash staleness check.

The path matches the installed akrogon `src/test-files.ts` rule. The cited production commit and brief/design authorize the changed fixture and all deleted expectations. Surviving round-trip, own-site freshness and invalid-record assertions remain. No runner configuration, planned test or script was disabled or filtered in the final proof.

## Verification evidence

Read the cited logs back through `akrogon log` and matched the runs against the leaf's entries in `issues/timings.jsonl`.

- Final planned command: `bun test --isolate ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`. `check review-records-suite-final: 0`, `implementation/check-review-records-suite-final-1794486353793-984264.log`: **32 pass, 0 fail**, 57 assertions. This run follows the test commit, including every new case. The earlier green `check review-records-suite-rewritten: 0`, `implementation/check-review-records-suite-rewritten-1794486246849-952175.log`, also contains all 32 cases.
- Deliberate package-guard break: `check red-package-guard: 1`, `implementation/check-red-package-guard-1794486277012-964410.log`: drift and unbound tests fail because freshness incorrectly returns fresh. Deliberate schema break: `check red-schema-additional: 1`, `implementation/check-red-schema-additional-1794486283218-967196.log`: legacy-p2 write unexpectedly resolves. Deliberate assignment acceptance: `check red-assignment-kind: 1`, `implementation/check-red-assignment-kind-1794486294298-970586.log`: parser unexpectedly accepts the removed kind. The latter two targeted red runs do not replace the complete final green run.
- Configured `akrogon verify` receipt `a92e8011-45f8-46ae-9973-852b36526203` identifies the exact reviewed head and base. `check setup: 0`, `implementation/check-setup-1794486360030-985217.log`; `check cheap: 0`, `implementation/check-cheap-1794486382426-985217.log`. No known-red cover or blocked check is used.
- Two earlier unsuccessful planning attempts were also inspected: `check-review-records-suite-rewritten-1794486237861-949094.log` failed loading `js-yaml`, and `check-red-package-guard-1794486260855-958472.log` failed loading an export during a temporary edit. Neither is accepted as criterion or deliberate-break proof. Complete later runs supply the required evidence.
- `git diff --check` passes, the worktree is clean, and the reviewed head remains unchanged. No evidence gap or specific concern warrants repeating completed checks.

## Counts and lessons

No grants, paid activity, live operations or required environment values. The leaf's local proof/setup/check logs agree with its timing entries. This review launched no covered operation and made no code changes or commits. No reusable Nit remains to record as a lesson.

## Merge pass — 2026-11-12

Attempt: `0aec490c-8f23-4df6-884b-f6530875ccdf`. The command rebased the reviewed commit onto `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`, producing tested top `b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f`. The worktree is clean. `git range-diff 25b9ba5ad3f090dc8980720babc44c53b1b164c1..26510a19b87e4f5e7df4270440e615cfc8477820 1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a..b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f` reports the single test commit unchanged (`=`). No fetch, rebase or repair was performed by B.

The automatic merge verify run `12a7da56-9f29-4594-bfb7-94231542e472` failed. Configured command: `bun run framework:verify`; failing nested script: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` (`test:remote-image`). Kept output: `check verify: 1`, `implementation/check-verify-1794486987141-1025382.log`, read via `akrogon log`.

The injected control's CONNECT refusal is expected and the control reports success. The subsequent normal build fails with `[FAIL] no network attempts during build: GET /; GET /` and `remote-image: 1 assertion(s) failed`. The core runner ends with its own exit 1 after its other suites finish. The only leaf diff is the review-records unit test, outside the configured runner paths, with no plausible causal link to the image-build proxy requests. No failure is attributed to this leaf without further evidence.

Started the required unchanged-head retry with `akrogon verify --attempt 0aec490c-8f23-4df6-884b-f6530875ccdf`, run `6072ca76-b879-4686-b33d-6c4b2c2c3a17`. Result pending. No covered live or paid operation launched.

Re-ran the leaf's own proof on the rebased top after the base's Bun dependency changes: configured locked setup followed by `bun test --isolate ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`. `check merge-review-records-suite: 0`, `implementation/check-merge-review-records-suite-1794487100384-1373434.log` (read back): 32 pass, 0 fail, 57 assertions. The done-criteria remain proven independently of any merge-check disposition.

Merge-cost read of the rejected completed run: slowest scripts were `framework:verify:rest-b` 416.99s, `framework:verify:rest-c` 355.58s, `test:satellite-network` 334.50s, `framework:verify:rest-a` 294.19s, nested `test:emdash-kit` 223.68s and `test:factory-update` 202.60s. This leaf changes no configured script or production input in those paths. `akrogon flaky` lists an existing `(script) test:remote-image` flip history (10, last seen 2026-11-11T19:20:26.289Z); the current failed run alone establishes no new flip. Documentation in `dev-build-astro/kit/README.md` confirms remote URLs are emitted without build-time downloads; no assertion is weakened here.

### Retry result and repair handoff

Retry `6072ca76-b879-4686-b33d-6c4b2c2c3a17` completed with its own runner summary and exit 1 on unchanged tested head `b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f`, rebase target `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`. `check verify: 1`, `implementation/check-verify-1794487482621-1323721.log`, read through `akrogon log`. Configured command remains `bun run framework:verify`, launched via `akrogon verify --attempt 0aec490c-8f23-4df6-884b-f6530875ccdf`.

- **F1**: `test:remote-image` again exits 1. Exact nested command: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The injected CONNECT control passes, while the subsequent ordinary build reports `[FAIL] no network attempts during build: GET /; GET /` and `remote-image: 1 assertion(s) failed`. Small reproduction boundary for A: `node .claude/skills/dev-build-astro/test/remote-image/run.js` through `akrogon run-check`, preserving the original environment and identity.
- **F2**: Retry additionally fails `scroll-0 evidence is identical with and without card measurement` in `.claude/skills/test-verify/test/storefront-evidence.test.ts:266`. Exact nested command: `bun test --isolate ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`. The unit runner ends 71 pass, 1 fail. Comparing the product gallery image across the two captures, one observes `/assets/gallery-640w.png`, loaded, 7923 bytes and 360px natural dimensions; the other observes `/product`, unobserved, unavailable bytes and zero natural dimensions. Narrow reproduction boundary for A: `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t 'scroll-0 evidence is identical with and without card measurement'` through `akrogon run-check`.

Both failures are outside the leaf's sole changed file. This pass makes no claim that either is an accepted base red. `akrogon verify --attempt 0aec490c-8f23-4df6-884b-f6530875ccdf --known-red` returned exit 1 with `verify known-red b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f: fail`, without launching a new base pass. No base-red judgment is agreed and no base-red filing is warranted. The required merge check remains blocking. The retry's slowest enclosing script, `framework:verify:rest-b`, finished in 402.15s; no change here introduced a runner cost increase, and the post-retry flaky listing showed no newly dated entry.

Handed to A through `check.fix`: reproduce these failures at their narrow boundaries on the rejected head before any repair, preserve the red merge logs and exact command/base/head mapping, and follow the proof-command correction rule if the existing proof is itself wrong. B changed no code or test expectation, created no commit, ran no push and cannot claim a merge. The leaf's own criteria remain green as recorded above.

## check.review re-check — 2026-11-12

Base: `1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a`. Prior rejected merge head and current reviewed head: `b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f`. Verdict: **ready**. No new Fixes, Nits or operator actions.

The repair diff is empty: A refreshed the branch without adding commits, changing files or altering the base/head. B independently ran `git range-diff 1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a..b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f 1ade05db399bd8f8ab51cea4b91dcb5ec1dc5f3a..b6ba9a77b2d0b6833d8ee74bc9f526d7c4f9522f` through run-check: `check recheck-range-diff: 0`, `implementation/check-recheck-range-diff-1794487678806-1624556.log` (read back), showing the sole commit unchanged (`=`). No main-branch commit was reviewed as repair. No documented behavior or AREA file changed.

The report's new check.fix section records the rejected configured command, both failing outputs, rejected base/head, and each narrow rerun with arguments, base/head and green result. B read both new logs in full through `akrogon log` and matched their completed runs against `issues/timings.jsonl`:

- **F1**: `node .claude/skills/dev-build-astro/test/remote-image/run.js` on the rejected head: `check repro-remote-image: 0`, `implementation/check-repro-remote-image-1794487574459-1605757.log`. Build completes, no network attempt is recorded, all assertions pass.
- **F2**: `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "scroll-0 evidence is identical with and without card measurement"` on the rejected head: `check repro-storefront-evidence: 0`, `implementation/check-repro-storefront-evidence-1794487599659-1606570.log`. The exact failing case passes with 22 assertions; the other eight cases are explicitly filtered only for this narrow reproduction.

These are the narrow boundaries handed to A, not a changed criterion command or a product repair. No fail-before/pass-after repair proof is missing because no repair was made. The two narrow results are inconsistent with the rejected full-run results. Concurrency as their cause is the report's inference, not established evidence. Neither narrow green result clears the rejected merge receipt or proves the full configured merge command green; a new merge verification is still required.

Configured leaf checks are independently green at this same head: receipt `a6e7946a-872a-4dd1-bfb4-21ece94e2f64`, scope `leaf`, status 0, names `bun run framework:verify:cheap`; `check cheap: 0`, `implementation/check-cheap-1794487642907-1609161.log`, read back. No known-red acceptance or blocked-check cover is used. The leaf's own 32/32 proof from `check merge-review-records-suite: 0` remains current because its tests, production inputs, helpers, fixtures, config and lockfiles did not change after that run. No planned test or configured runner was skipped, filtered or disabled by a diff.

Test-Change audit: no new trailer in rejected-head..HEAD because that range is empty. In target..HEAD the unchanged `b6ba9a77b2` still carries the previously accepted `Test-Change: .claude/skills/_shared/libraries/satellite-review-records.test.ts` trailer citing `dcf95e7bf8` for the P1-only fixture and removed expectations, and naming the added rejection/package cases. Its source judgment is unchanged.

The worktree is clean and `git diff --check` passes. No covered operation, paid launch, code edit or commit was made in this review. No reusable Nit remains to record. Return to merge for the command's full verification and landing gates.
