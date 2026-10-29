# Review B: site-design-suite

Date: 2026-10-28. Phase: check.review. Verdict: **ready**.

Base: `867f672f99e92e22e2489c2060563b73a6aecaf0`.
Reviewed head: `b4b52bc509f585477a8c3817b1915468e09448c3`.

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed the whole three-file diff against the brief, design, plan and implementation report. No code changes or commits made during review. No reusable Nit remains to record.

## Criteria and verification

- C1: `test:homepage-design` keeps `--isolate` and explicitly reaches both site-design files. Its existing route is `framework:verify` → core → rest-c → `test:homepage-design`. The planned command `bun run test:homepage-design` passed 85 tests across 11 files, including both suites. The planned full verify-aliases file passed 29 tests, including the closure and duplicate-file checks. Evidence read back with `akrogon log`:
  - `check c1-homepage-design: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-c1-homepage-design-1793222075770-1995242.log`
  - `check c4-verify-aliases: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-c4-verify-aliases-1793222060553-1994322.log`
- C2: the contact assertion requires `SITE_PACKAGE_CONTACT_FORM` with the `action` detail. The unchanged validator and published site-design instructions require no action attribute. Removing that rejection produced the recorded assertion failure, and restoring it passed all 16 tests. Both logs were read:
  - `check c2-contact-action: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-c2-contact-action-1793221971609-1986859.log`
  - `check c2-contact-action: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-c2-contact-action-1793221978203-1987128.log`
- C3: the green C1 run contains both `the committed packages pass the save check silently` and `published generic, list and chrome bindings pass the real save check`. Their fixtures stage complete committed site inputs and invoke the actual save CLI. They cover the deleted synthetic success case as the design requires. Every other existing case remains.
- C4: traced candidates from `git ls-files`, the existing filename predicate, base-tree membership, verify coverage and the existing reasoned exemption set. The saved deliberate-break run returned no unwired names and failed the planted-file assertion. The planned full-file run above is current and green. Read-back evidence:
  - `check c4-unwired-guard: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-c4-unwired-guard-1793221963777-1985491.log`
  - B additionally ran the actual closure assertion in a detached scratch worktree at the reviewed head, with `.claude/review-unwired/probe.test.ts` tracked but unreached. It exited 1 naming that path, exited 0 with `AKROGON_BASE` removed, and exited 0 after adding the path with a reason to `allowedOrphans`. The worktree was removed and its absence checked in git's inventory. `akrogon log` confirmed: `check b-c4-live-guard: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-c4-live-guard-1793222271027-2201176.log`.

The report's planned full-file runs postdate the final test edits. The implementation commit changes only package.json. No planned test or runner configuration was removed, filtered out or disabled by the implementation. The C4 report's narrow filter differs from the plan's `unwired` filter, but the separately planned, unfiltered full-file run executes the case and proves the criterion. No proof substitution is needed.

The report records `akrogon verify` green on the reviewed committed head. Its configured cheap log was read back, including the same base/head and completed checks: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-cheap-1793222099663-1997620.log`. No configured checks were rerun without cause, and no merge checks were run.

B's first scratch probe mistakenly planted its file under hooks:selftest's already-covered directory, so refusal was the wrong expectation. That harness failure is retained as `check b-c4-live-closure: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-c4-live-closure-1793222228252-2174492.log`, not a product failure. Cleanup succeeded. A subsequent stdin-based invocation executed no Python and supplies no evidence (`check b-c4-live-unwired: 0 .../check-b-c4-live-unwired-1793222253414-2198101.log`). The final `b-c4-live-guard` command passed the script as an argument and supplies the complete proof above.

## Test-Change trailers

`867f672f99e92e22e2489c2060563b73a6aecaf0..HEAD` contains two trailers, both in `2d288cbf61477dd5927f764e6625f4b539be0da7`:

```text
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts brief criterion 2 and design Q1: the contact case now asserts SITE_PACKAGE_CONTACT_FORM on the action detail, and "check-site-design CLI > a valid site exits 0" is deleted — its synthetic package cannot pass the real render stage; cover is design-instructions.test.ts "published generic, list and chrome bindings pass the real save check"
Test-Change: .claude/hooks/tests/verify-aliases.test.ts brief criterion 4 and design Q1: the closure expectation gains the unwired key refusing tracked test files new since the base reached by no framework:verify step (allowedOrphans exempt, no base no-op); new scratch-repo case added, no other existing expectation changed
```

Both changed old test files match `src/test-files.ts` in the installed akrogon source. The first trailer cites the locked correction and named real-input cover, verified above. The second cites criterion 4 and adds the intended functional assertion without weakening existing expectations. No other changed path requires a trailer.

## Documentation and final state

Opened `docs/reference-index.md`, the hooks and skills area pages, the testing guide, and the current site-design unit/repair instructions. No documented behavior changed. No AREA.md or index file changed, and no lesson line was removed.

Diff, trailers and clean worktree were retained and read back:

- `check b-review-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-review-context-1793222143318-2091897.log`
- `check b-review-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-review-diff-1793222151932-2103867.log`
- `check b-review-docs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-review-docs-1793222151932-2103870.log`
- `check b-review-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-review-final-state-1793222281191-2205930.log`

The final state check confirms the reviewed head, a clean worktree and `git diff --check` passing.

## Merge attempt b512a23d-1bce-4f7d-adb9-90aca2c3e686

Rebase target: `1e5d7595748d2ea77722c131f74b62c9c6f0de8d`. Applied top and tested head: `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`. The worktree is clean. B did not fetch, rebase or change code. `git range-diff 867f672f99e92e22e2489c2060563b73a6aecaf0..b4b52bc509f585477a8c3817b1915468e09448c3 1e5d7595748d2ea77722c131f74b62c9c6f0de8d..565f50ed069dc24b75cdc428ad8551ffbc4b95ed` reports both commits equivalent. Evidence read back: `check b-merge-red-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-merge-red-inventory-1793222899269-2591120.log`.

The command's initial `akrogon verify --attempt b512a23d-1bce-4f7d-adb9-90aca2c3e686` run `2be623f4-a107-457e-8cc8-538ea85f65b0` was red. The kept log was read with `akrogon log`: `/home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-verify-1793222871775-2411290.log`. Its sole failing test was `capture waits for the current document load after a previous document loads during goto`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`. Expected response SHA-256 `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received `undefined`. `test:cf-workers-deploy` completed 574 pass / 1 fail and exited 1, making `framework:verify:core` and `framework:verify` exit 1.

The failing script is `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts`.

Cause judgment: the failure exercises an unchanged browser navigation/capture implementation and fixture. The leaf changes only coverage tests, site-design test corrections and the homepage-design script arguments. It changes neither that capture path nor its command or inputs. B therefore started the required one unchanged-head rerun, rather than changing an unrelated test. Source and runner trace read back: `check b-merge-red-cause: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-merge-red-cause-1793222913549-2592690.log`.

Rerun result: **inconsistent**, then green. The same `akrogon verify --attempt b512a23d-1bce-4f7d-adb9-90aca2c3e686` command on the unchanged `565f50ed069dc24b75cdc428ad8551ffbc4b95ed` finished with `verify merge 565f50ed069dc24b75cdc428ad8551ffbc4b95ed: green`, exit 0. Rerun ID `6cf42ac4-3f1d-4305-9040-144d9d271854`; kept result: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-verify-1793223165153-2593398.log`. Read-back confirms the previously failing capture test passed, all 575 cf-workers-deploy tests passed, and homepage-design passed 85 tests. No code repair, known-red run or base-red filing was needed.

Merge-cost review: the green run's slowest lanes were rest-d 229.85 s, rest-b 221.11 s, rest-a 217.72 s and rest-c 210.27 s. Its slowest individual scripts were satellite-network 186.14 s, emdash-kit 152.29 s, cf-workers-deploy 127.70 s, version-migration 116.87 s and motion-probe 109.16 s. Homepage-design, including the newly wired suites, took 10.63 s. These are observed run times, not an attributed regression. `akrogon flaky` gained one entry for the capture test at `2026-10-28T21:32:45.553Z`, matching this red/green pair. Evidence: `check b-merge-flaky-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/site-design-suite/implementation/check-b-merge-flaky-after-1793223180310-2814905.log`.

Completion context gathered: all three release-hygiene briefs (site-design-suite, receipt-pin-portable and release-strays) and the owner's ISSUE.md. No advisory failures.
