# Review B

Date: 2026-10-24. Phase: check.review. Verdict: fix.

Base: `448d255fe1a0069d19fccc562582b290376f595e`.
Reviewed head: `b7eea741d2e48aa49b1d35cc11d55c51193200dc`.

Initial blind review. Debate is off, so no positions-B.md or rebuttal-B.md exists. No peer review was read. Working tree was clean. No code changes or commits made.

## Fixes

### F1: Remove the new prose-keyword gate and correct C3's proof mapping

Location: `.claude/hooks/tests/verify-aliases.test.ts:433-439`, `testing.md assigns the merge owner a run-cost and flaky duty`.

This test gates merges on prose substrings (`merge owner`, `slowest`, `merge report`). These are not executable commands, numbers or fixed references. The check-issue rule explicitly says to “reject akrogon tests of prose/output wording except commands, numbers or fixed references that run literally as written.” The operator's Function over form instruction also assigns prose quality to a thinking agent.

Source and consequence: edits to the real testing guide flow through hooks:selftest in the required core merge check. Replacing `merge owner` with `person responsible for merging` preserves every duty in criterion 3 but fails the new assertion. The retained proof below applies that single replacement to the current guide in memory and demonstrates the failing predicate. This gate creates an immediate unsupported wording contract on the guide. This is a prohibited check, rather than a request for more wording coverage.

Correction: remove the prose-substring test. Keep the documented duty and record criterion 3's direct review evidence. Correct the plan's C3 proof mapping under the proof-command correction rule. This belongs with A because it changes the planned proof and an existing test expectation. The current paragraph satisfies criterion 3 by inspection.

Evidence: `check review-b-prose-coupling: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-review-b-prose-coupling-1792866022827-1872537.log`, read back through `akrogon log`. The command asserts that the semantically equivalent guide no longer matches `/merge owner/i`, without changing any file.

## Verification and criteria

- Diff and trailers: `check review-b-inspect: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-review-b-inspect-1792865975930-1857909.log`, read back through `akrogon log`.
- Current planned targeted command after configured locked setup: `check review-b-dedup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-review-b-dedup-1792866013329-1870794.log`, read back through `akrogon log`: 27 pass, 0 fail. No filtering or disabled planned cases.
- Required configured check: implementation's `akrogon verify` on the reviewed head passed, with `check-cheap-1792865915826-1834074.log` read back through `akrogon log`. No code change or specific concern requires repeating that full check set. Earlier cheap failure was the changed promotion-map lane expectation and was corrected before this green run.
- Red-first evidence: `implementation/check-dedup-tests-red-1792865530056-1145834.log`, read through `akrogon log`, records 23 pass and four failures. The live duplicate failures name `test:backlink-promotion-map` and `.claude/hooks/tests/backlink-audit-spine.test.ts`. Ignore-pattern exclusion and the then-absent guide duty also failed. New planted alias/file fixtures and ignore-pattern cases pass in the current targeted run.
- C1: package diff removes promotion-map only from rest-b, keeps both cheap aliases, and excludes the spine from hooks:selftest. Current alias/file union checks and expansion assertion pass.
- C2: current fixtures exercise alias duplication across cheap/core, file duplication across explicit and directory scripts, repeated ignore flags, equals/space forms and ignored explicit files. Traversal reads package.json and expansion reads the current tree. The new guard pins no lane count. Existing lane pins are intentionally deferred by design.
- C3: `.claude/guides/testing.md`, beside the Cheaper-proof rule, assigns the merge owner the completed run's slowest scripts and new akrogon flaky entries, with new costs/flips and logs recorded in the merge report. The text is correct. Its mechanical wording test is F1.

## Documentation and scope

Opened docs/reference-index.md, .claude/hooks/AREA.md, .claude/hooks/README.md and the changed testing guide. The guide's new duty matches the brief. hooks:selftest now intentionally omits the spine file while framework:verify retains its cheap invocation. No AREA.md is changed or deleted. No lesson line is changed. No operator action, environment requirement or live grant is involved.

## Test-Change trailers

Path classification checked against installed repository source `src/test-files.ts`. Both changed test files require trailers and have them:

- `a3aa50eb5d90ebfdf2404bfe8d8884cbe352a984`: `Test-Change: .claude/hooks/tests/verify-aliases.test.ts adds cheap+core once-ness checks for executable aliases and Bun test files, honours repeatable --path-ignore-patterns in expandScriptFiles (Bun.Glob on cwd-relative paths), drops the rest-b promotion-map membership pin superseded by the union property, and asserts testing.md's merge-owner duty elements`
  Judgment: alias/file additions and removal of the rest-b membership expectation are supported by criteria 1/2 and the design's explicit replacement. The doc-test addition is F1 despite its planned status.
- `b7eea741d2e48aa49b1d35cc11d55c51193200dc`: `Test-Change: .claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts re-pins the promotion-map lane assertion from framework:verify:rest-b to framework:verify:cheap — verify-dedup-guard criterion 1 keeps exactly one reach and it lives in cheap, so rest-b membership now contradicts the intended state; the unchecked-at-merge guard meaning is unchanged`
  Judgment: supported by criterion 1. Existing merge coverage is retained through cheap. Current cheap proof postdates this test change. The dedup targeted proof above also runs on the final reviewed head.

No additional Nits or operator actions.

## check.repair — 2026-10-24

Read both initial reviews, the current brief, design, plan and implementation report. A records no Fixes. B's F1 is the only Fix. The reviewed head is unchanged at `b7eea741d2e48aa49b1d35cc11d55c51193200dc`, with a clean worktree and no repair diff: `check repair-b-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-repair-b-state-1792866060863-1891648.log`, read back with `akrogon log`.

No B-owned repair, code change or commit was made. Earlier verification remains applicable because no proof inputs changed. No additional tests or full checks were rerun. No operator action or missing machinery blocks the handoff.

### Handed to A

- F1: remove the guide prose-keyword test and correct the planned C3 proof mapping. This meets check.repair's exceptions for correction of a test expectation and a needed proof-command correction. Preserve criterion 3's documented duty and record direct semantic review evidence, the superseded proof, correction reason and applicable equivalence evidence in the implementation report. The check-issue prohibition on prose-wording tests must be resolved explicitly rather than replaced with another keyword check.

Requested destination: `check.fix`, because the only Fix is handed to A.

## Re-check after check.fix — 2026-10-24

Verdict: ready. F1 is resolved. No open Fixes, Nits or operator actions.

Prior reviewed base: `448d255fe1a0069d19fccc562582b290376f595e`.
Prior reviewed head: `b7eea741d2e48aa49b1d35cc11d55c51193200dc`.
Current base: unchanged.
Reviewed repair head: `a694820334a51aec42d4eef70203b552cae8c840`.

Inspected only the repair diff. No branch refresh occurred during check.fix, so no range-diff is needed. The sole repair commit deletes the eight-line prose-keyword test. It changes no executable dedup logic, other tests, fixtures or runner configuration. Working tree is clean.

Evidence: `check recheck-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-recheck-b-diff-1792866166270-1985202.log`, read back with `akrogon log`.

Repair trailer:

`Test-Change: .claude/hooks/tests/verify-aliases.test.ts removes the merge-owner duty substring test — check-issue rejects gates on prose wording (a synonymous duty statement fails it while satisfying criterion 3); the criterion's proof moves to direct review, recorded in plan.md`

Accepted: the trailer cites F1's actual prohibited wording contract. All 26 remaining functional cases run unchanged. The plan now assigns C3 to direct review. The report records the old command, replacement observation, reason and equivalence rationale. This correction resolves the explicit prohibition rather than weakening a functional check. C3 asks for a documented duty, not a runtime invocation. I read the current guide: the duty remains beside the Cheaper-proof rule, names the merge owner, requires reading the completed run's slowest scripts and new akrogon flaky entries, and requires recording new costs/flips with logs in the merge report. Removing that duty would fail this review, while synonymous wording would not. No documented behavior changed in the repair.

Read back current repair evidence through `akrogon log`:

- `check checkfix-dedup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-checkfix-dedup-1792866090945-1926581.log`: 26 pass, 0 fail, including the live alias/file once-ness checks, negative fixtures and ignore-pattern cases. This run follows the latest test edit on the repaired head.
- `akrogon verify` on the repaired head is green per the implementation report; its kept `implementation/check-cheap-1792866144810-1929704.log` was read back. The receipt and fresh targeted run cover the current change. No new concern or intervening code change justifies another run.

Earlier C1/C2 findings remain satisfied. No additional blocking defect is introduced by the repair. No reusable Nit is held, so no lesson artifact is required. Requested destination: merge.

## Merge attempt — 2026-10-24

Attempt: `239b4312-f004-4e85-970d-ec0aacbc3f13`. Wake: red, run `968c42b5-5069-483e-a7c1-bcd7a02926cf`.
Rebase target and merge base: `448d255fe1a0069d19fccc562582b290376f595e`.
Tested top and unchanged worktree head: `a694820334a51aec42d4eef70203b552cae8c840`.

The command's land verify failed. Read its full kept log with `akrogon log`: `implementation/check-verify-1792869593981-726979.log`. Configured command, exactly:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing output includes:

```text
verify-stage framework:verify:cheap wall_time=33.4s exit_code=0
verify-stage framework:verify:core wall_time=775.9s exit_code=1
test:render-satellite | (fail) an ignored freeze output can be corrected and retried without a partial freeze [148892.31ms]
hooks:selftest | (fail) a failing second prepareRun still removes the first scratch root [144149.97ms]
test:remote-image | [FAIL] no network attempts during build: CONNECT cdn.shopify.com:443; GET /; GET /
```

Other failures are hook setup timeouts, effort export/live runner failures, failed-new-entries cleanup timeout, and two satellite-network-plan timeouts. The renderer failed while extracting its unchanged git archive fixture. Capture setup failed in unchanged `git status --porcelain --ignored` work. The leaf changes only the dedup tests, promotion-map lane expectation, guide and removal of two duplicate reaches. No touched failing implementation or plausible causal change was found. No mechanical repair made.

State and causal inspection: `check merge-b-state: 0 .../implementation/check-merge-b-state-1792869658232-2146347.log` and `check merge-cause-trace: 0 .../implementation/check-merge-cause-trace-1792869679943-2158066.log`, both read back through `akrogon log`. Working tree clean.

Merge-cost duty: read completed run's slowest scripts, kept in `check merge-initial-cost: 0 .../implementation/check-merge-initial-cost-1792869761518-2170173.log`, read back through `akrogon log`. Largest leaf scripts: meta-content-coverage 775.86s, cf-workers-deploy 556.49s, factory-update 486.97s, emdash E2E 300.96s, emdash unit 280.72s, lighthouse-floor 175.40s. These are observations of the red run, not before/after performance claims. `check merge-flaky: 0 .../implementation/check-merge-flaky-1792869732022-2164418.log`, read back through `akrogon log`, already lists prepareRun cleanup, phase-capture, unnamed hooks, effort export/live, renderer freeze and stale-axis flips. No new flip is claimed before the rerun result.

Started the required one rerun on the unchanged head: `akrogon verify --attempt 239b4312-f004-4e85-970d-ec0aacbc3f13`. Its verify command run ID is `af60f930-8cbd-4900-a6a2-c19b79984d49`. Result pending.

### Unchanged-head rerun

The rerun exited 1, `verify merge a694820334a51aec42d4eef70203b552cae8c840: red`. Its retained command log is `implementation/check-verify-1792871034142-2155456.log`. Read the log through `akrogon log` using the retained focused capture `check merge-rerun-failures: 0 .../implementation/check-merge-rerun-failures-1792871048397-3488182.log`, itself read back through `akrogon log`.

Same configured command and arguments as above. Cheap passed in 220.8s. Core failed with 26 hook failures, four upload/deploy timeouts, renderer browser/setup failures, satellite-network assembly timeout and emdash setup timeout. The remote-image script again reported `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`. Negative-fixture `[FAIL]` lines followed by expected-failure passes are not counted as failures.

No repair or head change was made. Started the required base comparison: `akrogon verify --attempt 239b4312-f004-4e85-970d-ec0aacbc3f13 --known-red`. Awaiting its head/base logs and result before judgment. This is not a passing or inconsistent check.

### Known-red result and merge ending

The comparison exited 1: `verify known-red a694820334a51aec42d4eef70203b552cae8c840: fail`. Its fresh base run is `c689e96e-e48f-4518-8240-c6d8f8988aac`, with configured verify command run `26cae885-23a2-4f15-9145-ca84e0115934`. Kept base log: `implementation/check-verify-1792871729468-3480830.log`. Its schema-version baseline explicitly identifies both head_ref and base_ref as `448d255fe1a0069d19fccc562582b290376f595e`.

Read head and base command output with `akrogon log`, including the base focused capture `check merge-known-red-summary: 0 .../implementation/check-merge-known-red-summary-1792871774567-1043030.log`, itself read back. Both execute real named tests through the full configured command above. Base cheap passes in 49.3s; base core fails in 632.5s. The head red command is the same configured verify command, with the same arguments, retained in `check-verify-1792871034142-2155456.log`.

Named failures on both head and base include renderer freeze, capture second-prepare cleanup, effort receipt export, live effort stub failure handling and phase-capture setup. The same remote-image assertion also fails on base: `no network attempts during build: CONNECT cdn.shopify.com:443`. This establishes existing failures for those cases. It does not establish that every head failure is an accepted base failure: the head also had deployment timeouts and many renderer/browser failures beyond the base's two renderer failures. Unnamed setup failures are not treated as sufficient matching named-test evidence. The known-red command itself returned fail, so no green merge receipt or known-red exception is claimed.

Disposition: return to A under merge-issue Shared endings. There is no demonstrated mechanical leaf repair for B. A must resolve the rejected verification, retaining the command, failing output, base/head SHAs and rerun evidence in the implementation report. This handoff does not authorize weakening expectations, raising timeouts or skipping checks. No push, merge gate call, code edit or commit occurred.

Final worktree check: `check merge-final-state: 0 .../implementation/check-merge-final-state-1792871783775-1052307.log`, read back with `akrogon log`: clean, unchanged head `a694820334a51aec42d4eef70203b552cae8c840`.

## Re-check after rejected-merge check.fix — 2026-10-25

Verdict: fix. F1 remains resolved. The rejected merge verification remains unresolved as F2 below. No new implementation defect is alleged.

Prior reviewed base: `448d255fe1a0069d19fccc562582b290376f595e`.
Prior reviewed/rejected head: `a694820334a51aec42d4eef70203b552cae8c840`.
Handed-off base: `afca4ad3864fc055eeaa7b9bd43eb5443bd82abe`.
Reviewed head: `fa0b7c22cd412954207920b3ba6efcec4616f54f`.

Computed the required range-diff independently:

```sh
git range-diff 448d255fe1a0069d19fccc562582b290376f595e..a694820334a51aec42d4eef70203b552cae8c840 afca4ad3864fc055eeaa7b9bd43eb5443bd82abe..fa0b7c22cd412954207920b3ba6efcec4616f54f
```

All five commits are `=`. No added or changed repair commit or conflict resolution exists. Main's changes are excluded from repair review. Worktree is clean. Evidence: `check recheck-refresh-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-recheck-refresh-diff-1792881992519-3796133.log`, read back through `akrogon log`.

The rebased Test-Change trailers are unchanged from the earlier judgments: `d0c47daad` carries the verify-aliases additions/removal trailer, `cd415eaae` carries the promotion-map cheap-lane re-pin trailer, and `fa0b7c22c` carries the prohibited prose-gate removal trailer. Their full texts are retained in the range-diff evidence and listed in earlier review entries under their prior SHAs. No new test expectation changes or runner filtering occurred. No documented behavior changed during this refresh.

Read current targeted evidence with `akrogon log`: `implementation/check-dedup-postrebase2-1792880519320-1377445.log`, 26 pass / 0 fail; and current configured leaf-check evidence `implementation/check-cheap-1792881058854-2794881.log`, reported green by A's `akrogon verify`. Earlier C1/C2 and C3 judgments stand. Standalone meta-content reproduction also passes 69 cases (`implementation/check-meta-content-repro-1792881528018-3014714.log`, read back), but does not replace the full rejected command.

### F2: Missing successful rerun of the rejected merge command

Source: this leaf's actual merge attempt `239b4312-f004-4e85-970d-ec0aacbc3f13`, rejected on head `a694820334a51aec42d4eef70203b552cae8c840` over base `448d255fe1a0069d19fccc562582b290376f595e`. The initial failure, exact configured command and failing output remain in the Merge attempt entry above.

The report records three full-suite reruns after refresh, all exit 1. The latest retained output confirms current head `fa0b7c22cd412954207920b3ba6efcec4616f54f` over current base `afca4ad3864fc055eeaa7b9bd43eb5443bd82abe`: cheap green in 27.7s, core red in 330.6s, and `.claude/hooks/tests/satellite-live-replay-cases.test.ts` failing an unnamed beforeEach/afterEach hook after 43537.27ms. Evidence read through `akrogon log`: `implementation/check-verify-1792881903684-3033278.log`, retained focused capture `check recheck-current-red: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-recheck-current-red-1792882000242-3796340.log`, also read back.

Consequence today: the failed merge gate has no green full-command rerun or accepted current known-red result. Check-issue's re-check rule after a red merge requires the rerun command, arguments, base/head and green result, and explicitly treats missing evidence as a Fix. A's narrower green runs and classification as another leaf's flake do not provide that evidence. The historical known-red comparison failed, and matching `(unnamed)` text in an old aggregate log cannot establish the required same named test at the refreshed base.

Needed: resolve the rejected verification and record the complete command/arguments (without the report's ellipsis), rejected and rerun base/head, failing output and passing rerun evidence. Any known-red disposition must meet its current-head/current-base receipt and named-test judgment rules. No additional full-suite rerun was launched in this review: A has already supplied three current red runs, and the unresolved evidence gap is explicit. This finding preserves the existing merge blocker rather than opening a new code defect from main's changes. No request to weaken tests, raise timeouts, or expand this leaf's scope is made.

No Nits or operator actions. Requested destination: check.repair for F2.

## check.repair — F2 — 2026-10-25

Latest reviewed head remains `fa0b7c22cd412954207920b3ba6efcec4616f54f`. Read the latest re-check finding, current brief/design, plan and report. F2 is the only open Fix. F1 stays resolved. Worktree is clean with no change since review: `check repair-f2-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-repair-f2-state-1792882043539-3797940.log`, read back through `akrogon log`.

There is no proven leaf product defect to repair in B's scope. The missing evidence is the rejected merge command's accepted full-suite result and complete report record. The current failures were already run three times by A. No new code, proof input or diagnostic hypothesis justifies another unchanged rerun here. The check.repair rule explicitly says B runs no merge_checks and reserves the post-rejection reproducing-command run to A's check.fix. No code, tests, plan or design were changed, and no commit or redundant check was made.

### Handed to A

- F2: obtain and record the missing accepted full-command proof for the rejected merge, using the existing configured runner. This is a missing proof recording under the existing-runner handoff rule and the explicit A-owned exception for replaying merge_checks after a red merge. Include the exact command/arguments, original rejection evidence, refreshed base/head and accepted result in `implementation/report.md`; standalone greens and aggregate unnamed-flake history remain insufficient. Investigate the unresolved suite failure before repeating unchanged work. No proof-command correction, test weakening or dependency on unmerged fixture-flakes work has been established or authorized by this handoff.

No B-owned repairs or operator actions remain. Requested destination: check.fix.

## Re-check of cleanup repair — 2026-10-25

Verdict: fix. F1 and F2 are resolved. New repair finding F3 remains.

Base: `afca4ad3864fc055eeaa7b9bd43eb5443bd82abe` (unchanged).
Prior reviewed head: `fa0b7c22cd412954207920b3ba6efcec4616f54f`.
Reviewed head: `c269611a2914c4f66bd9276a9db4717016e2aa71`.

Reviewed only commit `c269611a2`, with no new refresh or range-diff needed. Clean worktree. It adds comments and `{ timeout: 120000 }` to satellite-live-replay-cases.test.ts's afterAll cleanup. No fixture, archive, installation, cleanup operation or assertion changed.

Evidence: `check recheck-f2-repair: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-recheck-f2-repair-1792882927577-618086.log`, read back through `akrogon log`.

New trailer:

`Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts afterAll gains a 120s timeout for real scratch cleanup; no test expectation changed`

The commit body traces the source to the actual full-suite cleanup failure, and the unchanged-head red log in the preceding review supplies fail-before evidence. The assertion-preservation claim is true. The repair mechanism itself conflicts with the locked design, as F3 explains.

### F2 resolved: full-command result is green

Read `implementation/check-verify-1792882864868-362355.log` through `akrogon log`. The current head/base are recorded in that output. Cheap passes in 27.5s and core passes in 281.6s. Retained extract: `check recheck-f2-stages: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-recheck-f2-stages-1792882944880-619276.log`, also read back. The report now records the cleanup diagnosis, repair, rejected red history and green rerun on the repaired head. This supplies the result previously missing in F2.

Also read the post-edit targeted proof `implementation/check-replay-cases-timeoutfix2-1792882553341-361195.log` (8 pass / 0 fail) and configured leaf-check log `implementation/check-cheap-1792882902401-609463.log` (reported green by akrogon verify). No tests were filtered or assertions removed. No need to repeat green runs for this review.

### F3: Cleanup budget added without the required fixture shrink

Location: `.claude/hooks/tests/satellite-live-replay-cases.test.ts:31-34`, commit `c269611a2`.

Locked design Q5 says: “fix the cause or fold into a proven survivor; no quarantine, no reruns, no blanket timeout raise; explicit budgets allowed after the fixture shrinks”. This repair introduces a 120-second cleanup budget while leaving the fixture and its cleanup work unchanged. It does not meet that explicit condition.

Real source: the print-plan test executes the replay driver with TMPDIR inside its scratch. As documented by A and visible in the test, that produces a git archive plus installed node_modules. The afterAll hook recursively deletes those files. Prior full-suite runs hit the cleanup timeout. Current consequence: the gate becomes green by allowing the same costly cleanup more time, without removing or reducing the work responsible for the failure. This is the new repair's acceptance-rule violation, not an additional speculative coverage case.

The cited spaced-checkout precedent `965b2b47c` uses a similar timeout but does not override this leaf's locked Q5 condition. A comment calling the increase a cleanup budget does not supply the missing fixture shrink. The new green run establishes the budget's effect, not compliance with the design.

Needed: repair the fixture/cleanup cause within the existing tests and preserve the functional assertions, meeting Q5's condition before retaining an explicit budget. If the desired solution instead changes the locked design, route that decision through A. No documentation or code was changed by B. No operator-only action is identified.

No Nits. Requested destination: check.repair for F3.

## check.repair — F3 — 2026-10-25

F3 repaired. F1/F2 remain resolved. No Handed to A items, Nits or operator actions remain.

Start head: `c269611a2914c4f66bd9276a9db4717016e2aa71`.
Repaired head: `a0d51d5ccb7757d64aa22682273c4d97642f0da4`.
Base unchanged: `afca4ad3864fc055eeaa7b9bd43eb5443bd82abe`.

The prior repair missed the resource owner: print-plan created an ephemeral consumer but never released it, leaving its entire git archive and node_modules for the caller's afterAll. B corrected that root by adding finally cleanup at the sole print-plan scratch creation site. The caller now retains zero such consumers after the CLI returns. The 120-second afterAll budget and its comment were removed, restoring the original timeout without changing any existing functional expectation. The total archive/install behavior is preserved; the improvement is removal of the retained consumer and cleanup obligation from callers, not a claimed reduction of archive or install time.

Commit `52a77b152` adds the red-first reproduction assertion to the existing real CLI test, with its Test-Change trailer citing F3's observed retained consumer. Commit `a0d51d5cc` adds driver cleanup and restores the test hook's original timeout, with a Test-Change trailer citing F3/Q5. No new proof machinery, test filtering, model call or outside action was added. Plan's implementation note records the Q5 cause-removal step.

Evidence, all cited logs read back with `akrogon log`:

- `check f3-retained-consumer-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-f3-retained-consumer-red-1792883034274-624380.log`: 7 pass / 1 fail on committed reproduction head; the actual CLI leaves `satellite-live-replay-plan-vmxeRp` under its caller's scratch.
- `check f3-retained-consumer-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-f3-retained-consumer-green-1792883061135-626153.log`: 8 pass / 0 fail on repaired head; direct directory listing proves the consumer is absent. The original planned real print-plan case passes with its original functional assertions plus the reproduction assertion.
- `check f3-regression-checks: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-f3-regression-checks-1792883075962-627493.log`: 50 cases pass, including all 26 planned dedup cases and existing consumer/batch-phase checks. Locked configured setup ran before each dependency-using proof.
- `check f3-instance-search: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-f3-instance-search-1792883074429-628007.log`: searched all workflow createReplayConsumer callers. The ephemeral print-plan prefix has one creation site. Other callers build named evidence consumers for replay/proof use, so unconditional cleanup in the shared builder would delete their intended evidence. Cleanup is placed at the ephemeral owner's scope.
- `check f3-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-f3-final-diff-1792883095800-630296.log`: clean worktree, scoped two-file code diff and committed head.
- `akrogon verify` on repaired head: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/verify-dedup-guard/implementation/check-cheap-1792883102126-627858.log`; `verify leaf a0d51d5ccb7757d64aa22682273c4d97642f0da4: green`.

Only the reproduction/fix commits were made. No iteration helpers remain. Cleanup uses finally on success and failure, and cleanup errors propagate. The earlier full merge-suite green was on `c269611a2`; it is not claimed as proof for this changed head. Per check.repair, B ran no merge_checks. Merge verifies the repaired head afresh. No reusable Nit is held.

Requested destination: merge.
