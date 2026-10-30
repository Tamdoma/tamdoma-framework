# Review B: overlay-contrast

Date: 2026-10-29
Phase: check.review, initial blind review
Base: `bacdbf1eb5f85955dfe70cc0c971b2fab101701a`
Reviewed head: `53f8f99a76470141be8ef7d7fb6c6b41634a3ba0`
Verdict: **ready**

## Findings

No Fixes or Nits. Reviewed the complete four-file diff against the brief, locked design, plan and implementation report. No code changes or commits made during review.

The collector records computed position and detects aria-hidden through the full ancestor walk. The resolver stops at an opaque backing before testing that layer's position, so opaque positioned boxes and opaque descendants still score. Transparent absolute, fixed and sticky boundaries become unresolved before an unrelated ancestor background can be used. Pseudo-background and opacity handling remain intact. Both new classifications remain findings and count in measured_elements. Route collection and report vocabulary are unchanged.

The changed subroutine documents both reasons, decorative review or recorded pixel measurements, and the prohibition on treating unresolved as a measured pass. Its existing pixel-evidence and solid-backing remedies apply to overlays. Read the reference index, linked skills AREA, owning subroutine and test-verify delegation. No AREA file changed. The declared-surfaces report consumer remains compatible: its source and recorded component-library output have no positioned text or aria-hidden text affected by this change. The recorded aria-hidden span contains no text.

## Verification

- E1: Read back the planned red self-test log, `implementation/check-overlay-selftest-red-1793270283897-1468337.log`. The real Chromium collector reports transparent absolute/fixed/sticky header text as fail at ratio 1.09 on the pre-implementation code. The overlay, aria-hidden and finding-count cases fail while existing cases pass. Read back `implementation/check-overlay-violation-demo-1793270360038-1492048.log`: placing the position decision before the opaque-layer break makes the opaque-backing and exit cases fail.
- E2: Read back `implementation/check-overlay-selftest-1793270650352-1698774.log`, the planned `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test` run on `08121b6272712df6a37dcaeb7bc87ed56224ed5e`. All named cases pass, including both viewports, opaque pass/fail controls, aria-hidden, 18 measured elements and 10 findings. This is after the last change to the script and fixture. Subsequent commits change only documentation or commit metadata. No planned test, helper or runner was skipped, filtered or disabled.
- E3: Criterion 1's zero exit is covered by the existing unresolved-only real-pipeline case together with the new overlay state assertions. Traced the shared report verdict and return path: only a fail finding produces exit 1. The overlay fixture intentionally retains a genuine opaque-background failure, whose exit 1 is separately asserted. This is the plan's D6 proof mapping, not a command correction.
- E4: Read back `implementation/check-doc-criterion-1793270654388-1700093.log` and inspected the committed documentation. The reported grep run exits 0. Human review confirms the decorative-or-pixel-evidence outcome and never-pass rule, beyond merely matching strings.
- E5: Read back the configured cheap verification log, `implementation/check-cheap-1793270686968-1708070.log`. Reported receipt: `verify cheap: 0 implementation/check-cheap-1793270686968-1708070.log`. The verified `c50737b4f3d55a5899d43797df9c3e07af5d437e` and reviewed HEAD have identical tree `c2a83868ccd9f613ce8a97dac2d1a06a3aae6cfe`. No missing evidence or specific concern requires repeating this green suite. No known-red disposition or proof-command correction applies.

Review inspection receipts, read back with `akrogon log`:

```text
check review-b-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/implementation/check-review-b-inspect-1793270756314-1859589.log
check review-b-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/implementation/check-review-b-contracts-1793270786125-1891753.log
```

The ad-hoc `review-b-consumers` inspection exits 1 solely because its final `rg --files -g AGENTS.md` finds no nested AGENTS.md. Its preceding consumer search and identical-tree comparison complete successfully. This is a file-discovery no-match, not a failed check or test.

## Test-Change trailers

Inspected `src/test-files.ts` in the installed akrogon repository and the trailers in `bacdbf1eb5f85955dfe70cc0c971b2fab101701a..HEAD`. All existing assertions remain unchanged. The fixture paths match the test-path rule. The script additionally carries frozen-test citations because it contains the self-test.

| ID | Commit | Trailer | Judgment |
|---|---|---|---|
| T1 | `088f034a17` | `Test-Change: .claude/skills/test-verify/scripts/measure-text-contrast.ts pins collector/overlay-* cases for out-of-flow overlay and aria-hidden unresolved results` | Adds criterion 1/2 tests. Supported by the brief and recorded red-first output. |
| T2 | `088f034a17` | `Test-Change: .claude/skills/test-verify/scripts/fixtures/text-contrast/overlay/dist/index.html adds the overlay fixture page` | New browser input directly represents the requested positioned-header and decorative-text cases. |
| T3 | `088f034a17` | `Test-Change: .claude/skills/test-verify/scripts/fixtures/text-contrast/overlay/dist/.build-origin.json adds the fixture build origin` | Required build-origin input for the new fixture's existing CLI boundary. |
| T4 | `53f8f99a76` | `Test-Change: .claude/skills/test-verify/scripts/measure-text-contrast.ts implementation commit 08121b6272 changed collector and resolver in the self-test-bearing script; the committed overlay test cases were untouched` | Accurate. Diff confirms product-only changes in the cited commit and no test expectation correction. |

Checked the plan's cited trailer-history lesson against the live parsed trailers. They are single-line final-block entries, and the final commit has an identical tree to the verified head. No reusable Nit remains to record.

## Disposition

Request merge with verdict ready. No operator actions, missing environment values, live grants, external mutations or cleanup obligations apply to this review.

## Merge attempt 2026-10-29

Attempt: `42d4c4df-017c-4f35-8cf8-318b9563a34d`. The command applied the rebase onto `0d3236aebd5dafbff4207fab69ed8dc8fc863b91`, producing tested top `bca9c15234a921a2ed4312742878b24657202582`. Worktree clean. Independently computed range-diff from the reviewed base/head to the handed-off base/top: all four commits are equivalent, with no conflict resolutions or added changes.

Rebase inspection receipt, read back with `akrogon log`:

```text
check merge-b-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/implementation/check-merge-b-inspect-1793271565890-2386826.log
```

The automatic land verification run `1d6e622e-c460-443a-8a72-79b10986b532` exits 1 on this top. Invocation: `akrogon verify --attempt 42d4c4df-017c-4f35-8cf8-318b9563a34d`; configured command exactly `bun run framework:verify`. Read its kept log with `akrogon log`: `implementation/check-verify-1793271530042-2180840.log`.

Failing unit: `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` (`test:variant-parity`, called by `framework:verify:rest-c`). Output:

```text
[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
```

The real named fixture ran to completion. Its self-test rejects additional failure names through `report.failures.every(...)`. The parity runner, fixture, package scripts and their dependencies are untouched by the leaf diff, and the parity runner does not call the changed contrast script. The remote-image failure text elsewhere in the log belongs to its deliberate proxy-control negative case, whose enclosing command completes successfully. No cause in the overlay-contrast diff was found. Started the skill-required unchanged-head verification retry, run `181947a6-2afa-4f88-9aa2-657492ab5965`, before considering a repair or phase move.

The unchanged-head retry completes red on the same configured `bun run framework:verify` command:

```text
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/implementation/check-verify-1793271874091-2400216.log
```

Read back that log. Variant parity now passes, including `fail-fallback-never-runs`, import safety and CLI failure visibility, so its initial failure is inconsistent. A different unit fails: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` (`test:remote-image`). Its deliberate proxy-control rejection succeeds, then the ordinary build reports `[FAIL] no network attempts during build: GET /; GET /` and exits 1. The remote-image runner, fixture and kit are untouched by the leaf diff. No causal path from the contrast change was found.

Started `akrogon verify --attempt 42d4c4df-017c-4f35-8cf8-318b9563a34d --known-red`, run `27b6e550-3707-462f-ace7-14c0bb04f424`, on the unchanged head for the required base comparison. No repair, expectation change, fetch or rebase performed by B.

### Base comparison and handoff

The known-red comparison exits 1. It compares completed red head run `181947a6-2afa-4f88-9aa2-657492ab5965` against base SHA `0d3236aebd5dafbff4207fab69ed8dc8fc863b91`, reusing completed green base run `210b8c9e-fbfd-4beb-bcc6-68291f679eef` for the identical configured command `bun run framework:verify`:

```text
verify verify: reused 210b8c9e-fbfd-4beb-bcc6-68291f679eef /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/root-route-spelling/implementation/check-verify-1793271244278-1979888.log
verify merge 0d3236aebd5dafbff4207fab69ed8dc8fc863b91: green
verify known-red bca9c15234a921a2ed4312742878b24657202582: fail
```

Read the base log using `akrogon log` and checked runner completeness: the remote-image normal proof reports no network attempts and all assertions passed, its proxy-control negative case completes as expected, and the full suite completes. Variant parity also passes its fallback fixture on the base. The latest head's remote-image failure therefore does not have matching failing base evidence. No known-red allowance or lifecycle intake filing is justified. The two head runs show inconsistent failures in separate unchanged units, but the configured command never completed green on this top.

Merge remains blocked by verification, not by a demonstrated overlay product defect. Hand to A through check.fix under the merge skill's red ending. Narrow reproducing command for the current red is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`, retaining the same cwd and arguments as the package script. The earlier intermittent parity failure has narrow command `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. Both commands, rejected head/base and failing output are recorded above for A's reproduction and repair evidence. No code changes, commits or push occurred in this pass.

## Re-check 2026-10-29 after check.fix

Verdict: **ready**. No new Fixes or Nits.

Reviewed base: `0d3236aebd5dafbff4207fab69ed8dc8fc863b91`.
Prior rejected top and current reviewed head: `bca9c15234a921a2ed4312742878b24657202582`.

A made no commits or code changes. The repair diff from the top recorded at merge is empty and the worktree is clean. Independently recomputed `git range-diff bacdbf1eb5f85955dfe70cc0c971b2fab101701a..53f8f99a76470141be8ef7d7fb6c6b41634a3ba0 0d3236aebd5dafbff4207fab69ed8dc8fc863b91..bca9c15234a921a2ed4312742878b24657202582`: all four branch commits remain equivalent. Main's intervening commits are outside repair scope. No documented behavior changed in check.fix. The initial product review still stands.

Read A's report and the new kept logs through `akrogon log`:

- E6: `check-remote-image-combined-1793272077662-2830452.log`, reported exit 0 on the unchanged head. It runs the exact narrow command `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The proxy-control negative proves attempted fetching is rejected, and the ordinary build then passes the no-network-attempt assertion and all remaining assertions. Its intentional CONNECT rejection is expected output, not a failing outer command. This clears the remote-image failure as inconsistent against the earlier completed red log `check-verify-1793271874091-2400216.log`.
- E7: `check-variant-parity-repro-1793272060318-2743301.log`, reported exit 0 on the same head for `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. The fallback fixture passes with exactly its expected fallback failure, native scroll reveal passes, and the import-safety and CLI-error-output checks pass. This confirms the earlier parity red in `check-verify-1793271530042-2180840.log` is inconsistent.
- E8: `verify cheap: 0 implementation/check-cheap-1793272101487-2839061.log` from A's `akrogon verify`. The log identifies base `0d3236aebd5dafbff4207fab69ed8dc8fc863b91` and head `bca9c15234a921a2ed4312742878b24657202582`, and shows the required cheap suite completing. No code, helper, fixture or test changed after these runs.

The report carries the rejected head/base, reproduction command and arguments, failing output, and unchanged-head green reruns. Its first check.fix bullet associates the GET failure with the initial log imprecisely: the actual initial log is parity-red and the retry log is remote-image-red, as distinguished above and in the prior merge entry. Both actual failures and their exact successful narrow reruns are available, so this does not leave a material evidence gap. No product repair or proof-command correction occurred, so no new fail-before/pass-after test is required. These narrow reruns clear the named inconsistent units for review. The next merge attempt still requires its own green merge receipt.

Test-Change audit over `0d3236aebd5dafbff4207fab69ed8dc8fc863b91..HEAD`: T1, T2 and T3 from the initial table are now on equivalent rebased commit `fc02463e7540e4d34278ddebad16fff0a0e53bcf`; T4 is on `bca9c15234a921a2ed4312742878b24657202582`. Trailer texts and their source judgments are unchanged. There are no added repair trailers, changed expectations, disabled tests or changed runner commands. No AREA file changed and no reusable Nit remains.

Inspection receipts, read back with `akrogon log`:

```text
check recheck-b-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/implementation/check-recheck-b-scope-1793272139193-2876103.log
check recheck-b-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/implementation/check-recheck-b-contract-1793272153706-2885518.log
```

Request merge with verdict ready. No outstanding findings or operator actions.
