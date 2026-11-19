---
phase: check.review
slot: B
base: e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e
head: b7d843f316805371047adabc365de425287df261
verdict: fix
---

# Review B — 2026-11-18

Reviewed the whole initial diff against brief.md, design.md, plan.md, implementation/report.md, the changed consent owner, provider/config consumers, and docs/reference-index.md. No peer review was read. No code or tests were changed or committed.

## Fixes

### F1 (P2): saved-choice cases omit the required hidden-banner assertion

Location: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:660` and `:698`; fixture example `.claude/skills/dev-build-astro/test/consent-ad-signals/accept-pass/dist/index.html:50`.

Actual source: the committed `accept-pass` fixture, unchanged, driven through the real runtime gate. Its synchronous head restore calls `banner(false)` before the banner at line 83 exists. After accepting or rejecting and navigating again, the stored choice and consent fold restore correctly but the banner is visible. `accept_saved` and `reject_saved` pass because their expected objects omit `banner: 'hidden'`. The implementation report's limitation acknowledges the same omission. This is a current shipped proof failure, not a hypothetical fixture.

Consequence: the runtime gate approves a banner that reappears after a saved choice, and the advertised good fixtures violate the same-scope closure. Brief criterion 2's restored choice and plan D5/D8 explicitly require a hidden banner after same-scope restoration. There is no current test that catches this requirement failing.

Evidence: `check review-b-saved-banner: 0 implementation/check-review-b-saved-banner-1795023114206-1237185.log` (read back with `akrogon log`). The observer leaves the verifier and fixture unchanged, wraps the real blepsis executable, and independently reads accept-control visibility whenever the verifier reads consent state. In consent-case order it records fresh visible, accept hidden, **accept_saved visible**, reject hidden, **reject_saved visible**, then the three seeded cases visible. The verifier returns exit 0 and a pass report including both saved cases.

Repair: assert hidden visibility in both saved cases, fix the fixtures' restore timing so their intended banner state actually reaches the DOM, and preserve a broken saved-visibility case that fails. Do not weaken the contract or substitute stored choice for DOM visibility.

### F2 (P2): a consent default command satisfies the accept-update proof

Location: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:66`, `:622`, `:654`.

Criterion source: brief criterion 2 says accept queues an **update** granting all four signals, criterion 3 requires accept to queue an update granting analytics only, and the binding design specifically requires the accept click itself to queue that update. This is a named done outcome, so the criterion supplies the blocking basis without requiring a production incident.

The gate reads only the resulting fold across default and update commands. It never establishes that the click appended an update. In a scratch copy of the committed `accept-pass` fixture, replacing only the accept handler's `apply(signals(OFFERED));` with `gtag('consent', 'default', signals(OFFERED)); load();` still returns exit 0 and a pass report. The independently observed post-click consent command list is `["default","default"]`, with no update. Restore and reject still use the unchanged apply helper, so an unrelated page-level update call remains present.

Consequence: the new proof accepts the wrong Consent Mode operation and does not establish the explicit accept-update outcome. The same post-click fold-only predicate is used by ads-off. Existing broken accept fixtures change grant values and do not catch this command-kind failure.

Evidence: `check review-b-accept-update: 0 implementation/check-review-b-accept-update-1795023160691-1258344.log` (read back with `akrogon log`). Exit 0 is the observed false acceptance, not proof of criterion completion.

Repair: observe the consent commands appended by the click and require the promised update payload in both simple_banner branches, retaining the fold for effective-state checks. Add the smallest behavioral regression case that fails when the click queues only a default command.

## Nits

### N1: reject-marker advisory reports correct pages as unwired

`.claude/skills/dev-build-astro/scripts/verify-script-execution.js:207` compares a StringLiteral to bare `data-consent-reject`. The committed correct handlers use the selector `[data-consent-reject]`. Both review logs therefore emit `CONSENT_LIFECYCLE_OPEN ... lacks data-consent-reject marker` despite the reject control and working handler. Deferred because the diagnostic is nonblocking and the actual ads-on reject click still runs. Evidence that this advisory controls a blocking decision or causes incorrect repair would promote it to a Fix. No additional test or issue is requested for this Nit.

## Verification and artifact audit

- E1: Existing planned green outputs were read with `akrogon log`: `check u1-consent-jurisdiction: 0 implementation/check-u1-consent-jurisdiction-1795020681246-68531.log` (17 derivation cases plus render/marker checks), `check u3-sb-consent: 0 implementation/check-u3-sb-consent-1795020688202-77645.log`, and `check u3-deferred-gates: 0 implementation/check-u3-deferred-gates-1795020486835-4076158.log` (16 tests).
- E2: Runtime/consumer logs read back: `check u4-consent-ad-signals: 0 implementation/check-u4-consent-ad-signals-1795022820618-1024912.log` (13 tests), `check u4-script-gate: 0 implementation/check-u4-script-gate-1795022655875-917957.log`, and `check u4-simple-banner: 0 implementation/check-u4-simple-banner-1795022695181-919236.log` (1 test). Green fixture outcomes do not clear F1/F2.
- E3: Required leaf verification evidence is `check cheap: 0 implementation/check-cheap-1795022915155-1130248.log`, from the reported green `akrogon verify` on af5f643950117ae5c5e38a9727449a8d2090e5f3. Reviewed head b7d843f316805371047adabc365de425287df261 has an identical tree, confirmed with `git diff --name-only af5f643950..b7d843f316805371047adabc365de425287df261`. No merge checks were run or claimed here. The unchanged planned hook consumers assigned to merge verification remain for that phase.
- E4: Red-before logs named in the plan were read back: `check test-consent-jurisdiction: 1 implementation/check-test-consent-jurisdiction-1795020148024-4018928.log`, `check test-sb-consent-lifecycle: 1 implementation/check-test-sb-consent-lifecycle-1795020127079-4008275.log`, and `check test-consent-ad-signals: 1 implementation/check-test-consent-ad-signals-1795020175852-4028599.log`. Latest real-browser green follows the reject-expand-fail fixture correction. No new case is being credited from a run before its latest change.
- E5: C5 proof-command correction is equivalent: excluding fixture directories removes only frozen transcript evidence outside the criterion's live scope. The command still checks the live documentation trees. Read back `check u2-grep-dead: 0 implementation/check-u2-grep-dead-1795020685385-73362.log` and `check u2-grep-owner: 0 implementation/check-u2-grep-owner-1795020685617-74024.log`. The owner grep wrapper validates that consent-lifecycle.md is the only live owner.
- E6: No AREA.md is in the reviewed diff. The documented behavior changed in the owner and config/record pages, which were opened and reviewed. No lesson file changed. No model stage was rerun. `readiness.yaml` has empty grants and retained lists, and the inspected launches/timings are local fixture/check activity. No paid or live operation was launched in review. Both additional proofs ran through run-check with isolated local browser runtimes and scratch fixture copies, removed in finally. Setup ran under the required install flock before the first dependency-using proof. The kept output contains results, no environment values. No incomplete or abandoned review run exists.

Reproduce F1 using the unchanged accept-pass fixture and the existing verifier invocation in `consent-ad-signals.test.ts`, with a wrapper forwarding every blepsis argument to `/home/ivan/.local/bin/blepsis`. On successful consent-state evals, independently evaluate `const b=document.querySelector('[data-consent-accept]'); b && b.getClientRects().length > 0` in the same target before forwarding the original result. F2 uses the same observer plus the single accept-handler replacement quoted above, recording `window.dataLayer.filter(e=>e[0]==='consent').map(e=>e[1])`. Runtime isolation and cleanup follow mintBrowserRuntime/removeBrowserRuntime, as in the committed suite. Temporary observation scripts were removed after the kept logs were read.

## Test-Change trailers

All trailers in `e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e..b7d843f316805371047adabc365de425287df261` follow verbatim, grouped by commit. Judgments:

- T1: c3028100d2's derivation expected-output additions cite the new record-derived field (brief criterion 1, plan D10). Retiring the three literal-pin fixtures is explicitly required by binding design/signpost 4a and plan D7. New shared-helper and no-storage-key cases retain the intended page-level boundary. These expectation changes/deletions have cited sources.
- T2: 58185cd9f1 changes the derivation mirror in the same existing test runner. Its missing per-commit trailer is supplied retrospectively by empty commit b7d843f316; the cited U1 source matches the diff. This is a provenance addition, not a new test run or code change.
- T3: f199e416a4's self-test list change is sourced to criterion 4/D7, although the trailer says brief-3. The actual change matches the binding static-check outcome.
- T4: 6aa89e64a3 repairs dead fixture behavior using the plan's stored-reject promotion outcome. The old banner call ran before the DOM existed, and the final green real-browser log includes the repaired fixture. This cited correction is valid.
- T5: af5f643950's stub change models the new runtime fold and banner probes for existing ads-off self-tests. It changes expected operation sequences but retains the grant-before-poll assertion. The real-browser test exercises the verifier separately, so the unit under test is not replaced by this stub in the criterion proof.

The installed `src/test-files.ts` rule was read: test/fixture path segments and test/spec filename patterns are test files. The verbatim inventory below includes the runner, old expected outputs, removed fixtures, stub, and fixture repair. Extra trailers on the verifier's co-located self-test file do not hide any expectation change.

### c3028100d29ada0efdc626b34403b320bb51b2a0

```text
Test-Change: .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js — case list updated in place; existing literal-pin self-test cases retired per lock 4a (behavioral accept case covers them).
Test-Change: .claude/skills/arch-create-analytics-config/test/run-fixtures.ts — CASES list, marker list and render check updated in place; new ad_signals cases assert the record derivation.
Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/overlay-conflict-record-wins/expected.json — ad_signals: false added; key is new to the derivation output.
Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/overlay-false-kept/expected.json — ad_signals: false added; key is new to the derivation output.
Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-clarity-off-credentials/expected.json — ad_signals: false added; key is new to the derivation output.
Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-clarity-on-us/expected.json — ad_signals: false added; key is new to the derivation output.
Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-eu-opt-in/expected.json — ad_signals: false added; key is new to the derivation output.
Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-global-empty-regions/expected.json — ad_signals: false added; key is new to the derivation output.
Test-Change: .claude/skills/arch-create-analytics-config/test/fixtures/consent-jurisdiction/record-us-opt-out/expected.json — ad_signals: false added; key is new to the derivation output.
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-cosmetic-marker-fail/.build-published.json — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-cosmetic-marker-fail/analytics-config.yaml — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-cosmetic-marker-fail/dist/.build-origin.json — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-cosmetic-marker-fail/dist/index.html — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-expression-listener-fail/.build-published.json — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-expression-listener-fail/analytics-config.yaml — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-expression-listener-fail/dist/.build-origin.json — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-expression-listener-fail/dist/index.html — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-reject-only-fail/.build-published.json — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-reject-only-fail/analytics-config.yaml — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-reject-only-fail/dist/.build-origin.json — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-reject-only-fail/dist/index.html — retired literal-pin case; behavioral accept case covers its failure (lock 4a).
```

### f199e416a4fab299d211545893c938637c58ab8f

```text
Test-Change: .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js — verifier behavior changed in place per brief-3 (page-level predicates, mode:none ad_signals finding); committed self-test cases now pass.
```

### 6aa89e64a3f4689e33adc0a942aac36ab00cc846

```text
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-fail/dist/index.html committed fixture defect was dead code (banner div absent when head script runs); replaced with plan-stated defect 'stored reject promoted on scope expand' per worker mismatch report
```

### af5f643950117ae5c5e38a9727449a8d2090e5f3

```text
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs — fixture stub extended in place; answers the fold and banner-visibility evals the gate now issues on simple_banner runs so the existing self-test cases still pass.
```

### b7d843f316805371047adabc365de425287df261

```text
Test-Change: .claude/skills/arch-create-analytics-config/test/run-fixtures.ts mirror extended in 58185cd9f1 for the new ad_signals cases committed in c3028100d2 (record advertising field validation, consent.ad_signals derivation, expected-output key); source is plan unit U1
```

## Verdict

`fix`. F1 and F2 leave required mechanical outcomes unproven. No operator action is needed. Request `check.repair`; the command determines the actual aggregate phase after both initial reviews.

## check.repair — 2026-11-18

Repair base: `b7d843f316805371047adabc365de425287df261`. Read both initial reviews at that head. A has no Fixes; its N1/N2/N3 remain nonblocking. B's F1/F2 are the repair inputs. No design change, operator action, paid call, live client mutation, or additional grant is needed.

### F2 repaired

- R1: Reproduction commit `0cf46749255a6e62dd56d5ce777b87632a50e149` adds two real-browser cases to the existing criterion runner, one ads-on and one ads-off. Scratch copies change only the accept command to a default; the ads-on page's restore script is placed after the banner to isolate this regression from F1. Existing committed fixtures and expected results are unchanged. `Test-Change` cites brief criteria 2/3 and this finding.
- R2: Fix commit `975faf5186e4e5d1cc81e390191ce890b40d9a86` snapshots the queue length immediately before clicking and checks the appended entries for a consent update granting the offered scope. Both simple_banner callers use this expression. Denied ad keys may be omitted in an analytics-only update because the existing deny-first state already denies them. The effective-state fold remains independently checked. No fallback, dependency, external_cmp change, or stub change was added.
- R3: `plan.md` has one dated Implementation notes line for the command-kind observation required by brief criteria 2/3 and binding design Q2, which D8's fold did not prove. No other plan text or design text changed.

Red-before: `check repair-f2-red: 1 implementation/check-repair-f2-red-1795023494361-1314339.log`. Both new cases fail because the rejected head returns exit 0 for a default-only accept; the prior 13 cases pass. The exact command was `bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts`, after the required setup under the install flock.

Green-after: `check repair-f2-green: 0 implementation/check-repair-f2-green-1795023573078-1356409.log`. The same command now passes 15 tests, including both reproductions and all 13 pre-existing planned tests. Thus acceptance includes the planned real-browser proof B did not write, as well as the reproduction. Both logs were read with `akrogon log`.

Consumer: `check repair-script-gate: 0 implementation/check-repair-script-gate-1795023554226-1394150.log`, command `bun run test:script-execution-gate`, read with `akrogon log`. The unchanged stub and external_cmp checks pass.

### Handed to A

- F1 — existing planned-test expectation correction: the pass-expected ads-on fixtures currently show their saved-choice banner, contradicting brief criterion 2 and D5/D8. Under check-issue's exception for “any correction of a test expectation”, A owns correcting those fixtures and adding the two saved-case `banner: 'hidden'` assertions together. Keep the promised hidden-banner contract. Use the existing `runGate` scratch-page rewrite hook/real-browser runner to retain a broken saved-visibility case, then rerun the complete planned `bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts`. This finding is not marked repaired by B's green F2 run; the original saved-banner assertions are still absent.

### Consumer retry disposition

`check repair-simple-banner: 1 implementation/check-repair-simple-banner-1795023627130-1394146.log`, command `bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts`, read back with `akrogon log`. Bun reports a beforeEach/afterEach hook timeout after 35 assertions. The fixture's afterEach recursively removes its scratch tree; neither that test/helper nor cleanup machinery is touched by this repair. The runner ended with its own summary. This has no plausible cause in the F2 diff. The lifecycle rule's single unchanged-command retry passed: `check repair-simple-banner-retry: 0 implementation/check-repair-simple-banner-retry-1795023710056-1496371.log`, 1 test, 35 assertions, 68.91s. Read back with `akrogon log`. Record the initial run as **inconsistent**, with both kept logs retained. No known-red disposition or base-red filing is needed for a green retry.

### Verification scope

The changed verifier and its runtime test are the C2/C3 inputs, so that complete real-browser command and both planned runtime consumers were rerun. C1 derivation/template, C4 static lifecycle/hook, and C5 owner/dead-marker inputs are unchanged, retaining their previously recorded green proof. No tests were skipped, filtered, or disabled. A check.fix handoff runs no akrogon verify or merge_checks under the repair skill. No temporary scripts or helpers were added to the checkout. Each browser suite owns its isolated runtime and scratch-copy cleanup.

### Handoff

Final repair head: `975faf5186e4e5d1cc81e390191ce890b40d9a86`. F2 is repaired and proven red-before/green-after. F1 remains open under Handed to A. No operator actions are open. Worktree is clean, `git diff --check b7d843f316..HEAD` passes, all launched runs completed with kept check lines, and the four finished check terminals plus retry terminal were removed. Request `check.fix --slot B`, not merge. B's N1 and A's nonblocking Nits were not expanded into code changes.

## check.review re-check — 2026-11-18

Base: `e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e`. Prior reviewed head: `b7d843f316805371047adabc365de425287df261`. B's check.repair handoff: `975faf5186e4e5d1cc81e390191ce890b40d9a86`. Reviewed head: `42a855bc812edef8161ccba9d9d609d3f078a0c6`. No branch refresh is reported and the original repair commits are retained, so no range-diff is required. Reviewed only the repair commits from the prior reviewed head, including B's two F2 commits and A's F1 commit. No code/test edits or commits in this review.

### Findings confirmed

- F1 closed: both `accept_saved` and `reject_saved` require `banner: 'hidden'`. All ten ads-on fixture restore paths now run on DOMContentLoaded, before navigate's load completion and after the banner exists. The new scratch rewrite deliberately re-shows the saved banner and expects the exact `accept_saved` failure reason. This agrees with the owner contract, D5/D8 and brief criterion 2. Original pass/fail grant and persistence expectations were retained. The prior real-browser observer is the before evidence: it shows visible saved banners on the rejected implementation while the gate passed. Current proof includes a broken visible-banner page rejected at the named case.
- F2 remains closed: both simple_banner branches inspect only update commands appended by the accept click, as repaired by B. The current full suite still passes both default-only-accept reproductions and the original planned cases. The recorded red-before on the rejected head and green-after remain applicable.

No new blocking defect was introduced by the repair. No documented behavior changed in this repair: code and fixtures now enforce the existing consent-lifecycle owner contract, which was opened again. No AREA.md or lesson retirement is in the repair diff.

### Current evidence

- E7: `check fix-f1-consent-ad-signals: 0 implementation/check-fix-f1-consent-ad-signals-1795023867829-1656682.log` — the complete planned real-browser command passes 16 tests, including the new saved-visibility regression, both F2 regressions, every original fixture and the no-Google-host scan. Test and fixture changes are included in this current run; no cases or runner configuration were filtered or disabled.
- E8: `check fix-f1-script-gate: 0 implementation/check-fix-f1-script-gate-1795023891802-1692595.log` — the planned stub consumer passes. `check fix-f1-simple-banner: 0 implementation/check-fix-f1-simple-banner-1795023941989-1694088.log` — the installed-style real-browser consumer passes, 1 test and 35 assertions. The earlier cleanup timeout retains its previously recorded inconsistent disposition; this new green consumer run adds current repair evidence.
- E9: `check cheap: 0 implementation/check-cheap-1795023982226-1714800.log` — current required checks are green on committed head 42a855bc812edef8161ccba9d9d609d3f078a0c6, also confirmed by the log's head_ref. C1/C4/C5 inputs have no repair changes and retain their earlier proofs. No additional checks were rerun without a changed input or concern. Merge verification remains owned by the merge phase.

All cited current logs were read back with `akrogon log`; timing records confirm complete exit-0 runs. No new covered operation, paid call, live mutation, grant overrun, or incomplete run is present. Worktree is clean and `git diff --check b7d843f316..HEAD` passes.

### Remaining Nit and lesson

B N1 remains nonblocking: source-literal reject-marker detection still reports functioning selector-based handlers as unwired. Its original reproduction, deferral and promotion condition stand. Recorded the reusable review judgment in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md`, left uncommitted for the operator. The active list was searched for the same cause/scope; the nearby direct-pattern and negative-detector lessons concern different mechanisms. This is a judgment about advisory evidence, not a proposed fixed-pattern guard, and no step refused valid work, so no seed intake is required. A N2's DOM-timing concern is resolved by F1. A N1 has no real failing build established; A N3 is cosmetic report duplication. Neither adds a blocking finding.

The implementation report's old saved-banner limitation is stale beneath its explicit round-1 closure. Current code and kept proof establish closure, so that leftover sentence is not a material verification gap.

### Repair Test-Change audit

The initial e092b7f3..b7d843f316 inventory above plus the trailers below form the complete cumulative inventory. The installed src/test-files.ts path rule was checked. B's reproduction trailer cites brief criteria 2/3. A's ten fixture trailers cite F1's observed DOM-timing defect and the saved-choice outcome; its runner trailer cites the new broken saved-visibility case. Those changes preserve the intended original outcomes and have a current green run. The verifier trailer is additional provenance for its colocated self-tests. No unsupported expectation change was found.

#### 0cf46749255a6e62dd56d5ce777b87632a50e149

```text
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals.test.ts add F2 reproduction cases from brief criteria 2/3; preserve existing expected outcomes and mutate scratch pages only
```

#### 42a855bc812edef8161ccba9d9d609d3f078a0c6

```text
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-pass/dist/index.html restore timing fixed so saved-choice banner assertions can observe it (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-fail/dist/index.html restore timing fixed to match the pass pair (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-pass/dist/index.html restore timing fixed so saved-choice banner assertions can observe it (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-fail/dist/index.html restore timing fixed to match the pass pair (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-pass/dist/index.html restore timing fixed so saved-choice banner assertions can observe it (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/reject-expand-fail/dist/index.html restore timing fixed to match the pass pair (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-pass/dist/index.html restore timing fixed so saved-choice banner assertions can observe it (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/accept-scope-fail/dist/index.html restore timing fixed to match the pass pair (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-pass/dist/index.html restore timing fixed so saved-choice banner assertions can observe it (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals/legacy-fail/dist/index.html restore timing fixed to match the pass pair (F1)
Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals.test.ts added the broken saved-visibility rewrite case (accept-pass with banner(true) on same-scope restore fails accept_saved)
Test-Change: .claude/skills/dev-build-astro/scripts/verify-script-execution.js self-test-relevant verifier assertions extended: saved cases now require banner hidden (F1)
```

### Verdict

`nits`. F1 and F2 are closed. No open Fix or operator action remains. Request merge on reviewed head 42a855bc812edef8161ccba9d9d609d3f078a0c6.

## merge — 2026-11-18, attempt d3aa67a9-e8df-40bb-ba23-b5d24c308f2d

Applied rebase target: `47712a18d437733d99fb2caf78622875512dc68f`. Prior reviewed head: `42a855bc812edef8161ccba9d9d609d3f078a0c6`. Rebased and rejected top: `e60b1f074a44be45502d0356f29240d76ec5fc03`. The worktree is clean and HEAD matches the supplied top. No fetch, rebase, code repair or push was performed by B.

`check merge-range-diff: 0 implementation/check-merge-range-diff-1795027918493-3574016.log`, read with `akrogon log`, compares `e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e..42a855bc812edef8161ccba9d9d609d3f078a0c6` with `47712a18d437733d99fb2caf78622875512dc68f..e60b1f074a44be45502d0356f29240d76ec5fc03`. All ten commits are patch-identical after rebase.

### Initial red and retry judgment

Land-run verify ID: `c487c4ba-d4d2-41d9-b154-cf63ad0ec895`. Exact failing configured command: `bun run framework:verify` (no additional arguments). It invokes `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`.

Kept receipt line: `verify verify: 1 implementation/check-verify-1795027833024-3204230.log`, read with `akrogon log`. Cheap is green; core exits 1 after its runner summary. The only failed test title is `site-design chain stages > the two stages run in order and pass on the committed packages`, in `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts:35`. Excerpt: `this test timed out after 5000ms` at 5082.87ms. The satellite suite completes with 205 pass, 1 skip, 1 fail. The process was not externally killed.

Causal judgment: no plausible cause in this leaf's diff. The site-design test, its fixture runner and check-site-design boundary are unchanged by the consent patch. The reached path copies and validates design packages and contains no consent operation. The failure is the unchanged test's five-second limit during parallel full verification, rather than a failed consent assertion. No timeout or test expectation is changed here.

The mandatory single unchanged-head retry runs `akrogon verify --attempt d3aa67a9-e8df-40bb-ba23-b5d24c308f2d`, launched as hc terminal t2b2. Retry verify ID: `afba65a3-36b4-4d4e-b4ee-a184ff7f20a1`. Outcome pending. No covered operation or new grant is launched by this pass.

### Retry green — inconsistent initial check

`akrogon verify --attempt d3aa67a9-e8df-40bb-ba23-b5d24c308f2d` completed green on unchanged head `e60b1f074a44be45502d0356f29240d76ec5fc03`. Receipt: `verify verify: 0 implementation/check-verify-1795028583067-3562498.log`, read back with `akrogon log`. Cheap completed green in 21.1s and core in 660.3s. The previously red satellite test passed in 1394.84ms; its full suite finished 206 pass, 1 skip, 0 fail. All 16 consent browser tests passed.

Disposition: the original red is **inconsistent**, with both complete logs retained. No known-red run or base-red filing is required after a green retry. No test, timeout, expectation, product code or proof command was changed to obtain green. The current receipt tests exactly the applied merge top.

`akrogon phase consent-ad-signals merged --slot B --check --attempt d3aa67a9-e8df-40bb-ba23-b5d24c308f2d` returned `ok` on tested top e60b1f074a44be45502d0356f29240d76ec5fc03. Completion owner is standalone issue consent-ad-signals, with one leaf brief gathered before the final merge call.

### Final merge call superseded

`akrogon phase consent-ad-signals merged --slot B --attempt d3aa67a9-e8df-40bb-ba23-b5d24c308f2d` exited 1 with `Batch attempt superseded during restack; record left for the next pass` at installed `src/phase.ts:807`. No `issue complete` or `epic complete` line was printed, so no completion or broadcast is claimed.

Read-back state remains phase merge. The command replaced the old attempt with `2458f216-406f-4bab-b31e-0ac7e7378393`, owner `command`, built_on `bba2d70e530493012504b32ba094eb2a33ba05f1`, top `c16a8faeb4d7e288ec3f5d9192757ca05a97452a`. The worktree is clean at that top. Its native verify already started as run `70890c06-f784-443e-845b-cbc5e936f218`; setup completed green. The old attempt's green receipt remains evidence only for e60b1f074a44be45502d0356f29240d76ec5fc03.

Per merge-issue's stale-attempt ending, B makes no call with the new command-owned attempt, no further merge call and no broadcast in this pass. The command's fresh verification/landing owns the next action.
