# Slot B review

2026-11-20 · Initial check.review  
Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`  
Reviewed head `c27dcd813a641b169c82d87e1c0de6a8059344c5`  
Verdict **fix**

## Fixes

- **F1. Prove which routes the browser visits.** R1 and R2 at `.claude/skills/dev-build-astro/test/hero-first-paint/run.js:307` assert counters derived from the cache filter at `verify-first-paint.js:342`. They can pass while the browser visits every page on both an unchanged rebuild and a one-page edit. In a scratch copy I bypassed the warm return and pointed the browser loop at all routes while leaving the summary alone. All 32 cases still passed. The existing trace facility can assert zero visits on the unchanged rebuild and visits only to the edited route on the one-page edit. Brief criteria 1 and 2. [Isolated browser proof](implementation/check-review-b-proof-sensitivity-isolated-1795211379961-2636229.log)
- **F2. Prove real checker inputs invalidate a warm store.** The C4 assertion at `run.js:371` only finds two substrings. The existing comment supplies `mockup-types.ts` even when its `dependsOn` entry is removed, as the scratch browser run confirms. The helper suite also passed with its source file removed from the key. A MIME map change in `integrations/lens/mockup-types.ts` or a patch to the shared helper could silently carry stale passes through these tests. Exercise dependency edits against a populated store with the existing runner. Brief criterion 3 and design C4. [Browser proof](implementation/check-review-b-proof-sensitivity-isolated-1795211379961-2636229.log) · [Helper proof](implementation/check-review-b-helper-dependency-sensitivity-1795211310174-2725676.log)
- **F3. Retry the route that failed.** R4's first run finds a problem on `/hidden-reveal` and checks store absence. The retry at `run.js:347` deletes that route and edits `/pass`. Its passing count therefore says nothing about retrying `/hidden-reveal`. Keep the failed route in the dist and show the next run measures it. The helper test covers its own retry policy and R5 covers deletion. Brief criterion 4 and plan R4b.
- **F4. Prove `key()` shares the pre-measurement snapshot.** The test at `.claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts:145` calls `key()` on a reopened store with unchanged HTML. All 11 cases passed when the accessor was changed to rehash current bytes. After an edit between capture and store commit, that regression could give the downstream capture ID a different key from the stored pass. Assert the accessor and stored key agree on the original snapshot after the HTML changes within the same open store. Brief addition 1, criterion 5 and design C2. [Key proof](implementation/check-review-b-key-proof-sensitivity-1795211097498-2560725.log)

## Verification

- The reported commands ran as planned. The reviewed head has `check route-verdicts: 0` (11 cases), `check hero-first-paint: 0` (32 cases, including the existing cold failure cases), and `check cheap: 0` from `akrogon verify`. No planned test was skipped or disabled. The planning red log with the helper present exercises the new browser cases before reuse lands. [Helper](implementation/check-route-verdicts-1795210683717-2175579.log) · [Browser](implementation/check-hero-first-paint-1795210806879-2178581.log) · [Configured check](implementation/check-cheap-1795210854201-2260120.log) · [Planning red](implementation/check-hero-first-paint-red2-1795210566488-2122845.log)
- The first scratch browser run passed the changed cases but failed the existing Playwright-missing case because the mirror sat below installed dependencies. The isolated rerun placed the mirror outside that tree, and all cases passed against the deliberate regression. All mutations were in temporary copies. [First scratch run](implementation/check-review-b-proof-sensitivity-1795211207344-2547152.log)
- The helper matches the Buffalo port with the key accessor and added cases. The registry adds its reuse sentence. The verification outcomes described in `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` remain applicable. The index and area files are unchanged.
- Deployment context. The 110-second runner timeout cannot accommodate the 174-second Buffalo cold run cited in the design. The separate `first-paint-parallel-pairs` leaf owns the timeout and cold-run proof. This review uses the completed small-site runs for reuse.
- Readiness grants are empty. Leaf logs and timing rows record local checks only.

## Test-Change trailers

Both trailers are on `260559868cf53031a010ec6f77a83f9041d9d562`. No trailer appears on the product commit.

- `Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/run.js adds the route-verdicts mirror pair, an optional projectDir on runGate, a fresh store for the chromium-missing case, and reuse cases R1-R5 with a dependsOn static assertion; red until verify-first-paint.js measures only non-reused routes and reports ran/reused` — The previously existing test file keeps its assertions. The cold project preserves the missing-Chromium assertion now that a warm store bypasses launch, while the mirror copy preserves the missing-Playwright assertion. Sources are brief criterion 6 and plan D3/D6. The added case gaps appear above.
- `Test-Change: .claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts ported from Buffalo f772a0b07 plus the saved-routes and key() cases; red until libraries/route-verdicts/index.cjs lands` — The file is new by the `src/test-files.ts` path rule. The Buffalo case bodies are intact and the two new cases extend the contract from brief criteria 4/5. The key proof gap appears in F4.

## 2026-11-20 check.repair

Repaired **A F1** on `eedeb889ecdf5655af92e86f12a471247d9143f9`. First-paint now hashes the executable that `launchTestBrowser` actually spawns. The dependency names `reaper.mjs` directly so edits to browser-owner tests do not invalidate route passes. Reproduction commit `0c0c95de48ffc467bea0de5181516c4c6292d1e2` reuses the existing gate mirror and tests a reaper-only edit on a warm store. [Slot A finding](review-A.md)

- `check repair-reaper-red: 1` on the previous product head with the reproduction applied. The reaper edit still reported `ran 0, reused 2`. [Before](implementation/check-repair-reaper-red-1795211686668-2866288.log)
- `check repair-reaper-green: 0` on the repair head. All 33 cases in `bun run test:sb-hero-first-paint` passed, including the case that requires `ran 2, reused 0` after the edit and both missing-dependency cases. The helper suite's inputs are unchanged from the prior green run. [After](implementation/check-repair-reaper-green-1795211856788-2908750.log)

## Handed to A

- **B F1** · Criteria 1 and 2, missing route-visit assertions in `test:sb-hero-first-paint`. Use the existing `FIRST_PAINT_TRACE_DIR` support to check no visits on the warm run and visits only to the edited route on the one-page run.
- **B F2** · Criterion 3, missing behavioral invalidation cases in `test:sb-hero-first-paint`. Use the mirrored gate and warm store available in the reaper case to prove that checker, helper, and MIME map edits invalidate stored passes. The reaper case itself is covered by A F1's repair.
- **B F3** · Criterion 4, incorrect retry expectation in `test:sb-hero-first-paint`. Keep `/hidden-reveal` in the fixture and prove the next run measures that same route.
- **B F4** · Criterion 5 and C2, missing same-store snapshot case in `test:route-verdicts`. Change the HTML after the key is first read and compare the accessor with the pass written by that open store.

## 2026-11-20 check.review after repair

Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`  
Prior reviewed head `c27dcd813a641b169c82d87e1c0de6a8059344c5`  
Reviewed head `ebe0781dfeed22b476d691bbb81db3c00351c30f`  
Verdict **ready**

- **A F1 resolved.** The product diff adds `reaper.mjs` to `dependsOn`. The existing red-before and green-after reproduction still passes on the repaired head.
- **B F1 resolved.** The warm case checks an empty trace directory. The one-page case checks four traces for `/pass` across the two passes and two viewports. In the scratch probe, the unchanged and one-page runs printed the expected counters while revisiting both pages. Both assertions went red. [Visit proof](implementation/check-recheck-b-visit-short-tmp-1795213151544-128517.log)
- **B F2 resolved.** The mirrored gate checks a warm store after helper, MIME map, and checker file edits. Removing the MIME map and checker path made those cases report `ran 0, reused 2`. Removing the helper from its own key made the helper edit report the same stale counts. [MIME map and checker proof](implementation/check-fix-red-gate2-1795212419440-3552470.log) · [Helper proof](implementation/check-recheck-b-retry-helper-short-tmp-1795213055947-128516.log)
- **B F3 resolved.** The retry retains the failing HTML and requires findings for `/hidden-reveal` on both viewports. The following run measures that route again after its HTML is repaired. In the scratch probe, saving failures caused the retry to report success and turned its assertion red. [Retry proof](implementation/check-recheck-b-retry-helper-short-tmp-1795213055947-128516.log)
- **B F4 resolved.** The helper test changes the HTML after reading the key, then compares the accessor and stored pass with the original key. The test went red when the accessor rehashed the changed bytes. [Snapshot proof](implementation/check-fix-red-1795212014430-3189670.log)

### Verification

The planned commands passed after the repair commit. `check hero-first-paint-fix: 0` ran 34 cases and `check route-verdicts-fix: 0` ran 12 tests. The leaf receipt `6d7e5e2f-c505-4b24-9a81-be12d4c0f127` matches the reviewed tree `613e598d33c02963abb25c33a7e2cbd59544e89d` and records `check cheap: 0`. The re-check probes ran on temporary copies. Initial probe invocations through standard input ran no cases. The next scratch runs hit a Chromium launch error. Shorter scratch paths let both suites exercise the deliberate breaks. No paid or live operation was recorded. The repair changes no doc or area pointers. [Browser suite](implementation/check-hero-first-paint-fix-1795212600059-3879570.log) · [Helper suite](implementation/check-route-verdicts-fix-1795212433776-3878984.log) · [Configured check](implementation/check-cheap-1795212627763-3914290.log)

### Repair Test-Change trailers

- `0c0c95de4` · `Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/run.js Brief criterion 3 and review A F1: launchTestBrowser spawns browser-owner/reaper.mjs, so changing that executable must invalidate a warm first-paint store. Exercise the real gate on its existing mirror after the missing-Playwright assertion.` The trailer cites the spawned dependency and the real gate case. Existing failure assertions still pass.
- `ebe0781df` · `Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/run.js adds trace-visit assertions to the warm and one-page reuse runs, three mirrored-input invalidation runs after the reaper case, and keeps the failed route in dist with a retry-then-repair pair replacing the dropped-then-rewritten pair (B F1, B F2, B F3; no existing expectation changed)` The findings support the changes. R4 replaces the old retry expectation. R5 updates reuse counts for the extra retained route and still checks deletion and restoration of `/pass`.
- `ebe0781df` · `Test-Change: .claude/skills/_shared/libraries/route-verdicts/route-verdicts.test.ts adds the same-open-store snapshot case proving key() returns the pre-measurement key (B F4; no existing expectation changed)` The new case matches criterion 5 and C2.

## 2026-11-21 merge verification

Attempt `ec144642-1e06-4fdc-aea4-5159609e6ef0`  
Rebase target `0977bcd96ba7f169a6514377834a76e9af3b7c81`  
Tested head `797dfb73047c157c573c9250c1aa4ce09093ebc3`  
Rejected run `6bbf2cc7-7b48-49b5-a34d-a36fc02268d5`

The land runner invoked `akrogon verify --attempt ec144642-1e06-4fdc-aea4-5159609e6ef0`. The merge receipt records `bun run framework:verify` exiting 1 from `(script) test:sb-hero-first-paint`. The narrow reproducer on the rejected head is `bun run test:sb-hero-first-paint`, which invokes `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`. [Merge verification log](implementation/check-verify-1795215549942-1360586.log)

```text
[FAIL] gate case font-shift-kit run 2: exit 0 :: first-paint: ok (1 routes x 2 viewports; ran 0, reused 1)
[FAIL] gate case font-shift-kit run 3: exit 0 :: first-paint: ok (1 routes x 2 viewports; ran 0, reused 1)
```

The rebase picked up the #776 font-shift fixture from `motion-arms-after-fonts`. In `run.js:214`, the three kit iterations remove the 1440×900 pass-A trace but share the same project and identical build inputs. Iteration 1 saves its pass. The leaf's early return at `verify-first-paint.js:353` reuses that pass on iterations 2 and 3, so neither writes the trace that the test requires. The receipt identifies only this failing script. The leaf diff explains the failure through its interaction with the rebased fixture.

### Handed to A

- **Merge F1** · Restore the existing #776 proof condition from design correction C1. Give each font-shift repetition a cold verdict store while preserving the observer copy, required viewport trace, and findings assertions. Reproduce the two failures with the narrow command on the rejected head and rerun it on the repaired head. Record both runs with their base, head, and results in the implementation report.

## 2026-11-21 check.review after merge repair

Rebase base for both runs `0977bcd96ba7f169a6514377834a76e9af3b7c81`  
Rejected head `797dfb73047c157c573c9250c1aa4ce09093ebc3`  
Reviewed head `28c95dc0bbb7cfb744c07bf6d1314b77250220a5`  
Verdict **ready**

**Merge F1 resolved.** The repair clears the dedicated fixture's route-verdicts cache before all seven font-shift launches. Both three-run loops still require a new 1440×900 pass-A trace, and the observer and re-copy assertions are intact. The cleanup uses the isolated site created by `createFixtureRoot`. The warm-store reuse tests still run on their own project.

The report records the failed merge command and reproducing evidence. Its round-two entry also repeats the pre-rebase base and drops a character from the full repaired SHA. The verified base and head above come from the rejected receipt, Git parentage, and the current green receipt.

- `bun run test:sb-hero-first-paint` on the rejected head. `check merge-repro: 1` reproduced the kit runs 2 and 3 failures with `ran 0, reused 1`. [Red reproduction](implementation/check-merge-repro-1795215901314-2085331.log)
- `bun run test:sb-hero-first-paint` on the repaired head. `check merge-rerun2: 0` passed the fixture build and all 41 cases, including all three cold repetitions per observer. [Green rerun](implementation/check-merge-rerun2-1795216314154-2395422.log)
- `akrogon verify` on the repaired head. Receipt `005f807a-f5c5-462f-8bcb-d339dbf46fb1` matches tree `ddcaeff29cdb6a110ad6c7323c47e817c658aaa5` and records `check cheap: 0`, including all 12 route-verdicts tests. No paid or live operation was recorded and the repair has no documentation or area changes. [Configured check](implementation/check-cheap-1795216339784-2451577.log)

`Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/run.js deletes the route-verdicts store before each of the seven font-shift runGate calls so every repetition stays the measured cold run C1 requires; no expectation changed` on `28c95dc0bbb` matches C1 and the repair diff.

## 2026-11-21 merge verification after font-shift repair

Attempt `7b680c71-ab1a-4d35-8027-5329bf3ba42e`  
Rebase target `1102819a59d74e401c739cbada46c440d558417b`  
Tested head `2321ad03bc3e7b5f1b49f25bcb560cda2ddeee1e`  
Initial verification `82473b03-41fe-4f31-bb03-4d5967934eb2`

`akrogon verify --attempt 7b680c71-ab1a-4d35-8027-5329bf3ba42e` records exit 1 for `bun run framework:verify`. In its `test:cf-workers-deploy` suite, `capture enforces its settle bound while a page task blocks the order proof` reports `Expected: < 1800` and `Received: 2341` at `deploy-core.test.ts:10935`. The other assertions in that case reached the timing assertion, and the first-paint suite passed, including all seven font-shift cases. [Initial merge log](implementation/check-verify-1795218173787-3083748.log)

The diff leaves the failing test, its unchanged-output capture implementation, browser-owner, and the deployment test command intact. The only runner change adds the local verdict tests to the preceding cheap stage. The base has a green merge receipt `9cd9aaf3-9f2f-4ccf-b933-dde932c95942`. The same full merge check is running on the same head as retry `c38a69e1-95c4-4fc1-aa92-4d1689503549`.

Retry `c38a69e1-95c4-4fc1-aa92-4d1689503549` passed `bun run framework:verify` on the same head. The capture test passed in 542.92 ms. The two full runs are **inconsistent** on that test. The first-paint and font-shift cases passed on both runs. [Green retry log](implementation/check-verify-1795218998743-3663656.log)
