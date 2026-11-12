# Review B — pages-public-liveness

Date: 2026-11-12
Phase: check.review
Base: `be597f3f52ada2bbd75a888b28b9884eb3e87676`
Reviewed head: `13eb25d5d3909748b42da4fd49df6549083f599f`
Verdict: **fix**

## Scope and grounding

Read the brief, design, plan including implementation notes, implementation report, readiness grants, reference index, skills AREA, liveness.md and url-smoke.md. Reviewed the whole base..head diff and every liveness/smoke callsite. Initial review was blind. No peer review was opened or peer contacted. No code or tests were edited or committed.

The changed public-DNS and pinned-request behavior is documented in liveness.md. url-smoke.md still describes the unchanged manual-redirect verdict correctly, although the plan's additional resolution sentence was not added there. No AREA.md changed, so no changed-AREA path listing applies. No schema, runner configuration, package/lockfile, sibling consumer, or lesson file changed.

## Verification

- Existing configured cheap check: `check cheap: 0 implementation/check-cheap-1794505675877-1495980.log`, read with `akrogon log`; implementation's verify result is green. No reason to repeat the configured suite on unchanged product code. The final commit is a trailer-only empty commit after the reported verified head.
- Fresh final-head run: `check review-b-criteria: 0 implementation/check-review-b-criteria-1794505818149-1519224.log`. Ran locked setup, configured `bun run test:cf-pages-deploy` (196 pass, 0 fail), then `bun test --isolate ./.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts ./.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts` (16 pass, 0 fail). Read back with `akrogon log`. These runs postdate every changed test/helper/fixture. The implementation report's unkept lane/transport summaries now have current kept evidence.
- Contract probes: `check review-b-contracts: 1 implementation/check-review-b-contracts-1794505856795-1526636.log`, read back with `akrogon log`. Three assertions failed on the reviewed head. The first two prove F1/F2. The third is N1. Source is retained in `implementation/review-B-contract-probes.ts`; from this worktree, replay with `akrogon run-check --name review-b-contracts -- bun -e "$(cat /home/ivan/Work/infra/tamdoma/framework/issues/open/public-liveness/pages-public-liveness/implementation/review-B-contract-probes.ts)"`.
- Acceptance detector exercise: `check review-b-c1-break: 0 implementation/check-review-b-c1-break-1794505922853-1529343.log`, read back with `akrogon log`. A disposable preload changed only the in-process real transport's pinnedFetch to `(hostnameUrl, _address, init) => transport.fetch(hostnameUrl, init)`. All three tests named “OS resolver dead” still passed (per-site, pitch, shutdown). The preload was removed by its EXIT trap. See F3.
- Reruns were justified by missing kept criterion evidence and specific timing/detector concerns. No unrelated red, retry, known-red, stopped run, or abandoned capture occurred.
- Grants are empty. This review launched zero covered live or paid operations and created no external resources. All proofs used fakes or local TLS servers. Check-start/end records for the three review commands match their kept logs in issues/timings.jsonl.

## Fixes

### F1 — Settle does not honor its deadline

Location: `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts:73-122`.

Real source: every deploy lane calls resolveLivenessAddresses with the configured settle deadline. Two slow DoH endpoints are explicitly allowed by criterion 2. queryAddresses always passes 5000 ms, receives no deadline or caller signal, and resolveLivenessAddresses checks the deadline only after the request finishes. It also launches another request after sleeping to the deadline.

Observed: a configured 1000 ms deadline with both fetches waiting for their abort signals halted after **5001 ms**. The result can even be accepted after the deadline because positive addresses return before the deadline check. The fixed cap also leaves redirect resolution without the attempt signal the plan requires.

Consequence: liveness and the hash-identical smoke path exceed the promised settle bound and may succeed after expiry. Violates the brief's smaller-of-5-seconds-and-time-left contract, design Timing, criterion 2, and planned per-request-cap proof.

Repair: pass the remaining deadline into each settle request, stop launching after expiry, and carry the caller's attempt signal into outside-settle redirect queries. Add a regression at this boundary with slow resolvers and a short real deadline. Existing tests inject instant completed outcomes and never assert the remaining-time cap.

### F2 — A completed type still waits for redundant resolver work

Location: `.claude/skills/_shared/libraries/cf-transport/transport.ts:91-110`.

Scenario required by the shared query contract: request A and AAAA from two resolvers. Resolver 1 returns A immediately, both AAAA requests finish with no answer, and resolver 2's A hangs. Every requested type already has its final result, but positive.size is 1 while types.length is 2, so the global loop waits for the redundant A request.

Observed: the query returned after **400 ms**, exactly the hung request's cap, despite having the positive A and both terminal AAAA outcomes immediately.

Consequence: a supported mixed-type query inherits delay from a resolver whose type already has a winning positive. Violates the brief's first-positive-per-type/no-wait contract, design Query contract, criterion 2, and D1. This is an explicit contract scenario, not a claim of a production incident.

Repair: finish each type independently after its first positive or after all that type's requests finish, then join those final type results. A positive type's redundant requests must not hold the result. Add the reproducer as a regression.

### F3 — Criterion 1's hostname-fetch failure is not tested

Locations: `test/deploy-core.test.ts:43-61,1005-1049`, `test/shutdown-core.test.ts:26-43,96-102`, and network offline-seam coverage under `.claude/skills/dev-cf-pages-deploy/`.

Criterion 1 explicitly requires successful deploys while direct hostname fetching fails, with every page request avoiding OS resolution. The laneFetch doubles translate pinned address URLs but also accept bare hostname URLs through the unchanged inner serving fake. The shutdown test's lookupImpl is not changed to a throwing tripwire. The network preload intentionally serves hostname URLs, so its zero-unmatched result cannot independently establish the real pinned boundary.

Detector evidence: replacing real pinnedFetch with direct hostname transport.fetch still leaves all three new “OS resolver dead” tests green. The standalone pinnedFetch TLS test proves the helper, but cannot catch a consumer switching back to unpinned transport.fetch.

Consequence today: no lane acceptance proof catches the original #608 stall being moved from settle to the liveness GET or smoke. Blocks criterion 1 under the missing-done-criterion-test rule.

Repair/handoff: the existing lane runner and fetch doubles can run this case. Make the required per-site, pitch, shutdown, and network evidence reject direct page-hostname requests while allowing DoH and proven pinned requests. Show that bypassing pinning makes the detector red and that the repaired path passes. This is a missing case using existing machinery, for A under the repair split.

### F4 — Criterion 2 has no successful AAAA-result proof

Location: `.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts:94-106` and its recorded AAAA fixture.

Criterion 2 explicitly requires A and AAAA each to keep its own answer. The sole mixed-type test makes AAAA hang and asserts only that a type-28 outcome exists. No test feeds a successful type-28 reply or asserts positive.get(28). The recorded cloudflare-example.com-AAAA.json fixture is unused.

Consequence today: deleting successful AAAA answers from the result would leave every existing case green, so the named multi-type outcome is unproven. This blocks the explicit criterion, independently of F2's scheduling defect.

Repair/handoff: use the existing fixture/query runner to return positive A and AAAA independently, assert both typed address lists, and demonstrate that dropping the AAAA positive makes the case red. This is a missing case using existing machinery, for A under the repair split.

## Nits

### N1 — Liveness ignores the injected page fetch

At liveness/index.ts:133, pinned always comes from deps.pinned or transport.pinnedFetch. deps.fetch feeds DoH only. A probe supplying deps.doh plus a successful deps.fetch made zero injected page calls and one global call, then halted LIVENESS_CHECK_FAILED. This differs from plan D3 and from url-smoke's injected fetch behavior.

Deferred because all current production callsites use default dependencies, and the current liveness tests override global fetch or deps.pinned. The probe alone does not establish a current integration that uses deps.fetch for page requests. A traced current caller relying on that injection, or a criterion explicitly naming that call, would promote it to a Fix. No new test or issue requested for this Nit.

## Test-Change trailer audit

The path rule in /home/ivan/Work/infra/akrogon/src/test-files.ts matches test directories and *.test.* names. The following trailers occur in base..HEAD:

- `779423a323` Test-Change: .claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts transport object gains queryDns/pinnedFetch and drops lookup; adds the criterion-6 production-source scan.
- `779423a323` Test-Change: .claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts new file covering DoH parse/merge and the real-boundary pinned fetch with a local test CA.
- `779423a323` Test-Change: .claude/skills/_shared/libraries/cf-transport/test-fixtures/doh/ byte-identical copies of the eight recorded DoH bodies plus CAPTURED from issues/chart/deploy-lane/fixtures/.
- `779423a323` Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts fake fetch wrapped in a lane seam (DoH answers, Host-keyed pinned GETs); lookup mock becomes a tripwire; adds the three C1/C5 criterion cases.
- `779423a323` Test-Change: .claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts same lane seam and tripwire; adds the shutdown C1 case.
- `779423a323` Test-Change: .claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts probes switch from lookup to queryDns/pinnedFetch; unmatched count drops to the fetch case.
- `779423a323` Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts adds the spawned hash-identical NXDOMAIN -> LIVENESS_SETTLE_TIMEOUT case.
- `779423a323` Test-Change: .claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts rewritten to deps.doh/pinned seam with per-resolver, per-type, failover and redirect-hop cases.
- `779423a323` Test-Change: .claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts serving-emulation gets explicit deps; adds addresses, settle-once and settle-timeout cases.
- `33d76ac054` Test-Change: .claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts real output: hung-resolver outcome stays pending by design; serverName unobservable in Bun https.
- `33d76ac054` Test-Change: .claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts real output: source scan matched its own test file title.
- `33d76ac054` Test-Change: .claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts real output: resolveNs records kind dns, only lookup detail is gone.
- `9a8565431e` Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts real output: the fixture's 5s settle budget raced the test timeout.
- `13eb25d5d3` Test-Change: .claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts test-side harness under test/: gains the DoH answer branch, controls.doh and the queryDns/pinnedFetch registration; lookup member deleted per plan D4.

Judgment: the initial test changes replace the removed lookup contract with public DoH/pinning and preserve the prior status/title, retry, redirect, smoke, and deploy-state assertions. Their source is brief criteria 1–6 and #608. The fixture trailer refers to new recorded inputs, not changed old expectations. The source-scan exclusion corrects its self-match. The no-wait outcome correction agrees with first-positive semantics. Removing SNICallback observation leaves the real hostname-certificate/CA/port matrix as the TLS proof. Keeping resolveNs DNS records is required by the locked purchase-lane exclusion. The zero-second NXDOMAIN fixture change corrects a test-budget race without changing the required halt. The final offline harness trailer describes an actual test-side seam change, although its D4 pointer should read D7. None of these changes skips or disables a planned test. F3/F4 identify the substantive proof gaps.

The implementation used the repository's configured --isolate runner rather than the plan's plain grouped bun-test invocations. It runs the same planned files and additional existing lane tests, without filtering or disabling cases. The report does not record the old/new command and deliberate-break equivalence guard required by plan.synthesis. A should complete that correction record with the current criterion evidence while repairing F3/F4. Do not treat the existing green count as proof of their missing outcomes.

## Operator actions

None.

## Requested disposition

check.repair, verdict fix. B can repair F1/F2. F3/F4 are missing acceptance cases for the existing runner and must be handed to A by the repair seat. No code changes were made during this review.


## check.repair — 2026-11-12

Start: `13eb25d5d3909748b42da4fd49df6549083f599f`.
Handed-off head: `cce1e0217fa68f27d0a86f58220edca95bc4f218`.
Both initial reviews, the current brief/design/plan/report, and skill references were reread. References below distinguish A-F1 from B-F1. No grants, covered live operations, paid calls, or operator actions apply.

### Repaired B-F2

- Reproduction commit: `acc77c27cd`, one new case in doh-pinned.test.ts using the existing real query boundary, recorded A fixture, empty AAAA replies and a hanging redundant A request. Its Test-Change trailer cites B-F2 and brief criterion 2.
- Red: `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1794506136005-1711608.log` (8 pass, 1 fail). The query waited 150.81 ms and included the redundant resolver's timed-out A outcome.
- Fix commit: `7f61c7ddbf`. Once a type has a winning positive, remove that type's other requests from the pending race. Other types still finish independently. The in-flight fetches retain their existing caps and handled outcomes.
- Green: `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1794506157360-1723430.log` (9 pass, 0 fail). The reproducer completed in 0.46 ms. The pre-existing planned DoH and real TLS cases, which B did not author, also pass.
- Each log was read with `akrogon log`. No change to a recorded fixture or old assertion was needed.

### A-F1 dismissed after tracing its caller

The reported skip-follow-up path cannot reach finishLivenessFollowUp with run.skipLiveness set. existingSkippedDeployLog in subroutines/validation/preflight/index.ts:186 returns null for run.skipLiveness or run.dryRun, and runSingleSiteDeploy:544-545 calls the follow-up only when that helper returns a log. The same guard exists at the reviewed base. Thus a follow-up always has real liveness addresses, and no reachable production call passes the claimed empty list into smoke.

I initially attempted the reported repair before inspecting that guard. A two-run reproduction actually halted LEDGER_STATE_CONTRACT_VIOLATION before the follow-up, not URL_SMOKE_FAILED:
- `check repair-a-f1-red: 1 implementation/check-repair-a-f1-red-1794506179167-1729836.log`.
- `check repair-a-f1-green: 1 implementation/check-repair-a-f1-green-1794506196268-1736526.log` was also red for that same reason. The label does not imply a passing result.

Both logs were read with `akrogon log`. The unneeded product guard was removed without committing it. Commit `9df00083a0` added the attempted reproduction, and `cce1e0217f` removes exactly that new case, citing the upstream exclusion in its Test-Change trailer. Their net test diff is empty. This does not remove an old regression test or change a prior assertion. A-F1 has no remaining realistic source, so no fallback or broader skip behavior was added.

### Current proof results

`check repair-b-final: 0 implementation/check-repair-b-final-1794506274579-1762764.log`, read with `akrogon log`, on handed-off head `cce1e0217f`:

- Locked setup completed, then configured `bun run test:cf-pages-deploy`: 196 pass, 0 fail.
- `bun test --isolate ./.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts ./.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts`: 17 pass, 0 fail.
- Installed tsc with strict/noEmit and the repository's Bun/bundler options on transport.ts: exit 0.
- Installed Biome lint on transport.ts and doh-pinned.test.ts: exit 0, advisory diagnostics only.

These runs postdate the final product/test/helper inputs and rerun the existing criterion 1–6 cases affected by the shared transport change, including the planned proofs B did not write. Their green results do not close the missing acceptance cases below. No schema, package, lockfile, documentation, or runner configuration changed. No stopped or abandoned runs occurred. The final net diff is only the B-F2 reproduction and transport fix. No verify/merge checks ran because this pass hands work to check.fix.

### Handed to A

- **B-F1:** exception: correcting existing test expectations. Strictly halting at the settle deadline conflicts with the current per-site success test at deploy-core.test.ts:1005-1016, which sets liveness_settle_timeout_sec = 0 and then requires success. The current zero-budget liveness tests also require completed resolver errors despite an already-expired deadline. A must reconcile those expectations with the brief's deadline contract, repair remaining-time caps/no launches or success after expiry, carry the attempt signal through redirect resolution, and add the short-deadline regression using the existing liveness test runner. B made no deadline product or expectation change.
- **B-F3:** exception: criterion 1 lacks a case the existing lane runner/fetch doubles can run. Add direct-hostname failure evidence for network, per-site, pitch and shutdown, and show the existing pinning-bypass detector goes red.
- **B-F4:** exception: criterion 2 lacks a case the existing dohFetch/query runner can run. Feed the recorded successful AAAA fixture beside A, assert both positive lists, and show dropping AAAA fails the case.
- **Proof-command correction:** exception: plan.synthesis assigns command corrections to A. Record the plan's original commands, configured --isolate replacements, reason, same-case mapping and deliberate-break evidence in implementation/report.md beside the criteria, as requested in the initial B review.

B-N1 remains a non-blocking Nit with its original missing-source explanation. No Nit was promoted or implemented. No reusable lesson was added during this pass.

Disposition: request check.fix for A. B-F2 is repaired, A-F1 is disproven, and the listed handoffs remain open.


## check.review re-check — 2026-11-12

Prior reviewed base/head: `be597f3f52ada2bbd75a888b28b9884eb3e87676..13eb25d5d3909748b42da4fd49df6549083f599f`.
Current base/head: `ee56902b25443fecdbceacfdf2300057f65a4b4e..01606f568da1995b7b8ec4ff90af9ab869ba5184`.
Verdict: **fix**.

### Scope and refresh judgment

Reread the skill references, brief, design, plan and implementation report. Computed the required range-diff rather than treating main's commits as repair:
`check review-b-repair-range: 0 implementation/check-review-b-repair-range-1794506794372-1879615.log`, read with `akrogon log`.

All seven initially reviewed commits compare equal after the refresh. B's previous repair and cancelled attempted test also compare unchanged. The four new A commits are 501d866e94, 86f37e2f72, a559926243 and 01606f568d. Inspected those changes and their affected live callers. No conflict resolution or main commit needed review. No product/test files were edited or committed in this re-check.

Read the existing liveness.md behavior description. No new documented feature changed, and no AREA, schema, package, lockfile or lesson file changed. The new attempt timeout implementation conflicts with the existing documented address failover, as F5 details.

### Earlier findings

- **B-F1 remains partly open.** Positive deadlines now cap requests and prevent a second launch after sleeping to expiry. The zero-deadline exception below still violates the original requirement. Redirect queries now receive a caller signal, but its new lifetime introduces F5.
- **B-F2 stays closed.** The pending race still removes redundant work for a resolved record type, and its regression passes.
- **B-F3 closes.** Per-site, pitch and shutdown assert zero direct hostname page requests. The network run asserts pinned-channel records. The new instrumentation detects bypasses, as the deliberate-break result below proves.
- **B-F4 closes.** The recorded successful AAAA fixture is used, both typed positives are asserted, and deleting AAAA turns the new case red.
- **A-F1 stays dismissed.** The unchanged existingSkippedDeployLog guard excludes skip/dry-run before the follow-up.
- **Proof-command correction closes.** The report records old grouped bun-test commands, configured --isolate replacements, the unchanged file/case scope and reason. The full current run plus B's actual deliberate-break runs below supply the equivalence evidence the report's assertions alone lacked.
- **B-N1 stays a Nit.** No repair adds a current production caller depending on injected liveness page fetches.

### Verification evidence

All listed output was read back with `akrogon log`.

- `check review-b-current: 0 implementation/check-review-b-current-1794506899697-1882189.log`: locked setup, configured test:cf-pages-deploy (199 pass), then isolated cf-transport tests (18 pass). All 217 tests pass on 01606f568d after the latest test/helper changes. This does not cover the failing scenarios below.
- `check cheap: 0 implementation/check-cheap-1794506755531-1868610.log`: current implementation's required cheap-check evidence, consistent with its reported green verify on 01606f568d. No code change or concern justifies rerunning that suite.
- `check review-b-deadline-before: 1 implementation/check-review-b-deadline-before-1794507040516-1891338.log`: ran A's current deadline regression against the pre-A liveness module from 4f72b9ce42, with imports redirected into a disposable local module copy. It failed with two launches instead of one, matching A's claimed red. The same case passes in review-b-current.
- `check review-b-pinning-break: 1 implementation/check-review-b-pinning-break-1794506959035-1886947.log`: disposable preload replaced real pinnedFetch with direct hostname transport.fetch. All three “OS resolver dead” lane cases failed their directPageCalls assertions, whereas the same bypass passed in the initial review.
- `check review-b-aaaa-break: 1 implementation/check-review-b-aaaa-break-1794506958853-1886985.log`: disposable preload removed positive type 28 from the actual query result. The new successful-AAAA case failed on positive.get(28).
- `check review-b-round: 1 implementation/check-review-b-round-1794506881937-1882152.log`: real loopback TLS failover probe on current code, described in F5.
- `check review-b-round-before: 0 implementation/check-review-b-round-before-1794506924598-1886527.log`: the identical TLS probe passes against the pre-A liveness module from 4f72b9ce42, with only its relative import paths rewritten.
- `check review-b-zero: 1 implementation/check-review-b-zero-1794507057827-1891883.log`: zero-budget probe observed one query, cap 1 ms and success. This confirms the remaining B-F1 branch.

Every dependency-using probe ran locked setup first. Intentional detector/old-code failures are not unrelated base reds and need no known-red retry. There were no stopped or abandoned runs. The TLS probe closes both local servers, destroys retained sockets and removes its temporary certificate directory in finally. Disposable module copies and preloads were removed. Its replayable source remains at implementation/review-B-round-probe.ts. All runs were local/offline. Empty grants mean zero covered live or paid launches, and no operator action applies.

### B-F1 — zero budget still launches and can succeed

Location: `subroutines/validation/liveness/index.ts:114-134`.

This is the unresolved portion of the original finding and handoff, not a newly widened scope. satellite-network-config.schema.json:565-568 explicitly permits zero. The existing per-site criterion case configures zero and still expects success.

The repair preserves that expectation through three branches: first bypasses the expiry check, Math.max(remaining, 1) manufactures a positive budget, and settleTimeoutSeconds <= 0 bypasses the post-query deadline check. The observed zero-budget probe returned `{"configuredDeadlineMs":0,"launches":1,"caps":[1],"result":"success"}`.

Consequence: a valid expired configuration still launches DNS work and may pass liveness, contrary to the original no-launch/no-success-after-expiry requirement and the brief's smaller-of-5-seconds-and-time-left cap. A negative result is not required to reach the final halt before the positive return. This blocks original B-F1 and criterion 2.

The previous handoff explicitly assigned the contradictory zero-timeout expectations to A. Those expectations were left unchanged, so this repair did not remove the failure mechanism. A must reconcile them with the locked deadline result rather than retaining a first-round exemption. The existing liveness/lane runners can prove it.

### F5 — a stalled address consumes every later address's timeout

Introduced by `a559926243`, at `subroutines/validation/liveness/index.ts:163-178`.

Criterion 4 requires an attempt to try the returned addresses and succeed when another address serves, including with liveness_check_attempts = 1. The new single attemptSignal is created before the sequential address loop. If the first address consumes its timeout, every remaining pinnedFetch receives an already-aborted signal.

The real-boundary probe uses a local TCP listener on 127.0.0.2 which accepts but cannot complete TLS, followed by a TLS server on 127.0.0.1 with the hostname certificate and caller CA, both on the same port. A direct control reaches that serving address with 200. DoH supplies those two addresses in order. With one attempt and a 1-second timeout:
- Current 01606f568d: LIVENESS_CHECK_FAILED after 1001 ms, serving address hits = 0.
- Pre-A 4f72b9ce42: success after 1001 ms, serving address hits = 1.

The probe exercises the criterion's failing-TLS-address/serving-address outcome using the real transport and local certificates. It needs no production incident to establish the named scenario. It is not a missing-runner finding.

Consequence: one unresponsive TLS edge now prevents a serving edge from being reached. The repair reintroduces the single-address failure that criterion 4 and the bounded-round design explicitly remove. Existing fake failover tests throw immediately on the first address and cannot expose consumed timeout budget.

Repair must retain bounded redirect resolution while allowing the remaining candidates a usable request budget. Add this fail-before/pass-after regression at the existing TLS boundary. No locked decision or new live operation is needed.

### Repair trailer audit

The unchanged initial trailers retain their prior judgment via range-diff. Added-commit trailers follow; paths under test/ and *.test.* match src/test-files.ts. B's reproduction/removal pair has no net deploy-core test change and retains the upstream-guard reason already recorded.

- `00739442df` Test-Change: .claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts B-F2, brief criterion 2: a positive A and completed empty AAAA answers must not wait for the remaining A resolver.
- `be743f5596` Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts A-F1: rerunning the saved LIVENESS_SKIPPED deploy with the same skip flag must preserve the halt and staged deploy without page requests.
- `4f72b9ce42` Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts remove the A-F1 reproduction added in 9df00083a because existingSkippedDeployLog excludes run.skipLiveness before the follow-up, unchanged at the base and reviewed head.
- `501d866e94` Test-Change: .claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts review-B F4: criterion 2 lacked a successful AAAA case; added one case, no existing expectation changed.
- `86f37e2f72` Test-Change: .claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts review-B F1: deadline cap and post-expiry launch were unproven; added one regression case and one signal assertion, no existing expectation changed.
- `01606f568d` Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts review-B F3: lane seam counts direct page requests; C1 cases assert zero; lookupImpl throws by default; adds the detector case.
- `01606f568d` Test-Change: .claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts review-B F3: same direct-request counter and assertion; lookupImpl throws by default.
- `01606f568d` Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts review-B F3: adds the live-run every-page-pinned case.
- `01606f568d` Test-Change: .claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts test-side harness: pinnedFetch flags the next world request so calls.jsonl can prove pinning.

Judgment: the new tests and signal assertion cite B-F1/F3/F4 and preserve prior assertions. The throwing lookup defaults are justified by criterion 1. The offline pinned flag exposes the channel without changing production hostname handling. No assertion, fixture, test invocation, or runner was disabled or filtered in the acceptance run. The detector probes deliberately filter only the affected cases and do not replace that full run.

Operator actions: none.
Requested disposition: check.repair, verdict fix, for residual B-F1 and new F5.


## check.repair — 2026-11-12, F5

Start/rejected head: `01606f568da1995b7b8ec4ff90af9ab869ba5184`.
Handed-off head: `2716b18b0d8fc20c9e27f10268f137bffc9cfa2b`.
Base unchanged: `ee56902b25443fecdbceacfdf2300057f65a4b4e`.

Reread the skill references, current brief/design/plan/report and latest re-check findings. This pass repairs F5 and hands residual B-F1 to A under the test-expectation exception. No operator action, paid call, external fixture, or covered live operation applies.

### F5 repaired

- Reproduction commit: `7e60834e10`. Added one regression to doh-pinned.test.ts, reusing its existing local TLS server/CA helper. A real TCP listener accepts but stalls TLS on 127.0.0.2, followed by the serving TLS address 127.0.0.1 on the same port. One liveness attempt must return 200/title and the server must see the hostname Host header. Only DNS answers are injected; page connections use real pinnedFetch. Its Test-Change trailer cites F5 and criterion 4.
- Red: `check repair-b-f5-red: 1 implementation/check-repair-b-f5-red-1794507232032-1903008.log`. The new case halted LIVENESS_CHECK_FAILED after 1114 ms. The other 10 cases passed. This run preceded any product change.
- Fix commit: `2716b18b0d`. Give every candidate GET a fresh timeout signal, and give each redirect DNS query its own bounded caller signal. Remove the shared attemptSignal. A timed-out candidate can no longer cancel its siblings. The finite address list, redirect limit and per-request caps still bound the round.
- Green: `check repair-b-f5-green: 0 implementation/check-repair-b-f5-green-1794507260270-1907501.log`. The TLS regression reached the serving address after 1049 ms. All 22 transport/liveness cases passed, including the pre-existing failover, attempt-exhaustion, deadline and redirect-signal proofs B did not write.
- Both logs were read with `akrogon log`. No old assertion, recorded fixture or expectation changed.

Why the previous repair missed: a559926243 bounded redirect resolution by sharing one signal across the entire sequential address loop. Its existing failover fake rejected immediately, so no case exhausted the first candidate's timeout. Search for every shared signal and timeout in liveness/index.ts and url-smoke/index.ts found both liveness consumers of attemptSignal (GET and redirect DNS), now repaired. URL smoke already creates its timeout inside each candidate request. No other shared attemptSignal remains on those paths.

### Final verification

`check repair-b-f5-final: 0 implementation/check-repair-b-f5-final-1794507304762-1918103.log`, read with `akrogon log`, on committed head 2716b18b0d:

- Locked setup, then configured test:cf-pages-deploy: 199 pass, 0 fail.
- Isolated cf-transport and doh-pinned suites: 19 pass, 0 fail.
- Strict noEmit tsc on the changed production liveness module: exit 0.
- Installed Biome lint on the changed production/test files: exit 0, advisory diagnostics only.

All 218 tests ran after the final code/test changes. This reruns every existing criterion proof affected by liveness plus the changed TLS test file, including planned proofs B did not author. The new test closes its sockets and both listeners in finally; its existing afterEach removes the certificate files. No stopped, abandoned, inconsistent, or unrelated-red run occurred. Net scope is the F5 reproduction and timeout repair only. No schema, documentation, package, lockfile or runner configuration changed. No verify/merge suite ran because this pass hands off to check.fix.

### Handed to A

- **B-F1:** exception: correcting existing test expectations. The latest review's valid zero-budget case still launches a query with a manufactured 1 ms cap and may succeed. The previous repair retained three exemptions in resolveLivenessAddresses: !first bypass, Math.max(remaining, 1), and settleTimeoutSeconds <= 0 on the positive return. The search confirms they all remain in the shared resolver used by liveness and the no-liveness smoke path. A must remove that zero-budget behavior and reconcile all affected existing zero-timeout fixtures/assertions with the locked deadline contract, including per-resolver “no answer before deadline” details when nothing was launched. Use the existing liveness/deploy/smoke runners. No design or scope change is needed. B did not alter its product branch or its expectations.

B-F2/F3/F4 remain closed and A-F1 remains dismissed. B-N1 stays deferred on its original missing-source basis. No Nit was promoted or implemented, and no reusable lesson was added in this handoff pass.

Disposition: F5 repaired. Request check.fix for residual B-F1.


## check.review final re-check — 2026-11-12

Prior reviewed base/head: `ee56902b25443fecdbceacfdf2300057f65a4b4e..01606f568da1995b7b8ec4ff90af9ab869ba5184`.
Current base/head: `ee56902b25443fecdbceacfdf2300057f65a4b4e..32a453bde010230f3d376fb656242ae1474366d0`.
Verdict: **nits**. No blocking findings.

### Scope

Reread the skill references and current brief/design/plan/report, including the latest check.fix entry and proof-command correction. Reviewed the repair commits only: B's already-proven F5 reproduction/fix and A's e318e1a1e4/32a453bde0 deadline repair. The base stayed unchanged.

`check review-b-final-range: 0 implementation/check-review-b-final-range-1794507624470-1960317.log`, read with `akrogon log`, confirms all 15 previously reviewed commits remain equal, followed only by those four additions. No main commit or conflict resolution was reviewed as repair.

Read liveness.md again. No documented behavior was changed by these repairs; they restore its deadline and failover guarantees. No AREA, schema, package, lockfile, documentation or lesson file changed. No product/test file was edited or committed during this re-check.

### Findings resolved

- **B-F1 closed.** The resolver checks remaining time before every launch, uses min(5 seconds, remaining) without a floor, and accepts positives only within the deadline. The first-round and zero-budget success exemptions are gone. Before any query, each resolver/type has a “no answer before deadline” detail. The existing schema permits zero, which now halts before DNS or page requests.
- **F5 closed.** Each candidate GET and redirect DNS request keeps its own bounded signal. The real stalled-TLS/serving-TLS regression remains present and passes on the final head.
- **B-F2/F3/F4 and the proof-command correction remain closed.** Their repaired code/assertions are preserved and current tests pass.
- **A-F1 remains dismissed** by its unchanged caller eligibility guard.

A's expectation changes cite the original B-F1 deadline requirement. Giving the successful lane a positive budget preserves its success outcome and dead-OS-resolver proof. Using positive budgets for the SERVFAIL/NXDOMAIN polling cases preserves the actual failure/error-message coverage. Requiring zero DoH calls for expired-budget halt cases corrects their old contradictory expectations. No previous test was removed, filtered, skipped or disabled.

### Verification

All output below was read back with `akrogon log`.

- `check review-b-final: 0 implementation/check-review-b-final-1794507646598-1960284.log`: locked setup, then configured test:cf-pages-deploy (200 pass, 0 fail) and isolated cf-transport/doh-pinned suites (19 pass, 0 fail). All 219 tests run on final head 32a453bde0 after the latest test/helper changes. This includes all six criteria's existing cases, the new zero-budget case and real TLS timeout failover.
- `check review-b-zero-before-final: 1 implementation/check-review-b-zero-before-final-1794507668801-1966042.log`: A's exact new zero-budget case, using the previous 2716b18b0d product module in a disposable copy, fails because one query launches instead of zero. The same case passes on the current head. Only import paths were rewritten in the copy. This supplies kept fail-before/pass-after evidence for the final B-F1 repair.
- `check cheap: 0 implementation/check-cheap-1794507549058-1946742.log`: current A verify evidence, read back, matching the report's green receipt on 32a453bde0. No code changed during this review, so no repeat of the required suite was needed.
- The proof-command correction retains the prior same-file/case mapping and actual pinning/AAAA deliberate-break receipts. No runner or test selection changed in the final acceptance run.

The old-head red above is intentional regression evidence, not an unrelated current red. No retry/known-red judgment, abandoned capture, stopped run, operator action, or missing environment value applies. Grants remain empty and this pass launched no covered live or paid operation. Local test TLS resources and disposable copies/preloads were cleaned up by their existing finally/afterEach handlers.

### Nit disposition

**B-N1** remains the previously recorded, non-blocking discrepancy in the unused liveness deps.fetch page override. No current production caller uses that override, no repair changed it, and its promotion still requires the traced consumer evidence recorded in the initial review. It is a leaf-local dormant interface concern, not a reusable lesson mechanism. The general source requirement is already in check-issue's Fix/Nit rule, so no duplicate lesson or speculative issue was added. No other reusable Nit is held.

### Repair Test-Change audit

Earlier trailers retain their recorded judgment through the equal range-diff. The new trailers since the prior reviewed head are:

- `7e60834e10` Test-Change: .claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts F5 and brief criterion 4: one liveness attempt must reach a serving TLS address after another address times out; reuse the real TLS fixture and caller CA.
- `e318e1a1e4` Test-Change: .claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts review-B residual F1: zero-budget exemptions violated the deadline contract; re-set budgets and add the no-launch case.
- `e318e1a1e4` Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts review-B residual F1: success case needs a positive settle budget; NXDOMAIN cases assert zero DoH calls.
- `e318e1a1e4` Test-Change: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts review-B residual F1: NXDOMAIN case asserts no DoH fetch is recorded.

Judgment: B's new TLS case is the single F5 reproduction and uses the existing real TLS helper. A's three changed old test files cite B-F1 and the locked zero-deadline result. Their changes preserve the relevant success, failure, ledger and hostname-resolution checks while correcting the expired-budget behavior. All paths match src/test-files.ts. No changed fixture or disabled runner needs a separate disposition.

Operator actions: none.
Requested disposition: merge, verdict nits. No Fix remains.


## merge — 2026-11-12

Attempt: `d5e9ce41-7932-4d3b-a615-70f67692318d`.
Wake: red, verify run `a05a9e8c-f859-49a5-99a5-968470d18b27`.
Applied top/rejected head: `32a453bde010230f3d376fb656242ae1474366d0`.
Rebase target: `ee56902b25443fecdbceacfdf2300057f65a4b4e`.

Verified the batch still belongs to this seat, the worktree was clean at the recorded top, and origin/main equals the recorded base. No fetch, rebase or direct push was run.

The land command's exact failed merge command was `bun run framework:verify`:
`check verify: 1 implementation/check-verify-1794508279690-1982731.log`.
Read its logs with `akrogon log`. The runner completed normally. Its only failing test was `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names`, reporting `unwired: [".claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts"]`; hooks:selftest otherwise had 5082 passes. The new test file is in this leaf's diff, so this has a direct leaf cause and does not take the unrelated-red retry/known-red path.

Mechanical repair: `bd8612ce1088177a70dd08f351ae9d4925704001` appends that existing test file to the existing isolated test:cf-pages-deploy script in package.json. This restores required full-verification coverage without replacing any planned proof invocation, changing an expectation or introducing a runner. package.json does not match src/test-files.ts, so no test-file trailer is required for that commit.

`check merge-wiring: 0 implementation/check-merge-wiring-1794508451322-2270408.log`, read with `akrogon log`: the exact failing verify-aliases test now passes (29/29 in its file), and the expanded deploy script passes 211 tests across 12 files.

Started the required `akrogon verify --attempt d5e9ce41-7932-4d3b-a615-70f67692318d` on committed repaired head bd8612ce1088177a70dd08f351ae9d4925704001. Full merge result pending.


### Repaired-head full run and unrelated-red retry

`akrogon verify --attempt d5e9ce41-7932-4d3b-a615-70f67692318d` completed red on bd8612ce1088177a70dd08f351ae9d4925704001:
`verify verify: 1 implementation/check-verify-1794508972882-2275132.log`.
Receipt run: `01606647-6c85-42bf-919d-b9a6b574041e`. Its exact command is still `bun run framework:verify`.

Read back with `akrogon log`. The formerly failing verify-aliases coverage guard now passes, and the expanded deploy/transport lane passes all 211 tests in the full run. Different failures appeared in unmodified suites:

- test:playback-probe: four named cases failed because blepsis reported its runtime directory missing under /run/user/1000.
- hooks:selftest: nine scratch-writer-isolation cases failed after scandir reported an ENOENT scratch directory.
- test:meta-content-coverage: “bounded remote renditions and width-srcset fallbacks are not flagged” failed after Chromium could not create its socket directory / ProcessSingleton.

The test runner completed by its own verdict. The leaf diff changes none of the failing suites or their browser/scratch helpers, and the scoped runner repair only adds this leaf's local DoH/TLS cases to an existing isolated test process. There is no plausible leaf cause for disappearing unrelated runtime directories. No further product or runner edit was made.

Applied the lifecycle unrelated-red rule: one retry of the same `akrogon verify --attempt d5e9ce41-7932-4d3b-a615-70f67692318d` on unchanged bd8612ce1088177a70dd08f351ae9d4925704001 is running. Its result remains pending.


### Merge retry result — F6, expectation correction for A

Attempt remains `d5e9ce41-7932-4d3b-a615-70f67692318d`.
Rebase target: `ee56902b25443fecdbceacfdf2300057f65a4b4e`.
Tested/rejected head: `bd8612ce1088177a70dd08f351ae9d4925704001`.
Retry receipt: `2bc6bfed-25d5-4cfc-9726-847f0eb23090`.

Exact rerun: `akrogon verify --attempt d5e9ce41-7932-4d3b-a615-70f67692318d`.
Exact failing configured command: `bun run framework:verify`.
Result: `verify verify: 1 implementation/check-verify-1794509544328-2556364.log`, read back with `akrogon log`. The full command completed by its own verdict.

The unrelated playback, scratch-writer and meta-content failures from the preceding repaired-head run did not recur. They are inconsistent observations, not evidence of a known-red base failure, and were not filed as such. The retry instead failed on a leaf-owned test, so known-red is inapplicable to this new failure.

**F6 — successful AAAA case assumes Cloudflare wins the concurrent A race.**

Actual failing test: `a successful AAAA reply lands in its own positive beside A`, at `.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts:134`. The full deploy/transport lane reports 210 pass, 1 fail.

Observed expected A list: `["104.20.23.154", "172.66.147.243"]`.
Observed actual A list: `["172.66.147.243", "104.20.23.154"]`.

The actual list is exactly the committed google-example.com-A.json reply. Both A resolvers are launched concurrently, and the brief/plan D1 requires the first settled positive for that type to win. The test asynchronously reads both recorded bodies but requires only Cloudflare's ordering. When Google's read wins, correct product behavior fails the assertion. The AAAA-positive requirement itself is not the failure.

Real source/consequence: this attempt's required full repository verification, on the recorded head above, failed because normal concurrent fixture scheduling selected the other supported resolver. This is a reproducible test-contract defect with representative real runner output, not a hypothetical timing concern. It blocks the required merge check.

This needs an expectation correction, which the merge seat cannot make. Keep the recorded bodies unchanged and preserve the per-type positive assertions. A should reproduce with Google winning the A request, then accept the outcome the first-positive contract permits rather than imposing resolver preference.

The narrow reproducing command for A's run-check is `bun test --isolate --test-name-pattern "a successful AAAA reply lands in its own positive beside A" ./.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts`; the race may need deterministic scheduling of the existing recorded replies to expose the already-observed Google-first outcome. Do not rerun the whole merge suite in check.fix. Record fail-before/pass-after for the corrected expectation and retain all typed positive coverage.

The mechanical coverage-wiring commit bd8612ce1088177a70dd08f351ae9d4925704001 remains. No subsequent code or expectation change was made. No push or merged check ran because the required full check is red. No operator action or external resource cleanup is needed.

Requested disposition: check.fix for F6 under this attempt. B-F1/F2/F3/F4/F5 remain closed; A-F1 remains dismissed.

Exact failing child invocation from package.json: `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts ./.claude/skills/dev-cf-pages-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts ./.claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts ./.claude/skills/dev-cf-pages-deploy/test/subroutines/prep/pick-hosting-account.test.ts ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts ./.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts`.


## check.review after F6 repair — 2026-11-12

Base: `ee56902b25443fecdbceacfdf2300057f65a4b4e`.
Prior merge-rejected head: `bd8612ce1088177a70dd08f351ae9d4925704001`.
Reviewed head: `a45ba4b6f25fc03f1c966e9bdf9e3fce91df9a51`.

Re-read the skill and its references, brief, design, plan and implementation report. This pass reviews only bd8612ce10..a45ba4b6f: one test assertion and its explanatory comment. There was no branch refresh in this repair, so a range-diff is unnecessary. The worktree is clean. Product code, recorded bodies, runner selection and earlier criteria proofs are unchanged. No AREA.md changed. The live liveness documentation still states first-positive-per-type resolution; no documented behavior changed.

### F6 disposition and evidence

**F6 closed.** Both recorded A replies contain exactly the same two addresses in opposite order. The replacement assertion requires both addresses and length two, so it accepts either supported first-positive result while rejecting a missing, extra, duplicated or wrong address. The exact AAAA assertion remains, retaining criterion 2's independent positive-type coverage. Neither queryDns nor the fixture bodies changed. This is the smallest correction to the expectation contradicted by the real required merge run, not a resolver-preference change or lost coverage.

The report records the rejected full command `bun run framework:verify`, its failing title and Google-first output, rejected base/head, the exact narrow reproducing/rerun command and green rerun on the repaired head. The rerun uses the same base, which is unchanged and recorded above. Read all cited evidence through `akrogon log`:

- Rejected merge: `verify verify: 1 implementation/check-verify-1794509544328-2556364.log`. The actual A order is Google's committed reply, and the AAAA case is the only failure in the 211-case deploy/transport lane. This is the existing real red source for the expectation correction.
- `check f6-repro: 0 implementation/check-f6-repro-1794509628373-2874318.log`: one case green before correction. The report accurately records that the race did not recur in this narrow run and does not claim it as red. A fresh red product reproduction is not required because no product behavior changed; the original completed merge run already demonstrates the false assertion.
- `check f6-rerun: 0 implementation/check-f6-rerun-1794509637253-2877686.log`: the repaired AAAA case passes with both assertions, after the latest test edit. Its exact command is `bun test --isolate --test-name-pattern "a successful AAAA reply lands in its own positive beside A" ./.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts`. The filter is appropriate to replay this single rejected test and does not alter a planned proof command or runner.
- `check cheap: 0 implementation/check-cheap-1794509716928-2944316.log`: current required-check receipt `a1213381-b956-43d4-bd9d-36657592c595` records head a45ba4b6f, base ee56902b25, completed pending=false and status 0. No repeat was needed after this review's read-only inspection.

The report also claims 211 deploy tests green on the repaired head, but this pass does not substitute that unlinked claim for kept evidence. The kept narrow rerun proves the only changed criterion case; prior kept runs cover unchanged cases and inputs. The full merge command remains the merge seat's responsibility. No failed current check, missing material proof, known-red judgment or abandoned capture remains in this review.

### Test-Change audit

The existing target..bd8612ce10 trailers retain their recorded review judgments. The only added trailer is:

`a45ba4b6f25fc03f1c966e9bdf9e3fce91df9a51`: `Test-Change: .claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts merge F6 real output: google's recorded A reply won the race, breaking the resolver-preferring expectation.`

The path matches akrogon's src/test-files.ts rule. Its cited source is the actual merge failure above and directly justifies the changed order expectation. No test or fixture was removed, skipped or disabled. The mechanical wiring commit remains preserved.

### Prior findings and nits

B-F1/F2/F3/F4/F5 remain closed and A-F1 remains dismissed. The repair touches none of those mechanisms or their assertions. B-N1 remains the previously recorded dormant liveness deps.fetch discrepancy, with no new production-consumer evidence and no reusable lesson.

**B-N2, local comment nit:** the new comment and commit body say only Google answers AAAA, but the route immediately above supplies Cloudflare's AAAA fixture and gives Google an empty AAAA answer. The executable assertion and fixture routing are correct and unchanged, so this inaccurate attribution has no current behavioral or verification consequence. Defer it. Evidence of the wrong attribution driving a broken fixture, assertion or implementation would promote it to a Fix. This is a one-site comment mistake, not a reusable lesson mechanism; no lesson or speculative issue is added.

Grants, produces and retained resources are empty. This review launched no live or paid operation, made no code change and created no temporary resource. No operator action is open.

Verdict: nits. Requested destination: merge. No Fix remains.


## merge attempt d1e92b09 — 2026-11-12

Attempt: `d1e92b09-70ae-49be-94c8-b4f216b9e7ec`. Applied top/tested head: `a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e`. Rebase target: `970a4c8d4242cdffbd6fdfc3cb4f32fc51fbf322` (also origin/main). The batch belongs to this seat, worktree is clean, and the computed `git range-diff ee56902b25..a45ba4b6f 970a4c8d42..a64b41c5bb` shows all 21 commits unchanged. No fetch, rebase or direct push was run.

The command's completed red receipt is `337cfb63-fb4e-49b5-979e-75f84445f6e9`, exact command `bun run framework:verify`, log `implementation/check-verify-1794510708967-3164902.log` (exit 1), read with `akrogon log`.

Two unrelated suites failed: EmDash-kit `routing and SEO head` failed in setup with `SyntaxError: Unexpected token 'N', "Not found" is not valid JSON` (15 later cases did not run); storefront-evidence `scroll-0 evidence is identical with and without card measurement` compared an unloaded lazy image with a loaded image. The command ended by its own verdict. These suites and their EmDash/browser evidence helpers are absent from the leaf diff. The only package.json edit adds this leaf's DoH/TLS test file to the existing isolated pages test command. Neither failure calls the modified transport or pages deploy code; no plausible leaf cause was found. The new AAAA assertion passes in the full run and the pages suite reports zero failures.

Applying the unrelated-red rule: retry `akrogon verify --attempt d1e92b09-70ae-49be-94c8-b4f216b9e7ec` once on unchanged a64b41c5bb. No repair or test expectation change. Grants remain empty; no live or paid proof is launched. Result pending.


### Merge retry green

Unchanged-head retry `akrogon verify --attempt d1e92b09-70ae-49be-94c8-b4f216b9e7ec` completed normally: `verify verify: 0 implementation/check-verify-1794511313988-3457911.log`, read with `akrogon log`. Receipt `8dbd570b-a616-4f61-b534-dc0bed6fd8f4` records the same a64b41c5bb head/tree and 970a4c8d42 base, pending=false. Full `bun run framework:verify` is green. The rebased pages suite passes 228 cases, including the corrected AAAA test; storefront coverage passes 72 cases.

The preceding red `implementation/check-verify-1794510708967-3164902.log` and this green retry mark the unrelated browser checks inconsistent. No known-red waiver or filing is appropriate. No source, test, expectation or runner edit occurred in this merge pass. Proceeding to merged --check on the tested head. Completion-owner context gathered from public-liveness/ISSUE.md and both pages-public-liveness and shared-dns-query briefs; the sibling remains a separate leaf.

Final merge gate: `akrogon phase pages-public-liveness merged --slot B --check --attempt d1e92b09-70ae-49be-94c8-b4f216b9e7ec` returned `ok` on a64b41c5bb. EmDash-kit also passes all 16 cases in the retry. Invoking the command-owned fast-forward push and leaf move next. No operator actions or external cleanup remain.
