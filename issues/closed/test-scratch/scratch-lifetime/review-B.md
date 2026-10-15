# Review B: scratch-lifetime

Date: 2026-10-15
Base: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`
Reviewed head: `06805b5d4eef58fde75815b84b8b25e7639938ed`
Phase: initial check.review. Debate is off, so no positions/rebuttal artifacts are expected. No peer review read. No code edited or commits created.

Verdict: **fix**

## Findings

### F1 — Criterion 1's throwing freshness outcome has no failure proof

Location: `.claude/hooks/tests/csp-spine.test.ts:517-564,672-685`; plan D10; report Known limitations.

Criterion 1 explicitly requires a freshness step throwing after scratch creation to leave no `csp-spine-*` directory. The only added failure test invokes `runSpinePrep`; it never enters the freshness test or exercises its `embedDir` finally. The passing full-file observation does not exercise that failure outcome. Removing the freshness `finally` and restoring happy-path removal would leave the prep test and passing observation green while reintroducing exactly the criterion's leak. These are separate cleanup paths, despite D10 describing them as a shared mechanism.

This blocks on the named done outcome and the design's fail-before/pass-after requirement, rather than on a hypothetical source. Add proof that fails the real freshness step after `embedDir` exists, checks its absence after teardown, and is red with the old cleanup and green with the fix. The existing `spawnSync('bun', freshnessArgs(...))` boundary permits a selective executable shim or equivalent existing runner input, without mocking the filesystem or adding an allocation API. Record the current run and correct the report's claim that no criterion remains unverified.

### F2 — Criterion 3's tests do not protect the main test's cleanup ordering

Location: `.claude/hooks/tests/capture-failure-mode.test.ts:212-252,255-303`; commit `491cfcef3`.

The second-setup case calls `prepareAndRegister` but supplies its own try/finally. The new-entries case now allocates two directories directly and supplies its own check/catch/finally plus a second outer drain. Neither executes the main test's finally at lines 294-302. Restoring that finally to `expectNoNewEntries(...); drainPending(pending)` reproduces the original criterion-3 leak when the check fails, but both new tests remain green. Moving the main setup calls back outside its try is likewise invisible to the second-setup test. The ordinary main test does not force either failure.

The corrected new-entries case also no longer establishes fail-before/pass-after: its direct mkdtemp/push and test-owned finally work independently of the changed prepareRun and main cleanup. Its recorded original red output belongs to the superseded case, not the current one. This is a missing regression proof for the done-criterion, not an extra coverage request.

Exercise the cleanup path actually used by the main invocation for both required failures, including that the check observes the roots before removal. Demonstrate red with the old ordering/setup scope and green on the repaired head. Do not restore the known dirty-worktree child race described in the report.

## Verification and scope

- Existing cheap verification is recorded green at `5b37540bf`, with another cheap log at the final lesson commit. No planned runner, check, assertion from before this leaf, or configuration was skipped, filtered out of required checks, disabled or deleted by the diff. No full check rerun was needed for this review.
- Review run `4839a502-c80e-48a8-9b24-5badffa6eef0`: `akrogon run-check --name review-B-crit3 -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts -t removes` — 2 pass, 0 fail. This confirms the current cases run, not that they cover the main cleanup path.
- Review run `906a8509-3758-4b34-81fa-3ff19e189de6`: `akrogon run-check --name review-B-crit1 -- bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'no csp-spine'` — 1 pass, 0 fail. This supplies current evidence after the final csp-spine drain edit, but only for throwing prep.
- Review run `4ac1bf00-851a-4119-a6f7-e1e33374d732`: ordinary multi-file `bun test` of spec-root-exit-probe and spec-sandbox-paths — 13 pass, 0 fail, including sandbox existence/inheritance checks. No premature preload cleanup observed.
- Fresh-TMPDIR `bun run test:csp-spine` on reviewed head — 19 pass, 0 fail, 145 assertions, exit 0, top-level leftover listing `[]`. The temporary observation parent was removed afterward. This resolves the report's stale passing-run evidence after `5b37540bf` without proving freshness failure.
- Fresh-TMPDIR ordinary `bun test capture-failure-mode.test.ts -t 'failing second'` — 1 pass, exit 0, leftovers `[]` after two seconds. Observation parent removed. No child-recreation leak observed, so none is alleged.
- `git diff --check 176e96f2d...HEAD` passes. Worktree remains clean.
- Inspected every changed file, the brief/design/plan/report, preload wiring, scratch helper/callers, documented test sandbox contract in `.claude/hooks/AREA.md`, testing guide and reference index. No documented behavior changed. No changed AREA.md needs a path listing. The intentional artifact-holder tests are unchanged. No lesson removals occurred. The added Bun exit-handler lesson cites the implementation's probes and matching cleanup changes.

## Test-Change trailers

Changed-file classification was checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`: all existing code files changed here match the `tests` segment. Every applicable commit has its per-file trailer. Criterion references support the cleanup changes and added cases. `491cfcef3` cites concrete child dirty-worktree output, which justifies replacing that race-prone test form, but its replacement proof is insufficient for F2. Lint-only drain changes preserve expectations. No pre-leaf assertion was removed or weakened.

- `5b37540bf` Test-Change: .claude/hooks/tests/csp-spine.test.ts replaced the two pending.forEach drains with for..of splice(0) loops to clear lint/suspicious/useIterableCallbackReturn; no expectation changed
- `83da68fba` Test-Change: .claude/hooks/tests/harness/spec-sandbox-preload.ts criterion-4 exit removal registers rmSync on process exit
- `83da68fba` Test-Change: .claude/hooks/tests/spec-sandbox-paths.test.ts criterion-5 root removals in existing finally blocks
- `d3b5ab3a7` Test-Change: .claude/hooks/tests/harness/spec-sandbox-preload.ts criterion-4 mechanism correction to afterAll
- `74e87484f` Test-Change: .claude/hooks/tests/csp-spine.test.ts criterion-1 fixture-root disposal — createFixtureRoot's process.on('exit') dispose never fires under bun test, so afterAll(() => fx.dispose()) removes the csp-spine-<rand> root
- `22ea19093` Test-Change: .claude/hooks/tests/apply-change-routes.test.ts criterion-5 module-root afterAll removal: afterAll removes tmpRoot (apply-change-routes-)
- `22ea19093` Test-Change: .claude/hooks/tests/direct-variant-route.test.ts criterion-5 module-root afterAll removal: afterAll removes specRoot (direct-variant-route-)
- `22ea19093` Test-Change: .claude/hooks/tests/context-pages.test.ts criterion-5 module-root afterAll removal: afterAll removes specRoot (context-pages-spec-)
- `22ea19093` Test-Change: .claude/hooks/tests/audit-routes.test.ts criterion-5 module-root afterAll removal: afterAll removes specRoot (audit-routes-spec-)
- `22ea19093` Test-Change: .claude/hooks/tests/context-delivery.test.ts criterion-5 module-root afterAll removal: afterAll removes TMP (context-delivery-)
- `491cfcef3` Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts corrected the planned 'a failed new-entries check still removes prepared roots' case per the leaf test-proof exception, citing real child output showing the dirty-worktree refusal and orphaned cfm roots; no existing expectation changed
- `e4bf1dbb8` Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts criterion-3 root registration: scratch lands in pending right after mkdtempSync, preSpawn runs before spawnChild, and the main test's new-entries check runs first inside a nested finally so a failed check still removes roots
- `29c979160` Test-Change: .claude/hooks/tests/csp-spine.test.ts criterion-1 scratch cleanup: runSpinePrep removes its scratch repo on throw, callers drain fixture/dist roots in finally, freshness test removes embedDir in finally
- `40d6e56ec` Test-Change: .claude/hooks/tests/harness/scratch-repo.ts brief criterion 2 constructor-leak fix (scratch-lifetime brief-1)
- `593e0340b` Test-Change: .claude/hooks/tests/csp-spine.test.ts added 'a throwing spine prep leaves no csp-spine-* scratch under os.tmpdir()' case and the scratch-lifetime describe; no existing expectation changed
- `593e0340b` Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts added 'a failing second prepareRun still removes the first scratch root' and 'a failed new-entries check still removes prepared roots' cases plus drainPending/prepareAndRegister helpers; no existing expectation changed

## Operator actions

None.

## 2026-10-15 check.repair

Head remains `06805b5d4eef58fde75815b84b8b25e7639938ed`; worktree clean. Re-read brief, design, plan, implementation report and both initial reviews. A reports nits only and no operator actions. B's F1 and F2 are the only Fixes. Neither establishes wrong cleanup behavior on this head: both identify missing done-criterion proof cases. No absent runner, dispatcher, pool or fixture factory is required. Existing bun:test, real filesystem/process boundaries and existing setup/check helpers suffice.

No code repaired, tests written, commits created, or checks rerun in this pass. Existing evidence remains unchanged. This pass hands off to check.fix, not merge, so a new verification receipt will follow A's changed proofs. A's N1–N4 remain deferred nits and require no code changes in this repair.

### Handed to A

- **F1 / criterion 1:** Missing freshness-failure case. Use the existing `bun test` csp-spine invocation, fresh TMPDIR and real freshness child boundary to force failure after `embedDir` exists, then prove the prefix absent. Show old-cleanup red/fixed-cleanup green and record current results. Exception: proof lacks only a case/capture that the existing runner and helpers can run. Correct the report's proof claim with the resulting evidence.
- **F2 / criterion 3:** Missing cases exercising the main capture invocation's own cleanup when the second setup or new-entries check fails, including check-before-removal ordering. Use existing bun:test, prepareRun/preSpawn, git-status check and real temporary directories, without duplicating the cleanup under test or restoring the documented child/dirty-tree race. Show the old setup scope/check ordering red and current cleanup green. Exception: proof lacks cases using existing runner/helpers, and correcting the committed proof expectations belongs to A.

### Repair evidence and operator actions

No behavior repair commits or new red/green evidence in B's pass. No operator actions. All Fixes are handed to A under the skill's proof-case rule.

## 2026-10-15 check.review after check.fix

Prior reviewed base: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`.
Prior reviewed head: `06805b5d4eef58fde75815b84b8b25e7639938ed`.
Handed-off base: unchanged, `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`.
Reviewed repair head: `81715a4b3bd83b680d2cf498ce5d1cb22b82e1b0`.
Verdict: **ready**.

Scope: reviewed only `06805b5d4..81715a4b3`, one repair commit changing csp-spine.test.ts and capture-failure-mode.test.ts. The report records no branch refresh/rebase, so no range-diff is needed. No merge rejection prompted this pass. Worktree clean; no code edited, tests written or commits made by B.

### Earlier findings

- **F1 resolved.** `runFreshnessScenario` contains the real freshness scenario and its embedDir finally. Both the ordinary freshness test and the new throwing-freshness case call that function. The missing forms input makes the real child fail after allocation, and the test checks the fresh-embeds prefix is absent. The report supersedes its earlier structural-proof limitation with the recorded red result (happy-path-only removal leaves `csp-spine-fresh-embeds-SXU6Od`) and current green proof. The extraction retains all prior freshness assertions.
- **F2 resolved.** `runCapturePair` contains the main setup and teardown, and both lifetime cases and the ordinary evidence test invoke it. The second setup throws after scratch registration. The check-failure case plants its marker only after both children exit, reaches the real git-status check, and checks for leaks after the shared teardown. The helper visibly checks before its nested-finally drain. The report records red for sequential check/drain (two leaked roots) and setup outside try (leaked roots), followed by current green results. The main evidence assertions remain intact. Awaiting children before cleanup also removes the prior unawaited-child concern.

No defect introduced by the repair found. B holds no remaining reusable Nit from this re-check. No operator actions.

### Verification evidence

Accepted the current committed-head evidence rather than repeating completed checks:

- `implementation/check-crit1-fix-1792054342810-2938167.log`: `akrogon run-check --name crit1-fix -- bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'scratch lifetime'` — 2 pass, 0 fail, including throwing freshness and throwing prep. Both cases run against the final extracted helper.
- `implementation/check-crit3-fix-1792054342332-2923631.log`: `akrogon run-check --name crit3-fix -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` — 3 pass, 0 fail, 28 assertions, including the ordinary real-child evidence case. Run after the repair commit.
- Report's fresh-TMPDIR `bun run test:csp-spine` on `81715a4b3`: 20 pass, 0 fail, zero leftovers.
- Report's `akrogon verify` on `81715a4b3`: cheap exit 0 and receipt, with `implementation/check-cheap-1792054305428-2904313.log` inspected. No planned checks or runner configuration changed. Earlier proofs for unchanged criteria 2, 4 and 5 remain applicable.
- B ran `git diff --check 06805b5d4..HEAD`: clean, and confirmed HEAD and clean worktree.

No documented behavior changed. Reopened `.claude/hooks/AREA.md` and `.claude/guides/testing.md` for the affected sandbox/testing contracts. No AREA.md changed and no lesson removal occurred.

### Repair Test-Change trailers

The two changed files match the `tests` segment rule in akrogon's `src/test-files.ts`. Both required trailers are present and accurately cite the corresponding initial finding. Changes to the two earlier lifetime cases address the documented missing proof, and no unrelated or pre-leaf assertion was removed or weakened.

- `81715a4b3` Test-Change: .claude/hooks/tests/csp-spine.test.ts added 'a throwing freshness step leaves no csp-spine-fresh-embeds-* scratch under os.tmpdir()' case and extracted runFreshnessScenario shared with the stage-4 freshness test per review-B F1; no existing expectation changed
- `81715a4b3` Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts rewrote the two criterion-3 proof cases to exercise runCapturePair, the main test's own cleanup path, per review-B F2; the main test body is unchanged assertions moved into the helper call

## 2026-10-15 merge attempt 3e0c72e5-df0c-4c1f-9181-390a5b820028 — red

Built-on/rebase target: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`.
Tested head/top: `81715a4b3bd83b680d2cf498ce5d1cb22b82e1b0`.
Applied memberless stack, no fetch/rebase or code changes by B. Worktree remains clean. Gathered scratch-lifetime and sibling browser-socket-runtime briefs plus parent ISSUE.md as completion context. No push, completion or broadcast occurred.

Invocation: `akrogon verify --attempt 3e0c72e5-df0c-4c1f-9181-390a5b820028`.
Outer run: `dffd37ec-79cf-4f7d-88ba-5d78a89523ea`; configured verify run: `4f953615-0139-4bac-a554-2a4b5f275376`.
Exit: 1. Setup exit 0; merge verify red. Log: `implementation/check-verify-1792054516567-2991048.log`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '''bun install --frozen-lockfile --backend=copyfile''' && akrogon guard own-modules && sh -c '''bun run framework:verify''''
```

Its `framework:verify:fast` / `hooks:selftest` phase reports 3701 pass, 2 fail. These failures have direct causes in this leaf, so the unrelated-red retry rule does not apply. Neither is generator/lint/schema/version/re-recording repair suitable for an in-place mechanical merge fix.

### F3 — Capture proof writes inside checkout, failing required inventory check

Real source: full framework verification scans every hooks test through `.claude/hooks/tests/scratch-root-inventory.test.ts:250-285`. New capture proof's marker resolves to `join(repoRoot, 'cfm-proof-marker.txt')`. Inventory output:

```text
error: scanned 1089 files
checkout-write .claude/hooks/tests/capture-failure-mode.test.ts:271 | writeFileSync(marker, 'scratch-lifetime proof: a new checkout entry after the snapshot\n');
checkout-write .claude/hooks/tests/capture-failure-mode.test.ts:276 | rmSync(marker, { force: true });
(fail) scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout
```

Consequence: configured merge check fails deterministically. A must repair the proof against the existing checkout-write contract, keeping criterion 3's actual check-failure/cleanup proof. Do not weaken the inventory expectation merely to allow the marker. The same marker existed in the initial implementation, and this merge surfaces it through the required full check.

### F4 — Sandbox preload breaks ordinary Bun child entry point

Real source: `.claude/hooks/tests/verification-gates.test.ts:97-114` invokes the posttool runner as `process.execPath --preload <spec-sandbox-preload.ts> <posttool-skill.ts>`, outside `bun test`. The changed preload now unconditionally invokes bun:test `afterAll`. Output:

```text
8 | afterAll(() => fs.rmSync(specRoot, { recursive: true, force: true }));
    ^
error: Cannot use afterAll() outside of the test runner. Run "bun test" to run tests.
Expected: 0
Received: 1
(fail) satellite token gate runner selects only per-site-design-system
```

Consequence: the real child exits 1 before the posttool runner can verify the satellite token gate. This breaks a live harness caller and the configured merge check. A must preserve sandbox initialization and cleanup for both actual preload invocation modes without correcting away the test's expected successful child execution.

Required follow-up: repair F3/F4, record reproducing commands red on this rejected head and green on the repaired head with both base/head pairs, rerun affected done proofs, then replay the failed configured merge command under check.fix's red-merge rule. B makes no test expectation changes at merge.

## 2026-10-15 check.review after red-merge repairs F3/F4

Prior reviewed/rejected head: `81715a4b3bd83b680d2cf498ce5d1cb22b82e1b0`.
Reviewed repaired head: `f9c3599ff5b2865cf1fb0fe5274564ccdda8df8d`.
Both bases: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`.
Verdict: **ready**.

Reviewed only `81715a4b3..f9c3599ff`: one commit, capture-failure-mode.test.ts and harness/spec-sandbox-preload.ts. No branch refresh/rebase is recorded, so no range-diff is required. B made no code edits or commits. Worktree clean and repair diff passes `git diff --check`.

### Findings disposition

- **F3 resolved.** The proof no longer creates/removes a marker under the checkout. It supplies a baseline missing the existing ignored node_modules entry to the shared runCapturePair, so the real git-status check rejects while the same finally still removes the prepared roots. Inventory expectations are unchanged. The original setup-failure and ordinary evidence cases still use the same helper and assertions.
- **F4 resolved.** Preload cleanup now uses afterAll when running under bun:test, and registers normal process-exit cleanup when that registration rejects in the actual plain-child mode. Sandbox initialization remains shared. The previously failing verification-gates child now passes, and B independently observed no roots after all three process outcomes below.

F1/F2 remain resolved: the freshness proof and shared main capture cleanup are retained. No new blocking defect introduced by the repair found. No remaining B Nit or operator action.

### Red-merge rerun evidence

The report's latest check.fix section records the rejected and repaired heads, unchanged base, the two exact reproducing test invocations and their red/green outcomes, and the configured full-verify replay. B inspected the replay log `implementation/check-verify-1792055144338-3578605.log`: fast stage exit 0 at line 149, core stage exit 0 at line 2890, inventory pass at line 7648, satellite-token child pass at line 7795, failed-check cleanup proof pass at line 11495. The latest report supersedes the earlier red merge record. Its shortened wrapper names the same recorded command and full framework verify; the exact shell-safe form is below, also correcting the quote rendering in B's prior red record:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''
```

- Current targeted logs inspected: `check-crit3-fix2-1792054792756-3366434.log` (3 pass, 0 fail) and `check-f4-fix-1792054793433-3442073.log` (34 pass, 0 fail). The report also records spec-sandbox-paths 11 pass and cheap verification receipt at repaired head (`check-cheap-1792054834050-3475966.log`). No planned check or runner configuration was disabled or weakened.
- B reran configured locked dependency setup, then the criterion-4 ordinary runner observations under separate fresh TMPDIRs on `f9c3599ff`: `bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts` exited 0 with zero tamdoma-hooks-spec roots; the same command with `SPEC_ROOT_EXIT_PROBE=fail` exited 1 with zero roots; `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts -e 1` exited 0 with zero roots. All observation parents removed in finally. Thus the changed preload has current normal-test, failed-test and plain-child cleanup evidence.
- Full verification was not repeated because its current recorded green replay covers the repaired head. Merge will obtain its own attempt receipt.

No documented behavior changed. Reopened hooks AREA.md and testing guide. No AREA.md or lesson removal in the repair.

### Repair Test-Change trailers

Both changed files match akrogon's `tests` segment rule. The trailers cite F3/F4's concrete merge failures, justify changing the flawed marker-based case, and leave existing inventory/gate expectations intact.

- `f9c3599ff` Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts criterion-3 new-entries case now fails the check via a statusBefore baseline without '!! node_modules/' instead of writing a marker inside the checkout; 3a updated for the options-object call shape
- `f9c3599ff` Test-Change: .claude/hooks/tests/harness/spec-sandbox-preload.ts afterAll registration wrapped so a plain bun --preload process removes its spec root via process.on('exit') instead of crashing

## 2026-10-15 merge attempt 89c0e329-a356-4274-97f7-81a5f7ad85bd — green

Applied memberless top: `f9c3599ff5b2865cf1fb0fe5274564ccdda8df8d`.
Built on: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`.
No fetch/rebase, code changes or commits by B. Worktree clean. Read completion context: both test-scratch leaf briefs and parent ISSUE.md.

`akrogon verify --attempt 89c0e329-a356-4274-97f7-81a5f7ad85bd` exited 0: setup 0, full configured merge verify green on the exact reviewed head. Outer run `03a5c258-d0f7-4c18-a149-0ed376d99990`; verify run `cc5f9115-e476-439f-bffd-9136d93655c3`. Log: `implementation/check-verify-1792055580459-564376.log`. No advisory commands configured.

`akrogon phase scratch-lifetime merged --slot B --check --attempt 89c0e329-a356-4274-97f7-81a5f7ad85bd` exited 0 with `ok`: merge receipt and Test-Change trailer checks accepted. Proceeding to command-owned push and phase completion.

Completion: `akrogon phase ... merged --attempt 89c0e329-a356-4274-97f7-81a5f7ad85bd` exited 0 and printed `moved merged`. Independent `git ls-remote origin refs/heads/main` confirms remote main is `f9c3599ff5b2865cf1fb0fe5274564ccdda8df8d`; state.yaml says `phase: merged`. No issue/epic completion line printed, so no broadcast is due.

Command also reported `checkout pending: error: Entry 'learnings/LESSONS.md' not uptodate. Cannot merge.; 13 behind origin/main; commit or finish the overlapping edit`. This concerns synchronizing the registered checkout, not the successful remote push. B preserved the overlapping edit and made no unrelated checkout changes. Leaf worktree remains clean.
