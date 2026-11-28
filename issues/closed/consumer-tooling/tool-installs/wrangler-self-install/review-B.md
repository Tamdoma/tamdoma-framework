# Slot B review

2026-11-24 · `check.review`

- Base: `587e44bbccc1b89bdb47ae66bb5316b9345f006f`
- Reviewed head: `d02482afabae4e0d4b20855b4b979d39a7689b89`
- Verdict: `fix`

## Fixes

1. **F1. Include version diagnostics in every failed self-install halt.** A deploy on a read-only consumer checkout with the shipped manifest and lock and no tool `node_modules` reaches the real installer. Bun returns `EACCES`, and the second probe returns `missing`. The halt carries Bun's output and the retry command, but its message and context omit both the expected Wrangler pin and that no version was reported. The second-probe `failed` branch likewise omits the expected version and reports no version status. The initial progress line is outside the halt and does not reach the deploy error or network failure reason. Done criterion 2 and D2 require the expected and reported versions in the halt. Report the absence explicitly when the probe has no version. Source: `wrangler-runner.ts:140` and `:143`, `deploy-core.ts:334`, `run-network.ts:145`. Real Bun evidence: `check review-b-real-install-failure: 0` in `implementation/check-review-b-real-install-failure-1795518088996-4047484.log`.
2. **F2. Turn a removal failure into the preflight halt.** An incomplete tool installation in a read-only consumer checkout leaves an existing `node_modules` that the replacement installer cannot remove. The first `rmSync` throws a plain `EACCES` before Bun runs. The network runner rethrows it, so it aborts the network run and skips the normal per-site failure recording and retry diagnostic. Done criterion 2 and the design correction require one typed, actionable halt when self-install fails. Source: `wrangler-runner.ts:113` and `run-network.ts:245`. Evidence with the shipped manifest and lock and a partial dependency tree: `check review-b-real-cleanup-failure: 0` in `implementation/check-review-b-real-cleanup-failure-1795518121744-4051064.log`.
3. **F3. Prove that a successful install can still fail the second probe.** All three criterion 2 test installers return exit 1 and leave the probe state unchanged. Criterion 1 exercises a successful default install whose binary reports the pin. Returning early on exit 0, or choosing the failure code from the first probe on exit 1, would therefore preserve the existing results. Done criterion 2 requires a halt whenever the second probe is non-ok. Use the existing recording installer seam to return 0 and change the fixture from one non-ok state to another, then assert the halt from the second state and its diagnostics. Source: `deploy-core.test.ts:1847`, `:1866`, `:1886` and `project-wrangler.fixtures.ts:130`.

## Verification

- Criterion 1: the implementation ran the brief's `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` through `run-check` on the reviewed head. Read back `implementation/check-crit1-self-install-1795517884631-3955847.log`: 65 passed, 0 skipped, and `tool-preflight-recovery-ok version=4.54.0`. The fixture checks the shipped manifest and lock, no starting `node_modules`, and the installed pin under a Wrangler-free PATH. The plan's narrow pre-change run, `implementation/check-crit1-self-install-red-1795517515489-3903966.log`, stopped at the expected `WRANGLER_NOT_INSTALLED`. The fixture calls the agreed version preflight directly. The production deploy and shutdown preflights still call it with the real default installer.
- Criteria 2 and 3: the planned `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` in `implementation/check-a3-deploy-core-1795517791118-3953365.log` has 81 passes on the reviewed head. The plan log `implementation/check-crit2-installer-halts-1795517465974-3892929.log` has 74 passes and 7 expected failures before the product change. The cases prove one installer call for each non-ok probe status and no installer call without the manifest. F1–F3 identify what the green run leaves open.
- Criterion 4: the planned `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` in `implementation/check-crit4-hash-identical-v2-1795517905837-4009312.log` has 39 passes. The unchanged hash-identical update case passed and its call log was empty.
- The completed leaf receipt `0f8f31b7-ac16-4b1e-9773-693a788b52a2` records exit 0 for `cheap` on the reviewed tree. Read back `implementation/check-cheap-1795517935231-4012822.log`. The planned green commands ran on the reviewed head with no changed test runner, filters or skips. The two slot B probes used local temporary directories, real filesystem permissions and the shipped tool files. They made no registry or Cloudflare calls and used no paid sessions.
- Reviewed the deploy skill, validation preflight, quickref, shared resolver entry in `.claude/skills/AREA.md`, and their reference index. No documented behavior changed.

## Test-Change trailers

Both changed test paths match the installed rule in `src/test-files.ts`. Commit `fadbd113a7` has both trailers.

- `Test-Change: .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts adds the four installer-seam cases for criteria 2-3 (one call per non-ok probe with a manifest, halt carrying install output, second-probe code; zero calls naming the missing package.json without one), swaps the three preflight halt tests' install-command assertions for the missing package.json, and deletes the real-install command case now covered by criterion 1's self-install`. Accepted sources are brief criterion 3 for the missing-manifest assertions and criterion 1 for deleting the separate registry install. The added cases are in scope. F3 concerns their proof of the second-probe behavior.
- `Test-Change: .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts rewrites criterion 4a to assert the first preflight self-installs from the shipped manifest and lock and passes, dropping the 4b hand-run install while keeping the real-pin probe, byte-identity and second --check checks`. Accepted under brief criterion 1, which explicitly replaces 4a and deletes the separate 4b manual install. The remaining assertions are present.

## 2026-11-24 · check.repair

**F3 repaired** in `529fa9491ecf527e660d24143af4b03666d4ab50`. For brief criterion 2, the existing deploy-core test runner and fixture now cover a missing binary followed by an installer that returns 0 and supplies a binary reporting the wrong pin. The test checks one installer call and a halt carrying the pin, reported version and installer output. All existing cases and expectations still run.

- Red: `check review-b-f3-break: 1` in `implementation/check-review-b-f3-break-1795518288247-4081529.log`. A temporary return on installer exit 0 skipped the second probe. The new case was the only failure because the promise resolved. The runner source was restored before the commit.
- Green: `check crit2-installer-halts: 0` in `implementation/check-crit2-installer-halts-1795518300216-4083089.log`. The same planned command, `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, passed all 82 cases on the committed head. This is the planned runner for criteria 2 and 3. The factory-update and reconcile proofs exercise no changed test or product input.

### Handed to A

- **F1.** The missing and failed post-install probes need a diagnostic code change and regression assertions that require the expected pin and the reported version or its absence in the halt. The current proofs accept the deficient diagnostics. The real Bun failure capture in the review above records the missing case.
- **F2.** The real installer's removal failure needs a product change and a fail-first regression proof that an actual filesystem failure yields the deploy halt. The current proofs never try a failing removal. The real filesystem capture in the review above records the raw `EACCES` on the reviewed head.

## 2026-11-24 · check.review after check.fix round 1

- Prior reviewed base/head: `587e44bbccc1b89bdb47ae66bb5316b9345f006f` / `d02482afabae4e0d4b20855b4b979d39a7689b89`.
- Reviewed base/head: `11baee480afbcbcdc535427f77bc5485a6e7463e` / `d24fd0558f9bab7f8800c14ac1c6f404f2c39f95`.
- Verdict: `fix`.

The range-diff matches both original commits unchanged and adds the rebased F3 proof `8fa66a9227`, A's regression tests `232e0a2784` and runner repair `d24fd0558f`. No rebase conflict resolution appears in the review range.

- F1 is resolved. Both missing and crashed post-install probes put the pinned version and the absence of a reported version in the halt, with `expected` and `actual: null` also in context.
- F2 is resolved for the reproduced initial removal failure. The real installer now goes through the typed deploy halt and supplies the removal error. This restored path reaches per-site failure recording.
- F3 remains resolved. The successful install followed by the wrong pin still halts.

### Fix

- **F4. Preserve Bun's output when post-install cleanup also fails.** In `wrangler-runner.ts:123`, the new catch returns the cleanup error alone after Bun has already run. It discards the original captured stdout and stderr. A consumer deploy using a package mirror that returns 404 can hit this path when the tool root is made read-only during the install. With the shipped manifest and lock and a cold cache, real Bun got 404s from a loopback registry after creating `node_modules`. A directory permission change made removal fail with `EACCES`. The preflight halt carried only the removal error, so the site's deploy failure report loses the reason Bun could not install Wrangler. Brief criterion 2 and D2 require the halt to carry Bun's redacted output. Preserve both the install and cleanup errors and cover their combined failure. Evidence: `check review-b-post-install-output: 0` in `implementation/check-review-b-post-install-output-1795519117511-346580.log`. The diagnostic exited 0 after observing `Registry error reached the halt: False`.

### Verification

- Read back `implementation/check-fix-f1-f2-red-1795518755538-131505.log`. The planned deploy-core command on the test-only repair commit had 80 passes and exactly the three expected failures for F1 and F2.
- Read back the final planned proofs. `implementation/check-crit2-installer-halts-1795518837269-264138.log` shows 83 deploy-core tests passed, including F3. `implementation/check-crit1-self-install-v2-1795518935611-265705.log` shows 65 factory-update fixtures passed with the installed 4.54.0 pin. `implementation/check-crit4-hash-identical-v3-1795518955546-310754.log` shows 39 reconcile tests passed, including the unchanged zero-Wrangler-call case. All ran on the reviewed head. The leaf receipt `8efed0fb-cd5e-4988-86e4-bdc4642b8f49` records `cheap` exit 0 on that tree. Its log is `implementation/check-cheap-1795518981794-315466.log`. The review probe used a temporary local tool directory and loopback HTTP. It made no Cloudflare calls and used no paid sessions.
- The earlier trailers on `f6a1092495` and `8fa66a9227` retain their cited criteria and add or change the same tests as before the rebase. The new trailer on `232e0a2784` cites brief criterion 2 for the expected-pin and absent-version assertions and F2's real `EACCES` evidence for the added removal test. No planned test was removed, skipped or weakened.
- Rechecked the deploy skill, preflight procedure, quickref and the resolver's area entry. No documented behavior changed.

## 2026-11-24 · check.repair round 2

Reviewed head `d24fd0558f9bab7f8800c14ac1c6f404f2c39f95`. F4 is the only open Fix. The F2 test fails removal before Bun starts, and the installer-seam cases supply prebuilt output. The factory-update proof exercises a successful install. None of these proofs can reject the new post-install catch that replaces Bun's captured output. Read back the F4 capture on this head and traced both removal calls. The first runs before Bun has output, and only the second can discard it. No branch changes or proof inputs changed in this pass.

### Handed to A

- **F4.** Preserve Bun's captured output and add the cleanup error in the same redacted halt. The product change needs a new regression proof because current tests never combine a failed Bun process with failed cleanup. Show the proof red on `d24fd0558f` and green after repair. The real failure capture above used the shipped manifest and lock, a cold Bun cache, and a loopback registry returning 404. The tool root became read-only after Bun created `node_modules` and before the registry replied.

## 2026-11-24 · check.review after check.fix round 2

- Base: `11baee480afbcbcdc535427f77bc5485a6e7463e`.
- Prior reviewed head: `d24fd0558f9bab7f8800c14ac1c6f404f2c39f95`.
- Reviewed head: `a0e9156894bc08bf42be4a0e1537ee9a7840d8ab`.
- Verdict: `ready`.

F4 is resolved. The post-install catch preserves Bun's stdout and stderr alongside the removal error. The combined output still goes through `redact` before reaching the deploy halt.

- The new regression case in `12f9d6d8d1` failed on the pre-repair runner because the halt dropped Bun's postinstall failure. It was the only failure among 84 cases. Read back `implementation/check-fix-f4-red-1795519341334-389831.log`. After the repair the same planned command passed all 84 cases, including F1–F4 and the no-manifest case, in `implementation/check-crit2-installer-halts-v3-1795519428530-403205.log`.
- Independently replayed F4 with the real pinned tool files, a cold cache and a loopback registry. `check review-b-post-install-output-fixed-v2: 0` in `implementation/check-review-b-post-install-output-fixed-v2-1795519684508-497771.log` checks both the registry 404 and `EACCES: permission denied, rm` in the same `WRANGLER_NOT_INSTALLED` halt. The regression test's `node_modules` substring also occurs in the binary path, so the replay checks the removal error explicitly.
- The first replay timed out at 15 seconds in preflight. The identical retry timed out running Bun directly, before preflight. The replay passed with a larger loopback server accept queue and a 30-second subprocess limit, completing in under a second. Kept logs: `implementation/check-review-b-post-install-output-fixed-1795519637238-479994.log` and `implementation/check-review-b-post-install-output-fixed-retry-1795519670963-484990.log`. These were diagnostic harness timeouts. The planned proof commands were unchanged. The replay used local temporary files and no paid sessions.
- Read back all current planned proofs. `implementation/check-crit1-self-install-v3-1795519528616-412119.log` records 65 factory-update fixtures passed and the recovered 4.54.0 pin. `implementation/check-crit4-hash-identical-v4-1795519445029-404701.log` records 39 reconcile tests passed, including the unchanged zero-Wrangler-call case. Leaf receipt `7cd9d25b-996b-46e2-9698-ed6634dbb1a8` records `cheap` exit 0 on the reviewed tree. Its log is `implementation/check-cheap-1795519558586-454016.log`.
- `12f9d6d8d1` carries a `Test-Change:` trailer for `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, citing the real F4 failure. It adds the combined-failure case and changes no existing expectation. Earlier trailers are unchanged and were accepted in the prior review. No planned test or runner changed. Rechecked the deploy skill, preflight procedure and quickref. No documented behavior changed.
