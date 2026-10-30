# Review B: lighthouse-floor-delivery

Date: 2026-10-29. Phase: `check.review`. Verdict: `nits`.

Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Reviewed head: `5283601f1019d3df9557a49883bdbfd45a6e779b`.
Reviewed all six changed files, brief, binding design, plan, implementation report, standing design, reference index and skills area entry. No peer review was read. No code changes or commits made.

## Findings

No Fixes.

N1: Explicit encoding refusal loses to a wildcard. In `static-http.mjs:31`, `accepts()` independently accepts any matching named or wildcard token. A real loopback request with `Accept-Encoding: br;q=0, *;q=1` returns `content-encoding: br`; `br;q=0, gzip;q=0, *;q=1` also returns Brotli. The wildcard should not override the explicitly refused coding. The probe used the actual server and raw Node HTTP response, not a decoding client.

Deferred because these are hand-written header combinations, and tracing current Lighthouse/browser, page-measure and capture consumers found no integration producing them. Normal browser offers and the planned explicit `q=0` cases pass. This establishes an edge concern, not a current realistic source under the review rule. A captured request from a real consumer producing this combination, with the decoding consequence, would promote N1 to a Fix against the negotiation contract. No test or issue added for this deferred case.

Evidence: `check b-encoding-and-floor-boundary: 0 implementation/check-b-encoding-and-floor-boundary-1793276945322-1826552.log`, read back with `akrogon log`. The probe closed its server and removed its temporary directory in `finally`. Setup ran under the configured install lock first. No grant, external service or paid operation was needed.

## Criteria and verification

- C1: The raw-socket static HTTP suite passes all 11 tests, including the nine extensions, Brotli/gzip/identity, refusal, preference, Vary, binary types, short bodies, ranges and post-transform bytes. Quality 5 is set directly in the Brotli call. Reviewed the planning base-red and deliberate-break logs for membership, size floor, transform order, range precedence, refusal, Vary and encoding preference. The first base attempt failed dependency resolution and is not behavior evidence; the completed second base attempt runs the actual cases and fails on missing compression.
- C2: The full planned `bun run test:lighthouse-floor` passes 10 tests, including exactly two real Lighthouse launches. Report-sequence tests cover retry, pass, best-of-three failure, environment precedence including run three and benchmark 1000, and missing score on a retry. Traced `main()` to confirm each launch prints before deciding, reruns only on `rerun`, exits nonzero for environment/missing-score/floor, and preserves cleanup. A separate current-head probe confirms `[score 56, score 85]` produces `rerun`, then `pass`. Reviewed the environment-precedence and missing-score deliberate-break reds.
- C3: Read the full changed `post-build-gate.md`. Its gate description, report checklist and recovery table contain the new code and per-run fields, describe an environment result as a measurement problem, and require one quiet-machine rerun followed by operator escalation. No other documented behavior changes. No `AREA.md` changes or removed area/index pointers are in the diff.

Kept proof logs, all read through `akrogon log`:

- `check pick-u1-tests: 0 implementation/check-pick-u1-tests-1793276457098-1478850.log` (11 pass).
- `check criterion2-full-suite: 0 implementation/check-criterion2-full-suite-1793276733280-1643737.log` (10 pass, full package command).
- `check consumers-libraries: 0 implementation/check-consumers-libraries-1793276614927-1515695.log` (59 pass, all five planned library suites).
- `check consumers-verify-render: 0 implementation/check-consumers-verify-render-1793276621689-1610612.log` (23 pass, all four planned verify/render suites).
- `check consumers-probes: 0 implementation/check-consumers-probes-1793276688841-1612861.log` (7 pass, both planned impeccable suites).
- `check cheap: 0 implementation/check-cheap-1793276761300-1647565.log`, produced by `akrogon verify`, receipt `2e613703-3736-483f-8f64-4e72b0586340`.

The receipt names tested head `280903a5d2df9e37563f268956934ecf1615d3b2`; its tree and the reviewed head's tree are identical (`bac01f9e1fc5ee3387bd32c661955d558accc5bf`). The intervening commit only supplies a message trailer. Proofs postdate the final changes to tests, helpers and product files. No planned command was skipped, disabled or replaced by a filtered run. Filtered planning/unit runs are supplemental. No proof-command correction, unexpected red, known-red allowance or missing current proof was found. Existing green results were reused rather than repeating the suites.

## Test-Change trailers

Path classification checked against installed akrogon's `src/test-files.ts`. All three changed test-classified paths have trailers in `base..HEAD`:

1. T1, `e93890167d9991016f5d74d75f936fd38a52b305`: `Test-Change: .claude/skills/_shared/libraries/static-http.test.ts — adds raw-socket cases for br/gzip/identity negotiation, vary, the nine-extension set, the 50-byte floor, range precedence and post-transform compression; red on base (no negotiation exists), green against a temporary implementation; no existing case's asserted outcome changed.` Accepted against brief criterion 1 and the preserved red/green logs. Existing cases are unchanged.
2. T2, same commit: `Test-Change: .claude/skills/dev-build-astro/test/lighthouse-floor.test.ts — adds decidePageRun run-policy sequences over edited real fixtures and extends the routeLine contract with score/benchmarkIndex/load1 fields; red on base (decidePageRun absent, old line format), green against a temporary implementation; the two real launches stay the suite's only launches.` Accepted against criterion 2. The changed existing route-line assertions implement its explicitly required evidence fields. No prior regression case was removed.
3. T3, `5283601f1019d3df9557a49883bdbfd45a6e779b`: `Test-Change: .claude/skills/dev-build-astro/test/lighthouse-floor/capture-fixture.mjs — header comment only: notes recaptured fixtures are served through the compressing serveStatic so transfer fields differ; no script logic, test logic or expectation changed.` Accepted against design/plan D10. No fixture or expectation was re-recorded or loosened.

## Lessons and operator actions

N1's reusable mechanism and review judgment are recorded in the registered checkout's `learnings/history/2026-10-29-encoding-wildcard-refusal-review.md`, with an active line in `learnings/LESSONS.md`, left uncommitted. This is a judgment lesson about protocol precedence and source evidence, not a fixed source-pattern guard. No issue filed for the deferred case. No operator action is required.

Requested destination: `merge`, verdict `nits`; actual phase result is supplied by `akrogon phase` after this artifact is saved.

## check.repair — 2026-10-29

Read both initial reviews at `5283601f1019d3df9557a49883bdbfd45a6e779b`. A's F1 was the only Fix. Both seats' N1 names the same deferred encoding concern.

Repaired F1 in commit `23cf90357b11132519ad975934cb5e59250163c8`, changing only the report checklist in `post-build-gate.md:249`. Before: the environment code was described as an “acceptable measurement outcome” inside the PASS/FAIL item. After: it is an “inconclusive measurement: do not mark PASS, rerun once on a quiet machine, and escalate a second environment result to the operator”. The checklist now agrees with the existing gate description and recovery table. This is a docs repair within criterion 3, with no locked decision, test expectation or proof-command change.

Before/after evidence, read back with `akrogon log`:

- `check b-repair-before: 0 implementation/check-b-repair-before-1793277117345-1908723.log` records the original checklist and recovery row.
- `check b-repair-doc-proof: 0 implementation/check-b-repair-doc-proof-1793277137967-1910721.log` records the one-line diff and all three environment-code locations. This repeats the planned criterion-3 text-inspection proof, which B did not write. Manual inspection confirms the required remedy and per-run evidence fields remain present and the checklist cannot authorize PASS on an environment result.
- `check b-repair-final-proof: 0 implementation/check-b-repair-final-proof-1793277219338-2005335.log` confirms the committed text, the single-file repair scope, clean worktree and current-head verify receipt.
- `akrogon verify`: green on `23cf90357b11132519ad975934cb5e59250163c8`, receipt `9f9e81ec-f29e-4bc4-8bdd-e9e1a62d8d30`; `check cheap: 0 implementation/check-cheap-1793277204335-1933912.log`, read back with `akrogon log`.

Criteria 1 and 2 retain their earlier green proofs: no test, runner command, code input, fixture, helper, config or lockfile changed in this docs-only repair. No new test is warranted for prose. No merge checks ran.

F1 is resolved. No Fix is handed to A and no operator action remains. N1 stays deferred, already recorded in the registered checkout's lessons during the initial review, so no duplicate lesson was added. Requested next phase: `merge`.

## Merge — 2026-10-29, attempt ca689cde-01e5-4d58-b949-1560c9c648a7

The command applied the rebase onto `ce138ba63478e5b7c7b2ef732d08e257042187dc`, producing tested top `c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4`. Prior reviewed base/head: `7ecb37d31dc9091b175d1c8fc637f200e677d0df` / `23cf90357b11132519ad975934cb5e59250163c8`. B performed no fetch, rebase or code repair. The worktree is clean. B computed `git range-diff 7ecb37d31dc9091b175d1c8fc637f200e677d0df..23cf90357b11132519ad975934cb5e59250163c8 ce138ba63478e5b7c7b2ef732d08e257042187dc..c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4`: all six commits are equivalent, with no conflict resolutions or added commits (`check b-merge-rebase-and-owner: 0 implementation/check-b-merge-rebase-and-owner-1793277772674-2354043.log`, read with `akrogon log`).

The command handed off red verify run `4fc63628-4ba2-4dbf-9ed7-7eaa51b7d607`, invoked as `akrogon verify --attempt ca689cde-01e5-4d58-b949-1560c9c648a7`. Configured command: `bun run framework:verify`, exit 1. Kept log: `implementation/check-verify-1793277684425-2128243.log`, read through `akrogon log`.

The failing unit is `test:variant-parity`, whose narrow reproducing command is `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. Output:

> [FAIL] native:scenario:tail/reveal — opacity end: expected 1, got 0.083225
> [FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal

Cause judgment before retry: the fixture's native CSS transition has not finished at observation. Its forced-fallback failure is intentional, but the additional native failure makes the fixture assertion red. This unit uses its own private HTTP server (`verify-variant-parity.ts:76`), imports neither the changed static server nor the floor gate, and its script/fixtures are absent from this leaf's six-file diff. No plausible cause in the leaf was found. Under Shared endings, B started one full merge retry on the unchanged head: run `75b60030-1bcc-407a-9bc1-344f140d9144`, same `akrogon verify --attempt` command. No expectation was altered.

The unchanged-head retry also returned red: `bun run framework:verify`, exit 1, log `implementation/check-verify-1793278033761-2344550.log`, read with `akrogon log`. The same unit, `test:variant-parity`, failed a different fixture: `[FAIL] fixture scroll-reveal: expected pass, failures: native:scenario:hero/bar-fill`. Because this was not a green retry, it does not qualify for the `inconsistent` allowance. B invoked `akrogon verify --attempt ca689cde-01e5-4d58-b949-1560c9c648a7 --known-red` on the same head, run `aa8ce797-f483-4a7d-bfc3-867d325d63af`, for the required base comparison.

The retry's native `hero/bar-fill` trace reads `opacity end: expected 1, got 0.25`. Both head runs completed the real variant-parity fixture runner, so neither is a missing-runner failure.

The known-red comparison returned exit 1: `verify known-red c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4: fail`. It reused the completed green base run `f40cff05-2e56-44af-b773-623b84dbecd3` at `ce138ba63478e5b7c7b2ef732d08e257042187dc`, tree `bc98645561a6b74bcd791661033faf35553b4972`, for the identical configured command `bun run framework:verify`. Base log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-content-output/short-label-variety/implementation/check-verify-1793277423943-1911676.log`, read with `akrogon log`. That log shows real native `tail/reveal` and `hero/bar-fill` checks passing, both affected fixtures passing, and the runner completing. Therefore the known-red judgment does not permit merge. There is no demonstrated base red to file, and no intake was created.

## Handed to A — merge red

F2: Resolve the red `test:variant-parity` unit before another merge. A's narrow reproducing command is `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`, through `akrogon run-check`; do not rerun the full merge suite through run-check. The two completed full merge runs on rejected head `c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4`, rebased onto `ce138ba63478e5b7c7b2ef732d08e257042187dc`, have the commands, exact arguments, log paths and failure excerpts above. The animation observations suggest incomplete transitions, but a causal connection to this leaf is unproven. No test expectation correction, new timing case, code repair, extra verification run, push or merge-check gate was performed by B. The merge skill's second-red/failed-known-red ending requires routing to `check.fix`. Requested operation: `akrogon phase lighthouse-floor-delivery check.fix --slot B --attempt ca689cde-01e5-4d58-b949-1560c9c648a7`.

## Re-check after check.fix — 2026-10-29

Verdict: `nits`. Reviewed base: `ce138ba63478e5b7c7b2ef732d08e257042187dc`. Prior merge-reviewed head and current head are both `c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4`. B verified the repair diff and commit range are empty and the worktree is clean (`check b-recheck-scope: 0 implementation/check-b-recheck-scope-1793278350372-2721525.log`, read with `akrogon log`). The report says no refresh moved the branch, consistent with this unchanged head, so no new range-diff or review of main's commits is needed.

F1 remains resolved: the current checklist still prohibits PASS on an environment result and names the quiet-machine rerun and operator escalation. No documented behavior changed during check.fix. No new test files, changes to expectations, Test-Change trailers, skipped tests, proof-command corrections or product repairs were introduced. T1/T2's existing trailers now reside on rebased commit `0c97c2dd4ef9e6a6a956198c9517169e27eccb1a`, and T3's on `eda6f7a3fe771c198d35177a56c824b69fa8a973`; their text and original acceptance judgments above are unchanged.

F2 is cleared for return to merge by the green narrow reproduction, as explicitly permitted by implement-issue's check.fix rule when the reproducing command is green and no repair is needed. The report records the rejected merge command and failing excerpts, rejected base/head, and the exact reproducing command and arguments on that same head. B read both new kept logs with `akrogon log`:

- `check variant-parity-repro: 0 implementation/check-variant-parity-repro-1793278222426-2632266.log`.
- `check variant-parity-rerun: 0 implementation/check-variant-parity-rerun-1793278315098-2649609.log`.

Both run the complete self-test, passing all 13 fixture outcomes, including the intentionally failing fallback fixture's expected result and the passing scroll-reveal fixture. Browser-import and parity-diagnostic checks also pass; both logs record temporary-artifact cleanup. The unchanged command's red merge logs and green narrow runs establish timing inconsistency, not a demonstrated product repair or base red. No red-before-fix reproduction is required because there is no fix. No base-red filing is justified.

Configured leaf checks are green on this exact head: receipt `d03d1290-0c80-4208-9f0d-c9194e9611b6`, scope `leaf`, command `bun run framework:verify:cheap`, tree `8d00b0ba8794e221e76ba75ccac8d3756508ad5e`, completed status 0. Its `implementation/check-cheap-1793278258493-2638160.log` was read with `akrogon log`. This is a leaf receipt, not a green full merge run. The report's phrase about three greens including full framework verification is not used as proof: accepted current evidence is two narrow greens plus the leaf receipt. The next merge attempt still requires its own full verification, so this wording does not remove a gate or leave a material verification gap.

No new defect was introduced in this empty repair diff. Earlier criterion proofs remain valid for unchanged inputs. No further test runs were needed for this re-check. N1 remains deferred with its existing lesson/history record, without duplication. No operator action or handoff remains. Requested destination: `merge`, verdict `nits`.

## Merge — 2026-10-29, attempt c71d9660-f8c4-4941-84ed-4e0eb908d515

Applied base: `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`. Applied/tested top: `1a77290247a0bad9729718ed8de6a8136fca14af`. Prior base/head: `ce138ba63478e5b7c7b2ef732d08e257042187dc` / `c094aa0b3a69e22cd875b4bbb47ba8c52ba0a2f4`. The command performed the rebase. B confirmed a clean worktree and computed range-diff between these ranges: all six leaf patches remain equivalent. No fetch, manual rebase or repair was performed. Evidence: `check b-merge2-context: 0 implementation/check-b-merge2-context-1793280475007-3745449.log`, read through `akrogon log`.

The handed-off red is run `94efa042-7520-4603-9161-53cb19c2e941`, invoked as `akrogon verify --attempt c71d9660-f8c4-4941-84ed-4e0eb908d515`. Configured command: `bun run framework:verify`, exit 1, kept log `implementation/check-verify-1793280448086-3551371.log`, read with `akrogon log`. Its only failed test is `capture enforces its settle bound while a load handler blocks page tasks` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10173`:

> Expected: < 1800
> Received: 2441

The full test unit ran 575 tests, 574 passing and this one failing. This is a different unit from the preceding attempt's variant-parity failures. The named test creates its own `serveHttp` fixture and calls `captureSite` with that server's `baseUrl`, an injected browser and `settleTimeout: 500`. Neither its fixture server nor the capture implementation uses the changed static server or floor gate on this path. Both files are untouched by the six-file leaf diff. No plausible leaf cause was found before retry (`check b-merge2-cause: 0 implementation/check-b-merge2-cause-1793280486999-3745817.log`, read with `akrogon log`). The suspected cause is elapsed-time sensitivity under the parallel merge run, not a demonstrated product defect.

Under Shared endings, B started the one permitted unchanged-head retry, run `07188684-48f8-4aea-b5b2-359ef82a4e9d`, with the exact command `akrogon verify --attempt c71d9660-f8c4-4941-84ed-4e0eb908d515`. No test expectation or command was changed.

That retry also completed red (`bun run framework:verify`, exit 1). Kept log: `implementation/check-verify-1793280741512-3746057.log`, read with `akrogon log`. This time the timeout test passed, but the same suite's `capture waits for the current document load after a previous document loads during goto` failed at `deploy-core.test.ts:10259`:

> Expected: "2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53"
> Received: undefined

Its `/loaded.txt?w=<width>` response was absent from the capture. This adjacent test also uses a private `serveHttp` fixture, injected browser and `captureSite({ baseUrl, ... })`, never the shared static server. Its browser navigates to a previous document before the tested document, whose load event starts the request. The failing width is not printed by the assertion. No leaf-causal path or common root for the two failures is established. Both runs executed all 575 suite tests, with 574 pass/1 fail, so neither red is an incomplete runner.

B ran `akrogon verify --attempt c71d9660-f8c4-4941-84ed-4e0eb908d515 --known-red`, comparison `23d4b418-b77b-4878-8b48-dd21defbfa32`. Exit 1: `verify known-red 1a77290247a0bad9729718ed8de6a8136fca14af: fail`. The command reused completed green base run `52286b25-f919-4263-bd09-8af62d07c3e4` at `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`, tree `847007189d04d1e9ad8cb2d424d1d1b5a4bd9844`, for the identical `bun run framework:verify` command. Base log `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-content-output/jsonld-slot-fill/implementation/check-verify-1793279704381-3149118.log` was read through `akrogon log`: both named tests pass and the suite completes 575 tests with 0 fail. The judgment therefore rejects known-red allowance. No base-red report was filed, and no extra proof was launched.

### Handed to A — second merge attempt

- F3: The full configured merge run fails `capture enforces its settle bound while a load handler blocks page tasks`: elapsed 2441ms against `< 1800`.
- F4: The unchanged-head full retry fails `capture waits for the current document load after a previous document loads during goto`: the expected loaded-response hash is absent.

Rejected base/head: `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2` / `1a77290247a0bad9729718ed8de6a8136fca14af`. Narrow reproduction through run-check, retaining the package runner's flags and exercising both named cases:

```sh
bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound while a load handler blocks page tasks|capture waits for the current document load after a previous document loads during goto'
```

The failed command, original arguments, two complete red logs, compared base and tested head are recorded above. These are blocking configured-check outcomes, not established product defects caused by this leaf. No mechanical repair applies and B changes no test expectation. The second-red/failed-known-red ending routes both outcomes to A via `check.fix`. No push or `merged --check` call occurred.

## Re-check after second check.fix — 2026-10-29

Verdict: `nits`. Base: `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2`. Prior merge-reviewed head and current head: `1a77290247a0bad9729718ed8de6a8136fca14af`. Repair diff and commit range are empty; worktree is clean (`check b-recheck2-scope: 0 implementation/check-b-recheck2-scope-1793280958068-4110118.log`, read with `akrogon log`). No branch refresh moved this head, no new patches require range-diff, and main's commits are outside this repair review.

F3/F4: The report preserves the rejected merge command and arguments, both failing outputs and logs, rejected base/head, and the exact two-case reproducing command from B's handoff. Both cases passed on that same rejected head, then passed again after the fresh leaf verification:

- `check deploy-core-repro: 0 implementation/check-deploy-core-repro-1793280881561-4023897.log`: both named cases pass, 8 assertions, 0 failures.
- `check deploy-core-rerun: 0 implementation/check-deploy-core-rerun-1793280916343-4072355.log`: both named cases pass again, 8 assertions, 0 failures.

B read both complete logs with `akrogon log`. Each run reports 2 executed tests and 415 filtered tests, matching the expressly requested narrow reproduction rather than pretending to be the full deployment suite. The original two complete merge reds remain recorded above. Under implement-issue's check.fix rule, a green narrow reproduction needs no repair and may return to review. No product fix was made, so no red-before-product-fix evidence or proof-command correction is required. F3/F4 are cleared for return to merge, without claiming their root causes were repaired. The evidence establishes inconsistent results; host load remains a hypothesis.

Configured leaf checks passed on the current head: completed receipt `1d9c894a-9317-4227-b98c-07228417537c`, status 0, scope `leaf`, tree `50d803d6ccb4f12ada8363b7bff6ef4eca102ba4`, command `bun run framework:verify:cheap`. B read `implementation/check-cheap-1793280910974-4036531.log` with `akrogon log`. This receipt does not execute the capture cases or establish a green full merge suite. The accepted evidence is the two narrow greens plus the configured leaf receipt; the report's suggestion that these cases passed inside the leaf receipt is not accepted as additional proof. Full merge verification remains mandatory at merge.

No code, test expectation, proof command, runner config, fixture or helper changed. No test was newly skipped or disabled. No new Test-Change trailer is needed; existing T1/T2 trailers are unchanged on `e0280f0b19fd2a976baf5f93f74b75a41fdbfa20`, and T3's unchanged trailer is on `84ffab88210d0f84566d8d79dfe2facd9e79de92`, retaining the prior source judgments. No documented behavior changed in this repair pass. F1's checklist repair remains present. N1 remains deferred with its existing lesson/history record, without duplication. No base red was demonstrated and no issue was filed. No new defect, material missing evidence or operator action remains. Requested destination: `merge`, verdict `nits`.

## Solo merge — 2026-10-29, attempt 87f87dc9-7c90-45d0-96a6-3761ad78018f

Prior reviewed base/head: `a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2` / `1a77290247a0bad9729718ed8de6a8136fca14af`. Opening worktree was clean. B fetched configured `origin` successfully and rebased onto `origin/main` at `ab759413c1ce4821b999bc0df968bb7680b95665`.

The rebase conflicted only in the adjacent first-paint and Lighthouse bullets of `post-build-gate.md`. Resolution retained main's `FIRST_PAINT_CANDIDATE_MISSING` description verbatim and this leaf's Lighthouse retry/per-run/environment description. The later checklist repair also applied, preserving its prohibition on PASS for an environment result. No product code, assertion, fixture, recording or expectation was altered by resolution. Resolved head: `654f303d19606ab266839d02b757a54035b5e709`.

Before running checks, B computed `git range-diff a6e02d5fc492fcee0f8ced4a86c4418d9678c9d2..1a77290247a0bad9729718ed8de6a8136fca14af ab759413c1ce4821b999bc0df968bb7680b95665..654f303d19606ab266839d02b757a54035b5e709`. Five commits are equivalent; the docs commit differs only in its adjacent context retaining main's first-paint addition. The worktree is clean and `git diff --check` passes. The installed `removeRetiredLessons` helper returned `none`, requiring no fixup commit.

Evidence, read with `akrogon log`:

- `check b-solo-rebase: 1 implementation/check-b-solo-rebase-1793281430632-145515.log` (the documented rebase conflict, not a test failure).
- `check b-solo-continue: 0 implementation/check-b-solo-continue-1793281447129-146006.log` (resolved rebase completed).
- `check b-solo-retired-lessons: 0 implementation/check-b-solo-retired-lessons-1793281459842-146362.log` (`none`).
- `check b-solo-resolved-diff: 0 implementation/check-b-solo-resolved-diff-1793281460086-146443.log` (resolved head, target, range-diff and retained doc clauses).

`akrogon verify --attempt 87f87dc9-7c90-45d0-96a6-3761ad78018f` passed on resolved head `654f303d19606ab266839d02b757a54035b5e709`, merge receipt `c8512697-9fe2-4790-a7cd-ee6d490c96e9`, tree `fdafec79c8df62b4fe0c801ee7296392977bb815`. Configured command `bun run framework:verify` exited 0. Kept log `implementation/check-verify-1793281757620-147066.log` was read through `akrogon log`: cheap and core stages both exit 0; the prior variant-parity fixtures and both capture cases pass within this full run; the Lighthouse suite passes all 10 tests including its two real launches. No known-red allowance or test relaxation was used.

`akrogon phase lighthouse-floor-delivery merged --slot B --check --attempt 87f87dc9-7c90-45d0-96a6-3761ad78018f` returned `ok`: `check b-solo-merge-gate: 0 implementation/check-b-solo-merge-gate-1793281788407-368058.log`, read with `akrogon log`. This confirms the green merge receipt, current tested top and trailer gates. Completion owner's `ISSUE.md` and both leaf briefs were gathered; the photo-width-candidates leaf is already merged. Ready for the command-owned final push/completion.
