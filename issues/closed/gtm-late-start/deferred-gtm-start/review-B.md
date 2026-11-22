# Slot B review

Phase `check.review` · 2026-11-21

Base `6c41df5204dd4388ce05b8d054e482157a3a467c`  
Reviewed head `5fd826224fe27c43dc5aea93dd17b7494309abb5`  
Verdict `fix`

## Fixes

- **F1. The ordinary-page and input proofs use a running clock and sample the request count before delivery can settle.** `e2e/extracted-gtm.spec.ts:32–62` calls `page.clock.install()` and then `fastForward()`. Playwright 1.63 keeps browser time moving until `pauseAt()`. On the built contact page, the elapsed time between window load and the first clock step counts toward the 1500 ms. The proof also lets parse and load happen back-to-back, so it cannot isolate whether the timer starts at load. Finally, the immediate array check after the large step can miss a duplicate request that reaches the route callback on the next turn. That race already produced an empty hit array immediately after navigation in `check-lead-trigger-implement`. For C1 and C2, hold a resource across load, anchor the paused clock to the load boundary and verify that a second start cannot add a request after the timer step.
- **F2. The thank-you proof can accept a request after DOMContentLoaded.** `e2e/extracted-gtm.spec.ts:66–105` polls for up to five seconds after DOMContentLoaded on the generator's own thank-you page, with the browser clock still running. A loader that starts on window load can pass the poll when both events are close together, and the existing consent/lead/message order also holds for that late start. C3 requires the request at DOMContentLoaded. Separate the two events while observing the request, and anchor the direct and repeat visit timer checks to window load.
- **F3. The dist gate can send the GTM request to Google.** In every extracted-component run, `run.js:318–333` runs the real script-execution gate in a separate Blepsis browser. `shim/blepsis:12–15` forwards navigation and adds a local `/gtm.js` script. The extracted page still appends `https://www.googletagmanager.com/gtm.js?id=GTM-FIXTURE` and this browser has no fixture route or outbound block. The gate passes on observation of the request URL plus the independently injected local global, so its green result establishes neither local handling of that request nor isolation from Google. That breaks the design's local-only C4 proof. Keep the real gate and tie its observed loader request and container global to an offline fixture response.
- **F4. The browser runs lack the required trace.** The final lead-trigger log lists no trace artifacts. The existing `playwright.config.ts` enables tracing with `TAMDOMA_DIAGNOSTIC_RERUN=1`; the report's invocation leaves that setting off. The leaf's standing design requires traces for the browser-boundary proof. Keep a trace from the final run of the corrected cases and cite it in the report.
- **F5. The published early-leaver note overstates the loss, and the measured cost is inside the component.** `gtm.md:442–447` says everyone leaving before load + 1.5 s is missed. On a kit site a visitor who first scrolls or clicks can start GTM earlier, as the loader at lines 185–194 and seed #786 describe. Qualify the note by whether GTM has started. Lines 164–167 also put the LCP figures inside the copied Astro component. The brief and final design correction put cost text in Notes and keep only the constant's source comment in the component.

## Evidence

- The brief, final design correction, plan, implementation report, #786 seed and standing design were checked against the eight-file diff. The analytics route still resolves in `dev-build-astro/SKILL.md`. The offer route, noscript, GA4 direct, status generator and seed, all three gate scripts and the delayed-consent case are unchanged. No AREA file changed. The build-origin copy matches the kit byte for byte. `git diff --check` passed.
- Read back `implementation/check-lead-trigger-plan-red-1795279220950-1406740.log` (exit 1). The ordinary page received the parse-time request before the expected boundary, and the generated thank-you case failed on lead order. `implementation/check-lead-trigger-tempedit-1795279280533-1418238.log` (exit 1) shows the displaced consent default failed the queue assertion.
- Read back `implementation/check-lead-trigger-green2-1795279499390-1499992.log` (exit 0). Eight extracted cases, the existing cases required by C5 and all three dist gate commands completed. `implementation/check-gate-selftests-1795279507822-1539784.log` (exit 0) covers the three planned self-tests. `implementation/check-cheap-1795279570997-1548577.log` (exit 0) is the configured check. Timing entries place the green lead-trigger run after the final test commit. The runner configurations, named self-test commands and existing cases were inspected for skips or filters.
- The eight check logs match completed timing entries. The plan lists no paid or live stage, and the logs record no paid launches. F3 concerns an outbound path in the fixture; the retained gate output has no response evidence. This review used the existing logs and source inspection.

## Test-Change trailers

Paths below are relative to `.claude/skills/dev-build-astro/test/lead-trigger/`. All match the path rule in `src/test-files.ts`.

| Commit | Path | Judgment |
| --- | --- | --- |
| `3bd42ff737` | `run.js` | The new phase maps to C1–C4. Its gate execution has the F3 isolation gap. |
| `3bd42ff737` | `e2e/extracted-gtm.spec.ts` | The new cases map to C1–C4. F1 and F2 limit the timing proof. |
| `3bd42ff737` | `projects/shared-gtm/astro.config.mjs` | The integration supplies the build record required by the planned dist gates. Existing assertions are intact. |
| `3bd42ff737` | `projects/shared-gtm/build-origin.cjs` | Verified against `kit/pattern-build-origin.cjs` with `cmp`. |
| `3bd42ff737` | `projects/shared-gtm/analytics-config.yaml` | Matches the fixture's public ID sink and consent default in plan D10. |
| `3bd42ff737` | `projects/shared-gtm/public/gtm.js` | Provides the declared fixture global. F3 covers how the gate loads it. |
| `3bd42ff737` | `shim/blepsis` | Forwards the real gate operations and adds the local script. F3 covers the uncovered external URL. |
| `d47b4d5e1f` | `e2e/extracted-gtm.spec.ts` | The red log shows zero routed hits at the immediate assertion. Waiting for route delivery is justified. The premise that the clock is frozen during that wait fails under Playwright 1.63, as recorded in F2. |
| `5fd826224f` | `e2e/extracted-gtm.spec.ts` | The cited red log shows an empty lead array in the repeat document. Checking that document's queue and its lead array after the stub loads matches C3. |

## 2026-11-21 check.repair

Reviewed head `5fd826224fe27c43dc5aea93dd17b7494309abb5`. Repaired head `9d828578ec`. Slot A's review recorded no additional fixes.

- **F3 repaired** in `9d828578ec`. The previous navigation shim appended a separate same-origin script while the loader used its original network path. The fixture now attaches the installed Playwright route to the isolated Blepsis browser before gate navigation and fulfills that original URL with the built script. The three gate invocations and their arguments are intact. Removing container registration from the local response made the real gate fail with `containerGlobal=false loaderRequest=true` in `implementation/check-lead-trigger-offline-red-1795280074353-1834475.log` (exit 1). With the response restored, the planned `bun run test:lead-trigger` passed on the repaired head in `implementation/check-lead-trigger-offline-green-1795280107494-1839344.log` (exit 0), including all three dist gates and the original C5 cases.
- **F5 repaired** in `bf75047c5e`. The earlier note read “visitors who leave before load + 1.5 s are not counted.” It now says “Visitors who leave before any start trigger may be missed.” The #786 observations are in Notes, with the delay's source by the timer. The same green run built and tested the component from that fence.

The three standalone gate self-tests retain their earlier green evidence because their scripts and self-test inputs stayed the same. `git diff --check` passed. The configured check receipt is due at the merge move.

### Handed to A

- **F1**, C1–C2. Correct the timing and request-count expectations in the existing Playwright spec. Hold a resource to expose the pre-load interval, control the actual load boundary with a paused clock and distinguish a duplicate dispatch from asynchronous route delivery after the timer step.
- **F2**, C3. Correct the existing Playwright spec so the generated thank-you request is observed during DOMContentLoaded while load remains held. Verify the direct and repeat timer paths against window load.
- **F4**, C1–C3. Capture a trace on the final corrected run with the existing Playwright trace mode, `TAMDOMA_DIAGNOSTIC_RERUN=1`. Preserve it in the leaf before `akrogon run-check` removes its temporary directory, and cite the saved trace in the implementation report.

## 2026-11-21 check.review after check.fix

Base `6c41df5204dd4388ce05b8d054e482157a3a467c`. Prior reviewed head `5fd826224fe27c43dc5aea93dd17b7494309abb5`. Rechecked head `4357886541121e2a2c68e8aac2bf1605e8797a3f`. Verdict `fix`.

- **F1 remains open at the 1500 ms boundary.** The repaired ordinary-page and direct thank-you cases sample `gtmHits` immediately after advancing to +1499 ms (`e2e/extracted-gtm.spec.ts:73–76,155–158`). That array updates when the asynchronous Playwright route callback runs. The repeat-visit case samples it the same way at lines 138–141. I ran the real extracted-component harness with just the extracted window-load delay changed from 1500 to 1499 ms in memory. All eight cases passed, including the ordinary-page and direct-visit cases. This leaves the C1 requirement of zero requests before +1500 ms unproven. At +1499 ms, check a synchronous signal that the loader has been dispatched, such as whether the browser has the loader script element, then keep the real network assertion at +1500 ms. The existing Playwright runner can repeat the 1499 ms break. Evidence: `implementation/check-lead-trigger-review-1499-1795280748450-2194319.log` (exit 0 on the deliberately broken input).
- **F2 closed for the DOMContentLoaded start.** The test keeps window load pending while it observes the generated thank-you request and lead order. Moving the form start to window load fails the held-load assertion. The paused-clock run also detects arming the ordinary timer before load. See `implementation/check-lead-trigger-tempedit2-1795280313815-1870607.log` and `implementation/check-lead-trigger-tempedit3-1795280340241-1877497.log`, both exit 1. The direct and repeat timing issue above is tracked under F1.
- **F3–F5 confirmed.** The final run passed all three dist gates with the isolated fixture response and includes the corrected GTM notes. All 18 saved trace ZIPs read successfully. The eight extracted traces contain the exact reviewed spec and the expected GTM response counts. The trace files fulfill F4 alongside the checked suite run.

Range-diff log `implementation/check-recheck-range-diff-1795280726910-2194294.log` (exit 0) shows the four initial commits unchanged and three repair commits added. The `4357886541` Test-Change trailer names the spec and cites both applicable red logs. The three fixture-path trailers for `9d828578ec` match F3 and the offline gate evidence. No suite filters or configuration changes were introduced.

The planned lead-trigger run on the rechecked head passed all cases and all three dist gates in `implementation/check-lead-trigger-fixgreen-1795280364013-1882877.log` (exit 0). The current-head leaf verify receipt records `cheap` exit 0 with `implementation/check-cheap-1795280589928-2120213.log`. The worktree is clean and `git diff --check` passed. No paid or live operation ran during recheck.

## 2026-11-21 check.repair after recheck

Head `4357886541121e2a2c68e8aac2bf1605e8797a3f`. The remaining F1 defect is in the test expectations. The first repair separated DOMContentLoaded from load and paused the clock, but the negative checks still sample a request array populated by an asynchronous route callback. All three +1499 ms checks use that pattern (ordinary, repeat thank-you, direct thank-you). The ordinary and direct cases also use it for the pre-load check. The saved `implementation/check-lead-trigger-review-1499-1795280748450-2194319.log` shows all eight cases passing with the 1499 ms delay. The worktree is clean.

### Handed to A

- **F1**, C1 and the C3 timer paths. Correct the pre-deadline expectations in `e2e/extracted-gtm.spec.ts` using the existing Playwright browser state. Check synchronously observable loader insertion in the current document before the deadline and keep the actual routed-request assertion at +1500 ms. Show the same cases failing with the 1499 ms loader and passing with the 1500 ms loader. Save fresh traces for the corrected spec on the passing head.

## 2026-11-21 check.review after the second check.fix

Base `6c41df5204dd4388ce05b8d054e482157a3a467c`. Prior reviewed head `4357886541121e2a2c68e8aac2bf1605e8797a3f`. Rechecked head `0781edba756577002ef1a1acb1baeba4828cdcc7`. Verdict `ready`.

- **F1 closed.** The ordinary, direct and repeat visits check the browser document for the inserted loader at +1499 ms. The ordinary and direct cases also check while load is held. At +1500 ms the actual routed GTM request is still required. The 1499 ms diagnostic failed all three boundary cases at the new assertion in `implementation/check-lead-trigger-1499red-1795280904096-2239706.log` (exit 1). The committed 1500 ms component passed all 18 browser cases and all three dist gates in `implementation/check-lead-trigger-fix2-1795280925784-2249402.log` (exit 0). Timing entries place the green run after the reviewed commit.
- **F2–F5 remain closed.** The range diff shows one added commit that changes only the extracted spec. All 18 fresh trace ZIPs are readable. The eight extracted traces contain the exact reviewed spec bytes and the expected GTM response counts. The gate implementation and previously reviewed documentation are unchanged.
- **Verification.** `implementation/check-recheck2-range-diff-1795281000920-2283179.log` (exit 0) confirms the prior seven commits are unchanged. The Test-Change trailer cites F1 and the red run. Its earlier diagnostic reference resolves to `implementation/check-lead-trigger-review-1499-1795280748450-2194319.log` (exit 0); the trailer gives the wrong PID suffix. The current-head verify receipt records `cheap` exit 0 in `implementation/check-cheap-1795280972182-2268201.log`. `git diff --check` passed and the worktree is clean.

## 2026-11-22 check.repair after a red merge run

Merge exit `red`, run `39cbf8e2-af90-4606-9543-54f833c3764c`, base `090a36163e059acc033b5027103326d3d501f72d`, rejected top `26e5cb319235023e883c26aba55316520dc39ee8`. The receipt records `bun run framework:verify` exit 1 in `implementation/check-verify-1795308994937-4126884.log`. The only failing unit was `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names`. Its `unwired` list named `e2e/extracted-gtm.spec.ts`; the cheap stage stopped the core stage from running.

**Merge wiring fix.** The leaf added that spec and invoked it outside `PROJECTS`, which the base's verify closure uses to discover the Playwright specs owned by `test:lead-trigger`. The same failure reproduced on the rejected top in the existing wiring test alone, with the base set by `akrogon run-check`. The narrow invocation was `bun test --timeout=30000 --isolate ./.claude/hooks/tests/verify-aliases.test.ts --test-name-pattern="framework:verify closure preserves fast steps, base verify files and base verify names"` after the configured dependency setup. See `implementation/check-lead-trigger-wiring-red-1795309065322-29379.log` (exit 1) and `implementation/check-lead-trigger-wiring-green-1795309124686-97665.log` (exit 0 after the fix).

Commit `69c071ce820e2c81d4be86ca9cdc2c9fa79ddac6` registers both shared-GTM rebuild phases in `PROJECTS`. The runner now passes their registered spec paths to Playwright in the same order, with the existing fixture cleanup and gate arguments. This also puts the earlier deferred-consent variant under the same registry. The verify coverage test and browser assertions are intact.

- `implementation/check-lead-trigger-merge-repair-1795309183439-122145.log` records the planned `bun run test:lead-trigger` with tracing enabled, all 18 cases and all three dist gates passing, followed by the three standalone gate self-tests passing. The 18 saved trace ZIPs are readable, and the eight extracted traces carry the current spec bytes.
- `akrogon verify` recorded a green leaf receipt `ae11b8d1-baac-4f5b-b6bf-35399a72fdc7` on the repair commit. Its `implementation/check-cheap-1795309190998-122631.log` includes the wiring test passing with the recorded base. The worktree is clean and `git diff --check` passed. No findings require handoff.
