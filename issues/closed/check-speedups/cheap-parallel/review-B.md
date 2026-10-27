# Review B: cheap-parallel

Base: `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc`
Reviewed head: `57478074cc8e1c3daae439600427d6ef27a5d613`
Phase: initial `check.review`, slot B, 2026-10-25.
Verdict: **ready**. No Fixes, Nits, or operator actions.

## Scope and contracts

Reviewed brief, design, plan, report, the entire three-file diff, runner consumer, existing stage/reach-once tests, browser-owner isolation and ledger writes. Only the cheap runner flag changes in package.json. The member sequence is identical to base. Core, rest lanes, stage runner and check configuration are unchanged. No producer/consumer dependency or shared member output was identified.

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md` and `.claude/guides/testing.md`. No documented behavior changed. No AREA.md is changed or deleted. No lesson is changed.

Diff evidence, read back with `akrogon log`:

`check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-speedups/cheap-parallel/implementation/check-review-b-diff-1792957822046-1296023.log`

## Verification

Read the cited implementation logs using `akrogon log`, then independently audited member prefixes and completion lines against the live manifest. Audit evidence, also read back:

`check review-b-proof-audit-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-speedups/cheap-parallel/implementation/check-review-b-proof-audit-current-1792957866288-1299098.log`

- C1: `check cheap-parallel-green: 0 implementation/check-cheap-parallel-green-1792957427218-317016.log`. All 21 members have exactly one completion, no missing or extra prefix, no failure. Interleaved member output supports concurrent execution.
- C2: `check cheap-two-break: 3 implementation/check-cheap-two-break-1792957515561-672246.log` names `bun:verify-pin | Exited with code 3` and `lint | Exited with code 4`. `check stages-stop-after-cheap: 3 implementation/check-stages-stop-after-cheap-1792957538022-721431.log` names both and prints `verify-stage framework:verify:core not_run`. These are the planned deliberate failures, with the live manifest restored.
- C3: the green run above and `check cheap-repeat-2: 0 implementation/check-cheap-repeat-2-1792957480495-653600.log`, `check cheap-repeat-3: 0 implementation/check-cheap-repeat-3-1792957496096-666682.log` each contain the same 21 unique member completions and no failures. Report records unchanged empty status across the series. Review also finds a clean worktree.
- C4: `check cheap-membership-pins: 0 implementation/check-cheap-membership-pins-1792957557523-763987.log` (9 pass), `check cheap-alias-guards: 0 implementation/check-cheap-alias-guards-1792957561650-841919.log` (26 pass), `check cheap-stage-pins: 0 implementation/check-cheap-stage-pins-1792957563858-842329.log` (39 pass). The two modified expectations were red on the sequential script in the planned pin logs and green after the flag change. `check c4-alias-in-both-stages: 1 implementation/check-c4-alias-in-both-stages-1792957580082-863083.log` fails specifically on duplicated executable alias reachability. Browser-owner remains in cheap, and cheap remains the sole stage before core.
- C5: reviewed all three `implementation/base-{1,2,3}.log` files and the three `check-c5-head-*` logs. Each contains all 21 unique member completions with no failures. Report records alternating pinned base/head runs, pair-start host checks, the same external timer, per-run load and Bun versions. Walls are base 34.53/30.37/27.43 s and head 18.71/15.32/14.40 s. Median ratio is 15.32/30.37 = 0.5044, below 0.80. Base logs are direct recordings because run-check refused the detached base worktree. They prove this specific timing outcome and do not replace configured checks. Full-verify impact is recorded as the cheap-stage reduction only.

Configured check evidence: implementation reports `akrogon verify` green on this exact head, `verify cheap: 0 implementation/check-cheap-1792957779436-1288609.log`. Read that log back and audited all 21 unique successful completions. No planned test is skipped, filtered or disabled by the diff. No product, test, helper or fixture changed after these proofs. Existing evidence suffices, so no suite rerun was needed. The empty `review-b-proof-audit` log was an unsuccessful audit invocation through stdin and supplies no evidence; the explicit `python3 -c` audit above replaces it.

## Test-Change trailers

Commit `50499ff53d3728a4d3d05af569000fcbb668f61c` contains both required trailers for the changed existing test files under `src/test-files.ts`:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts design.md standing design: cheap-parallel Q2 2a replaces the sequential cheap runner with --parallel, so the framework:verify:cheap runner prefix expectation changes deliberately
Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts design.md standing design: same prefix change plus the test name drops the 'in order' claim the parallel runner no longer makes
```

Both cite the locked design's explicit expectation changes and match the diff. The guard test name now states parallel execution. The reach-once assertions are retained. The product commit changes no test file and requires no trailer. No proof-command correction changes the planned tests or cases.

## Merge attempt 168e4740-29cb-4f5d-920a-433e861a25fc (2026-10-25)

Command-applied top and tested head: `57478074cc8e1c3daae439600427d6ef27a5d613`. Rebase target: `f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc` (`origin/main`), unchanged from review. Clean tree, no conflict or additional diff. State evidence, read back with `akrogon log`:

`check merge-b-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-speedups/cheap-parallel/implementation/check-merge-b-state-1792958180998-1802064.log`

Land's verify run `f82e93ee-215c-4cc7-b253-1c1b4e0b10e4` failed. Entry command: `akrogon verify --attempt 168e4740-29cb-4f5d-920a-433e861a25fc`; configured merge command `verify` is the same command, invoking the framework staged verification. Read `implementation/check-verify-1792958158294-1301419.log` through `akrogon log`. Cheap passed (`wall_time=15.8s exit_code=0`). Core failed because `test:playback-probe` reported:

```text
error: click did not pause the video
Expected: true
Received: false
(fail) pause persistence observes the page re-entry callback inside the window [183385.53ms]
6 pass / 1 fail
```

Failure location: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts:190`. That file and its implementation are unchanged by this leaf. The changed cheap stage completes before core begins, and the failure is the playback test's existing click/pause synchronization. No plausible cause in this leaf's flag and expectation diff was identified. Started the required unchanged-head full verify rerun, run `98104081-2ed6-4461-aed9-96b3aa9fe7fc`. No code or test expectation changed.

Rerun `98104081-2ed6-4461-aed9-96b3aa9fe7fc` passed on the unchanged head: `verify merge 57478074cc8e1c3daae439600427d6ef27a5d613: green`. Read `implementation/check-verify-1792958441325-1805563.log` via `akrogon log`. Cheap: 14.2 s, exit 0. Core: 232.9 s, exit 0. The same playback case passed in 68.31 s. Disposition: **inconsistent**, with the original red and this green log retained. No known-red comparison is needed after a green retry.

Merge-cost review: slowest scripts were rest-c 232.93 s, rest-d 230.03 s, rest-b 207.70 s, rest-a 194.68 s, render-satellite 156.42 s, cf-workers-deploy 155.79 s, factory-update 132.74 s, hooks:selftest 126.10 s, audit-satellite-network 117.89 s and motion-probe 110.30 s. The new `akrogon flaky` entry is the playback pause-persistence test at 2026-10-25T20:00:41.760Z. This flip is outside the leaf's changed files. Cheap remains about 14 s in full verification; no attributable core cost regression is established.

Kept evidence, read back with `akrogon log`:

`check merge-b-final-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-speedups/cheap-parallel/implementation/check-merge-b-final-evidence-1792958450453-2116147.log`

`akrogon phase cheap-parallel merged --slot B --check --attempt 168e4740-29cb-4f5d-920a-433e861a25fc` returned `ok`. No repair, new commit, or test change was made during merge. Completion-owner briefs gathered: cheap-parallel and playback-pause-wait under check-speedups.
