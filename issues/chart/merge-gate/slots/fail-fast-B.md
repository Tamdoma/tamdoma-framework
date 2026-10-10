# Fail-fast blind notes, Slot B

Date: 2026-10-10. Inspected framework HEAD `ee556c1c28f8e5c4fb7d5de5642b957675d50d41`. Only this return file is retained. Scratch probe files and its surviving child were removed.

## 1. Pick, reason and cost

**D1. Stop the merge gate between completed fast and core stages. Keep all-failure collection inside each stage and every core lane.** A red fast stage never starts core. A green fast stage starts the unchanged full parallel core. This removes unnecessary core launches without introducing interruption of running browser, server or fixture processes.

Keep `framework:verify` as the complete diagnostic command. Add `framework:verify:merge` as the guarded sequential invocation of the same fast and core aliases, without the outer `--no-exit-on-error`. Point `merge_checks.verify` at that entry. Both entries use the same suite lists, pinned runtime check and root-state guard. Keep `--no-exit-on-error` inside fast, core and the two rest lanes. Green merge coverage remains the full set, so `merge_covers` still applies. No selector or separate executable inventory.

**D2. Make the full diagnostic command an explicit repair-seat step.** After a stopped merge, the repair seat runs `framework:verify` to completion and saves all failures before deciding repairs. Normal seat checks remain cheap plus selftest as already taken. Those checks alone cannot supply every core failure. When a batch has been restored or split, preserve the failed top SHA, base, command and output. Diagnose that exact integration in a disposable checkout when the restored leaf alone cannot reproduce it, then attribute findings and verify the repaired leaf through the normal route. Do not continue tests in the background while editing or releasing their worktree.

Cost: fast still finishes its own checks after its first failure, and a core-red merge still waits for all core lanes. A fast-red repair needs a separate full diagnostic run outside the serial merge turn. The operator must explicitly narrow the earlier every-failure lock at merge to completed stages, while preserving full diagnostic reporting at repair. This is a proposed change to that lock, not an interpretation that it already permits cancellation.

## 2. Rejected options

- **O1. Keep the full all-failure merge run unchanged.** It preserves diagnostics but launches an expensive core even after fast has already rejected the candidate. Two retained logs show about seven minutes of core after a red fast stage.
- **O2. Cancel core on its first nonzero lane exit by removing its flag.** A measured pinned-Bun probe left an ordinary grandchild alive and skipped the interrupted parent's `finally`. That adds a new source of shared-host failures. Also, a lane containing sequential all-failure scripts does not exit when its first script fails. Removing only the outer core flag does not produce first-script cancellation.
- **O3. Remove all all-failure flags, including those within cheap, fast and rest.** This repeatedly hides independent repair findings and expands the earlier lock change beyond the requested merge boundary. Reimplementing process-tree termination and fixture cleanup is additional machinery with a separate proof burden.
- **O4. Start a diagnostic run in the background when merge turns red.** It can overlap repair writes or worktree restoration and still consumes the same host resources. Give the repair seat an explicit foreground diagnostic run instead.

## 3. Evidence and counts

All sources below were read or measured on 2026-10-10.

**F1. Historical red-run count: 24 completed merge verification runs, 10 with a red fast stage and 14 with fast green and core red.** This is a count of executions, including reduced-stack reruns, not unique merge attempts or defects. The first category includes runs where core also failed. I counted completed seat `CommandExecution` records after 2026-10-08 16:14 UTC through 2026-10-09 19:36 UTC, requiring an actual `bun run framework:verify` invocation and an explicit red verify result. Standalone selftest failures before verify, dependency setup failures, interrupted runs and diagnostic reads are excluded. These records do not reproduce intake #209's narrower 18-run count.

The source session files are under `/home/ivan/.codex/sessions/2026/10/08/` or `/09/`, named `rollout-<date/time>-<session>.jsonl`. Numbers below are physical JSONL lines of completed commands. Stage classification comes from retained merge logs and the leaf's `review-B.md`, rather than the enclosing shell's exit status, which sometimes reports success after printing a failed child result.

| Seat / session | Completed command lines | Fast red | Fast green, core red |
| --- | --- | ---: | ---: |
| candidate-binding-check / `01a118e8-1242-7823-bfc3-b5b2c5bd4f37` | 2950, 3206 | 2 | 0 |
| landing-writing-brief / `01a11b9c-31a3-77d3-9801-5020a54052a0` | 468, 710, 910 | 3 | 0 |
| csp-effective-policy-check / `01a11a4e-d261-7a82-ae42-03224273986c` | 1125, 1529 | 2 | 0 |
| hero-role-fields / `01a11cc5-e951-7742-b0b2-f2a1b690b317` | 777, 1253 | 1 | 1 |
| local-area-facts / `01a121c2-244e-7321-aa36-a0051270ac0f` | 636 | 1 | 0 |
| finished-site-review / `01a118d0-285d-76d2-92ab-29cc6d3cef92` | 1390, 1698, 1961 | 1 | 2 |
| motion-coverage-probes / `01a11a58-ccfc-7341-ab77-0004e7a50b58` | 1487, 1928 | 0 | 2 |
| variant-count-and-briefs / `01a11c4b-fc54-7723-b594-921d52052a7c` | 1030, 1429 | 0 | 2 |
| hot-suite-concurrency / `01a11cce-ab62-7593-9539-5e66d1e5d7bb` | 420 | 0 | 1 |
| declared-surfaces-contrast / `01a118be-f09d-79c3-a9e3-fb07219a009a` | 2884 | 0 | 1 |
| agent-content-extraction / `01a11ce4-7517-7790-8cfc-6cfe688777ae` | 964 | 0 | 1 |
| deliverable-obligations / `01a11e65-5731-7892-abd0-d701433bd5b9` | 578 | 0 | 1 |
| phase-close-obligations / `01a11e66-36dc-7c13-8b4a-e62d9c9a05de` | 618, 1545 | 0 | 2 |
| copy-review-step / `01a11fe7-f156-7df2-afba-df6682cf2554` | 944 | 0 | 1 |
| Total | 24 | 10 | 14 |

Tier: better-than-training, recorded commands and measured results. Classification examples: `issues/closed/composition-contract/candidate-binding-check/review-B.md:648,666` (lint only), `issues/closed/client-voice-writing/writing-briefs/landing-writing-brief/review-B.md:176,197,209` (three lint-red runs), `issues/closed/composition-contract/hero-role-fields/review-B.md:282,374` (audit then lint), `issues/closed/composition-contract/finished-site-review/review-B.md:635-637,764-770,895-899` (first run fast and core red, next two core red). The two variant-count runs fail schema-version-bumps in core: `issues/closed/mockup-delivery/mockup-build/variant-count-and-briefs/review-B.md:190,243-255`.

**F2. Exact time to the first failure is not recorded.** Logs have ordered output and per-script completion durations, but no timestamps on failure lines. Some seat command durations include dependency setup and all preceding configured checks. They must not be called verify duration or time to first failure. A parser also cannot treat every printed `FAIL` as a failed suite because successful negative fixtures print that word.

Useful measured bounds remain: `issues/closed/csp-authority/csp-effective-policy-check/implementation/merge-09c8de0c/verify.log:5404,11624` shows fast exit 1 followed by successful core taking **431.39 seconds**. `issues/closed/client-voice-writing/client-research/local-area-facts/merge-B-verify.log:6042,12362` shows the same with **439.09 seconds**. Boundary stopping would have avoided those core stages, about **7.2 and 7.3 minutes** respectively. The failure itself occurred no later than fast exit. These are completed-stage costs, not an estimate of exact first-failure latency. Tier: better-than-training, retained raw logs.

**F3. Cancellation is not cleanup.** Scratch command: the repository's resolved `node_modules/.bin/bun run --parallel red slow`. `red` exits 7 after 300 ms. `slow` spawns an ordinary Bun child, awaits its exit inside `try`, and writes a marker in `finally`. Runtime `1.4.3-canary.1+620b50f6a`, host load `0.64 0.64 0.63`. Result: exit 7 after **0.309 seconds**, `slow | Signaled: SIGINT`, no finally marker, grandchild still in process state `S`. Probe cleanup killed that exact PID, verified it absent and deleted the scratch directory. This proves a failure in the proposed flag-only mechanism, not that a particular production test leaks today. Tier: better-than-training, measured local probe. [Bun's runtime documentation](https://bun.sh/docs/runtime#workspace-management) confirms that `--no-exit-on-error` controls continuation for both parallel and sequential script runs.

**F4. Existing composition supports a stage boundary without duplicating suites.** `package.json:162-166` separates fast, core and two sequential rest lanes. `.claude/hooks/scripts/run-with-root-state-guard.ts:56-71` waits for the child and then checks the sentinel, even after a nonzero child exit. `issues/config.yaml:14-16` chooses the merge entry and its covered seat checks. Tier: better-than-training, repository source.

**F5. The existing locks and red routing constrain the change.** `issues/chart/verify-speed/forks/verify-shape.md:98-108` requires full green merge coverage, all failures, concurrent lanes and recorded times without a ceiling. `issues/chart/verify-gate/forks/reporting-main-run.md:27` records why hidden failures were rejected. `/home/ivan/Work/infra/akrogon/skills/merge-issue/SKILL.md:41,63-65` requires the exact filtered check set, a same-command base comparison when needed, and failed-top/base evidence before culprit removal or batch splitting. The brief's merge-speed priority favors removing known useless launches, while its systems correction favors a mechanism that does not leave running children. Tier: operator for the quoted priorities and Taken, better-than-training for merge mechanics. The brief's `akrogon/merge-issue/SKILL.md` path is absent. The actual skill is under `akrogon/skills/merge-issue/SKILL.md`.

**F6. Cheap-check relocation changes future savings.** The two schema-red core runs above would become fast-red under cheap-checks Taken. Lint and schema errors should also be caught at seats before merge. Therefore neither the historical 10/24 split nor intake's claimed three hours predicts future savings. `issues/chart/merge-gate/forks/cheap-checks.md:24-25` defines those moves. Tier: operator, settled contract.

## 4. Pitfalls and what removes each

- **R1. A stopped merge is mistaken for complete diagnostics.** The repair route explicitly runs the unchanged full diagnostic entry, saves every failure and labels skipped core as not run. A green merge still requires both stages on the tested top.
- **R2. Alias lists drift between merge and repair.** Both wrappers invoke the existing fast/core aliases. A behavioral check plants a fast failure and proves merge never starts core while diagnostics still runs it. A second plant proves green fast reaches every core lane and propagates core red. No duplicated lane inventory.
- **R3. Early failure bypasses root-state preservation.** Keep the guard outside the entire merge wrapper. Verify sentinel modification plus a red child still fails the guard. Record stage times and skipped-stage status without a time ceiling.
- **R4. Cancellation creates another load flake.** D1 performs no cancellation of running core work. The pinned-Bun probe supplies the reason a core flag change alone is insufficient.
- **R5. Batch restoration hides the actual integration failures.** Save the failed top/base before routing. The repair seat diagnoses that exact snapshot when needed, then uses attributed failures rather than pretending its restored branch reproduces the stack.
- **R6. A base-red comparison changes scope.** Merge and detached-base runs use the same merge command, arguments and runtime. A full diagnostic run can explain additional failures but does not substitute for the required same-command comparison.

## 5. Questions the fork does not ask

- **Q1. Does the operator explicitly accept reporting only completed stages at merge, with mandatory full diagnostics at repair?** This is the necessary narrowing of the earlier reporting lock.
- **Q2. Who carries the repair-step contract?** The framework merge alias/config change alone does not make a repair seat run core. Name the repair skill or leaf contract that requires and retains the diagnostic run, including failed-stack diagnosis after a split.
- **Q3. What evidence would justify core cancellation later?** It needs measured failure-to-lane-exit delay and a cancellation proof covering nested children, browsers, servers, cleanup and the root-state guard. The current records establish wasted core launches after fast red, but not safe first-failure cancellation inside core.
