# Intake: merge-suite-truth

## Scope

A framework merge verify goes red only for a real product failure: no test reruns a suite the verify already runs, no test depends on where bun is installed, the verify's existing lane limit is connected on the merge path, and no fix raises a limit. Split at the session opening map (slots/map-merged.md, 2026-11-23). This chart also holds the session's original signposts and opening map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#798 (mirrored seed issues/seeds/798-deploy-core-test-ts-pays-105-128-s.md)
- GitHub: Tamdoma/tamdoma-framework#849 (mirrored seed issues/seeds/849-hooks-selftest-a-consumer-repo-with-no.md)
- GitHub: Tamdoma/tamdoma-framework#850 (mirrored seed issues/seeds/850-satellite-network-capture-plan-capture.md)
- GitHub: Tamdoma/tamdoma-framework#851 (mirrored seed issues/seeds/851-hooks-selftest-seedtechpack-materializes.md)
- Operator: 2026-11-23 /chart-issues in door t1xr

## Source: operator 2026-11-23 /chart-issues

I just pulled 67 issues. I need you to consolidate them, categorize them, and then chart them out. The slot B consultant will be Claude Fable 5.2 high effort, and slot C consultant will be AGY Neon high effort. Simplicity, clarity, and elegance. Where you can remove code and redundancies to fix the problem, do that rather than adding new code. Only add new code when necessary. Look at all of the issues from the system's perspective. Look at all of the reinforcing and balancing loops and then the stock and flow analysis. See where the actual problem is and fix it and make it that nothing else breaks. Look at the previous merges and see what the mistakes were. Do not create flaky tests and any other redundancies, just for the sake of solving the current problems fast. You are a systems thinker first.The consultants should be as well. Full autopilot mode, even the signposts.

## Source: Tamdoma/tamdoma-framework#798

# deploy-core.test.ts pays 105-128 s inside expect().rejects on a browser-heavy promise

Source: Tamdoma/tamdoma-framework#798
URL: https://github.com/Tamdoma/tamdoma-framework/issues/798

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-21-async-expect-browser-promise.md

Unverified intake.

## Observation

`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` test `join prep hands the live candidate dist to the check and discards it after failure` (added by commit f54bb4c100, 2026-11-13) printed 117-128 s in every verify run while its twin pass test printed 1-2.5 s. Solo reproductions in the deploy-core-waits leaf worktree showed the same promise costs 104-109 s under `expect(...).rejects.toMatchObject(...)` or `.resolves.toBeDefined()`, and 0.5-0.9 s under `await` + try/catch with the identical product path.

## Suspected cause

Suspected: bun's async-expect wrapper (`expect(promise).rejects` / `.resolves`) multiplies the per-await cost of a promise whose work includes Playwright browser launches and route-interception captures by ~50-100x. All sibling halt tests in the file use `let thrown; try { await ... } catch {}; expect(thrown).toMatchObject(...)` and are fast; `.rejects` on early-halting promises is also fast (0.28 s receipt-missing test). The exact bun-internal trigger is unisolated — minimal reproductions with a plain browser launch, a routed page, Bun.spawn, mock.module and direct captureSite did not reproduce the inflation.

## Impact

`bun run test:cf-workers-deploy` grew from about 150 s to about 290 s; this one test accounts for ~105-128 s of it. Workaround used in leaf deploy-core-waits: the test was rewritten to the sibling try/catch shape (committed 83bee6e9), dropping to 0.92 s.

## Reproduction

Solo: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep hands the live candidate dist"` — ~105 s with the `.rejects` assertion shape, ~0.9 s after the try/catch rewrite. Kept logs: issues/open/suite-regrowth/deploy-core-waits/implementation/check-join-prep-rewrite-1795288841407-1214754.log (105 s `.rejects`), check-join-prep-rewrite2-1795288853489-1299075.log (0.92 s try/catch).

## Missing details

Whether this is a known bun issue; whether the inflation needs a specific second factor inside the promise beyond browser work.

## Environment

bun test v1.4.5 (a7733435c), Linux worktree of framework at 2026-11-21.

## Source: Tamdoma/tamdoma-framework#849

# hooks:selftest "a consumer repo with no framework objects > test:satellite-content exits 0" is red in 21 framework merge runs, timing out at the test limit, and never failed in a leaf-scope run

Source: Tamdoma/tamdoma-framework#849
URL: https://github.com/Tamdoma/tamdoma-framework/issues/849

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

An audit by the akrogon chart door (2026-11-23) over framework merge runs found this test red in 21 merge runs since 2026-11-22, 5 of them after 19:40Z, on 12 different leaves, last on 2026-11-23 00:50. It never failed in the 17 leaf-scope reds the audit also read. Overall, 20 of 37 merge runs since 2026-11-22 19:40Z were red, all in the one command `bun run framework:verify`, with 82 distinct failing names. This is one of two names that recur across leaves (the other is filed separately: `capture plan > capture starts live collection when a matching state has a missing recording`).

Failing excerpt from the kept log `issues/open/review-by-template/repair-round-bound/implementation/check-verify-1795374212318-176357.log` (lines 11285-11289, repeated at 22619-22622 in the final summary):

```text
hooks:selftest | Expected: 0
hooks:selftest | Received: 1
hooks:selftest |       at <anonymous> (.../.claude/hooks/tests/verify-history-free.test.ts:157:66)
hooks:selftest | (fail) a consumer repo with no framework objects > test:satellite-content exits 0 [301507.96ms]
hooks:selftest |   ^ this test timed out after 300000ms.
```

In the same log the sibling tests `print-plan builds the recorded research inputs before planning`, `satellite record keeps the prior fixture when the verifier exits nonzero` and `run-effort-guard-live: nonzero stub exits still record receipts, export .spec, and remove the owned root` fail the same way (timed out after 300000ms) in the same `hooks:selftest` lane, 5 failed tests in that lane.

## Location

- `.claude/hooks/tests/verify-history-free.test.ts`, test `test:satellite-content exits 0` (the assertion at line 157 runs `bun run test:satellite-content` in a consumer-shaped scratch copy of the checkout)
- Command: `bun run framework:verify`, lane `hooks:selftest` (run by `framework:verify:core`, package.json)
- Nested script: `test:satellite-content` (package.json:143)

## Reproduction

Not provided as steps. Frequency: 21 merge runs since 2026-11-22 (5 after 19:40Z, 12 leaves). Not seen in leaf-scope runs.

## Expected behavior

The nested `test:satellite-content` suite passes inside the test limit during a merge verify, as it does in a leaf-scope run.

## Urgency

Each red merge verify blocks the leaf's land and costs a full verify run. About half of the merge runs since 2026-11-22 19:40Z were red, and this name accounts for 5 of them after that time. No workaround known other than rerunning the merge.

## Suspected cause

Reporter (akrogon chart door audit): no cause shown. The audit found no common cause between this test and the other recurring name.

Agent view from reading: the log shows the failure as a test timeout (301507.96 ms against a 300000 ms limit), not a failing nested assertion. The test spawns the whole `test:satellite-content` suite a second time inside `hooks:selftest` (`spawnSync('bun', ['run', 'test:satellite-content'], { timeout: SUITE_TIMEOUT_MS })`), which runs while every other merge lane writes to the same run folder disk. The commit `b6c3d733e1` ("test: set the consumer suite limit from land durations, until akrogon#148") documents the same mechanism: the nested suite took 55 to 277 s in 22 passing land runs and was cut off at 300 s in 12 others, and it raised both limits (`SUITE_TIMEOUT_MS` and `TEST_TIMEOUT`) to 831000 ms as a stopgap. The checked-out file now has 831000, while the inspected log still shows the 300000 ms limit. The `Received: 1` line comes from the test's exit code check after the kill, so a timeout is the supported hypothesis for the inspected log. The other siblings in the log time out at the same 300000 ms, which fits a shared load condition in `hooks:selftest` rather than something specific to `satellite-content`.

Files read: the kept log above, `.claude/hooks/tests/verify-history-free.test.ts`, `package.json` (script lines for `test:satellite-content`, `framework:verify:core`), the message of commit `b6c3d733e1`.

Not inspected: the other 20 red runs' logs (whether they are timeouts or real nested failures), whether the 5 reds after 19:40Z include runs that already had the 831000 ms limit (the later reds up to 2026-11-23 00:50 would then be a different cause or a limit still too low), akrogon#148 itself.

Related reports: none found covering this failure. Searched `Tamdoma/tamdoma-framework`, states all, queries "verify-history-free satellite-content" and "satellite-content exits", limit 10, plus the filing account's reports from 2026-11-21. Looked at closed #113 (a different test file timing out at 300 s under load, closed) and closed #690 (a different failure in a consumer-origin scratch).

## Source: Tamdoma/tamdoma-framework#850

# satellite-network "capture plan > capture starts live collection when a matching state has a missing recording" is red in 12 framework merge runs, timing out at 15000 ms, and never failed in a leaf-scope run

Source: Tamdoma/tamdoma-framework#850
URL: https://github.com/Tamdoma/tamdoma-framework/issues/850

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

An audit by the akrogon chart door (2026-11-23) over framework merge runs found this test red in 12 merge runs since 2026-11-22, 5 of them after 19:40Z, on 9 different leaves, last on 2026-11-23 00:27. It never failed in the 17 leaf-scope reds the audit also read. Overall, 20 of 37 merge runs since 2026-11-22 19:40Z were red, all in the one command `bun run framework:verify`, with 82 distinct failing names. This is one of two names that recur across leaves (the other is filed separately: `a consumer repo with no framework objects > test:satellite-content exits 0`).

Failing excerpt from the kept log `issues/open/review-by-template/repair-round-bound/implementation/check-verify-1795374212318-176357.log` (lines 9970-9972, repeated at 23227-23228 in the final summary):

```text
framework:core-lane-b | test:satellite-network | killed 1 dangling process
framework:core-lane-b | test:satellite-network | (fail) capture plan > capture starts live collection when a matching state has a missing recording [15020.52ms]
framework:core-lane-b | test:satellite-network |   ^ this test timed out after 15000ms.
```

In the same log, in the same lane and script, 6 tests failed. Four others fail with a timeout: `capture plan > matching capture leaves manifest bytes unchanged and starts no audit tools` (15534.72 ms, limit 15000), `recorded replay > both audited chain passes replay the committed set without live tools` (15014.59 ms) and `evidence key > one-input changes move the key; a rerun over the same tree is identical` (5135.90 ms, limit 5000).

## Location

- `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts`, `describe('capture plan')`, test `capture starts live collection when a matching state has a missing recording` (line 219, `15_000` ms limit at line 241)
- Command: `bun run framework:verify`, lane `framework:core-lane-b`, script `test:satellite-network` (`bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`, package.json:138)
- Script under test, run as a child process: `.claude/workflow/scripts/capture-chain-evidence.ts`

## Reproduction

Not provided as steps. Frequency: 12 merge runs since 2026-11-22 (5 after 19:40Z, 9 leaves). Not seen in leaf-scope runs.

## Expected behavior

The test finishes inside its limit in a merge verify, as it does in a leaf-scope run.

## Urgency

Each red merge verify blocks the leaf's land and costs a full verify run. No workaround known other than rerunning the merge.

## Suspected cause

Reporter (akrogon chart door audit): no cause shown. The audit found no common cause between this test and the other recurring name.

Agent view from reading: the log shows a timeout, not a wrong result. The test builds a linked repo (`captureRepo()`), stubs `lighthouse` and `blepsis` with shell scripts, then runs `bun .claude/workflow/scripts/capture-chain-evidence.ts` synchronously with `Bun.spawnSync` and waits for the stub to be called. The script imports `@playwright/test`, `fontkitten`, the renderer and several shared libraries, and calls `installedChromium()` and `installedLighthouseVersion()` before it reaches the stub, so its start-up cost depends on machine load. The log line `killed 1 dangling process` sits directly before the fail, and the merge verify runs `framework:core-lane-a`, `core-lane-b`, `core-lane-c`, `hooks:selftest` and the rest lanes in parallel (`framework:verify:core`, package.json:193), so a 15 s limit that holds on a quiet leaf-scope run may not hold under merge load. Closed #456 and #495 describe the same kind of load-driven slowdown and intermittent timeouts in this and the deploy test suites. Two sibling tests in the same file and lane, with limits of 15000 ms and 5000 ms, time out in the same log, which fits a shared load condition rather than something specific to this test. `hooks:selftest` also has 5 tests timing out at 300000 ms in the same run.

Files read: the kept log above, `.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` (lines 1-40 and 200-270), `.claude/workflow/scripts/capture-chain-evidence.ts` (imports and spawn points), `package.json` (script lines for `test:satellite-network`, `framework:verify:core`, `framework:core-lane-b`).

Not inspected: the other 11 red runs' logs (whether they are timeouts), measured start-up time of `capture-chain-evidence.ts` under merge load, what the dangling process was.

Related reports: none found covering this failure. Searched `Tamdoma/tamdoma-framework`, states all, queries "chain-evidence capture plan" and "capture plan", limit 10, plus the filing account's reports from 2026-11-21. Related but different, both closed: #456 (framework:verify slowed to about 21 min by live lighthouse/blepsis chain renders in fixture-network tests) and #495 (test:cf-workers-deploy capture-settle tests failing intermittently in full merge verify).

## Source: Tamdoma/tamdoma-framework#851

# hooks:selftest "seedTechPack materializes the slice pack" fails wherever bun is not in a system folder: the test passes env {} and capture-audit spawns "bun" without PATH

Source: Tamdoma/tamdoma-framework#851
URL: https://github.com/Tamdoma/tamdoma-framework/issues/851

Origin repo: MDConsultingNY/doctor-lanna

Unverified intake.

## Observation

At release a442fb47c8056d64021eee4e5715ffe2615f3964, `bun run hooks:verify` exits 1 in this consumer. In the latest full run this was the only failing test of 5700 in hooks:selftest:

```text
TypeError: undefined is not an object (evaluating 'build.stderr.trim')
      at seedTechPack (.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts:205:59)
      at <anonymous> (.claude/hooks/tests/backlink-capture-seeds.test.ts:29:16)
(fail) seedTechPack materializes the slice pack inside a consumer without its fixture tree [5.31ms]
```

It failed in all four runs on 2026-11-23: three full runs and once alone. The TypeError does not name the spawn failure.

## Location

`.claude/hooks/tests/backlink-capture-seeds.test.ts:24`, `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts:196-206`, `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:42-44`. Command: `bun run hooks:verify`.

## Reproduction

1. Linux, Bun 1.4.4 installed through mise under the home folder and on PATH. No bun in /usr/bin, /usr/local/bin or /bin.
2. `bun test ./.claude/hooks/tests/backlink-capture-seeds.test.ts`

Fails every time. The spawn behavior alone: `spawnSync("bun", ["--version"], { env: {} })` returns status null and error ENOENT; with `env: { PATH: process.env.PATH }` it returns status 0 and 1.4.4.

## Expected behavior

The test result does not depend on where bun is installed.

## Urgency

Low to medium. No product code is affected, but hooks:verify is always red on such a machine, which can hide a real failure. Workaround: none used; the failure was checked by hand.

## Suspected cause

The test's consumer has `env: {}`. `scriptEnv` returns only `consumer.env` plus `BUN_OPTIONS`, so `seedTechPack` spawns the bare name "bun" with no PATH and the spawn fails with ENOENT. `build.status` is then null and `build.stderr` is undefined, so the error path throws the TypeError instead of reporting ENOENT. Machines with bun in a default system search folder would not see it.
Whose view: agent.
Files read: the test, capture-audit.ts (lines 190-208), satellite-replay-consumer.ts (lines 42-44), as installed consumer copies of release a442fb47c. The test line and the spawn in capture-audit.ts were also read at source main 093980a49 and are the same there.
Not inspected: other callers of scriptEnv, and the framework CI's bun location. A passing run on a machine with bun only under the home folder would disprove this.
Related reports: Tamdoma/tamdoma-framework#849 (another hooks:selftest red with a different cause, a timeout). Searched Tamdoma/tamdoma-framework, all states: "seedTechPack", "backlink-capture-seeds", "capture-audit", "bun ENOENT PATH", "scriptEnv" (limit 5-6), plus own reports created >=2026-11-21 (limit 20).

## Agent findings

- Pull 2026-11-23T17:27:51Z: 67 open seeds. 33 identities already sit in chart intakes (dedupe by `- GitHub:` and `GitHub provenance:` lines and seed numbers in INTAKE/CHART): #697 #707 (local-page-plan, open), #708 #716 (independent-fixes, open), #712 (wireframe-brief-control, open), #719 (place-pages, open), #721 #722 (writer-follows-spec, open), #806 #807 #817 #821 #823 #826 #834 (page-data-by-script, open), #649 (state-field-bugs), #650 (framework-model-judgment), #677 (installed-site-recovery), #682 (site-output-signal), #723 (test-run-fixes), #780 #781 (framework-update-legacy), #787 (workers-deploy), #789 #791 (seo-audit-lane), #795 (analytics-port), #805 #818 (thin-and-geo-templates), #809 #810 #811 (truthful-gates), #819 #832 (one-home-per-fact); the last ten charts are handed off. No identity sits in any leaf `sources`.
- Decision sections: #835-#846 each hold `## Operator decision (Ivan Juras, 2026-11-22)`; author ivanjuras, no body edits (lastEditedAt null, userContentEdits totalCount 0), permission admin; all count (record in each seed-decision fork).
- #798 delivered by leaf deploy-core-waits, commit f3afaeff0b on main (map-merged.md); closed on GitHub 2026-11-23 with `akrogon close ... --by` naming that leaf and commit.
