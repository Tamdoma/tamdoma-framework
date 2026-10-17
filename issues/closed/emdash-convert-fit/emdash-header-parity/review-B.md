# Review B: emdash-header-parity

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.

Base: `1f2201deabfb746929853efb5d92e1fd97a48330`.
Reviewed head: `d18d3df7976150962277e68e81f8ec5404733730`.

Read brief, design, plan, implementation report, check-issue/ponytail, reference index and skills area. Debate is off, so positions/rebuttal B do not exist. Initial review was blind. No code changes or commits made.

## Fixes

### F1: The planned route-fidelity run is red after retry

Source: the plan's criterion-8 command `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`, using the real fixture conversion and gate CLI. At `route-fidelity.test.ts:267-269`, the control invokes run-gates without a dist root and expects `CONSENT_MISSING_CONFIG`. The actual result is `DIST_ROOT_MISSING`, so the test stops before its remaining assertions.

Consequence today: this planned proof does not pass. The report instead cites a filtered doc-only run and calls the repeated failure a base defect. The review retry rule explicitly prohibits that disposition. Reconcile the control with the current real CLI contract while preserving the regression it guards, rerun the full planned file, and correct the report. Any existing expectation correction belongs to A under check.repair's exception.

Evidence read with `akrogon log`:

- `check route-fidelity-full: 1 implementation/check-route-fidelity-full-1792138809012-2595097.log` — 2 pass, 1 fail at line 269.
- `check rf-head-retry: 1 implementation/check-rf-head-retry-1792138961838-2608136.log` — same failure, but filtered to the failing test rather than repeating the full command. B therefore also runs the exact full-file retry, recorded below.

### F2: Added tests mechanically judge documentation prose

Source: the new criterion-8 tests in `baseline.test.ts:90,92,97-98` and `route-fidelity.test.ts:189` run regular expressions against explanatory Markdown. They require words such as `worker`, `security headers` and `noindex` on particular lines or within an arbitrary 800-character window. These are prose assertions, not executable commands, numbers or fixed references.

Consequence today: acceptance is delegated to wording/layout checks instead of a thinking review. The assertions do not establish ownership semantics either: a statement denying worker ownership still matches the worker/security-headers expression. This violates the user's Function over form rule and check-issue's explicit rejection of prose/output-wording tests. Remove the prose assertions and record the human criterion-8 review. Literal `canonical-host.json` and `worker.canonical_host` references can remain under the fixed-reference exception. No product behavior change is needed.

Evidence: changed test diff in `check review-b-inputs: 0 implementation/check-review-b-inputs-1792139143641-2627649.log`. The added doc-only tests currently pass (`check u4-docs: 0 implementation/check-u4-docs-1792138598710-2585238.log`), which does not resolve the rule violation.

## Product and documentation review

The shared merge preserves the prior static renderer's baseline order, case-insensitive baseline replacement, sorted additions and static-only reserved-key refusal. write-profile writes the merged map and deploy-config canonical host. The Worker applies the map outside the exact `/_emdash` namespace, then CSP, then preview noindex. Redirects and 410s pass through that wrapper. Middleware caching logic stays intact. Kit and fixture worker/middleware copies compare byte-equal.

Read the changed convert route, kit README and quickref. They describe wrapper ownership and the host file. convert.md names `worker.canonical_host` as its source. Criterion 8's prose is correct on human review. The middleware comment's existing admin-CSP rationale remains in tension with the compiled CSP applied there, but the design explicitly preserves that behavior and records the limitation. No additional finding. No AREA.md changes or deleted index pointers appear in this diff. No lesson removals.

The receipt directly assigns `written_paths: computeWrittenPaths(projectPath)` in export.ts, so adding the host path to that function reaches the receipt. No live grants or external mutations apply.

## Verification evidence

Existing evidence was read back with `akrogon log`. Reused runs remain current: no later commit changes their tests/helpers or exercised product files. The final write-profile run follows the shared-library and generator changes. No planned runner configuration or test disabling changed in the diff.

- Criteria 1–4,6: `check u3-worker: 0 implementation/check-u3-worker-1792138586345-2584263.log` — 7 pass. Canonical page/301/410/404, both preview hosts, override replacement, admin preservation, CSP ordering and unrelated headers. Pure no-analytics map generation is covered separately by write-profile's happy path, as planned.
- Criterion 5: `check u3-cache: 0 implementation/check-u3-cache-1792138594469-2584851.log` — 3 pass using real middleware/cache, combined with wrapper pass-through proof above.
- Criteria 1,3,7: `check final-write-profile: 0 implementation/check-final-write-profile-1792138740474-2592041.log` — 15 pass, including baseline map, host materialization/inventory and missing-host refusal.
- Static compatibility: `check u1-csp-compiler: 0 implementation/check-u1-csp-compiler-1792138578494-2583836.log` — 26 pass including baseline, overrides and reserved-header refusal.
- Required checks: implementation's `akrogon verify` passed on the reviewed head, `verify cheap: 0 implementation/check-cheap-1792139064944-2617920.log`. This does not replace the red planned proof in F1.
- Red-first proof: `check worker-response: 1 implementation/check-worker-response-1792138034695-2548758.log` shows missing baseline/noindex on the pre-implementation code. Kept behavior deliberate breaks: `check break-passthrough: 1 implementation/check-break-passthrough-1792138143943-2555140.log` and `check break-media: 1 implementation/check-break-media-1792138156069-2555758.log`, followed by the green runs above.
- Review scope: `check review-b-diff: 0 implementation/check-review-b-diff-1792139138260-2627230.log` records base diff and commit trailers. `check review-b-final-scope: 0 implementation/check-review-b-final-scope-1792139177578-2629451.log` confirms clean code worktree and kit/fixture equality.

No Nits or operator actions.

## Exact-command retry

After the configured locked install (`check review-b-setup: 0 implementation/check-review-b-setup-1792139185340-2629858.log`), B repeated `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` without filtering. Result: `check review-b-route-fidelity-retry: 1 implementation/check-review-b-route-fidelity-retry-1792139234798-2629921.log`, read back with `akrogon log`. Again 2 pass / 1 fail at line 269, expected `CONSENT_MISSING_CONFIG`, received `DIST_ROOT_MISSING`. F1 blocks under the repeated-red rule. No additional retry or full verify is warranted on unchanged code.

## Test-Change trailers

Path rule read from `/home/ivan/Work/infra/akrogon/src/test-files.ts`: all changed files under a `test` segment match, including site copies and JSON fixtures. The trailers below cover every changed old matched file. Their stated sources are accepted: the Q1 baseline-plus-overrides binding authorizes changed map expectations, D7 authorizes fixture synchronization/410 coverage, and other test changes add cases without weakening existing expectations. New host fixture needs no existing-expectation source. Added prose tests have the separate F2 defect.

```text
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts synced to the kit file the leaf ships (plan D7)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/middleware.ts synced to the kit file the leaf ships (plan D7)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts added canonical/noindex/_emdash/passthrough/reserved-ordering cases; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts added media-cache plus no-merge case; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts added kit header-ownership doc assertions; no existing expectation changed
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/worker-redirects.json added the /gone 410 rule per design D7 so the worker test covers a 410 at the real boundary
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/security-headers.json changed to the merged-map shape per the Q1 binding "baseline plus analytics overrides"
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/canonical-host.json added the canonical host fixture per design D2
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts changed the {} assertion to the merged baseline map and the passthrough case to merged expectations per the Q1 binding; added canonical-host and INVALID_CONFIG cases
Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts added convert.md header-ownership assertions; no existing expectation changed
```

## 2026-10-16 check.repair B

Read both initial reviews and reread the skill, ponytail, brief, design, plan and implementation report. A has no Fixes. B's F1 and F2 both require correction of existing test expectations, which check.repair explicitly assigns to A. No product repair, operator action or missing proof machinery is involved. No code edits or commits made.

Head remains `d18d3df7976150962277e68e81f8ec5404733730`; worktree is clean. `check repair-b-scope: 0 implementation/check-repair-b-scope-1792139332108-2640079.log`, read back with `akrogon log`, confirms both affected assertions remain unchanged. Existing proof and repeated-red evidence above remain current. No reruns or verify performed because B made no repair and this handoff does not enter merge.

### Handed to A

- F1 — Test-expectation correction exception: reconcile route-fidelity's bare run-gates control with the actual CLI contract while preserving its regression coverage, run the full planned `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` command, and correct the report's base-defect/green-proof claims.
- F2 — Test-expectation correction exception: remove the new prose/layout assertions in baseline.test.ts and route-fidelity.test.ts, retain any useful fixed-reference checks, and record human criterion-8 review. Run the affected planned proofs after the changes. This changes proof assertions, not the locked requirement that docs explain ownership and the canonical-host source.

Requested next phase: `check.fix` for A. No B-owned Fix remains.

## 2026-10-16 check.review B after check.fix

Verdict: **ready**. Both F1 and F2 resolved. No new Fixes, Nits or operator actions. No code changes or commits made by B.

Prior reviewed base: `1f2201deabfb746929853efb5d92e1fd97a48330`.
Prior reviewed head: `d18d3df7976150962277e68e81f8ec5404733730`.
Handed-off base: `1f2201deabfb746929853efb5d92e1fd97a48330`.
Reviewed repaired head: `cc9c024af319bc8f67a1726bc363fec61c7ea963`.

Reread the skill/references, brief, design, plan with implementation notes, report and prior B review. Report records a fetch/rebase no-op. B independently ran `git range-diff 1f2201deabfb746929853efb5d92e1fd97a48330..d18d3df7976150962277e68e81f8ec5404733730 1f2201deabfb746929853efb5d92e1fd97a48330..cc9c024af319bc8f67a1726bc363fec61c7ea963`. All five original commits are unchanged; only `af1b3e857` and `cc9c024af` were added. Reviewed that repair diff only. Evidence: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792139850436-2714964.log`, read back with `akrogon log`. Worktree clean.

### Findings resolved

- F1: `af1b3e857` supplies the real published `built_root` to the consent control and the script-execution probe. The control still asserts `CONSENT_MISSING_CONFIG`, and the positive probe still requires actual script execution and rejects noop output. The source is convert.md step 5's existing requirement to read `.build-published.json` and pass its exact root, together with the recorded CLI `DIST_ROOT_MISSING` failure. Regression coverage is preserved. The report's repair section explicitly retracts its earlier base-defect claim.
- F2: `cc9c024af` removes all identified prose/layout regexes. The remaining assertions name literal file/config references. Human review of convert.md, kit README and quickref confirms wrapper ownership and the canonical-host source. No documented product behavior changed in the repair.

### Current verification

Read the following kept logs through `akrogon log`:

- `check fix-f1-full: 0 implementation/check-fix-f1-full-1792139732801-2691836.log`: full planned `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`, 3 pass / 0 fail / 37 assertions. The output includes the final renamed fixed-reference doc case, confirming it ran with F2's final contents as well as F1's repaired control and script-execution arguments. This replaces the earlier red result.
- `check fix-f2-baseline: 0 implementation/check-fix-f2-baseline-1792139480143-2677620.log`: all 8 cases pass, including the final combined README/quickref fixed-reference case. Current test contents match this proof.
- `check fix-head-docs: 0 implementation/check-fix-head-docs-1792139775793-2704297.log`: final-head convert fixed-reference test passes. Its filter matches only the convert case, so this run is supplementary and is not substituted for the two full-file runs above.
- `verify cheap: 0 implementation/check-cheap-1792139808377-2704815.log`: required `akrogon verify` passed on `cc9c024af` after both repair commits.

Criteria 1–7 and static-header evidence above remain applicable because their product code, tests, fixtures and helpers did not change in the repair. No planned tests are skipped or disabled. No further runs are needed on unchanged code. This was not a red-merge repair, so rejected-merge rerun evidence is inapplicable.

### Repair Test-Change trailers

All changed old paths match the previously read test-file rule. Sources and reasons are accepted: F1 cites the observed CLI-contract mismatch and retains its original expected consent failure, while F2 cites the explicit review rule requiring removal of prose assertions. The trailers' “no existing expectation changed” describes preserving pre-leaf expectations; the actual F2 removals are disclosed and authorized by F2.

```text
Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts corrected the F5 consent control to the real run-gates contract (review B F1): bare --project halts DIST_ROOT_MISSING before consent, so the control passes the built dist root and keeps asserting CONSENT_MISSING_CONFIG; the scriptExec gate gets the same --dist-root
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts removed prose/layout regexes from the added doc assertions, keeping the canonical-host.json fixed-reference check (review B F2); no existing expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts removed the worker/security-headers prose regex from the added doc test, keeping canonical-host.json and worker.canonical_host (review B F2); no existing expectation changed
```

Requested next phase: `merge`.

## 2026-10-16 merge B: attempt b48529a4-d9d7-4ef6-86fd-98b82a20f433

Applied memberless top: `6d527a2dc29be04a888613d5787c38427ebf2b2b`, base `1f2201deabfb746929853efb5d92e1fd97a48330`. Worktree clean and unchanged. Reread the skill, leaf artifacts, completion owner's ISSUE.md and all four leaf briefs. No fetch, rebase, code edits or commits by B during this attempt.

`akrogon verify --attempt b48529a4-d9d7-4ef6-86fd-98b82a20f433` finished green on that exact head in the fresh verification checkout. `verify verify: 0 implementation/check-verify-1792141120450-3047764.log`, read with `akrogon log`; full framework:verify finishes rest-b in 233.38 seconds. No advisory commands configured. The prior merge defect and missing rerun evidence remain resolved.

`akrogon phase emdash-header-parity merged --slot B --check --attempt b48529a4-d9d7-4ef6-86fd-98b82a20f433` returned `ok`, accepting the green receipt, tested head and Test-Change trailers. Completion-owner briefs are gathered. Proceeding to the command-owned fast-forward push and leaf completion.

## 2026-10-16 merge B: attempt dcbf3377-068b-4322-9b2e-9630091408cc

Memberless applied top: `cc9c024af319bc8f67a1726bc363fec61c7ea963`. Built on/rebase target: `1f2201deabfb746929853efb5d92e1fd97a48330`. No fetch or rebase by B. Reviewed the leaf artifacts and completion owner's ISSUE.md plus all four leaf briefs. No live product mutation or grant applies.

First `akrogon verify --attempt dcbf3377-068b-4322-9b2e-9630091408cc` was red: `verify verify: 1 implementation/check-verify-1792139993714-2724500.log`, read through `akrogon log`. Exact configured failing command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing unit: `.claude/hooks/tests/csp-spine.test.ts`, stage 6, `a redirect response carries Content-Security-Policy equal to the policy header`. Output: `Cannot find module './emdash/security-headers.json'` from the scratch `src/worker.ts`; hooks:selftest reports 3732 pass / 1 fail. Cause is in this leaf: its Worker adds security-headers.json and canonical-host.json imports, while this older scratch fixture copies neither. No unchanged-head retry applies.

Mechanical fixture-schema repair allowed on this memberless top: commit `32d7750ac` copies those two existing EmDash-site JSON fixtures into the stage-6 scratch site. No test assertion or expected value changed. Test-Change trailer cites the new Worker JSON contract from this brief. Evidence: `check merge-b-fixture-repair: 0 implementation/check-merge-b-fixture-repair-1792140038004-2772517.log` (diff check and commit). The full attempt verify is rerunning on the repaired head.

### Second red and handoff

Second `akrogon verify --attempt dcbf3377-068b-4322-9b2e-9630091408cc` is red on `32d7750aca748cf4c443d40fe590d06f40b93640`, built on the same `1f2201deabfb746929853efb5d92e1fd97a48330`. Same configured command and same stage-6 test unit as above. Evidence: `verify verify: 1 implementation/check-verify-1792140103013-2772700.log`, read through `akrogon log`. hooks:selftest again reports 3732 pass / 1 fail.

B's repair used the wrong source root. In csp-spine.test.ts, `ROOT` is already `.claude`, as the existing definition/comment explicitly states. The new path adds another `.claude` segment, producing `ENOENT` when copying `<verification-worktree>/.claude/.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/security-headers.json` into the scratch `src/emdash/security-headers.json`. This is B's repair error, not an inconsistent check.

Handed to A: correct the fixture source path to resolve under `ROOT/skills/dev-build-astro/test/emdash-kit/site/src/emdash` and preserve all existing assertions. Reproduce with `bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'a redirect response carries Content-Security-Policy equal to the policy header'` on the rejected head, record its red/green results, and rerun the exact recorded merge command under check.fix's red-merge rules. The full rejected-run base/head and logs are recorded above for the required repair evidence.

No push or merged-check attempted. Per merge-issue's second-red-on-the-same-unit rule, B ends this attempt with `check.fix`; no further merge repair or retry is made.

## 2026-10-16 check.review B after merge-red repair

Verdict: **fix**, for missing required rerun evidence only (F3). The fixture-path defect is repaired. F1 and F2 remain resolved. No new product defect, Nit or operator action found. No code edits or commits by B.

Rejected/prior head: `32d7750aca748cf4c443d40fe590d06f40b93640`.
Reviewed repaired head: `6d527a2dc29be04a888613d5787c38427ebf2b2b`.
Rejected and current base: `1f2201deabfb746929853efb5d92e1fd97a48330`.

Reread skill/references, brief, design, plan, report and prior review/merge handoff. B independently computed range-diff from that base over the rejected and repaired heads. Only `6d527a2dc` is added; existing commits are unchanged. The repair removes the duplicated `.claude/` prefix from the fixture source path, keeping every assertion and expected value intact. Worktree clean. `check recheck-b-merge-repair: 0 implementation/check-recheck-b-merge-repair-1792140357801-2846641.log`, read with `akrogon log`, records the diff, range-diff and trailer. No documented behavior changed.

Targeted reproduction evidence read with `akrogon log`:

- `check fix-merge-red: 1 implementation/check-fix-merge-red-1792140271890-2833658.log`: `bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'a redirect response carries Content-Security-Policy equal to the policy header'` reproduces ENOENT on the rejected head.
- `check fix-merge-green: 0 implementation/check-fix-merge-green-1792140285480-2834221.log`: same command passes on the repair, 1 pass / 6 assertions.

Accepted repair trailer:

```text
Test-Change: .claude/hooks/tests/csp-spine.test.ts stage-6 scratch fixture source path now resolves under ROOT (.claude); prior repair doubled the .claude segment and failed ENOENT (merge B handoff); no existing assertion or expected value changed
```

### F3: The failed merge command has no green rerun

Source: the actual rejected merge run recorded above invokes `bun run framework:verify` through the configured `merge_checks.verify` command. check-issue explicitly requires the red-merge check.fix report to carry the recorded command, reproducing command red on the rejected head, both runs' base/head and the green rerun result.

The report records an attempt-scoped verify refusal (`No merge leaf for attempt`) and then labels plain `akrogon verify` equivalent. Under the current config, plain verify in check.fix runs only `checks.cheap` (`framework:verify:cheap`). It does not execute `merge_checks.verify` (`framework:verify`), which is the command that failed. The targeted green test proves the path repair, but neither it nor the cheap run establishes the required full-command result. This is a material verification gap, not a new code defect.

Repair needed: A runs the exact configured command already recorded in the merge section, directly, without the expired attempt-scoped wrapper:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Then correct implementation/report.md's equivalence claim and record the result, full command, rejected base/head and rerun base/head. check.fix A is explicitly authorized to rerun the failed merge command. B does not run merge_checks during review. No further product change is requested.

Requested next phase: `check.repair`; F3 requires A's red-merge rerun and evidence correction.

## 2026-10-16 check.repair B: F3 handoff

Reread skill/references, brief, design, plan, implementation report and latest B re-check. F3 is the sole current Fix. Head is unchanged at `6d527a2dc29be04a888613d5787c38427ebf2b2b`, with a clean worktree (`check repair-b-f3-scope: 0 implementation/check-repair-b-f3-scope-1792140408031-2853366.log`, read with `akrogon log`). No code changes, commits or check reruns by B. No operator action or missing machinery.

### Handed to A

- F3 — Missing recording using existing tooling, plus the explicit runner restriction: B runs no merge_checks, while A's check.fix after a red merge may rerun the rejected command. Run the exact `akrogon run-check --name 'verify' -- sh -c ...` command printed in F3, which executes `bun run framework:verify`, and record its result with the rejected and rerun base/head in implementation/report.md. Correct the claim that cheap-only `akrogon verify` is equivalent. No product or test change is needed unless that run exposes a defect.

All B-owned work is complete. Requested next phase: `check.fix` for A.

## 2026-10-16 check.review B: F3 evidence re-check

Verdict: **ready**. F3 resolved. F1/F2 and the fixture-path repair remain resolved. No open Fixes, Nits or operator actions.

Base remains `1f2201deabfb746929853efb5d92e1fd97a48330`; prior and current reviewed head both equal `6d527a2dc29be04a888613d5787c38427ebf2b2b`. No new code diff, commits or Test-Change trailers in this pass. No refresh or rebase reported. `check recheck-b-f3-scope: 0 implementation/check-recheck-b-f3-scope-1792140777841-3041515.log`, read back with `akrogon log`, confirms the unchanged head and clean worktree.

Reread the skill/references, brief, design, plan, implementation report and latest B handoff. The report now corrects the cheap/full equivalence claim and records the exact failed merge command rerun directly, rejected base/head, rerun base/head and green result. The existing targeted red/green reproduction and arguments are retained. This supplies every required red-merge evidence item.

Full rerun evidence: `check verify: 0 implementation/check-verify-1792140736213-2857622.log`, read through `akrogon log`. It executes `framework:verify`, including the previously failing stage-6 case and the remaining verification stages, finishing rest-b in 234.52 seconds. This is the full configured command requested in F3, not a filtered test or cheap-only substitute. No code or proof input changed after that run. All earlier accepted criteria and trailer judgments stand. No documented behavior changed, and no further rerun is warranted on this unchanged head.

Requested next phase: `merge`.
