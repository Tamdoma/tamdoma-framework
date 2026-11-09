# Review B: scenario-settle-read

Date: 2026-11-09. Phase: check.review. Verdict: **fix**.

Base: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0`.
Reviewed head: `2aba6ce51675b8193a90e03a4c8fcda8ca712bf3`.
Reviewed all six changed files. Worktree stayed clean. No product edits or commits in this pass. Initial review performed without reading the peer review or contacting the peer.

## Fixes

### F1. The scenario deadline uses the adjustable system clock

Location: `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:157–169`.

`runScenario` obtains `startedAt` from `Date.now()`. `pollProps` uses that same realtime clock for expiry, remaining sleep and elapsed diagnostics. This contradicts the locked design Q3 and leaf architecture requirement for one **monotonic** deadline. Plan D1/D3 mistakenly prescribe `Date.now()` despite that requirement.

Real source and trace: Gate 3 in `dev-build-astro/subroutines/phases/post-build-gate.md` invokes this checker on real builds. The host running these checks has `systemd-timesyncd.service` active/running, `NTP=yes`, and `NTPSynchronized=yes`. Its installed `systemd-timesyncd.service(8)` documentation states that large offsets step the system clock. A clock correction therefore enters through the actual host clock integration, reaches every new `Date.now()` call, and changes the remaining scenario budget. This does not require malformed records or changes to browser state. No natural clock-step incident was observed in this review.

Consequence: a forward correction prematurely fails a valid scenario and blocks the build. A backward correction extends the budget and can produce misleading elapsed values. The former was reproduced on the committed checker and the leaf's unchanged `late-reveal` fixture, simulating only the realtime clock response while leaving the browser, actions and state reads real:

```text
PROBE: simulated system realtime clock step +60000ms
[FAIL] native:scenario:hero/bar-fill — opacity end: expected 1, got 0.25, elapsed 60534ms
PROBE: monotonic total elapsed ms 5655
PROBE: failures ["native:scenario:hero/bar-fill"]
```

The native scenario spent approximately 534 real ms before expiry instead of its 5,300 ms budget. The same fixture passes without the clock step in the saved own-test run. The forced-fallback scenario, whose deadline starts after the correction, passed in the probe.

Required repair: use one monotonic time source, such as `performance.now()`, for the start, deadline, expiry, remaining delay and elapsed diagnostic. Preserve the single snapshot, action order and shared budget.

Evidence, read back with `akrogon log`:

- `check review-B-evidence-index: 0 implementation/check-review-B-evidence-index-1794217672903-2322953.log` records the live time-sync state and gate/runner surfaces.
- `check review-B-proof-metadata: 0 implementation/check-review-B-proof-metadata-1794217686374-2338213.log` records the installed time-sync documentation and numbered defect lines.
- `check review-B-clock-step-real: 1 implementation/check-review-B-clock-step-real-1794217757417-2415527.log` records the failing real-browser probe. This red is caused by the leaf's new clock-based polling, so no unrelated-red retry or base-red filing applies.

Probe recipe: run the following with `akrogon run-check` after the configured setup under the install lock. Save it as a temporary TypeScript file under `$TMPDIR`, pass a temporary report directory as its first argument, and remove both on exit. This pass did so with a shell EXIT trap. The wrapper changes only the process's `Date.now()` response, never the system clock.

```ts
import path from 'node:path';
import { runParity } from '/home/ivan/.akrogon/worktrees/framework/scenario-settle-read/.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts';
const realNow = Date.now.bind(Date);
const realLog = console.log.bind(console);
let offset = 0;
Date.now = (): number => realNow() + offset;
console.log = (...args: Parameters<typeof console.log>): void => {
  realLog(...args);
  if (args[0] === '[PASS] native:code-selectors') {
    setTimeout((): void => {
      offset = 60_000;
      realLog('PROBE: simulated system realtime clock step +60000ms');
    }, 500);
  }
};
const fixture = path.resolve('.claude/skills/dev-build-astro/test/variant-parity-fixtures/late-reveal');
const started = performance.now();
const { code, report } = await runParity({ variant: fixture + '/variant.html', dist: fixture + '/dist', code: fixture + '/manifest.json', record: fixture + '/record.json', out: process.argv[2] });
realLog('PROBE: monotonic total elapsed ms', Math.round(performance.now() - started));
realLog('PROBE: failures', JSON.stringify(report.failures));
process.exit(code);
```

## Verification and criteria

The implementation's existing evidence is current: checker mtime 09:41:54 UTC and new record mtime 09:39:31 UTC precede the own-test run at 09:44:10–09:45:32 UTC. No subsequent changed test/helper/fixture or runner configuration appears in the diff. The clean committed tree matches the reported head. No proof-command correction, filtering, skipping or disabled planned check was found.

1. **C1:** late-reveal's native and forced-fallback end reads fail on the unmodified checker in `check settle-read-red-fixture: 1 implementation/check-settle-read-red-fixture-1794217204092-1636008.log`. The new fixture passes in `check test-variant-parity: 0 implementation/check-test-variant-parity-1794217532552-1905717.log`. Both logs were read back. The test-first fixture commit precedes the product fix.
2. **C2:** that same own-test log retains all four required negative identities. Native fallback-never-runs passes and only forced-fallback fails. The launch-budget guard remains enabled, suite exit is zero, and import safety and CLI failure visibility explicitly pass. The planning stub demonstration was also read back: `check settle-read-stub-violation: 1 implementation/check-settle-read-stub-violation-1794217232759-1690347.log`.
3. **C3:** `check parity-fail-end-state: 1 implementation/check-parity-fail-end-state-1794217552700-1984300.log`, read back, contains `opacity end: expected 1, got 0.5, elapsed 5403ms` and the forced-fallback twin at 5408 ms. The unchanged `log` function writes that same failure line to both console and `parity.log`; `push` stores the detail in the report. F1 separately prevents the promised elapsed budget from being monotonic.
4. **C4:** read the changed schema section at contracts.md:271. Its single added sentence states start after load, end after actions, values reached within the checker deadline, and exact replay of actions/waits.

Required checks already have a completed green `akrogon verify` receipt on the reviewed head: run `1cbdca17-c693-4a34-adff-72bbf1d33b04`, tree `c7649ffcde20d3480fd101cb3b6ee7e1be877c43`, setup 0, cheap 0, completed 09:46:21 UTC. Receipt inspected through `check review-B-receipt: 0 implementation/check-review-B-receipt-1794217691672-2351534.log`; cheap log read with `akrogon log implementation/check-cheap-1794217581990-2072016.log`. No required suite rerun was warranted without a code change.

The first `review-B-clock-step` shell invocation produced an empty exit-0 log because stdin was not forwarded. It is excluded as proof. The subsequent `review-B-clock-step-real` invocation above ran the probe and kept its exit 1.

## Contracts, scope and trailers

Read the reference index, linked skills AREA, motion-record schema, record-writer references and unchanged Gate 3 consumer. The scenario behavior changes as the new schema sentence describes, subject to F1. No other documented behavior changed. No AREA.md changes or deletions occur, so no changed-AREA path listing is required.

The diff keeps `within`, the action loop, other readiness sleeps, report identities and browser lifecycle unchanged. The single evaluate reads all observed properties together. Accepted design limits on eventual matching and the late fixture's probabilistic regression signal are not reopened.

`Test-Change:` trailers in `e99e54e3eccde5f9ffeb885af74c6461e689d2b0..HEAD`: **none**. Checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`: all four test-matched files are newly added under `test/`; no old test file or assertion changes. No trailer is owed.

`readiness.yaml` has `grants: []`, `retained: []` and no credential requirements. No covered/live/paid operation ran. Local browser probes consume no grant units. No count mismatch or abandoned capture was found. The probe helper and reports were removed, and the owned terminal t118 was removed. No operator actions or Nits.

Final inspection: `check review-B-final-audit: 0 implementation/check-review-B-final-audit-1794217810002-2503802.log` records clean status, unchanged reviewed head and clean diff whitespace.

Saved review and scratch absence confirmed by `check review-B-saved-review: 0 implementation/check-review-B-saved-review-1794217888538-2585787.log` (`Probe scratch absent`).

Requested next phase: `check.repair`, verdict `fix`, for F1.

## 2026-11-09 check.repair

Read both initial reviews, the current brief/design, plan and implementation report. A has no Fixes. F1 is the only outstanding Fix. Head remains `2aba6ce51675b8193a90e03a4c8fcda8ca712bf3`, with a clean worktree; confirmed by `check repair-B-context: 0 implementation/check-repair-B-context-1794217941549-2633639.log`.

The product repair is four replacements of `Date.now()` with a monotonic source in `runScenario`/`pollProps`. However, check-issue's repair rule requires the fixing seat to commit a reproduction test shown red before a behavior fix. The current late-reveal test under the ordinary clock does not catch F1. Its red clock-step proof exists only as the temporary review probe above.

Design Q6 explicitly says “No conjunction, deadline or replay-order cases” and its interpretation says “the only new test is the late-reveal fixture.” Committing the required clock-change deadline regression would change that locked test scope. B cannot edit design.md or make that decision. This is a design-scope handoff, not missing proof machinery: the existing real `runParity` entry point and late-reveal fixture already execute the reproduction shown above.

No code, test, plan or design edits and no commits were made. No affected inputs changed, so prior proofs remain current and were not rerun. No covered operation or grant consumption, operator action, new finding, or reusable Nit. No verify or merge checks run on the `check.fix` route.

### Handed to A

- **F1:** locked-design exception. Resolve design Q6's exclusion of deadline regression cases against check-issue's required committed red-first reproduction, then repair the adjustable-clock deadline and replay the planned own-test and failure-detail proofs. Existing tools: `runParity`, late-reveal fixture, and the clock-step probe recorded in this review. Missing committed case: late-reveal remains passing when the process realtime clock jumps during the scenario.

Requested next phase: `check.fix`.

## 2026-11-09 check.review after check.fix

Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0` / `2aba6ce51675b8193a90e03a4c8fcda8ca712bf3`.
Handed-off base/head: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0` / `78dcda16bbe14e78c3c148cc9ea118150897119d`.

Reviewed only the repair diff. Computed `git range-diff` between those ranges: the three original commits are unchanged, with only reproduction `888639213e2efe42571bf7768485330fbf4aa6fe` and fix `78dcda16bbe14e78c3c148cc9ea118150897119d` added. No refresh/conflict changes or main commits need review. Evidence: `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1794218563087-3838816.log`, read back with `akrogon log`.

F1 repair uses `performance.now()` consistently for scenario start, deadline comparison, remaining sleep and elapsed diagnostics. `Math.round` preserves integer elapsed ms. Snapshot semantics, shared budget and actions are unchanged. The committed reproduction runs the real `runParity` and existing late-reveal fixture under a stepped realtime clock, restores `Date.now` in `finally`, and reuses the shared browser without an extra launch. It mocks the clock integration, not the checker under test.

A resolved the handed-off test-scope conflict in plan implementation notes and report under implement-issue's proven-bug test exception. The added case addresses F1 directly, keeps all existing expectations, and weakens no product requirement or done-criterion. The prior handoff is closed.

Evidence read with `akrogon log`:

- `check clock-step-red2: 1 implementation/check-clock-step-red2-1794218270773-3120617.log`: reproduction is red before the fix, failing both modes on `scenario:hero/bar-fill` under the stepped clock. The test-only commit precedes the fix commit.
- `check test-variant-parity-final: 0 implementation/check-test-variant-parity-final-1794218499266-3448453.log`: the final rounded implementation passes late-reveal normally and under the stepped clock, retains all four required negative identities, and passes import safety and CLI failure visibility. The one-browser launch guard remains enabled. This proves C1/C2 and the F1 regression using the planned own-test command.
- `check parity-fail-end-state-fix2: 1 implementation/check-parity-fail-end-state-fix2-1794218408311-3431866.log`: C3's expected failure names `opacity end`, expected `1`, observed `0.5`, elapsed `5403ms` in both modes. The unchanged log writer sends the same detail to `parity.log`.
- Required `akrogon verify` receipt `b3f1434b-e26a-4a09-918b-cbfc456554f2` is green on head `78dcda16bbe14e78c3c148cc9ea118150897119d`, tree `c6b77a09ad962826cb7421adb795fe20fff18139`, setup 0, cheap 0, completed 10:02:09 UTC. Read its kept log `implementation/check-cheap-1794218529448-3620536.log`.

`check recheck-B-proof-audit: 0 implementation/check-recheck-B-proof-audit-1794218589808-3870568.log`, read back, records the receipt, command timing, commit order, clean status and diff whitespace. The script's final mtime is 09:59:52 UTC, before C3's run at 09:59:54 and the full own-test run at 10:00:10. Proof therefore includes the final diagnostic change. No planned test was skipped, filtered or disabled, and no proof-command correction is needed. No checks were rerun in review because the current completed evidence suffices.

Reopened the unchanged motion-record schema and Gate 3 consumer. No documented behavior changed in this repair. C4's prior evidence remains current. No AREA.md or lesson changes occur.

New `Test-Change:` trailer: `888639213e` cites `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`, the clock-step case and review-B F1's real host-clock/Gate 3 source. It accurately describes an added case with no old expectation changes. The script path is not matched by `src/test-files.ts`, so this trailer is supplementary. No other repair trailers or old test-file changes require assessment.

No covered operations, grant consumption, abandoned captures or unresolved reusable Nits in this pass. No product edits or commits made by B. Requested next phase: `merge`, verdict `ready`.

## 2026-11-09 merge: red attempt

Attempt: `a0a392df-7fee-4be3-bf9d-5368f5afcd90`, handed over by land with `wake=red`.
Rebase target/built-on base: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0`.
Rejected tested head/top: `78dcda16bbe14e78c3c148cc9ea118150897119d`.
Tree: `c6b77a09ad962826cb7421adb795fe20fff18139`. No rebase, code edit or commit by B.

Configured failing command exactly as invoked: `bun run framework:verify` (merge command `verify`). Verify run `6de527b1-e6c3-4e10-afe2-a0df849a3445`, setup 0, command exit 1, completed 10:11:01 UTC. Read its saved log with `akrogon log`: `implementation/check-verify-1794219061015-3935932.log`. Receipt and unchanged clean head confirmed by `check merge-B-red-receipt: 0 implementation/check-merge-B-red-receipt-1794219098357-818765.log`.

### F2. Required contract edit invalidates the recorded shape-inline source

Actual source: this leaf's C4 sentence edits `.claude/skills/design-create-components/kit/contracts.md`, changing that skill's Git tree from `9a6c8131c38af93a3d85997e86fbd06a5855ad1e` to `9b988cff35be1e75ec1550bfa129cd2617e44c41`. The existing shape-inline receipt records the former tree. `checkShapeInlineTrace` compares it with the current HEAD tree at `.claude/workflow/scripts/check-shape-inline-trace.ts:271`. Both the real-receipt replay and the shallow-checkout replay test require the current tree.

Consequence today: the configured merge suite fails two real tests in `.claude/hooks/tests/check-shape-inline-trace.test.ts`:

```text
(fail) committed recorded receipt replays clean (pending until the run lands)
Received: { "failure": "revision-mismatch", "pass": false }
(fail) recorded skill source replays in a fresh shallow checkout without the source commit
Expected: "9b988cff35be1e75ec1550bfa129cd2617e44c41"
Received: "9a6c8131c38af93a3d85997e86fbd06a5855ad1e"
```

This cause is in the leaf diff, so the unchanged-head retry/known-red rule for unrelated reds does not apply to this failed merge command. Repeating the whole suite cannot clear the deterministic source-tree mismatch.

Route to A: resolve the recorded-source expectation/contract against the required C4 edit, with cited evidence and preserved receipt provenance. B cannot correct test expectations at merge or fabricate new capture metadata. The existing capture producer `run-shape-inline-trace.ts` launches `claude-sonnet-5-5/high`; this leaf has no grant for a new paid capture, so none was launched. A must not treat this handoff as capture authorization. This is not an operator-only stop: a paid recapture has not been selected as the necessary repair, and the source-binding/test-contract correction remains A's decision.

Narrow reproducing command for A, using the existing Bun test runner rather than the merge suite:

```sh
akrogon run-check --name shape-inline-rejected-head -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/check-shape-inline-trace.test.ts
```

### F3. Remote-image offline build assertion also failed

Same merge log, `test:remote-image`:

```text
[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443
remote-image: 1 assertion(s) failed
```

The declared script is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. Its second command builds the real image fixture with a local recording proxy and asserts no outbound requests. No remote-image file or its kit/helper is changed by this leaf. No causal connection to the polling change was found. This failure is not established as a base red or as inconsistent. No base-red issue was filed. The overall configured command already has F2's direct leaf cause, so no unrelated-red whole-suite retry was taken. A should reproduce this assertion narrowly and apply the retry/base comparison rules before changing unrelated code or expectations:

```sh
akrogon run-check --name remote-image-rejected-head -- bun run test:remote-image
```

The leaf's own `test:variant-parity` passed inside this full merge run, including ordinary late-reveal, stepped realtime-clock regression, import safety and CLI failure visibility. F1 stays resolved.

Inspections: `check merge-B-cause: 0 implementation/check-merge-B-cause-1794219123647-848879.log`, `check merge-B-capture-boundary: 0 implementation/check-merge-B-capture-boundary-1794219159065-881882.log`, and `check merge-B-repair-targets: 0 implementation/check-merge-B-repair-targets-1794219189729-907368.log`. These trace the tree comparison, capture boundary, exact narrow runners and unchanged remote-image paths. All are read-only investigations. No mechanical repair was available without deciding the recorded-source test contract or authorizing a new capture. No push or merged gate was attempted.

Requested ending: `check.fix` under the current attempt, for F2 and the unresolved red assertion F3. Preserve this rejected head, command and output for A's red-before/green-after proof and report.

## 2026-11-09 check.review after merge repair

Verdict: **fix**, for F4 introduced by the repair. F1 remains resolved. F2 is not validly closed by changing the recording's source identity. F3 is withdrawn as a review error, as explained below.

Prior reviewed/rejected base/head: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0` / `78dcda16bbe14e78c3c148cc9ea118150897119d`.
Handed-off base/head: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0` / `743933f92b57f92c659c8af33c7df3d5fb97fd62`.

Computed `git range-diff` over these ranges: all previously reviewed commits are unchanged; the only added commit is `743933f92b`, changing only `.claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json:38`. No refresh/conflict changes or main commits enter this re-check. Clean worktree. Evidence: `check recheck-B-merge-repair-diff: 0 implementation/check-recheck-B-merge-repair-diff-1794219435578-1229310.log`, read back with `akrogon log`.

### F4. Repair hand-patches a recording to claim a source tree its model did not read

Real source and trace: the committed model capture `child-transcript.jsonl` is the live recording replayed by `check-shape-inline-trace.test.ts` in `hooks:selftest`, reached by the configured merge suite. Transcript line 59 records `cat kit/contracts.md; cat subroutines/analysis/section-extraction.md`. Line 60 contains the complete old `_motion-record.json Schema` introduction without the new checker read-rule sentence. This is a confirmed changed model-facing input, not a guess about which files the run might have read.

The receipt's unchanged `source_revision` is `927d1431b3cb4245a73ec304a548a5228e8828d5`. Its actual design-create-components tree is `9a6c8131c38af93a3d85997e86fbd06a5855ad1e`. Commit `743933f92b` manually replaces `source_skill_tree` with `9b988cff35be1e75ec1550bfa129cd2617e44c41`, the current tree including the sentence, while keeping the old session, transcript and artifacts. The new hash is not the source of that recorded session.

Consequence today: the provenance guard and shallow-checkout replay now pass with the current tree claimed in metadata even though their model output was captured from the old input. The repair removes the red by changing the evidence's claimed source, without establishing a run against that source. This breaks the design's standing recorded-output rule: a recording is “re-recorded never hand-patched,” and changed model-facing instructions require a fresh interaction under a covering grant. Calling the new sentence checker-facing does not remove it from the actual model input: the transcript proves the model read that paragraph. Design Q5 also places it in the writer/checker shared contract.

The cited precedent `b3a5e9f456` does not establish this repair's validity: its own commit message says the recorded trace exercised neither changed file. Here both the new commit message and the actual transcript establish that contracts.md was read, including the affected paragraph. No cited source makes the newly claimed captured tree true.

Required correction: preserve the recording's true captured source identity and supply valid proof for the chosen source-binding contract. If current-source model output is required, obtain a covering capture grant and re-record through the real producer rather than rebinding the old session. A correction to the proof/expectation contract must remain explicit and preserve its claimed guarantee. No new model capture is authorized by this finding; `grants[]` remains empty.

Evidence, read back with `akrogon log`:

- `check recheck-B-recorded-input: 0 implementation/check-recheck-B-recorded-input-1794219456676-1261083.log` traces the actual model command/result and unchanged capture provenance.
- `check recheck-B-receipt-provenance: 0 implementation/check-recheck-B-receipt-provenance-1794219524555-1354996.log` shows the capture revision's real tree, current tree and the complete one-sentence difference.
- `check shape-inline-rejected-head: 1 implementation/check-shape-inline-rejected-head-1794219342628-1054992.log` and `check shape-inline-repaired: 0 implementation/check-shape-inline-repaired-1794219351391-1072307.log` were read back. They establish the red/green transition, but the green proves acceptance after the metadata replacement, not model execution under the claimed new source.

### F3 correction

The original merge log's remote-image `[FAIL]` line is expected inner-control output. `proxy-control.js` deliberately injects a build-time fetch, asserts the inner run exits 1, then prints `remote-image proxy control: attempted fetch rejected`. The ordinary run prints `[PASS] no network attempts during build` and `all assertions passed`; the enclosing merge task ends `Done in 58.04s`. B previously mistook that control output for a failing task. F3 is closed, with no product fix or issue needed. It is not evidence of a flaky remote-image test.

Read the two exit-0 narrow runs: `check remote-image-rejected-head: 0 implementation/check-remote-image-rejected-head-1794219304096-1004569.log` and `check remote-image-retry: 0 implementation/check-remote-image-retry-1794219309316-1011999.log`. They agree with the control implementation and the original merge output. No remote-image input changed.

### Verification and scope

The implementation report preserves the rejected merge command/run, base/head, observed failures, named narrow reproducer, red result on the rejected head and green rerun on the repair. No missing rerun finding is added. Required leaf verify has a green receipt on `743933f92b`: run `d773f676-d210-4dea-8fa2-a36e3cfbef33`, setup 0, cheap 0, completed 10:16:34 UTC. F4 concerns evidence correctness despite those green results. Existing parity proofs remain current because their code, fixtures and dependencies did not change.

New `Test-Change:` trailer in `743933f92b` names the changed fixture receipt and cites the revision-mismatch reproducer. The path matches the test-file rule. The trailer is present, but red/green runner results and a prior commit are insufficient justification for replacing captured provenance. No other test file, assertion or runner configuration changed. No AREA.md changes. No documented product behavior changed in this repair.

No new test or covered operation launched in review, no grants consumed, no operator action selected, and no product edits or commits by B. No reusable Nit held. Requested next phase: `check.repair`, verdict `fix`, for F4 only.

## 2026-11-09 check.repair for F4

Read the latest re-check entry and current brief, design, plan and report. F4 is the only Fix in scope. F1 stays resolved; F3 stays withdrawn. The source mismatch in F2 is part of the proof-contract problem behind F4, not a separate product repair in this pass.

Head remains `743933f92b57f92c659c8af33c7df3d5fb97fd62`, with a clean worktree. `check repair-B-F4-context: 0 implementation/check-repair-B-F4-context-1794219674801-1525296.log` confirms the receipt-only repair, the live source-tree comparison in `checkShapeInlineTrace`, the two test consumers and empty grants. The latest review's transcript evidence remains current.

The preceding repair missed the root because it treated a source-tree equality failure as permission to rebind a captured session. The actual source identity and current-source proof are separate facts: changing the recorded source to satisfy the comparison does not supply the missing capture. Both affected consumers are already identified: the committed receipt replay and the shallow-checkout replay in `check-shape-inline-trace.test.ts`, through the shared `checkShapeInlineTrace` source check. The same repair must satisfy both without changing historical capture facts.

B makes no code or fixture edit: restoring/correcting the recorded test input and deciding which source the test must prove is the skill's test-expectation/proof-contract exception. No fresh capture is part of the plan or grants, so B cannot choose that alternative here. No operator-only operation has been selected or attempted; this handoff grants no capture permission.

### Handed to A

- **F4:** test-expectation/proof-contract correction exception. Preserve the captured tree `9a6c8131c38af93a3d85997e86fbd06a5855ad1e` for session `428f7677-d08d-424e-9d03-de07f83389c3` unless replacing the recording with a real capture. Resolve the replay's current-source requirement explicitly, using the existing checker and narrow test runner. The recorded transcript read the changed contracts paragraph, so the prior unread-file precedent does not apply. If the chosen correction requires current-source model output, establish a covering grant before the real producer runs. Do not re-pin the old session to the new tree again.

No commits, tests or verification runs in this pass because no inputs changed and the `check.fix` route requires none. No open B-repairable Fix, new finding or reusable Nit. Requested next phase: `check.fix`, for F4 only.

## 2026-11-09 check.review after granted F4 capture

Verdict: **ready**. F2/F4 are resolved by a fresh capture. F1 remains resolved, F3 remains withdrawn. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0` / `743933f92b57f92c659c8af33c7df3d5fb97fd62`.
Actual refreshed base/head: `60ad64a08ca79b38af4cb5504bc4320edf5c0602` / `263c2dc6a1ca585b06d585ef175165d5c0429bc9`.

Computed `git range-diff` over those ranges. All six previously reviewed commits have unchanged patches after rebase; their SHA changes are rebase-only. The repair adds `5c26a7997a` (restore true captured source), `21276026c3` (fresh capture) and `263c2dc6a1` (empty citation commit). Reviewed these three commits and their seven changed fixture files. The new base's network-distinct-slugs commits are not repair scope. Evidence: `check recheck-B-capture-range: 0 implementation/check-recheck-B-capture-range-1794221578023-3316295.log`, read back with `akrogon log`.

### F4 proof and grant audit

The current receipt records source revision `5c26a7997a419b205274888e646524715cf65ad7`, session `a8271d18-726c-4393-b014-9665cdb2c2d9` and run `5c26a79-20261109T104744Z`. That revision's actual skill tree, the receipt's tree and current HEAD's skill tree all equal `9b988cff35be1e75ec1550bfa129cd2617e44c41`. Transcript line 42 contains the new parity read-rule sentence. Each of the seven changed committed files matches the producer's saved capture byte-for-byte. This closes the provenance defect without rebinding an old session or weakening the checker.

Grant reference: readiness.yaml's operator-approved 2026-11-09 `run-shape-inline-trace.ts` entry. Its principal is A, local Claude login, original producer/fixture and parent `claude-sonnet-5-5/high`, at most two capture launches for the leaf, expiry no later than 2026-11-16. The capture uses that producer, model and fixture; the recorded child tier remains the skill's existing `claude-opus-5-5/medium` pin, not a substituted model. The report has pre/post count lines. The leaf's kept capture log and timing rows confirm **one capture launch consumed out of two**, successful, with the session/run above. Cost was not recorded by the runner. No paid operation ran in this review, and no stop-line or bound violation was found.

Evidence read back with `akrogon log`:

- `check shape-inline-capture: 0 implementation/check-shape-inline-capture-1794221485978-3052345.log` records the real producer result and source revision.
- `check shape-inline-recaptured: 0 implementation/check-shape-inline-recaptured-1794221497033-3240620.log` records 9 passing tests, including the real receipt and shallow-checkout replay. The producer, checker, expectations and test file are unchanged by the repair.
- `check recheck-B-capture-authenticity: 0 implementation/check-recheck-B-capture-authenticity-1794221622671-3351794.log` records matching raw/committed capture files, the three equal source trees and the updated model-facing paragraph.
- `check recheck-B-capture-proof-audit: 0 implementation/check-recheck-B-capture-proof-audit-1794221622891-3352013.log` records the single paid capture timing row, replay timing, fixture changes and verification receipt.

The preserved red `shape-inline-rejected-head` on rejected head `78dcda16bb` and this green replay use the same narrow Bun runner/test file. The report retains the original merge command, attempt, rejected base/head and failing output, and the subsequent capture and replay results. No proof-command correction or skipped test is involved. The current raw capture is retained as evidence at the report's named `.temp/shape-inline-trace/5c26a79-20261109T104744Z` path, separately from the disposed consumer. The consumer directory is empty, which is the existing dispose contract; its directory/lock are intentionally retained by that helper.

### Verification and citations

Required leaf verification is green: run `21a2cf8a-a098-45a3-8643-d5602d83f98e`, setup 0, cheap 0, completed 10:52:02 UTC on `21276026c3`. Its tree `d2480b72a6864f2a30a46b1841f4cc470c0e1ed3` is identical to current head `263c2dc6a1`; the intervening commit adds only trailers. Read the kept cheap log `implementation/check-cheap-1794221522691-3246940.log`. The current parity checker, its fixtures and contract sentence are unchanged, so earlier C1–C4 and F1 proof remains current. No extra proof or covered launch was needed in review.

New `Test-Change:` entries inspected: `5c26a7997a` cites the exact receipt path and F4's transcript source for the restoration; `21276026c3` describes the fresh capture and operator grant; `263c2dc6a1` supplies individual citations for `_sample-list.yaml`, `_section-inventory.yaml`, `handoff.json`, `shape-manifests/product-a.yaml`, `child-transcript.jsonl` and `evidence.json` under the fixture directory. All changed old test inputs are grounded in the real F4 capture, with no assertion correction or deletion. Existing source-tree and tamper guards remain enabled. No AREA.md or lesson changes. No documented product behavior changed in this repair.

Final audit: `check recheck-B-capture-final-state: 0 implementation/check-recheck-B-capture-final-state-1794221748249-3452759.log` confirms the empty consumer, unchanged parity inputs, clean worktree and current head/tree. No product edits or commits by B, no unresolved reusable Nit and no open operator action. Requested next phase: `merge`, verdict `ready`.
