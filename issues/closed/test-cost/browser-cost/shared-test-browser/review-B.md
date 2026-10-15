# Review B — shared-test-browser

Verdict: fix
Base: e4a0ce85414b1ff966860d174b7196e634d655ab
Reviewed head: 302b4b119d30cf2db1a7926cf7cfd1bcc3394335
Date: 2026-10-14

Initial blind review. Debate is off, so no positions-B.md or rebuttal-B.md is expected. No peer review read. No code edits or commits made.

## Fixes

### F1 — Parity lane launch budget has no regression check

Source and trace: the real `bun run test:variant-parity` package command calls `verify-variant-parity.ts --self-test`. Its fixture loop at lines 284–292 injects the shared browser today. The new `variant-parity-shared-browser.test.ts:28–43` calls only `runParity` for `plain-css`, with a browser supplied directly by its own child. It never executes the self-test loop or counts that lane's launches. The existing fixture lane asserts rendering outcomes only.

Consequence today: criterion 1's whole-lane launch limit is not protected. Removing `{ browser }` from the self-test call at line 292 restores a browser per fixture while the new injection test still takes precisely the same path and passes. Rendering fixture expectations also remain satisfied. The recorded planned red (missing export/import side effect) proves the seam, not the lane launch budget.

Criterion/gap: done-criterion 1, plan D5/D7 and its parity proof-map row. The check-issue test rule blocks a done-criterion with no test that catches its failure. Add a check at the actual self-test boundary that records numeric launches across the fixture loop, and show one deliberate break of that loop's sharing turns it red. This is missing criterion evidence machinery, not a proven product behavior defect or a request for unrelated coverage.

### F2 — Required cheap and selftest wrapper results are missing

Source and trace: `akrogon config` requires `test_changed`, `selftest` and `cheap`, each through its printed `akrogon run-check` wrapper with locked setup and `akrogon guard own-modules`. The report says cheap's wrapper was queued and substitutes direct command content for it. Its selftest evidence is likewise direct `bun run hooks:selftest`; `compare-selftest-1.json` names that direct command. The authoritative `issues/timings.jsonl` entries for this slug contain a completed `test_changed` check with exit 0 at 2026-10-14T03:44:15.630Z, but no completed cheap or selftest wrapper. The leaf implementation folder contains only a kept `check-test_changed-*.log`, not the other wrappers' logs.

Consequence today: the required check environment, setup and ownership guard have not produced completed evidence for cheap/selftest. Direct results do not replace printed checks. The report's statement that all three checks ran is unsupported by the recorded wrapper results.

Criterion/gap: done-criterion 5 for cheap, and the mandatory configured checks rule for selftest. Complete the exact printed cheap and selftest commands, keep their terminal exit statuses and logs, and update the report. Reuse the completed test_changed run. If a required run fails, use the skill's single-retry/comparison disposition for failures unrelated to this diff.

## Verification and scope

- Reviewed all 13 changed files against brief.md, plan.md, design.md and implementation/report.md. Inspected shared browser ownership, per-route/per-site contexts, raw CDP case lifecycle, all adapted capture callers, CLI import guards and self-test wiring.
- `git diff --check e4a0ce854...HEAD` passed. Worktree is clean.
- Reused the completed test_changed wrapper evidence, including its authoritative exit 0 and kept log `implementation/check-test_changed-1791949455630-2678739.log`. The log includes green page-measure isolation, deploy injection/isolation, site-nav, review-variants and parity tests after product changes. No planned runner was skipped or filtered.
- Inspected `/tmp/cheap-final.log` (all direct cheap stages completed) and `/tmp/selftest-retry2.log` (3744 pass, 0 fail). These prove direct command content, with the wrapper limitation in F2. No new test runs were needed to establish the two evidence gaps.
- The only later commit after reported product-check head 54228327f is the trailer-only commit 302b4b119. It changes no file content.
- Read docs/reference-index.md, .claude/skills/AREA.md, and the affected rendered-variant-review subroutine's live CLI contract. No documented dispatched behavior changed. No AREA.md is changed or deleted in this diff, so the changed-AREA path listing rule does not apply.
- Carrier deviation in captureSite (browser/launchOptions on source rather than a third deps parameter) preserves the actual caller contract and has no concrete behavior defect.
- No operator actions or retained proof fixtures. No Nits held. No reusable lesson recorded.

## Test-Change trailers

Read the changed-file classifier in the installed akrogon checkout's src/test-files.ts. Trailers in the reviewed range:

- `302b4b119` Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts stage 6 now shares one launchIsolatedBrowser across the 10 captureSite calls (was per-site launches) and adds browser.capture_launches/pw_launches/capture_contexts check rows; reason is leaf design D6 and outer test's new required ids
- `fb96cad32` Test-Change: .claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts serve() gains optional content-type; readState navigates to /read; drop unused reader server; cited real browser rejection and re-run setter output
- `8c0bc0f97` Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts forEach -> for..of over ctxSpy.mock.calls; same assertion, fixes lint/suspicious/useIterableCallbackReturn
- `e16434092` Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts shared-browser injection for all captureSite calls plus three new boundary cases; intended red until unchanged-output.captureSite accepts {browser}
- `e16434092` Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts new required check ids; intended red until the runner emits launch counters
- `e16434092` Test-Change: .claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts new file; intended red until page-measure exports case-browser ops
- `e16434092` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts new file; intended red until verify-variant-parity exports runParity with injectable browser
- `e16434092` Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts new file; intended red until the self-test shares one browser and spawns one CLI case

Judgment: e16434092 cites the leaf outcomes for adapted old deploy capture tests and site-nav numeric checks. Its remaining files are new tests. 8c0bc0f97 cites the actual lint failure without changing assertions. fb96cad32 cites Chrome's service-worker MIME rejection and the setter re-running during the reader probe, preserving the intended isolation assertion. 302b4b119 cites D6 for the changed site-nav runner. The cited outcomes match the diff. F1 concerns the parity test's scope, not an unjustified changed expectation.


## check.repair — 2026-10-14

Head inspected: 302b4b119d30cf2db1a7926cf7cfd1bcc3394335. Read both initial reviews. Worktree remains clean.

Stopping cause: B F1, criterion 1 lacks a regression check at the real variant-parity self-test boundary. The check.repair skill explicitly requires a failed stop for missing evidence machinery, rather than repair or handoff. No code changes, commits, tests or Handed to A entries were made.

Open findings: B F1 (missing parity launch-budget proof), B F2 (missing required cheap/selftest wrapper results), A F1 (reported environment race), A F2 (lost per-case deadlines). A's findings are recorded as open without a repair verdict in this stopped pass. A N1 remains a deferred concern from its review.

Exact stop: `akrogon phase shared-test-browser failed --reason "criterion 1 red: missing whole-lane variant-parity launch-budget regression check; see review-B.md F1" --slot B`.


## check.review re-check — 2026-10-14

Verdict: fix
Prior reviewed base/head: e4a0ce85414b1ff966860d174b7196e634d655ab..302b4b119d30cf2db1a7926cf7cfd1bcc3394335
Handed-off base/head: 63fab20bf..967650c74c00fe189e632a74f1bd027f3ad2d4ab

Computed `git range-diff e4a0ce854..302b4b119 63fab20bf..967650c74` independently. All ten prior commits compare equal. Only 967650c74 is added. Reviewed its three-file repair diff, not main's commits. Worktree is clean and `git diff --check 63fab20bf...HEAD` passes. No current peer review read.

### Earlier findings

- B F1 resolved: the added parity test drives the actual exported selfTest over every fixture and counts real chromium.launch calls without mocking the unit under test. The report records the deliberate break as launches=20/code=0/exit=12, followed by restored green. The latest test_changed wrapper log confirms the added case passed after the test and helper changed.
- B F2 resolved: authoritative timings record cheap exit 0, selftest exit 0 and test_changed exit 0 on the repair pass. Kept logs are implementation/check-cheap-1791958542170-251045.log, implementation/check-selftest-1791958733524-272802.log and implementation/check-test_changed-1791959864214-273922.log. Inspected their results, including selftest 3744 pass/0 fail and the repaired variant lane tests. No required command remains pending.
- Prior A F1 addressed: the missing-browser environment proof completes and restores the environment before the shared launch or worker pool starts.
- Prior A F2 only partially addressed: the timer now reports a deadline, but does not terminate or await the timed-out run. See new F3 below.

### Fix F3 — Deadline releases a case while its browser work still uses its fixtures

Location: review-variants.mjs:637–649, 675–677, 707–715; run():218–269; reviewVariant():122–165.

Realistic source and trace: the real test:variant-review worker pool runs the committed `two-variants` and `stray-html-skipped` setup cases. These create a temporary directory and pass it to real browser captures and the loopback static server. The lane's normal 120-second deadline now races that real run. A slow browser case on the loaded host documented in implementation/report.md can reach the deadline while a capture is still pending. This is the deadline state the repair is intended to handle, not invalid input or a double-close from a hypothetical caller.

When the timer wins, Promise.race returns without cancelling or joining `running`. runSelfTestCase immediately deletes the setup case's directory in its finally at line 677, while the outstanding run still serves files from that directory and reviewVariant subsequently reads its HTML for sha256. The worker starts its next case while the timed-out case still owns a context/server and executes browser operations. At the end, selfTest closes the shared browser after only the worker results have settled, not those detached runs. Their later error results are discarded.

Consequence today: the timeout path races fixture deletion against live HTTP/file reads, allows supposedly completed cases to keep consuming browser resources alongside subsequent cases, and can shut the shared browser while their cleanup is pending. A timer result is not completion of the browser work. This concurrency/cleanup defect is introduced by 967650c74's new race. It was not part of the prior reviewed implementation, which awaited each run before deleting its fixture.

Criterion/check/gap: prior A F2's deadline repair must preserve safe case teardown. The real test:variant-review integration has live server/context ownership, and the repository's requested browser cost reduction cannot safely leave timed-out cases running in the worker pool. The report and tests prove only the normal path, so they do not verify this repair's timeout behavior.

Repair: make the timeout stop that case's work and wait for its teardown before removing its fixture or releasing the worker. Keep the shared browser and other active cases intact. Add the smallest regression test using a real setup case with a controlled pending operation, showing fail-before/pass-after for fixture/context cleanup on timeout. Merely attaching a catch to the losing promise does not cancel it.

### Other review evidence

The new Test-Change trailer on 967650c74 names the exact existing parity test path and cites B F1/criterion 1. It matches the added test and does not change an old expected rendering result. The rebase preserves prior trailer judgments. No AREA.md changed. Exporting selfTest and restoring internal case deadlines do not change the documented CLI invocation contract. No merge-failure replay is claimed or required in this pass.

No new checks were run: the completed repaired-head wrapper results are current, and the timeout lifetime defect follows directly from the real fixture/server/browser ownership path. No actual 120-second timeout was reproduced in this review. No code changes, operator actions or Nits held by B.


## check.repair — 2026-10-14 (reviewed head 967650c74)

Read the latest B re-check findings. F3 is the only remaining Fix in that review. Earlier B F1/F2 are resolved; prior A F2 remains incomplete through F3. No operator action is open.

Inspected runSelfTestCase, run, reviewVariant and selfTest in the current worktree. The timer lives outside run's owned server and per-artifact case context. run exposes browser/launch injection but no cancellation contract. A worker can return its timer result without joining run. The setup fixture cleanup is outside that ownership scope. Correcting this requires a planned case-cancellation and teardown sequence, not another detached Promise.race.

### Handed to A

- F3 — Plan correction for the repeated incomplete per-case deadline repair (prior A F2). Plan D4/W2-U1 has no step defining cancellation of a timed-out in-process case, ownership of its live context/server and pending operations, or joining teardown before fixture deletion and worker reuse. A must define and implement that sequence and prove it red-before/green-after with a controlled timeout on a real setup case, keeping other cases and the shared browser usable. B does not edit plan.md or design.md.

No repairs or commits made. No tests rerun because no code changed: the current-head cheap/selftest/test_changed wrapper results documented and verified in the preceding re-check remain current. No other doable Fix remains for B, and no Nit is held by B. Moving to check.fix for A's plan correction and implementation.

Phase result: moved check.fix. The first phase command failed before repo discovery because the inherited TMPDIR named a removed run directory (ENOENT in mkdtemp). Retried only the phase command with `env -u TMPDIR`; it succeeded using the system temporary directory. No product or test changes.


## check.review re-check — 2026-10-14 (head a0628fba0)

Verdict: fix
Base: 63fab20bf
Prior reviewed head: 967650c74c00fe189e632a74f1bd027f3ad2d4ab
Reviewed head: a0628fba0699e0cc209764fe2112ee83cfe1f8f2

Reviewed only `git diff 967650c74..a0628fba0`, the two added commits 9f462288f and a0628fba0, the report's check.fix pass 2 and plan D10. No further branch refresh is recorded, so no new range-diff is required. Worktree clean; `git diff --check 967650c74..HEAD` passes. No peer review read.

### Earlier findings and evidence

B F1 and F2 remain resolved. F3's cancellation path now passes a signal to the real run, disposes its artifact context on abort, and waits for run teardown under a reported grace period before normal fixture cleanup. The committed reproduction exports runSelfTestCase before the fix and is recorded red with timedOut=true/leakedPage=true, then green after cancellation. The latest test_changed log confirms the current test passed after the product and test changes. The new test itself introduces F4 below.

Verified authoritative timings and kept logs for all required wrappers on the repaired pass: cheap exit 0 (check-cheap-1791962359170-4192019.log), selftest exit 0 (check-selftest-1791962623879-4194236.log), test_changed exit 0 (check-test_changed-1791966513041-1083919.log). The earlier incomplete test_changed run is not used as proof. No checks were skipped or filtered, and no rerun is needed to establish F4.

### Fix F4 — Timeout reproduction exits before closing its own browser

Location: variant-review-timeout-teardown.test.ts:58–60 (embedded child script).

Realistic source and trace: the actual test:audit-design-impeccable lane in test_changed executes the new test, which spawns a Bun child. That child calls page-measure.launchIsolatedBrowser, then runs the real timeout case. Both assertion outcomes end with `process.exit(timedOut && !leaked ? 0 : 11)` inside the try block. process.exit terminates the process synchronously; it never runs the following finally or awaits pm.closeBrowser. This defect occurs on the recorded passing run as well as an assertion failure, with no handcrafted input or unusual timing required.

Consequence today: every completed timeout reproduction skips its browser/blepsis/runtime cleanup. The green test result checks only page targets and does not prove the Chrome process was stopped. The new proof leaves a browser running when its child exits, adding the idle browser churn the leaf is intended to remove. The latest test_changed log confirms this test was executed and passed (~21.97s), so this is a live lane path.

Criterion/check/gap: live proof-fixture cleanup, the browser-cost design's lifetime requirement, and the new regression test's actual resource lifecycle. This is a defect introduced by the repair's new test, not a request to implement the separate browser-lifetime leaf.

Repair: preserve the child's numeric result with process.exitCode or return an outcome, await closeBrowser in finally, then allow the child to exit. Also remove its created no-state temp directory during teardown. Verify both success and assertion-failure paths close the browser before the child terminates, using its recorded browser PID/runtime and absence checks rather than killing by a command-line pattern. No assertion expectation needs changing.

### Trailers, docs and scope

9f462288f carries a Test-Change trailer for the new timeout reproduction, citing F3 and the real setup-case deadline source. The one-line export in that commit makes its red proof runnable. a0628fba0's page-measure trailer cites F3's double-dispose path; that library does not match the test-file classifier, so the extra trailer is harmless. No existing test expectations were changed.

No AREA.md changed. The changed header describes the new internal AbortSignal contract; the dispatched CLI contract is unchanged. No operator actions, code changes or B Nits. Reviewed logs are current, so required checks were not repeated.


## check.repair — 2026-10-14 (F4)

Starting head: a0628fba0699e0cc209764fe2112ee83cfe1f8f2
Reproduction commit: 2e455b8ef
Fix commit: 4379f6147

F4 repaired in the timeout reproduction child. It records its numeric outcome in process.exitCode, allowing finally to await closeBrowser, and removes the no-state scratch directory in a nested finally. The success result remains 0 and an assertion failure remains 11. The timeout/context assertion is preserved.

The single reproduction test was extended to exercise success and forced assertion failure against the actual child script, recording the browser PID, runtime and no-state directory. It checks absence via /proc and filesystem reads after child exit. Its failure cleanup stops blepsis using that runtime and signals only that recorded browser PID, then proves PID absence before removing scratch. No command-line process pattern is used.

Red-before on reproduction commit: `env -u TMPDIR bun test ./.claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts` exited 1, 0 pass/2 fail. Both outcomes failed the browser PID absence assertion. Exact-PID test cleanup completed. Log: implementation/f4-before.log.

Green-after on fix content (committed unchanged as 4379f6147): the same command exited 0, 2 pass/0 fail, 8 assertions. Both browser PIDs, runtime directories and no-state scratch directories were absent after their children exited. Log: implementation/f4-after.log.

Both commits carry Test-Change trailers for the existing test path, citing F4's actual lane child and the reason. No test outcome correction, plan/design change, unrelated refactor, operator action or Handed to A item.

Checks launched on committed head 4379f6147 with the exact printed akrogon run-check wrappers. Their terminal results will be recorded below. The inherited TMPDIR pointing at a removed run directory is unset only when invoking commands; run-check constructs its own check environment. Scoped lint has no errors, and git diff --check passes. No proof helpers or temporary scripts were created.

### F4 terminal results — resumed check.repair, 2026-10-14

Verdict: ready. Verified worktree HEAD is `4379f6147989ce8b397aebb204f84cf15e0d5031`, with no uncommitted changes. The operator stop interrupted the earlier test_changed run, so that incomplete run is not proof. Chart A completed the replacement checks on this unchanged head. Inspected the kept logs and matched all three to authoritative `check_end` records in `issues/timings.jsonl`:

- `cheap`: exit 0, 19.789 s, completed 2026-10-14T08:44:34.492Z. Log: `implementation/check-cheap-1791967474491-2561434.log`.
- `selftest`: exit 0, 164.016 s, 3744 pass / 0 fail, completed 2026-10-14T08:46:28.671Z. Log: `implementation/check-selftest-1791967588670-2561433.log`.
- Replacement `test_changed`: exit 0, 1042.996 s, completed 2026-10-14T09:22:12.922Z. Log: `implementation/check-test_changed-1791969732922-1139818.log`; wrapper capture: `implementation/f4-wrapper-test_changed-2.log`.

The replacement test_changed log includes both F4 child cleanup outcomes passing, page-measure case isolation, deploy capture injection/isolation and named launch failure, site-nav, review-variants' shared-browser/CLI and launch-failure cases, and the whole parity self-test. This completes the current-head criterion proofs and required checks after the last test change. Earlier F1-F3 resolutions remain valid. F4 is resolved by `2e455b8ef` (red reproduction) and `4379f6147` (fix), with the red-before/green-after evidence above. No test was skipped or filtered for this resumed step. No merge_checks command was run.

No code changed or checks repeated during this resumption. `git diff --check` passes. No remaining Fix, Handed to A item, operator action or B Nit. Requesting merge with verdict ready.

Phase result: `env -u TMPDIR akrogon phase shared-test-browser merge --slot B` returned `moved merge`. The first invocation included `--verdict ready` and was rejected because verdict flags are allowed only from check.review. Retried the check.repair command without that flag, as the skill specifies. The ready verdict is recorded here. The leaf remains stopped for Chart A to start its merge turn.


## merge — 2026-10-14, attempt cd7b06e2-2fbe-4475-9476-01743d0c84de

Prior reviewed head: 4379f6147989ce8b397aebb204f84cf15e0d5031. Old base: 63fab20bf284f605d62bbf037aae9fdb8f789a55. Rebase target and refreshed AKROGON_BASE: 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba. Resolved head: 6ed45d2ef60e6fd500e50d6b8d0b441ff033f474.

Resolved launch conflicts in verify-variant-parity.ts, unchanged-output.ts and site-nav-e2e-run.ts by retaining main’s launchTestBrowser ownership helper and the leaf’s injected/shared browser and launch counting. No test expectation changed. Parity’s newly shared self-test launch also uses the same ownership helper. Retired-lesson removal returned none. Worktree clean and git diff --check passed.

Range-diff:
```text
 1:  7cd78a473 =  1:  9d5117705 test(skills): shared-browser proof tests for browser-cost lanes
 2:  9b3ebb574 =  2:  5d443247c test(skills): fix lint error in shared-browser deploy test (forEach return)
 3:  bdd1556c8 =  3:  232d76baa test(skills): fix case-browser fixture so isolation assertions reach the product
 4:  3fb0ceb02 =  4:  bdfd711fb feat(page-measure): case browsers via CDP Target.createBrowserContext
 5:  bdedcb00d !  5:  cb5e2f061 feat(variant-review): shared browser across self-test cases and injectable runParity
    @@ .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts
     +import { fileURLToPath } from 'node:url';
      import { LENS_MOCKUP_CONTENT_TYPES as MIME } from '../../../../integrations/lens/mockup-types';
      const { chromium } = await import('@playwright/test');
    - type Browser = Awaited<ReturnType<typeof chromium.launch>>;
    + const { launchTestBrowser } = await import('../../_shared/libraries/browser-owner/index.mjs');
     @@ .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts: async function hiddenContent(page: Page): Promise<string[]> {
        });
      }
    @@ .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts: async function
          for (const sc of entry.scenarios) if (sc.status === 'untested') report.untested.push({ section, scenario: sc.id });
        }
      
    --  const browser: Browser = await chromium.launch({ channel: 'chromium', headless: true });
    +-  const browser: Browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true } as Record<string, unknown>);
     +  const own = deps.browser === undefined;
    -+  const browser: Browser = deps.browser ?? await (deps.launch ?? (() => chromium.launch({ channel: 'chromium', headless: true })))();
    ++  const browser: Browser = deps.browser ?? await (deps.launch ?? (() => launchTestBrowser(chromium, { channel: 'chromium', headless: true } as Record<string, unknown>)))();
        try {
          for (const mode of ['native', 'forced-fallback'] as const) {
            const checks: Check[] = [];
    @@ .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts: async function
        const outRoot = mkdtempSync(path.join(os.tmpdir(), 'variant-parity-selftest-'));
        const names = readdirSync(fixturesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
        if (!names.length) { console.error('no fixtures under ' + fixturesDir); return 1; }
    -+  const browser: Browser = await chromium.launch({ channel: 'chromium', headless: true });
    ++  const browser: Browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true } as Record<string, unknown>);
        let failures = 0;
     -  for (const name of names) {
     -    const dir = path.join(fixturesDir, name);
 6:  826885c7d !  6:  93dd00042 feat(unchanged-output): injectable Playwright browser for captureSite
    @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts: cons
        const distMode = "distDir" in source;
        let baseUrl: string;
     @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts: export const captureSite = async (source: CaptureSource, observe?: { routeFetchC
    -     sitemaps = await sitemapsFromBaseUrl(baseUrl);
    -   }
      
    --  const { chromium } = await import("@playwright/test");
    --  const browser = await chromium.launch({ headless: true });
    +   const { chromium } = await import("@playwright/test");
    +   const { launchTestBrowser } = await import("../../../_shared/libraries/browser-owner/index.mjs");
    +-  const browser = await launchTestBrowser(chromium, { headless: true } as Record<string, unknown>);
     +  const own = source.browser === undefined;
    -+  const browser = source.browser ?? await (await import("@playwright/test")).chromium.launch({ headless: true, ...source.launchOptions });
    ++  const browser = source.browser ?? await launchTestBrowser(chromium, { headless: true, ...source.launchOptions } as Record<string, unknown>);
        try {
          // One context per route: an asset request the previous page defers past
          // networkidle is cancelled by that context's close instead of bleeding
 7:  11fe9aee0 !  7:  2df4a5a0b feat(site-nav): one capture browser for all ten sites, launch counters
    @@ .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts: interface Chromium
      let pw: ChromiumBrowser;
     +let pwLaunches = 0;
      try {
    -   pw = await chromium.launch({ channel: "chromium", headless: true });
    +   pw = await launchTestBrowser(chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
     +  pwLaunches += 1;
      } catch {
    -   pw = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true });
    +   pw = await launchTestBrowser(chromium, { executablePath: "/usr/bin/chromium", headless: true } as Record<string, unknown>);
     +  pwLaunches += 1;
      }
     +check("browser.pw_launches", pwLaunches === 1, "launches=" + String(pwLaunches));
 8:  40b46f5a6 =  8:  e8536b6cc feat(page-measure): declare case-browser surface in page-measure.d.mts
 9:  9f4d1327a =  9:  e5fbc586d fix(unchanged-output): use import() playwright types to satisfy default-browser-policy
10:  fcebf8311 = 10:  07e330a8f chore: test-change citation for site-nav-e2e-run.ts
11:  967650c74 = 11:  58a0602ec fix(variant-lanes): serialize missing-browser, restore case deadlines, parity lane budget check
12:  9f462288f = 12:  fe9c8ffa0 test(variant-review): reproduce timed-out case leaking its browser context
13:  a0628fba0 = 13:  b92084dac fix(variant-review): abort and join timed-out in-process cases
14:  2e455b8ef = 14:  8c6c19796 test(variant-review): reproduce child browser cleanup skipped on exit
15:  4379f6147 = 15:  6ed45d2ef fix(variant-review): close timeout proof browser before child exits
```

Configured checks test_changed, selftest and cheap are covered by merge_checks.verify. Running the exact verify wrapper on the resolved head.

### Merge Fix F5 — newly added launches bypass browser ownership

Exact command and arguments:
```sh
env -u TMPDIR AKROGON_BASE=38ef05f8d24f2aca0efaa7661d8ab31e266b1cba akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: exit 1, 183.502 seconds. Tested base/rebase target: 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba. Tested top: 6ed45d2ef60e6fd500e50d6b8d0b441ff033f474. Kept log: implementation/check-verify-1791970560149-4071330.log. Authoritative check_end: run e2908cc0-fa8f-47e1-b5d4-f380d7a08d69, 2026-10-14T09:36:00.151Z.

Failing output:
```text
framework:verify:cheap | test:browser-owner                   | 503 |       if (/['"`]playwright['"`]\s*,\s*['"`]test['"`]|\bplaywright test\b/.test(src)
framework:verify:cheap | test:browser-owner                   | 504 |         && !src.includes('--config')
framework:verify:cheap | test:browser-owner                   | 505 |         && !src.includes('TAMDOMA_BROWSER_HELPER')) offenders.push(full);
framework:verify:cheap | test:browser-owner                   | 506 |     }
framework:verify:cheap | test:browser-owner                   | 507 |   }
framework:verify:cheap | test:browser-owner                   | 508 |   expect(offenders).toEqual([]);
framework:verify:cheap | test:browser-owner                   |                           ^
framework:verify:cheap | test:browser-owner                   | error: expect(received).toEqual(expected)
framework:verify:cheap | test:browser-owner                   | 
framework:verify:cheap | test:browser-owner                   | - []
framework:verify:cheap | test:browser-owner                   | + [
framework:verify:cheap | test:browser-owner                   | +   "/home/ivan/.akrogon/worktrees/framework/shared-test-browser/.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts",
framework:verify:cheap | test:browser-owner                   | +   "/home/ivan/.akrogon/worktrees/framework/shared-test-browser/.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts",
framework:verify:cheap | test:browser-owner                   | + ]
framework:verify:cheap | test:browser-owner                   | 
framework:verify:cheap | test:browser-owner                   | - Expected  - 1
framework:verify:cheap | test:browser-owner                   | + Received  + 4
framework:verify:cheap | test:browser-owner                   | 
framework:verify:cheap | test:browser-owner                   |       at <anonymous> (/home/ivan/.akrogon/worktrees/framework/shared-test-browser/.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts:508:21)
framework:verify:cheap | test:browser-owner                   | (fail) adoption: every .claude chromium.launch is wrapped, every playwright config tags launchOptions, the leaf is wired [54.45ms]
framework:verify:cheap | test:browser-owner                   | 
framework:verify:cheap | test:browser-owner                   |  5 pass
framework:verify:cheap | test:browser-owner                   |  1 fail
framework:verify:cheap | test:browser-owner                   |  20 expect() calls
framework:verify:cheap | test:browser-owner                   | Ran 6 tests across 1 file. [15.80s]
framework:verify:cheap | test:browser-owner                   | Exited with code 1
framework:verify:cheap | validators:verify-secret-env         | Done in 5ms
```

Attribution: the leaf adds a direct chromium.launch in deploy-core.ts for its shared live/candidate capture and a direct launch in variant-parity-shared-browser.test.ts for its injected-browser proof. Main’s browser-owner adoption check requires both to use the existing ownership helper. These additions are in this leaf’s diff, so this is leaf-red, not a base defect. Retain browser sharing and the current assertions while using the existing helper. No expectation correction is required. Full verification stopped after fast-stage failure, so core browser lanes did not run. Hook self-tests passed 3754/0.

Routing to holder shared-test-browser. Saved holder head to be restored by check.fix: 4379f6147989ce8b397aebb204f84cf15e0d5031.

Phase result: `akrogon phase shared-test-browser check.fix --slot B --attempt cd7b06e2-2fbe-4475-9476-01743d0c84de --culprit shared-test-browser` exited 0, printing `ejected shared-test-browser` and `moved check.fix`. No push or merge occurred.

Post-move read-back: worktree HEAD remains 6ed45d2ef60e6fd500e50d6b8d0b441ff033f474 and is clean. The solo holder was not reset to the saved pre-rebase head by the command. A should repair the retained rebased head.

## check.review re-check — 2026-10-14 (head 8d233bcd6)

Verdict: **ready**.
Base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`.
Prior reviewed head: `6ed45d2ef60e6fd500e50d6b8d0b441ff033f474`.
Reviewed head: `8d233bcd6c8330c01ea590ba69a2de6bf90125cc`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-test-browser`, clean.

### Repair scope and findings

Reviewed only `6ed45d2ef..8d233bcd6`: two commits and two changed files. `2c5e0a831` routes deploy-core's shared capture launch and the injected-browser parity proof launch through the existing `launchTestBrowser` helper. `8d233bcd6` uses the options type assertion already required by the helper's other callers. The helper preserves the launch options, supplies ownership tags and performs one chromium.launch. The relative production import and absolute child-test import both resolve to the same helper. Existing shared-browser injection, fresh per-route contexts, launch counts, assertions and finally cleanup remain intact.

F5 is resolved. The saved adoption red names exactly these two launch sites, and the repaired adoption result is green. Current full verification also passes the real ownership/kill cleanup cases, the injected-browser parity proof, whole-fixture parity launch count, deploy shared capture, isolation and named launch-failure cases. No defect introduced by this repair remains. Prior F1-F4 resolutions stand, including both timeout-child teardown cases in the current test_changed run.

Computed the range-diff independently:

```text
git range-diff 63fab20bf284f605d62bbf037aae9fdb8f789a55..4379f6147989ce8b397aebb204f84cf15e0d5031 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba..8d233bcd6c8330c01ea590ba69a2de6bf90125cc
```

Its first 15 mappings match the prior recorded merge range-diff, including the three already-reviewed ownership-helper conflict resolutions in parity, unchanged-output and site-nav. The only new mappings are commits 16 (`2c5e0a831`) and 17 (`8d233bcd6`). The check.fix pass made no additional rebase or conflict resolution. Main's commits were not reviewed as repair.

### Evidence and report correction

The implementation report ended at the older F3 repair and omitted this check.fix pass's required merge replay metadata. B restored a dated F5 replay entry from the actual commits, retained logs, prior merge result above and authoritative check_end records. It now names the exact configured command/arguments, rejected base/head/result, repaired base/head/result and current check logs. This correction changes only the pass artifact, with no product/test edit, new proof machinery or handoff to A.

Rejected merge: base `38ef05f8d`, head `6ed45d2ef`, verify exit 1, log `implementation/check-verify-1791970560149-4071330.log`. Accepted full replay: same base, head `8d233bcd6`, verify exit 0, log `implementation/check-verify-1791977342130-233746.log`, run `f97c0719-907d-45b8-a281-b9e86e0192af`, completed `2026-10-14T11:29:02.130Z`. Both base/head SHAs are confirmed in the current replay log's schema-version-bumps result.

Inspected current complete green evidence and matched it to authoritative results:

| Command after configured locked setup and module guard | Exit | Log |
| --- | --- | --- |
| `bun run framework:verify:cheap` | 0 | `implementation/check-cheap-1791974579294-1879154.log` |
| `bun run hooks:selftest` | 0, 3754 pass, 0 fail | `implementation/check-selftest-1791974710591-1899256.log` |
| `bun run test:changed` | 0, 117 selected lanes | `implementation/check-test_changed-1791975779310-2043791.log` |
| `bun run framework:verify` (A's required merge replay) | 0 | `implementation/check-verify-1791977342130-233746.log` |

All ran through akrogon run-check after the last test/helper change. The current test_changed/full replay logs exercise every named lane and contain the earlier isolation, launch-failure, launch-budget and teardown checks. No planned test or runner configuration was skipped, filtered or disabled by the repair. Earlier green proof predating the last change is not used in place of this current proof.

The last full-replay red, `implementation/check-verify-1791976747873-3744636.log`, is an untouched EmDash cold-install test whose nested hook exceeded its timeout. The next complete full replay passed that case and the whole suite on the identical base/head. B reconstructed `comparison-B-verify-replay.json` from these retained A logs, marking this pair inconsistent with both outcomes and failing-unit identity. No known-red or base-defect claim is made. Earlier fixture-scan/size-fit reds likewise pass in the accepted replay. No new check, retry, base run or merge_checks execution by B was needed on unchanged code.

### Test-Change trailer and documented contracts

New repair trailer, from `2c5e0a831`:

```text
Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts merge B leaf-red finding (review-B.md, attempt cd7b06e2): injected-browser child launches through launchTestBrowser; assertions unchanged
```

Judged against the actual F5 adoption failure: justified. The installed `src/test-files.ts` rule matches this existing test; no old expectation changed. The production script is not a test-path match, so its type-only follow-up needs no test trailer. Previous trailer judgments remain unchanged.

Read the affected unchanged deploy skill contract, rendered-variant-review subroutine, captureSite ownership comment and browser-owner helper contract. No documented behavior changed. No AREA.md, index pointer, lesson removal, skip or runner-composition change appears in the repair diff. No reusable B Nit or operator action remains. No code commit or push by B. Requesting merge as slot B with verdict ready and the replay comparison attached.

Phase result: `akrogon phase shared-test-browser merge --slot B --verdict ready --compare /home/ivan/Work/infra/tamdoma/framework/issues/open/test-cost/browser-cost/shared-test-browser/comparison-B-verify-replay.json` returned `moved merge`, exit 0. The leaf remains stopped for chart A to start its merge turn.

## Solo merge attempt 559d9b93-f5ac-4400-9962-498ad734e88e — 2026-10-14

Prior reviewed head: `8d233bcd6c8330c01ea590ba69a2de6bf90125cc`. Old base: `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`. Rebase target and refreshed AKROGON_BASE: `4663085733bb3fd2b649808f2b6e3464ccd1c1c0`. Resolved head: `287d22b1d3b2fa90e58bf1df55b80e99171fbf7d`.

Conflicts retain main’s lazy temporary self-test output root, Playwright-managed Chromium without desktop fallback, diagnostic-only interaction traces, and bcOk Promise<void> declaration. Leaf shared-browser lifecycle, case deadlines, counters and isolation remain. No assertion or fixture expectation changed. Retired-lesson re-removal returned `none`.

Range-diff command: `git range-diff 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba..8d233bcd6c8330c01ea590ba69a2de6bf90125cc 4663085733bb3fd2b649808f2b6e3464ccd1c1c0..287d22b1d3b2fa90e58bf1df55b80e99171fbf7d`.

```text
 1:  9d5117705 =  1:  3fd4a2eb1 test(skills): shared-browser proof tests for browser-cost lanes
 2:  5d443247c =  2:  45b5560ca test(skills): fix lint error in shared-browser deploy test (forEach return)
 3:  232d76baa =  3:  e78da8385 test(skills): fix case-browser fixture so isolation assertions reach the product
 4:  bdfd711fb !  4:  a4007927f feat(page-measure): case browsers via CDP Target.createBrowserContext
    @@ .claude/skills/_shared/libraries/page-measure.mjs
      // callers serving final bytes pass null and probe fields come back empty.
      // Page ops spawn `blepsis` from PATH (BLEPSIS_RUNTIME_DIR pins the daemon's
     @@ .claude/skills/_shared/libraries/page-measure.mjs: const LAUNCH_TIMEOUT_MS = 15000;
    - const BROWSER_NAMES = ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'brave-browser', 'microsoft-edge'];
    + const CHROME_NAMES = ['google-chrome-stable', 'google-chrome'];
      const STDERR_TAIL_BYTES = 8192;
      
     +// Successful launchIsolatedBrowser launches; callers sharing one launch
    @@ .claude/skills/_shared/libraries/page-measure.mjs: const LAUNCH_TIMEOUT_MS = 150
        constructor(binary, diagnostic) {
          super('BROWSER_UNAVAILABLE: ' + diagnostic);
     @@ .claude/skills/_shared/libraries/page-measure.mjs: export async function launchIsolatedBrowser() {
    -   const launched = await launchBrowser(binary, runtimeDir);
    +   }
        if (launched.blepsisMissing === true) fail(binary, 'blepsis could not be spawned. ' + BLEPSIS_INSTALL);
        if (launched.diagnostic !== undefined) fail(binary, binary + ' ' + launched.diagnostic);
     +  // Chrome opens a startup about:blank page for the spawn-time URL arg;
 5:  cb5e2f061 !  5:  ea5a0d406 feat(variant-review): shared browser across self-test cases and injectable runParity
    @@ .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts: async function
     
      ## .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs ##
     @@
    -  * CHROME_PATH, then PATH probe.
    +  * @playwright/test.
       * No usable browser -> "BROWSER_UNAVAILABLE" on stderr, non-zero exit, and
       * nothing written to --out.
     + *
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: fun
     +async function runSelfTestCase(c, noState, sharedBrowser) {
        const started = Date.now();
        const caseDir = c.setup ? c.setup() : (c.dir ?? join(FIXTURES_DIR, c.name));
    -   const outDir = join(SELF_TEST_OUT, c.name);
    +   const outDir = join(SELF_TEST_OUT(), c.name);
        rmSync(outDir, { recursive: true, force: true });
        if (c.seed) { mkdirSync(outDir, { recursive: true }); c.seed(outDir); }
        try {
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: fun
            if (r.status === 0) errs.push('exit 0, expected non-zero');
     @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: async function selfTest() {
        const log = [];
    -   mkdirSync(SELF_TEST_OUT, { recursive: true });
    +   mkdirSync(SELF_TEST_OUT(), { recursive: true });
      
     -  // Missing-browser case: explicit nonexistent binary must yield BROWSER_UNAVAILABLE and no files.
     +  // Missing-browser case runs in-process: a bogus CDP_BROWSER_BINARY during
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: asy
     -    }
     -  }
     -  await Promise.all(Array.from({ length: Math.min(SELF_TEST_CONCURRENCY, specs.length) }, worker));
    --  writeFileSync(join(SELF_TEST_OUT, 'self-test.log'), log.join('\n') + '\n');
    +-  writeFileSync(join(SELF_TEST_OUT(), 'self-test.log'), log.join('\n') + '\n');
        let failed = 0;
     -  let slowest = results[0];
     -  for (const r of results) {
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: asy
     +      }
     +    }
     +    await Promise.all(Array.from({ length: Math.min(SELF_TEST_CONCURRENCY, specs.length) }, worker));
    -+    writeFileSync(join(SELF_TEST_OUT, 'self-test.log'), log.join('\n') + '\n');
    ++    writeFileSync(join(SELF_TEST_OUT(), 'self-test.log'), log.join('\n') + '\n');
     +    slowest = results[0];
     +    for (const r of results) {
     +      if (r.elapsed > slowest.elapsed) slowest = r;
 6:  93dd00042 =  6:  016bdef54 feat(unchanged-output): injectable Playwright browser for captureSite
 7:  2df4a5a0b !  7:  d2b8ccf0c feat(site-nav): one capture browser for all ten sites, launch counters
    @@ .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts: check("stale.clean
      const manifestHash = (siteId: string) => sha256(readFileSync(manifestPaths[siteId]!));
      
      interface ManifestCapture {
    -@@ .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts: interface ChromiumPage {
    - 
    - const staticHttp = await import(join(REPO, ".claude", "skills", "_shared", "libraries", "static-http.mjs"));
    - let pw: ChromiumBrowser;
    +@@ .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts: const staticHttp = await import(join(REPO, ".claude", "skills", "_shared", "libr
    + // Playwright-managed Chromium (headless shell): no desktop binary, no
    + // desktop extensions, no user cache path named in test code. launchTestBrowser
    + // adds the browser-owner tags so a killed run leaves no browser behind.
     +let pwLaunches = 0;
    - try {
    -   pw = await launchTestBrowser(chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
    -+  pwLaunches += 1;
    - } catch {
    -   pw = await launchTestBrowser(chromium, { executablePath: "/usr/bin/chromium", headless: true } as Record<string, unknown>);
    -+  pwLaunches += 1;
    - }
    + const pw: ChromiumBrowser = await launchTestBrowser(chromium, { headless: true } as Record<string, unknown>);
    ++pwLaunches += 1;
     +check("browser.pw_launches", pwLaunches === 1, "launches=" + String(pwLaunches));
    - const traceDir = join(runRoot, "traces");
    - mkdirSync(traceDir, { recursive: true });
    - try {
    + // Interaction traces are diagnostic: only a TAMDOMA_DIAGNOSTIC_RERUN=1 run records them.
    + const traceDir: string | null = process.env.TAMDOMA_DIAGNOSTIC_RERUN === "1" ? join(runRoot, "traces") : null;
    + if (traceDir !== null) mkdirSync(traceDir, { recursive: true });
 8:  e8536b6cc !  8:  39d9bc37f feat(page-measure): declare case-browser surface in page-measure.d.mts
    @@ .claude/skills/_shared/libraries/page-measure.d.mts: export interface IsolatedBr
      export interface MeasuredPage {
        overflow_x_px: number;
        console_errors: string[];
    -@@ .claude/skills/_shared/libraries/page-measure.d.mts: export class BrowserUnavailableError extends Error {
    - }
    +@@ .claude/skills/_shared/libraries/page-measure.d.mts: export function realChromeBinary(): string | null;
    + export function preferRealChrome(env?: Record<string, string | undefined>): string | null;
      export function resolveBrowserBinary(env: Record<string, string | undefined>): string | null;
    - export function bcOk(runtimeDir: string, args: string[]): Promise<string>;
    + export function bcOk(runtimeDir: string, args: string[]): Promise<void>;
     +export const launchStats: { launches: number };
      export function launchIsolatedBrowser(): Promise<IsolatedBrowser>; // throws BrowserUnavailableError when no usable browser
     +export function openCaseBrowser(browser: IsolatedBrowser): Promise<CaseBrowser>;
 9:  e5fbc586d =  9:  c40bdd8b5 fix(unchanged-output): use import() playwright types to satisfy default-browser-policy
10:  07e330a8f = 10:  07febe2b4 chore: test-change citation for site-nav-e2e-run.ts
11:  58a0602ec ! 11:  fc88295e4 fix(variant-lanes): serialize missing-browser, restore case deadlines, parity lane budget check
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: asy
          const errs = [];
     @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: async function selfTest() {
        const log = [];
    -   mkdirSync(SELF_TEST_OUT, { recursive: true });
    +   mkdirSync(SELF_TEST_OUT(), { recursive: true });
      
     -  // Missing-browser case runs in-process: a bogus CDP_BROWSER_BINARY during
     -  // the proof launch must yield BrowserUnavailableError and no files.
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: asy
            }
          }
     -    await Promise.all(Array.from({ length: Math.min(SELF_TEST_CONCURRENCY, specs.length) }, worker));
    --    writeFileSync(join(SELF_TEST_OUT, 'self-test.log'), log.join('\n') + '\n');
    +-    writeFileSync(join(SELF_TEST_OUT(), 'self-test.log'), log.join('\n') + '\n');
     -    slowest = results[0];
     -    for (const r of results) {
     -      if (r.elapsed > slowest.elapsed) slowest = r;
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: asy
        } finally {
          await closeBrowser(sharedBrowser);
        }
    -+  writeFileSync(join(SELF_TEST_OUT, 'self-test.log'), log.join('\n') + '\n');
    ++  writeFileSync(join(SELF_TEST_OUT(), 'self-test.log'), log.join('\n') + '\n');
     +  slowest = results[0];
     +  for (const r of results) {
     +    if (r.elapsed > slowest.elapsed) slowest = r;
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: asy
     +  }
        if (failed > 0) fail('self-test failures: ' + failed, 1);
        process.stdout.write('self-test ok: ' + results.length + ' cases, slowest ' + slowest.name
    -     + ' ' + slowest.elapsed.toFixed(1) + 's, artifacts in ' + SELF_TEST_OUT + '\n');
    +     + ' ' + slowest.elapsed.toFixed(1) + 's, artifacts in ' + SELF_TEST_OUT() + '\n');
     
      ## .claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts ##
     @@ .claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts: import { fileURLToPath } from "node:url";
12:  fe9c8ffa0 ! 12:  6a623fa56 test(variant-review): reproduce timed-out case leaking its browser context
    @@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: fun
     +export async function runSelfTestCase(c, noState, sharedBrowser) {
        const started = Date.now();
        const caseDir = c.setup ? c.setup() : (c.dir ?? join(FIXTURES_DIR, c.name));
    -   const outDir = join(SELF_TEST_OUT, c.name);
    +   const outDir = join(SELF_TEST_OUT(), c.name);
     
      ## .claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts (new) ##
     @@
13:  b92084dac = 13:  39b014849 fix(variant-review): abort and join timed-out in-process cases
14:  8c6c19796 = 14:  325e3cb55 test(variant-review): reproduce child browser cleanup skipped on exit
15:  6ed45d2ef = 15:  cb39071fd fix(variant-review): close timeout proof browser before child exits
16:  2c5e0a831 = 16:  9a1d87d6e fix(shared-test-browser): route the shared capture and injected-browser launches through launchTestBrowser
17:  8d233bcd6 = 17:  287d22b1d fix(shared-test-browser): cast the capture launch options like other launchTestBrowser callers
```

Configured checks test_changed, selftest and cheap are covered by merge check verify. Running the configured verify command on the resolved head.

Merge verification: exit 0, run `76024870-4173-445a-a126-d614b0ae6499`, 664.720 seconds, completed `2026-10-14T11:49:38.428Z`. Retained log: `implementation/check-verify-1791978578427-1400786.log`. The configured verify command ran with `env -u TMPDIR AKROGON_BASE=4663085733bb3fd2b649808f2b6e3464ccd1c1c0`, locked frozen dependency setup, own-modules guard and `bun run framework:verify` as recorded above.

Fast stage passed in 168.4s and core stage in 496.2s on `287d22b1d3b2fa90e58bf1df55b80e99171fbf7d`. The full log includes green variant-review 22-case self-test, parity sharing, timeout teardown, injected capture and cross-context isolation. Worktree clean. No advisory failure or comparison needed.

`akrogon phase shared-test-browser merged --slot B --check --attempt 559d9b93-f5ac-4400-9962-498ad734e88e` returned `ok`, exit 0. Read this leaf's brief and remaining test-cost leaf briefs. Other epic leaves remain open.

The first evidence append command had a Python string quoting error and wrote nothing. This entry corrects the artifact. The subsequent command-owned merge completed: `akrogon phase shared-test-browser merged --slot B --attempt 559d9b93-f5ac-4400-9962-498ad734e88e` returned exit 0, `moved merged` and `deployed 4663085733bb..287d22b1d3b2`. No issue-complete or epic-complete line was emitted, so no broadcast is due.
