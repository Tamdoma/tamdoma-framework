# Opening map: merge-speed, seat B

Blind position, 2026-10-20. Read no other seat's opening map. No suite, browser, paid model call, or implementation was run. Only this requested return file was written.

## Position

Remove real retry sleeps from mocked tests on the critical path, then rebalance existing sequential lanes if needed. Do not add a scheduler or timing subsystem. Existing logs already identify the slowest lane and its members. Keep fast before core and every current proof.

## Findings

### F1. The core bottleneck is measured already: rest-a

The intake's claim that member wall times are missing is incorrect. Bun's prefixed `Done in` lines report whole scripts, including non-test work. Reading receipts through `akrogon log` from the framework root found rest-a longest in all 12 green merge runs from 20:06 through 22:58 UTC on October 19. Its child `Done in` times also sum to its wall time. No new instrumentation is needed to answer the current fog.

Latest run, `ab9efdb8-940b-4173-816b-740bc4971cea`, commit `7f3874862cc64fb1225ac644bd3dcdcbf1a50309`:

| Component | Seconds |
| --- | ---: |
| cheap | 26.32 |
| hooks:selftest | 54.95 |
| fast stage | 81.3 |
| rest-a | 205.51 |
| rest-b | 151.26 |
| rest-c | 130.86 |
| cf-workers-deploy | 114.90 |
| playback-probe | 99.33 |
| meta-content-coverage | 97.62 |
| core stage | 205.5 |

The last seven green runs have rest-a 200.61–209.22 s, rest-b 144.82–154.03 s and rest-c 126.01–137.10 s. Meta's improvement cannot shorten core while rest-a remains longer.

Evidence: `issues/verify-runs.jsonl`; each referenced verify log, particularly `issues/open/declined-guide-publish/declined-guide-publish/implementation/check-verify-1792451021117-3714970.log`. Retrieve with `akrogon log <path>` while cwd is the framework root. An initial invocation from the akrogon root failed to resolve this framework log; the framework-root invocation succeeded.

### F2. Attempt duration and queue latency are different costs

The latest leaf entered merge at approximately 22:53:28. Its attempt started 22:58:49.455, verify ran 22:58:51.053–23:03:41.669, the successful push was recorded at 23:03:43.972, and the `merged` transition at 23:03:46.824.

That is 321.0 s waiting before its attempt, 294.5 s for the attempt, and another 2.9 s to record the phase move. Verify accounts for 290.6 s of the attempt. Within verify, setup took 2.776 s and the verify command 286.857 s. Admission waits were 5 ms and 2 ms.

For a normal green turn:

`ready-to-land = queue wait + fetch/rebase/launch + fresh checkout/install + cheap + selftest + longest core member + cleanup/gates/push/move`

Attempt records begin after the initial fetch, so they do not cover every pre-verification operation. Receipt `end` is before verify-worktree removal. Attempt `end` is after the successful push but before the phase transition completes. Use the matching event for the intended measurement.

### F3. Thirteen seconds on rest-a are real sleeping against mocked HTTP

`test:index-urls-runner` consistently takes 13.03 s. Its latest log attributes almost all of that to five cases: 429 retry 1.002 s, malformed 500 retry 3.004 s, two 503 retry cases 3.001/3.003 s, and health failure 3.001 s.

The test replaces fetch but normally leaves `Bun.sleep` real. `monkey-indexer-rest.ts` sleeps 1 s then 2 s before retries. The same test file already replaces `Bun.sleep` for the minute-reset case, checks its argument, and restores the original after each case.

This is removable waiting, without removing requests, branches, or current assertions. Reuse the existing test-side sleep replacement for mocked retry scenarios. Preserve the real production retry behavior. Because rest-a leads rest-b by about 54 s, approximately 13 s should reach merge wall directly under the current lane arrangement. This is an estimate from code and logs, not a measured implementation gain.

Sources: `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`, `scripts/libraries/monkey-indexer-rest.ts`, and the latest verify log.

### F4. The remaining critical path is a long sequential list

Latest rest-a child walls:

| Script | Seconds | What the source shows |
| --- | ---: | --- |
| audit-design-impeccable | 33.54 | Includes a real browser deadline/leak regression |
| factory-update | 30.27 | Starts every fixture file serially; fixtures construct Git repositories |
| satellite-network | 24.97 | Bun test collection |
| satellite-network-plan | 19.06 | Bun test collection |
| index-urls-runner | 13.03 | Mocked API retry sleeps, F3 |
| renderer-expectations | 11.62 | Script work absent from Bun test-summary totals |
| drip-cadence | 11.29 | Two scripts followed by Bun tests |

The audit regression deliberately polls for leaked page targets for 20 s after a timed-out case. Its passing normal case took 24.137 s and its forced-error case 4.087 s. That observation window is part of the existing proof. Deleting or shortening it merely to improve timing would change coverage. Keep it unless an equivalent causal proof is separately justified under the lock.

The cheapest scheduling candidate is moving one whole independent script between existing rest lanes. For example, moving factory-update from rest-a to rest-c predicts 175.24/151.26/161.13 s for a/b/c on the latest run. After F3, the same arithmetic predicts about 162.24/151.26/161.13 s, around 43 s off core in total. These are additive estimates that assume unchanged contention, not promised speedups. Inspect shared files and implicit ordering before selecting the actual move. Preserve existing dependency pairs, including emdash-kit unit → e2e.

### F5. One leaf per turn is deliberate, not broken batching

Live `src/next.ts` chooses one queue holder. `src/batch.ts:buildStack` rebases that holder alone. `src/land.ts` verifies and pushes the green top without an agent. B wakes only for red, gate refusal, conflict, or an unresolved push problem.

The newer akrogon [merge-stacks chart](/home/ivan/Work/infra/akrogon/issues/chart/merge-stacks/CHART.md) explicitly chose deleting member stacking and command-only green merges on October 19. This supersedes verify-speed's earlier batching destination. Restoring stacking is an operator decision, not completion of missing framework work. Speculative next-leaf verification was deferred until a measured two-suite probe shows no slowdown or added flakes. Do not run that probe during A's measurement.

The queue favors an existing attempt, then leaves with more unmerged dependents, then merge-entry time. It is not strict FIFO. Fixing service time improves every waiting leaf without changing priority policy.

### F6. Reds can cost more than a small green-run improvement

October 19 contains 30 attempt records: 20 merged and 10 red. Its 36 merge receipts contain 21 green and 15 red. Earlier runs used slower suite shapes, so this is not the current failure-rate estimate.

After 20:00, three red receipts preceded later greens. `site-client-target` had a red and green on the identical tree. The red named `runParity is importable, injects one browser, and never launches its own`; the red receipt took about 293 s and the whole attempt took 628.6 s. That demonstrates the cost of an inconsistent result without proving its cause. Session-transport's red named two timeout-cleanup cases; its later green used a different tree, so do not call that an unchanged-head flake.

The merge skill permits one unchanged-head rerun for a red judged unrelated to the leaf, then a fresh base comparison after a repeated red. `verify --known-red` reruns the complete configured command on the base, not just the failing unit. A repaired tree or changed integration tree requires proof again. Therefore one path can consume multiple full suites plus agent investigation or a repair cycle.

Fix the demonstrated failure mechanism when established. Do not add retries, suppress failures, or infer concurrency causation from a later green.

### F7. Existing redundancy controls already remove some suspected costs

`merge_covers: [cheap]` means the merge runs the full verify instead of also running the leaf cheap check. `verify.ts` reuses a successful receipt for an identical tree and command list. Do not add another cache or duplicate either mechanism.

The setup wrapper printed by `akrogon config` describes directly runnable checks. `verify.ts` runs setup once in its fresh worktree, then the raw configured verify command. The latest setup and verify logs confirm one install followed by the suite. The displayed wrapper is not evidence of a second install inside this verify.

Fresh setup was only 2.776 s in the latest run. Sharing writable node_modules or reusing a dirty verify checkout would add isolation risks for a small saving. Keep the fresh checkout, owned modules, and root-state guard.

`test:backlink-promotion-map` appears in cheap and rest-b, but the prior suite-reshape chart explicitly left its second invocation in place under the every-check lock. It costs about 0.03 s. It is neither an authorized deletion nor the wall-time problem.

## Material forks

| Fork | Options and position | What it could break or invite |
| --- | --- | --- |
| D1: eliminate artificial waits | O1: replace real sleep only in mocked retry tests, preferred first. O2: leave it and start with lane movement. | O1 must restore global state and still exercise retries and reset handling. Do not replace real browser waits or weaken assertions. |
| D2: shorten the longest lane | O3: move whole scripts among the three existing rest lanes after waste removal, preferred next. O4: parallelize factory fixture files or test files internally. O5: share repeated fixture setup. | O3 can expose shared scratch or producer/consumer ordering. O4 increases load and can leak global mocks. O5 can let mutable fixture state cross cases. Choose the smallest change whose independence is established. |
| D3: overlap fast and core | O6: keep serial stages, current decision. O7: reopen overlapping them only by operator choice. | O7 conflicts with prior decisions, loses early rejection's saved core work, and runs selftest under browser load. Nominal 70–100 s overlap is not evidence of a safe net gain. |
| D4: amortize full verification | O8: retain one-leaf command-only turns, current decision. O9: reopen stacking or speculative prefixes. | O9 adds conflict attribution, prefix receipt, repair, cancellation and extra-load problems. It improves queue throughput under some loads, not necessarily one leaf's ready-to-land latency. Owned by the akrogon policy decision in F5. |
| D5: handle inconsistent reds | O10: investigate and remove the demonstrated cause. O11: stage/unit-specific base comparison as separate akrogon work if approved. | O11 must retain full landing proof and complete causal evidence. Automatic retry or accepting a partial green hides failures and is outside this route. |

## Pitfalls and what removes them

- R1: adding observability before reading existing evidence. Remove it by using prefixed `Done in`, stage lines, receipts and check events already present.
- R2: optimizing a suite with spare time while claiming a merge gain. Remove it by recomputing the longest member after each change. A cf-workers-deploy or playback improvement alone currently saves core approximately zero seconds.
- R3: treating historical timings as additive guarantees under a changed schedule. Remove it by keeping only moves that pass the full suite and reduce measured wall on this host, under the existing suite-reshape keep rule. A red caused by new overlap requires source repair or dropping the move, not retries or relaxed checks.
- R4: replacing a real time-based proof with an immediate stub. Remove it by distinguishing mocked API pacing from the deliberate browser leak observation window in F4.
- R5: confusing queue wait, attempt duration, successful push and phase bookkeeping. Remove it by reporting those boundaries separately, as in F2.
- R6: reopening an older decision because its old destination mentions batching. Remove it by respecting the newer merge-stacks decision and naming any proposed policy reversal explicitly.

## Sources outside this repository

- [Bun runtime CLI](https://bun.sh/docs/runtime): documents parallel versus sequential scripts and continuing after errors. Supports retaining existing failure aggregation when moving members. The installed pinned runner and observed logs remain authoritative for local behavior.
- [Bun test runner](https://bun.sh/docs/test): distinguishes file parallelism from concurrent tests within a file. Global mutation makes blanket within-file concurrency unsuitable without inspection.
- [Google SRE, Eliminating Toil](https://sre.google/workbook/eliminating-toil/): recommends eliminating work at its source and measuring latency, errors and rework. Here, that supports removing artificial waits and counting red reruns alongside green wall time.
- [Fallahzadeh et al., Accelerating Continuous Integration with Parallel Batch Testing](https://arxiv.org/abs/2308.13129): evaluates batching and machine counts using industrial and Chrome data and reports nonlinear feedback effects. It establishes a real throughput tradeoff, not evidence that stacking or simultaneous full suites suit this host.

## Questions for the operator round

- Q1: Is success primarily one green attempt's duration or the time from entering merge to landing? Record both, but choose the one that decides tradeoffs.
- Q2: Keep the newer one-leaf turn decision and fast-before-core decision closed for this chart? My recommendation is yes.
- Q3: Accept test-only removal of mocked retry waits as the first leaf, retaining every existing assertion and production retry behavior?
- Q4: After that leaf's merge timings, prefer one or two measured moves within existing rest lanes before considering internal parallelism or shared fixture setup?

The first concrete opportunity is thirteen seconds of mocked retry sleeping on the measured critical path. The next is the roughly fifty-second imbalance between rest-a and rest-b. Neither needs a new execution system.
