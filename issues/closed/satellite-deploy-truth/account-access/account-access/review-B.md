# Review B: account-access

2026-10-18, initial check.review. Verdict: **fix**.

Base: `a050863d7548f06f3ac6194746bcd636867d5428`.
Reviewed head: `bd6e568068184d39df789e828a1460d94bcd18af`.

Read the brief, design, plan, implementation report, installed check-issue references, reference index, affected preflight/shutdown docs, parent skill, production callers, REST helper, resolver, runner and fixtures. Debate is off, so no positions-B or rebuttal-B artifacts are expected. No peer review was read. No code was changed or committed.

## Fixes

### F1: C3's non-array and missing-success outcomes have no test

Both malformed-envelope tests supply only `{success:false,result:[{id:"w-1"}]}` (`deploy-core.test.ts:504`, `shutdown-core.test.ts:80`). Neither exercises a 200 with `success:true` and a non-array result, or an envelope missing `success`. The required non-array outcome is therefore unproved. Removing the `Array.isArray(envelope.result)` check would leave these cases green and let shutdown accept `{success:true,result:{}}`, because shutdown discards the returned value. Replacing strict success comparison with a false-only rejection would likewise escape the tests for missing success.

This is a verification Fix against brief done-criterion 3, which explicitly names these malformed response outcomes. It is not a claim that the current reader accepts them. Add the missing synthetic HTTP response cases at the existing deploy/shutdown boundary, demonstrate that the corresponding deliberate break fails, and record the current green run. Existing Bun tests, fetch responses and fixtures suffice. Evidence: `check review-b-contracts: 0 implementation/check-review-b-contracts-1792277906717-726823.log`, `check review-b-proof-index: 0 implementation/check-review-b-proof-index-1792277921260-734473.log`, and the focused suite below.

### F2: C2's status and redacted denial body are not asserted

The denied-read cases (`deploy-core.test.ts:482`, `shutdown-core.test.ts:69`) assert the halt code and absence of deploy argv. Neither checks the thrown `DeployHalt.context.status`, preservation of code 10000 in the body, or redaction of a registered token in that body. Their fixture body contains no token. Removing status context or replacing the body with a generic message would leave every denial assertion green. The implementation report's C2 claim that status and body were observed is unsupported by those assertions and kept passing output.

This is a verification Fix against brief done-criterion 2's explicit diagnostic outcome, not an additional coverage preference. The realistic denial is already documented in the capture report as 401/code 10000. Extend the existing synthetic denial bodies with a fixture token, inspect the caught error's structured status and redacted body without coupling to prose, and record current passing evidence plus a deliberate break. Existing tests and fixture credentials suffice. Evidence: `check review-b-proof-index: 0 implementation/check-review-b-proof-index-1792277921260-734473.log`, `check review-b-api: 0 implementation/check-review-b-api-1792277912011-727901.log` and the focused suite below.

### F3: C4 does not observe the Wrangler version process

The drift test (`shutdown-core.test.ts:90`) asserts zero scripts fetches and empty receipt `wrangler_invocations`. However, `assertWranglerVersion` spawns `wrangler --version` directly and never adds it to that array (`scripts/libraries/wrangler-runner.ts`). The shim answers that call successfully without recording it. Moving the receipt comparison below the version check would therefore leave the drift test green while violating the required refusal before any Wrangler call.

This is a verification Fix against brief done-criterion 4. Make the drift fixture expose any Wrangler process invocation, including `--version`, through a local executable sentinel or equivalent existing fixture setup, and show that moving the comparison after the version check makes the test fail. No production runner change or new proof machinery is needed. Evidence: `check review-b-ordering: 0 implementation/check-review-b-ordering-1792277941116-750853.log`, `check review-b-contracts: 0 implementation/check-review-b-contracts-1792277906717-726823.log` and the focused suite below.

## Verification

- `check review-b-suite: 0 implementation/check-review-b-suite-1792277931474-738595.log`. Ran frozen dependency setup under the install lock, then `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts`. **59 pass, 0 fail** on the reviewed head. Read back with `akrogon log`.
- Read back A's current full-file proofs: `check impl-deploy-full-2: 0 implementation/check-impl-deploy-full-2-1792277819515-709135.log` (46 pass), `check impl-shutdown: 0 implementation/check-impl-shutdown-1792277800725-707349.log` (5 pass), and `check impl-network: 0 implementation/check-impl-network-1792277805311-707729.log` (8 pass). The liveness mock correction precedes the full deploy rerun. No planned test or runner was skipped, filtered out of the required runner, or disabled by the diff.
- Reused A's completed `akrogon verify` receipt reported green at this head. Read back `check cheap: 0 implementation/check-cheap-1792277858347-710147.log`. No code changed, so no full check rerun was needed. The cheap suite does not include the Pages tests, which are covered by the separate runs above.
- Read back red-first evidence: `check c3-deploy-malformed: 1 implementation/check-c3-deploy-malformed-1792277733560-701825.log` (unexpected successful deploy), `check c4-receipt-drift: 1 implementation/check-c4-receipt-drift-1792277733522-701823.log` (both drift cases resolved), and `check c1-deploy-network: 1 implementation/check-c1-deploy-network-1792277742847-703196.log` (three whoami argv). These support the existing cases, not the missing outcomes in F1-F3.
- Quota projection and thresholds are unchanged in the diff, and the existing quota case passes. Both preflight paths use the same resolved token as the Wrangler runner. Shutdown compares receipt account ID before the dry-run return, version process and access read in the current implementation.
- Documentation: opened the affected preflight and shutdown pages and the parent skill. The changed access-read and receipt-binding descriptions match the implementation. No AREA.md file changed or was deleted, and no index pointer changed. The fake whoami handlers and Wrangler 4.54.0 pin remain outside this leaf's changes as designed.
- Read the capture report's permission table. It supports the read operation/identity and statuses, not the synthetic response bodies. No live API call, grant use or remote mutation occurred.

## Test-Change trailers

Path rule checked against installed akrogon's `src/test-files.ts`: the three changed existing files under `test/` require trailers. The new shutdown test does not require an old-file trailer.

1. T1, `f4e86a3af`: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts brief done-criteria 2,3: denied and malformed scripts envelopes halt deploy preflight; obsolete whoami fingerprint test deleted`. Accepted source: brief C2/C3 and plan D7. The deleted expectation required whoami-derived account identity, which the locked design removes. Shutdown receipt binding has its own tests.
2. T2, `f4e86a3af`: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts brief done-criterion 1: spawned deploy run asserts no whoami argv in calls.jsonl`. Accepted against brief C1.
3. T3, `f4e86a3af`: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts brief done-criteria 1-4: shutdown fixture seeds receipt, handoff and dist for shutdown preflight cases`. Accepted against brief C1-C4. Adds fixture setup without weakening old expectations.
4. T4, `bd6e568068`: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts brief done-criterion 3: liveness mocks gain the /workers/scripts envelope branch so the new boundary parse sees a valid scripts list`. Accepted. The mock previously supplied a domain-status object to a scripts-list request. The actual scripts-list contract requires an array, and existing liveness assertions remain intact.

Trailer source: `check review-b-context: 0 implementation/check-review-b-context-1792277898934-725491.log`, read back with `akrogon log`.

## Nits and operator actions

None. F1-F3 concern explicitly required proof outcomes and can use the existing runner and fixtures. Under check.repair's proof-case rule, B should hand these missing cases to A rather than write new acceptance tests itself.

## 2026-10-18 check.repair

Read both initial reviews, the brief, design, plan, implementation report and installed skill references again. A has no Fixes. B's F1-F3 remain proof-case gaps, with no demonstrated product defect requiring a B repair. The existing Bun runner, fetch stubs and local executable fixtures can exercise all three. No absent machinery, unmerged dependency or operator action blocks them.

Head remains `bd6e568068184d39df789e828a1460d94bcd18af`, and the worktree is clean. No code, test, plan or design change and no repair commit was made. Existing green evidence remains applicable to the unchanged files, so no test or full verification rerun was needed for this handoff. Evidence: `check repair-b-inputs: 0 implementation/check-repair-b-inputs-1792277991748-821015.log`, read back with `akrogon log`.

### Handed to A

- F1, C3: proof-case exception. Use the existing deploy/shutdown Bun tests and fetch stubs to cover missing `success` and `success:true` with a non-array `result`, with deliberate-break and current green evidence.
- F2, C2: proof-case exception. Use the existing denial tests and fixture token to assert status 401, body code 10000 and token redaction on the thrown error, with deliberate-break and current green evidence.
- F3, C4: proof-case exception. Use the existing shutdown fixture's local Wrangler executable as a sentinel to observe every process invocation, including `--version`, and prove receipt drift refuses before it, with deliberate-break and current green evidence.

Disposition: hand off all three to A through `check.fix`, as required by check-issue's rule for a criterion whose proof lacks only cases the existing tools can run.

## 2026-10-18 re-check after check.fix

Verdict: **ready**. F1-F3 resolved. No new Fix, Nit or operator action.

Original base: `a050863d7548f06f3ac6194746bcd636867d5428`.
Repair base (prior reviewed head): `bd6e568068184d39df789e828a1460d94bcd18af`.
Reviewed repaired head: `b7d01329c725615d950def452f807582c7e9780f`.

Re-read the required artifacts and skill references. Reviewed only the repair commit and its three changed test/helper files. The branch was not refreshed or rebased, so no range-diff was required. Worktree is clean. Production code, runner configuration, dependencies and docs have no repair changes. No documented behavior changed in this repair. No AREA.md or lesson file changed.

### Findings resolved

- F1: deploy and shutdown now exercise both missing `success` and a successful envelope with an object instead of an array. Read back `check db1-missing-success: 1 implementation/check-db1-missing-success-1792278083144-887352.log` and `check db2-non-array: 1 implementation/check-db2-non-array-1792278086010-888292.log`. Both preflight cases fail under each corresponding deliberate break, and both pass in the final file run.
- F2: both denial cases assert a `DeployHalt`, status 401, code 10000 in the body, the redaction marker and absence of the fixture token. Fixture setup supplies a non-empty registered token. The prior write-prevention assertions remain. Read back `check db4-no-status: 1 implementation/check-db4-no-status-1792278092259-890908.log` and `check db5-no-redact: 1 implementation/check-db5-no-redact-1792278101114-895059.log`. Both cases fail for the intended missing-status and leaked-token reasons and pass in the final file run.
- F3: the shutdown fixture's shell wrapper logs every process invocation, including the direct version spawn. The drift case enables that log and asserts it does not exist. Read back `check db3-drift-order: 1 implementation/check-db3-drift-order-1792278089149-889780.log`: moving the comparison after the version call creates the log and fails the new assertion. The final drift case passes, retaining zero scripts reads and empty runner invocations.

### Current verification

Read back `check fix-files: 0 implementation/check-fix-files-1792278106063-895661.log`: `bun test` on the complete shutdown-core and deploy-core test files, **55 pass, 0 fail**, including all new cases and the existing quota projection. This run follows the latest test/helper edits and restoration of deliberate breaks, as recorded in the implementation report. The reviewed commit preserves production code and contains the final tests. No skipped or disabled planned tests were introduced.

Read back `check cheap: 0 implementation/check-cheap-1792278148531-899241.log`, from A's completed green `akrogon verify` on the repaired head. Reused the earlier network proof: only `createShutdownFixture` and its shutdown-only type changed in the shared fixture file, with deploy/network fixture behavior and all production inputs unchanged. No further changes or unresolved concern justified repeating tests or verification. The deliberate-break failures are expected proof, not unexplained red checks.

Repair inspection evidence: `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792278172162-918984.log`, read back with `akrogon log`. It records the complete repair diff, commit trailers, clean worktree and reviewed head.

### Repair Test-Change trailers

The repair commit supplies all three trailers required for the changed existing test paths. Each is accepted against its named brief outcome and F1-F3. No existing expectation was weakened or deleted.

- T5: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts brief done-criteria 2,3: denial case asserts status 401, code 10000 and token redaction on the thrown DeployHalt; adds missing-success and non-array result envelopes`
- T6: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts brief done-criteria 2-4: same denial and malformed assertions; drift case logs every wrangler process via the fixture wrapper`
- T7: `Test-Change: .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts brief done-criterion 4: logWranglerCalls option makes the wrangler wrapper record every spawned argv`

No reusable Nit remains to record. Requested next phase: merge.

## 2026-10-18 merge attempt d67a402b-a6a4-4bf4-9fb3-2818e3368137

Applied stack: account-access plus the 17 members in the prompt. Built-on remote/rebase target: `9b83da420e2fe7f48f7caf998158fcc6227769bb`. Tested top: `8b588ade9a93a17d5c1d6a3aed1505497e9c04fd`. Confirmed clean worktree and exact assigned top before verification. No fetch, rebase, code change or commit by B.

`akrogon verify --attempt d67a402b-a6a4-4bf4-9fb3-2818e3368137` exited 1: `verify merge 8b588ade9a93a17d5c1d6a3aed1505497e9c04fd: red`.

Failing configured command, as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792281808840-2323752.log`, read back with `akrogon log`. The failing nested suite is `hooks:selftest`: 4145 pass, 9 fail. `framework:verify:fast` and `framework:verify` exit 1. No merge receipt is green and nothing was pushed.

### Failure causes

- M1: `handoff-schema-subroutine-contracts > leaf single-entry manifests resolve every touched subroutine declared keys` fails with `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. The stack's cadence-inputs docs commit `f91215017` changes the required input to `network_id`, while the unchanged expectation in `validate-handoff-schema.test.ts` still requires `network_root` across the cadence entries. This is an expectation correction for the owning repair seat, not a merge-seat change.
- M2: eight `unit-outcome-spine.test.ts` cases fail in the satellite-update and rendered-review recordings, stages 1-4. Materialization refuses `seeded file sha mismatch` for `.spec/workspaces/seo/satellite-network/u7-update-net/satellite-network-config.json` and the corresponding `u7-review-net` config. Stack commit `e5c6b1a10` changes those recorded fixture bytes to inline `banned_outbound_domains`; their recorded hashes no longer match. The recorded fixture contract requires reconciliation by its owning repair seat.

Both causes are directly traced to member changes in this stack, so the unrelated-red retry and known-red paths do not apply. A stack with members permits no in-place repair. Following the installed merge-issue Shared endings rule, route through `check.fix --attempt` to record the red batch and restore the holder for its next solo turn.

Trace evidence: `check merge-b-failure-trace: 0 implementation/check-merge-b-failure-trace-1792281823408-2374627.log` records the changed frontmatter, both fixture diffs, their introducing commits and the unchanged test expectations. Completion-owner briefs and issue/epic metadata were gathered before the attempted landing; no completion occurred and no broadcast is due.

Actual phase result: `stack red; holder turn restarts alone`. The command recorded the failed stack and restored the holder instead of moving account-access to check.fix. This pass ends, with the next solo merge turn owned by the command.

## 2026-10-18 merge attempt 39cb3d39-e4d9-40a5-863e-b989e2761bc1

Applied memberless top: `dc1c6286aaba1a799c334d393aaf267ef5e86ec4`, built on `9b83da420e2fe7f48f7caf998158fcc6227769bb`. Confirmed clean worktree, exact assigned top and empty members list. Only account-access's nine changed files are in this attempt. The cadence-inputs changes responsible for the prior stack failure are absent. No fetch, rebase, code change or commit by B.

`akrogon verify --attempt 39cb3d39-e4d9-40a5-863e-b989e2761bc1` exited 0: `verify merge dc1c6286aaba1a799c334d393aaf267ef5e86ec4: green`. Evidence: `verify verify: 0 implementation/check-verify-1792282581826-2380270.log`, read back with `akrogon log`. The configured full `bun run framework:verify` completed its fast and core stages, including browser suites. No advisory failures are configured. No retry or known-red disposition was needed.

Re-read the brief, design, plan, report and both reviews. Gathered the account-access issue brief plus the available sibling briefs and epic context. The epic remains incomplete, so only any completion line actually printed by the landing command will trigger its required broadcast. Ready for `merged --check` and the command-owned push.

`akrogon phase account-access merged --slot B --check --attempt 39cb3d39-e4d9-40a5-863e-b989e2761bc1` returned `ok`. The subsequent landing command exited 0 and printed `moved merged` and `deployed 9b83da420e2f..dc1c6286aaba`. The verified head was pushed and account-access is merged. No `issue complete` or `epic complete` line was printed, so no broadcast was due.
