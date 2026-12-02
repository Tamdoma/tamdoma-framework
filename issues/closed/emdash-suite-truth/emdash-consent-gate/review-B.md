# Slot B review

Base `01b06a57e2e2637d84465fdfa3e1c21bffc66176` · reviewed head `7591617731a80036f1cc282bb8d189782fc358d2` · verdict **fix**.

## Findings

- **F1 · Fix · The lifecycle checker accepts a document bridge after a line break.** The receiver matcher at `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:16` accepts whitespace immediately before the method as evidence of a bare call. A site author can split the same inline `document.addEventListener` call featured in the brief after the dot. It still registers on document. The conversion's `extractLayoutMarkup` in `.claude/skills/dev-build-emdash/scripts/write-profile.ts:168` preserves those inline script bodies from the published build. With only this formatting change in the named document fixture, the real lifecycle CLI went from exit 1 with the bridge diagnosis to exit 0. Criterion 3 requires the refusal to follow the receiver. Resolve the receiver from the JavaScript call and keep the window-positive control.
- **F2 · Fix · The gate's negative test stubs the decision it needs to prove.** The browser adapter at `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs:199` returns the grant result from its own HTML regex whenever the expression contains `dataLayer`. It never executes the expression in `verify-script-execution.js:71`. The real source is the EmDash shape in the brief, with a document listener and a first-paint GTM loader. The current gate refused that fixture in real Chrome. Forcing the expression's check true in memory made Chrome pass the broken bridge, while the self-test still reported `[PASS] external-cmp-document-listener-fail`. C1 and C2 exercise real window-positive pages and cannot catch this. Criterion 3 needs a negative test that exercises the actual dispatch and observes its result. The retired event-target lesson's history also names this stubbed transition as part of the proof failure. Its `Applied` claim can cover the runtime guard, but the removed lesson still applies to the self-test evidence while the stub supplies the result.
- **F3 · Fix · The lifecycle test accepts a refusal without naming the bridge.** The new document case at `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:383` takes the same status-only path as every other case at line 360. A failure for any reason satisfies it. Removing only the bridge-specific diagnosis in memory left all 21 cases green. The real source is the same document-listener build and the user-visible consequence is a failed gate that gives no bridge diagnosis. Criterion 3 explicitly requires the diagnosis. Have this case check the bridge-specific refusal as well as exit 1.

## Evidence

- C1 and C2 both showed the gate red in parallel on base behavior, in `implementation/check-concurrent-base-red-1796120834685-2967141.log`. On the final tree, `implementation/check-proof-route-fidelity-v2-1796125559109-1236272.log` has 3/3 tests green and `implementation/check-proof-concurrent3-1796126231069-1261334.log` has both workers green, 5/5, through all four spine stages. The route-fidelity test asserts `script-execution: ok` from the real wrapper.
- For C3, the planning self-tests rejected the base behavior in `implementation/check-gate-selftest-redfirst-1796120684912-2946077.log` and `implementation/check-lifecycle-selftest-redfirst-1796120641977-2927490.log`. The later `implementation/check-proof-gate-selftest-1796122453201-3935235.log` and `implementation/check-proof-lifecycle-selftest-1796122453445-3936200.log` are green. No verifier, self-test input, or runner configuration changed afterward. The saved browser and lifecycle probes expose the F1–F3 gaps.
- `check review-b-bridge-after-setup: 0 implementation/check-review-b-bridge-after-setup-1796126628489-2132092.log` ran after the configured locked setup. Read back through `akrogon log`. The probe executed the real Chrome gate, the real lifecycle CLI, and both in-memory deliberate breaks. Zero exit means each observed result matched its control, including the unexpected passes described above.
- Configured `cheap` passed on the reviewed SHA. Verify receipt `9e886481-53a7-45bb-9d35-7c9d01952751` in `issues/verify-runs.jsonl`, log `implementation/check-cheap-1796126380294-1741974.log`. `git diff --check origin/main...HEAD` passed. No planned suite, case, or runner configuration was disabled. The later trailer-only commit has the same tree. No covered or paid operations in this review.
- Read the consent lifecycle contract, both gate definitions, the EmDash quickref and convert route, and the reference index. The touched docs reflect the production twin and the bridge verdict. No `AREA.md` changed. The report accurately records the scratch copy using normal copies except for `node_modules`; the plan's last implementation note still describes the earlier rejected all-hardlink attempt. The report and final diff establish the implemented behavior.

## Test-Change trailers

Checked `origin/main..HEAD` against the cited sources and Akrogon's `src/test-files.ts` path rule. The new fixtures are additions. The existing stub and the two existing EmDash fixture trees have path citations, as does the spine test. The two verifier scripts contain inline self-tests and also have explicit citations.

### `7591617731`

Both citations match the brief and this commit has no tree diff. The test-table and stub changes are assessed separately under `4f675352dd`.

```text
Test-Change: .claude/skills/dev-build-astro/scripts/verify-script-execution.js brief line "Both checkers of that rule (the script-execution gate and verify-consent-lifecycle.js) refuse a bridge that listens elsewhere (B)": self-verifying external_cmp dispatch, no expectation changed
Test-Change: .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js brief line "Both checkers of that rule (the script-execution gate and verify-consent-lifecycle.js) refuse a bridge that listens elsewhere (B)": bridge listener target enforcement, no expectation changed
```

### `6a2601362b`

The brief explicitly requires a short per-run spine runtime. This only changes setup and teardown for that test and the concurrent proof ran both files.

```text
Test-Change: .claude/skills/dev-build-emdash/test/spine.test.ts brief line "The spine test gets its own short browser runtime instead of the shared /tmp/bc-sp directory": runtime isolation, no expectation changed
```

### `b4d3602d39`

All 22 citations match the brief's required receiver change. The diff contains precisely that replacement in the four Astro sources and all 18 built pages.

```text
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/pages/404.astro brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/layouts/BaseLayout.astro brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/pages/404.astro brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/404.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/about.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/categories/widgets.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/index.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/north-town.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/south-ville.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/products/widget-a.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/3d-printing/amherst-ny.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/404.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about/team.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/ants.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs/amherst-ny.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/contact.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/index.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/products/skillet.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/services/termites/amherst-ny.html brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed
```

### `4f675352dd`

The cited browser behavior and criterion 3 support changing the stub and the expected outcome on a missing bridge. The existing `external-cmp-bridge-fail` has no listener and rightly fails earlier with a bridge diagnosis. On the planning head all preexisting cases except that changed expectation passed. F2 and F3 identify what the new assertions still fail to measure.

```text
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs stub models browser dispatch truth (no propagation window to document) so the gate self-test can show a listener that did not fire; on base no existing case changes behavior
Test-Change: .claude/skills/dev-build-astro/scripts/verify-script-execution.js self-test table gains external-cmp-document-listener-fail and updated external-cmp-bridge-fail expectations for criterion 3; a gate that passes the document bridge still turns these cases red on base
Test-Change: .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js self-test table gains external_cmp-document-listener-fail for criterion 3; the target-agnostic base regex still passes it, keeping the case red on base
```

## 2026-12-01 check.repair

Repair starts on `7591617731`. Slot A's initial review lists no Fixes. F2 and F3 require test changes only. The existing real-browser suite and lifecycle self-test can run both repairs.

### Handed to A

- **F1** requires the lifecycle matcher's receiver fix and a regression case for the line-broken document listener. The existing lifecycle proof only covers the contiguous spelling. No unchanged proof exercises the broken behavior, so the checker change and its new case go together.

### Repairs

- **F3** · `561e34cfe2`. Criterion 3 requires the lifecycle refusal to name the bridge. The existing document fixture only asserted exit 1. It now also asserts the checker finding `CONSENT_LIFECYCLE_OPEN: external_cmp lacks consent_update listener bridge`. The old suite stayed green when the diagnosis was shortened to its generic code in `implementation/check-review-b-bridge-after-setup-1796126628489-2132092.log`. The same deliberate break now fails the document case in `check repair-b-diagnosis-broken: 1 implementation/check-repair-b-diagnosis-broken-1796126914045-2202698.log`. Restoring the product line passes all 21 cases in `check repair-b-diagnosis-pass: 0 implementation/check-repair-b-diagnosis-pass-1796126923392-2240437.log`. The product diff is empty. The finding and exit expectation both come from the brief's named refusal and the real CLI output.
- **F2** · `51e7344591`. Criterion 3 now runs the same document fixture with its first-paint loader through real Chrome in the existing `test:consent-ad-signals` CLI suite. It expects exit 1 and the bridge verdict in the report. The initial gate self-test accepted a broken dispatch expression in `implementation/check-review-b-bridge-after-setup-1796126628489-2132092.log`. With the same broken expression, the new browser case saw exit 0 and failed, while all 21 existing cases passed in `check repair-b-browser-broken: 1 implementation/check-repair-b-browser-broken-1796126931047-2180630.log`. The planned fixture self-test still runs and passes all 18 cases in `check repair-b-gate-selftest: 0 implementation/check-repair-b-gate-selftest-1796126968302-2421727.log`. The runtime product code and existing test expectations are unchanged. The lesson retirement now has direct browser evidence for the runtime path. Reassess the static receiver path after F1.

The restored browser gate passed all 22 cases, including the added real-browser refusal, in `check repair-b-browser-pass: 0 implementation/check-repair-b-browser-pass-1796127004352-2421851.log`. Both runs used `timeout 300 bun run test:consent-ad-signals` and the same suite. Both lifecycle runs used `timeout 120 bun run test:sb-consent-lifecycle` and the same 21 cases. The temporary deliberate breaks were restored before the passing runs.

### Handoff verification

- C2 ran `timeout 900 bun test --isolate ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`; 3/3 passed in `check repair-b-route-fidelity: 0 implementation/check-repair-b-route-fidelity-1796127069552-2535529.log`.
- C1 ran `timeout 1500 bun test --isolate --parallel=2 ./.claude/skills/dev-build-emdash/test/spine.test.ts ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`; 5/5 passed in `check repair-b-concurrent: 0 implementation/check-repair-b-concurrent-1796127184892-2421745.log`. The full spine and route-fidelity both passed in the concurrent workers.
- All cited proof logs were read back with `akrogon log`. The two commits contain only test changes. The worktree is clean. This handoff is to `check.fix` for F1.

## 2026-12-01 check.review after check.fix round 1

Base `3221bf37affe669b2af758315a76a9d81c9b6dfc`, reviewed head `de118ad04097bd80233680d8288ba3305791d6b5`. Verdict **nits**. F1, F2 and F3 are closed.

- Recomputed the requested range-diff from the report's prior review range `01b06a57e2..7591617731` to `3221bf37af..de118ad040`. Its eight original commits are patch-equivalent after rebase. The range from B's handoff `01b06a57e2..51e7344591` also shows both B test commits patch-equivalent. F3 maps to `688b8979d5` and F2 maps to `e258538704`. A added `cd566a3d64`, `8fec112051` and the empty citation commit `de118ad040`, with no changed patches from conflict resolution. See `implementation/check-review-b-round1-range-1796127977294-2718255.log` and `implementation/check-review-b-round1-handoff-range-1796127977293-2718254.log`.
- **F1** The new case alone reported its missing bridge diagnosis in the red-first self-test `implementation/check-repro-lifecycle-linebreak-red-1796127561733-2626099.log`. Babel now preserves the document receiver across the line break. The lifecycle gate refuses it with the bridge diagnosis and still accepts the existing window fixture. All 22 lifecycle cases passed after the repair in `implementation/check-fix-lifecycle-green-1796127575263-2627802.log`. The two fixture additions preserve the original document case and differ in the receiver formatting that the original matcher misread.
- **F2** All 22 browser tests passed on the repaired tree, including rejection of the first-paint-loader document fixture by the real verifier, in `implementation/check-proof2-consent-ad-signals-1796127680363-2648876.log`. The gate self-test also passed its existing window and document cases in `implementation/check-proof2-gate-selftest-1796127643034-2647908.log`. The lesson's runtime false-pass mechanism is stopped by the actual dispatch check, with direct browser coverage. The lifecycle checker now closes the specific receiver gap also.
- **F3** The contiguous document case and the new linebreak case require the bridge finding and exit 1 in the lifecycle self-test. A's repair preserved the diagnostic test and its prior forced-break evidence.
- C2 route-fidelity passed 3/3 in `implementation/check-proof2-route-fidelity-1796127876610-2682770.log`. C1 spine and route-fidelity passed 5/5 in parallel in `implementation/check-proof2-concurrent-1796127804088-2665108.log`. No planned case or runner was disabled. The leaf verify receipt `49450a33-83bd-4bdf-8848-aa3b96b73fb7` records `cheap` green in `implementation/check-cheap-1796127922500-2696868.log` on tree `8af8248e220eb5f43f01fd4fa70a2b5772e83e2c`, identical to the handed-off head. No covered or paid operations in this review.
- Both F1 commits cite the affected verifier and the final citation commit names both new fixture paths. The cited input is the authored inline document listener preserved by conversion. The consent lifecycle doc still describes the enforced window contract. No `AREA.md` changed. `git diff --check e258538704..de118ad040` passed.

**N4** The receiver rewrite leaves `hasListenerBlock` and its private brace and parenthesis scanners uncalled. A reference scan finds only the definitions and references within that group. The residue has no reachable behavior or test consequence, so it does not hold merge. Promote only if a caller or tooling depends on the obsolete detector and causes a concrete failure. This is local dead code with no separate reusable lesson.
