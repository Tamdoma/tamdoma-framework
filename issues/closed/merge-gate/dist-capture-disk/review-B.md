# Review B: dist-capture-disk

Date: 2026-10-10
Phase: check.review
Base: 5cb74c3c6002f12a5d463e5728dd5763cd828188
Reviewed head: 525b006b40c99f79f8db6561781126548206505c
Verdict: fix

## Findings

### F1: Required selftest remains red in the leaf worktree

Source/check: the configured `selftest` check runs `bun run hooks:selftest` from this nested leaf worktree. Review reproduced 3490 pass / 1 fail, exit 1. The sole failure is `video intake CLI and binary resolution > C8: missing ffmpeg-static/ffprobe-static fails the run naming the dependency; no PATH spawn happens`, at `.claude/hooks/tests/video-intake-optimizer.test.ts:635`: the spawned optimizer exits 0 while the test expects a nonzero exit.

Trace: C8 renames only `NODE_MODULES/<pkg>` at lines 630–632, then starts the optimizer from its original source path at line 634. The optimizer's `createRequire(import.meta.url)` at `.claude/skills/_shared/scripts/video-intake-optimizer.ts:173` also searches ancestors. A live listing of `require_.resolve.paths("ffmpeg-static")` with existing packages finds both this leaf's `node_modules/ffmpeg-static` and `/home/ivan/Work/infra/tamdoma/framework/node_modules/ffmpeg-static`. Removing the first does not establish the test's missing-dependency precondition. The fixture expects failure while a usable dependency remains available.

Consequence today: the required selftest rejects this leaf and every similarly nested worktree with ancestor dependencies. The implementation report labels it a known limitation but that does not satisfy the check. Fix the fixture's isolation so the missing-dependency case actually has no resolvable package, retaining the regression assertions. This is a test-fixture defect, not evidence that the dist-capture change broke the optimizer.

Base comparison: ran the exact same command, `bun run hooks:selftest`, with its full-folder scope and unchanged package script, in a detached base checkout allocated with `mktemp -d` under the exported TMPDIR. Installed with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`. Base completed 3491 pass / 0 fail, exit 0, 216.36s. Leaf completed 3490 pass / 1 fail, exit 1, 207.26s. Both used Bun 1.4.2 (744846f84). The base's temporary location has no framework ancestor dependency, so its green result does not establish a red-on-base stop or reproduce the nested-worktree condition. The source trace above explains the material condition. Base checkout removed with `git worktree remove --force` before verdict.

Logs and saved exit statuses:
- Leaf: `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/tmp.pYMIHHCxlj/leaf-selftest.log`, `leaf-selftest.exit` (1). Tail: `3490 pass`, `1 fail`, `Ran 3491 tests across 232 files. [207.26s]`, `error: script "hooks:selftest" exited with code 1`.
- Base: `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/tmp.pYMIHHCxlj/base-selftest.log`, `base-selftest.exit` (0). Tail: `3491 pass`, `0 fail`, `Ran 3491 tests across 232 files. [216.36s]`.

### F2: Required final parallel verification evidence is absent

Source/criterion: design Taken 5a and Standing design require the removed-path/equivalence proof to end with one full parallel `framework:verify`, recording Bun revision, `/proc/loadavg`, and `/proc/pressure` totals. The brief also requires final proof at the final commit. The report lists deploy tests, parity/contracts, typecheck and selftests, but no such full run or system measurements.

Consequence today: the scoped tests demonstrate the replacement's behavior, but the agreed proof under the full parallel workload that exposed the socket failures remains unverified. This is a material verification/report gap. After repairs, A must run the required full verification at the final head and record its command, head, result, Bun revision and requested measurements in `implementation/report.md`. B did not run `merge_checks` during review.

## Verification and scope

Read brief, design, plan and implementation report before diff inspection. Debate is disabled, so positions-B/rebuttal-B are absent as expected. Reviewed both changed files and the live capture/compare/protected-route caller contracts. No AREA.md changed. Opened the deploy skill's documented behavior and followed the reference index. No documented behavior changed.

The diff removes `serveDistDir` from `captureSite({ distDir })`; local-origin requests resolve through the shared resolver and fulfill with the same bytes and MIME mapping. Other requests retain route.fetch and redirect replay. No caller/schema changes or unrelated implementation changes were found.

Dependency setup: configured locked frozen install passed. Reported parity/contracts and deploy typecheck evidence is adequate for the unchanged checked surfaces. The report's full deploy suite passed on its rerun (355/0). The reported traversal guard deliberate-break proof turns both traversal tests red and restores the guard.

Review rerun for the parity/status concern: `bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t 'gate wiring|join prep|disk capture'` passed 44/0, exit 0, 275.86s. Includes URL/disk parity, all join refusal cases, external-request fetch counting, and traversal refusal. Log: `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/tmp.pYMIHHCxlj/capture-tests.log`; saved status: `capture-tests.exit` (0).

The report overstates its parity tests' 404 document evidence: fixture 11 and the new external fixture have 200 documents; `/missing.png` is an asset. The existing dotted protected-route join test does assert disk documentStatus 404. Review additionally used that real criterion's `/release/v1.0/index.html` layout, captured it through both dist and serveDistDir/baseUrl paths, and asserted both document statuses 404 and identical response digest signatures. Passed. Log: `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/tmp.pYMIHHCxlj/missing-route-parity.log`. The temporary dist was removed in finally. This resolves the parity concern without a separate finding.

The selftest deletes the tracked `.claude/skills/test-bsf-scripts-batch/SKILL.md` via batch-scripts.test.ts's afterAll fixture cleanup. Restored that exact file to reviewed HEAD after the run. Final worktree is clean. No commits, peer-review reads, operator actions, external mutations or reusable Nits.

## Test-Change trailers

Range: 5cb74c3c6002f12a5d463e5728dd5763cd828188..525b006b40c99f79f8db6561781126548206505c

525b006b40c99f79f8db6561781126548206505c:
`Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added disk-capture traversal/external/documentStatus cases; no existing expectation changed`

The path matches akrogon's src/test-files.ts rule (`test` segment and `.test.ts` basename). Accepted: the added documentStatus assertion and three new cases implement the brief's parity, traversal and no-local-fetch outcomes. No existing assertion, fixture or expected output was removed or weakened.

## check.repair — 2026-10-10

Reviewed both initial reviews at 525b006b40c99f79f8db6561781126548206505c. A has no Fixes or operator actions. Repaired F1 in commit b723c8c795e2025f100c0923616a08b355c33ac6. F2 remains handed to A below.

### F1 repaired

C8 now copies the real optimizer and its two source dependencies into separate temporary projects for each absent package. Each project links only sharp and the other binary package. It proves the omitted package cannot resolve, then runs the real CLI and retains both original error assertions. It cleans both CLI and spec fixtures in finally. No production code changed, no shared installation is renamed, and no old assertion was weakened. This is a test-fixture repair using the existing failing regression, recorded as one test-only commit with the required Test-Change trailer.

The parent checkout's packages were absent at repair start, so the unmodified C8 temporarily passed in the leaf. Recreated the review's actual nested layout under TMPDIR: copied the existing test plus optimizer/photo/mockup source files into a nested project, linked the installed sharp/ffmpeg/ffprobe packages locally, and provided an ancestor node_modules link to the same installation. Running `bun test <temporary-nested-project>/.claude/hooks/tests/video-intake-optimizer.test.ts -t 'C8:'` before the repair reproduced `expect(proc.status).not.toBe(0)` with received status 0: 0 pass / 1 fail, exit 1, 102ms. Copying only the repaired test into that same layout and rerunning the identical command passed 1/0, six assertions, exit 0, 101ms. The new fixture prevents ancestor dependency resolution rather than relying on the current checkout layout. Temporary replay tree removed after proof.

Direct repaired-leaf command `bun test ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'C8:'` also passed 1/0, six assertions, 97ms.

Evidence directory: `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/tmp.QqdzoSHrLZ/`. Red/green logs: `F1-before-nested.log`, `F1-after-nested.log`, with saved exit files 1 and 0. Direct green: `F1-after.log`.

### Checks and done-criteria after repair

All runs below use final repair head b723c8c795e2025f100c0923616a08b355c33ac6. Configured setup passed using locked `bun install --frozen-lockfile`. Bun: 1.4.2 (744846f84).

- Configured `parity`, `contracts`, `test`, and `test_changed` checks each passed with the printed locked frozen installation and shell command. `test_changed` used AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188. Existing contract warnings only. Logs/status files: `parity`, `contracts`, `test`, `test_changed` under the evidence directory, each exit 0.
- Configured selftest (`bun run hooks:selftest`, after locked setup): 3491 pass / 0 fail, exit 0, 171.88s. Logs/status: `selftest.log`, `selftest.exit` (0). The unrelated tracked batch-scripts fixture deleted by that suite's cleanup was restored exactly to HEAD. Final git status is clean.
- Plan's leaf suite, `bun run test:cf-workers-deploy`: 355 pass / 0 fail, exit 0, 299.30s. Logs/status: `deploy-suite.log`, `deploy-suite.exit` (0).
- Plan's `bun run test:migrate-deploy-workers:typecheck`: exit 0. Logs/status: `typecheck.log`, `typecheck.exit` (0).
- Done-criterion 1: full deploy suite passes URL/disk page and asset digest/status parity, external-request parity, and missing-asset digest checks. Repeated the review's protected dotted-route missing-document comparison at repair HEAD: both modes return documentStatus 404 with equal digest signatures. Output: `protected dotted route: disk=404 server=404 digests equal`, in `missing-route-parity.log`. Temporary dist removed in finally.
- Done-criterion 2: full deploy suite passes protected-route refusal cases, including the dotted route's disk documentStatus 404. Server/disk 404 parity confirmed by the comparison above.
- Done-criterion 3: full deploy suite passes the external-only route.fetch count assertion. Source inspection still shows no serveDistDir call in captureSite; the only executable occurrence is its export definition.
- Done-criterion 4: both disk traversal tests pass in the full deploy suite, including encoded traversal and lexical resolver refusal.

No merge_checks run, no open operator action, no reusable Nit held by B. git diff --check passed. No temporary scripts or replay source copies remain.

### Handed to A

- F2: required final parallel framework verification is a required live run, excluded from B's check.repair runner set. A must resolve the missing final-head verification evidence required by design Taken 5a and record command/head/result, Bun revision, loadavg and pressure totals in implementation/report.md. Update the report's obsolete C8 known limitation using the repaired selftest evidence above. No plan/design change is requested.

## Re-check after check.fix — 2026-10-10

Prior reviewed head: 525b006b40c99f79f8db6561781126548206505c.
B repair head before A's pass: b723c8c795e2025f100c0923616a08b355c33ac6.
Current base after rebase: 4584cf7cb3f09041f99a22251b2fe2cf08342d7c.
Reviewed head: 9341260bb2c0bc9c56859e48540a21673ee03ffe.
Verdict: fix.

### Scope and resolved findings

The leaf was rebased onto sibling page-measure, motion-probe, and C8 repairs. Current base..HEAD contains only the original two dist-capture files. A direct comparison of those two files against b723c8c79 is empty, so the previously reviewed capture implementation and tests are unchanged. Reviewed the repair/report changes without reopening the initial diff's acceptance scope.

F1 is resolved by ancestor commit ffaa233f4efaab5dd44e3d2ecf45d9f19247de98. Its C8 fixture copies the real optimizer sources to separate temporary roots, includes only the available dependencies and retains the CLI's nonzero-exit and named-dependency assertions. The sibling version replaces B's equivalent repair; the CLI assertions still catch the same missing-package failure. Review reran `bun test ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'C8:'`: 1 pass / 0 fail, four assertions, 120ms. No shared installation is renamed.

The required final parallel verification did run and passed at reviewed head. Read `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/framework-verify-3.log`: terminal `VERIFY_EXIT=0`, fast/core complete, selftest 3491 pass / 0 fail, deploy suite 355 pass / 0 fail, motion-probe complete. The report records the matching head, command, loadavg, and CPU/memory/IO pressure totals. No verification rerun is needed for the remaining report correction below.

### F2 remaining: repair report stamps the launcher as the suite runtime

Introduced by A's new check.fix round 3 verification entry in implementation/report.md: the successful run is attributed to Bun 1.4.2 revision `744846f844374847c902b5e7fd59b4342a51ef99`, but the actual recorded tests use `bun test v1.4.3-canary.1 (620b50f6a)`.

Real source and trace: `bun run framework:verify` runs package scripts whose child commands resolve the project's node_modules binary. The successful log reports the 620b50f6a runtime at lines 2 (parity), 34 (selftest), 6055 (deploy suite), 6056 (render suite), and throughout the remaining test stages. Live inspection confirms node_modules/bun/package.json version `1.4.2-canary.20261008.1+620b50f`; `./node_modules/.bin/bun -e 'console.log(JSON.stringify({version:Bun.version,revision:Bun.revision,executable:process.execPath}))'` returns version `1.4.3`, revision `620b50f6abea3413a30235c5885bfe8cbffd592d`, executable `<worktree>/node_modules/bun/bin/bun.exe`. The identical shell command using plain `bun` returns version `1.4.2`, revision `744846f844374847c902b5e7fd59b4342a51ef99`, executable `/usr/bin/bun`.

Consequence today: the repair's required runtime evidence identifies the launcher instead of the runtime that produced the test results, preventing the recorded revision from correctly identifying the successful suite environment. This is material to design Taken 5a's explicit Bun-revision evidence requirement. It does not invalidate the observed green result.

Repair: correct the final successful-run entry in implementation/report.md to distinguish the system launcher from the project-local test runtime, recording the actual suite revision `620b50f6abea3413a30235c5885bfe8cbffd592d` and the log's `1.4.3-canary.1` banner. Use the existing successful log and live binary evidence. No code change, new full run, plan change or additional acceptance criterion is requested.

### Trailers and disposition

Current base..HEAD Test-Change trailer on 9341260bb is unchanged from the originally reviewed test commit and remains accepted against the brief's parity/traversal/no-local-fetch outcomes. Ancestor ffaa233f4's trailer explicitly cites review F1's nested-base C8 output and ancestor resolution; accepted against that recorded real source. No expectations were weakened by the repair. No changed AREA.md, new documented behavior, operator actions or reusable Nits. git status is clean and git diff --check passes. No commits made during re-check.

## check.repair — 2026-10-10, F2 runtime evidence correction

Head unchanged: 9341260bb2c0bc9c56859e48540a21673ee03ffe.

F1 remains resolved. Repaired the only remaining Fix, F2, in the leaf's implementation/report.md. The successful run now records both the system launcher and the project-local test runtime.

Before: `Bun: 1.4.2, revision 744846f844374847c902b5e7fd59b4342a51ef99`.
After: launcher `/usr/bin/bun`, version 1.4.2, revision `744846f844374847c902b5e7fd59b4342a51ef99`; test runtime `node_modules/bun/bin/bun.exe`, logged banner `1.4.3-canary.1`, revision `620b50f6abea3413a30235c5885bfe8cbffd592d`.

Verified the saved report text against the successful log's `620b50f6a` banners and the installed project binary's full Bun.revision. Re-read the log's terminal `VERIFY_EXIT=0`. It confirms parity 0 fail, contracts ok, selftest 3491 pass / 0 fail, deploy 355 pass / 0 fail and deploy typecheck complete. The unchanged-head full verification covers the configured checks and all four done-criteria already verified in the preceding re-check. Reused that completed evidence because this repair changes only its runtime description, with no code/head/test/environment change or unresolved test concern. No suite or merge_checks rerun was needed.

Only the lifecycle report outside the worktree's tracked code was edited, so there is no code commit for this artifact correction. git status is clean and git diff --check passes. No temporary helper, operator action or reusable Nit. No Fix remains and nothing is handed to A. F2 is resolved.

## Merge verification — 2026-10-10

Attempt: 8d213e3c-ef3c-4bc5-8855-3e87b26dee13.
Tested base: ac40f01aeb9fe2764bd967dc475b06a55d45e885.
Tested top: 7dcec04b8840f0afb4f1fa41323153f8f908f74b.
Applied stack has no carried members. Range-diff from the reviewed base/head to the applied base/top reports both leaf commits equivalent. No fetch, rebase or commit performed by B.

Configured merge check, exactly invoked: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`, with AKROGON_BASE=ac40f01aeb9fe2764bd967dc475b06a55d45e885. Exit 0; all stages complete. Configured merge_covers includes parity, contracts, test, test_changed and selftest, so no uncovered check remains. No advisory commands configured.

Evidence: `/tmp/akrogon-1000/dist-capture-disk-407c169f415c/tmp.GTtb4ahqnb/verify.log`; saved terminal status `verify.exit` = 0. Fast completed in 246.72s including selftest 3497 pass / 0 fail. Parallel core completed in 300.31s including deploy 355 pass / 0 fail, all disk-capture tests, motion-probe, render, variant review and audit groups. Test runtime: project Bun revision `620b50f6abea3413a30235c5885bfe8cbffd592d`, log banner 1.4.3-canary.1; system launcher remains revision `744846f844374847c902b5e7fd59b4342a51ef99`.

End measurements: loadavg 3.85 7.37 10.50; CPU pressure some total=6415119444; memory some total=36118145 / full total=34043114; IO some total=1116455107 / full total=1016861496. Start pressure is preserved by the attempt's batch state.

Restored the test-generated tracked context-loading coverage report and batch-scripts fixture to the tested HEAD. Removed the generated Python bytecode file and its now-empty cache directory. Worktree is clean, HEAD still equals the recorded top. No open Fix, Nit or operator action.

Completion context: merge-gate ISSUE.md and this leaf's brief read. Other leaves remain open, so this batch does not finish the parent issue. Await command's actual completion lines before any broadcast.
