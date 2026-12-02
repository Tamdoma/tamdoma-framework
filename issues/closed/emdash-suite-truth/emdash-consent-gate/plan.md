# Plan: emdash-consent-gate

Scope locks: design `## Leaf architecture`. Live-limit signpost 7a: no live outside changes; every proof below is local. No paid call anywhere in this leaf: the spine replays `test/recordings/emdash-launch/` for stages 2 and 4 (F5), no model-facing input changes.

## Answers to the design's open questions (settled by planning probes)

1. **Does the gate pass on `startProductionEmDash`? Yes.** Probe (2026-12-01, leaf head `01b06a57e2` = merge-base): converted `test/fixture` through the documented convert chain (`write-profile` → `build-seed` → `fill-local` → `social-card`), then ran `verify-script-execution.js --base-url` in a real browser twice against the same project directory:
   - production twin (`startProductionEmDash`): **exit 0, verdict pass, `containerGlobal=true loaderRequest=true`**
   - dev server (`startLocalEmDash`): exit 1, `containerGlobal=false loaderRequest=false` — the exact spine red — while a control fetch shows the dev server answers `/gtm.js` 200 text/javascript.
   Evidence: `implementation/check-prod-dev-verifier-probe-1796120063440-2737946.log`. The dev server was the whole cause; no conversion repair beyond the fixture bridge move exists (D7).
2. **Why does the static fixture pass with bridge coverage today?** F4's false pass, now explained end to end. The fixture loader `<script src="/gtm.js?id=GTM-FIXT01">` is inline and unconditional (loads on first paint from `public/gtm.js`, a stub that installs `google_tag_manager`), so the polls pass regardless of consent; the bridge verification never existed — the gate sets `coverage: 'bridge'` when it *reads* the config, and the self-test stub treats any `consent_update` string in the HTML as a live bridge. A `document` listener never receives a `window.dispatchEvent` (no propagation window→document), so the production-twin pass above is itself a false pass of the bridge. Fix: the dispatch self-verifies its effect (D2).
3. **Can the gate self-test's scripted adapter ops show a listener that did not fire?** Yes. The stub already parses served HTML at `navigate`; it can tell `window.addEventListener('consent_update'` from `document.addEventListener('consent_update'` and model that the dispatch produces no consent update for the `document` case. No real-page fixture needed (D2, D5).
4. **Each gate-server consumer updated or shown unaffected** (D1 consumers): `script-dist-binding.test.ts` — unaffected (all its paths exit in the probe phase before any server start; the no-config branch is the noop probe). `script-execution-base-url.test.ts` — unaffected (tests `verify-script-execution.js --base-url` directly, never the wrapper's server). `quickref.md` step 9 — one-line update ("starts the local site" → starts the production-built twin). `verification-gates.json` (dev-build-astro, `script-execution` description) — one-line accuracy update for the bridge verdict; the dev-build-emdash entry needs no change. `run-gates.ts` — unaffected (script path unchanged).

## Decisions

- **D1** `gate-script-execution.ts` switches its server to `startProductionEmDash` (existing kit twin, `local-dev.ts`); the import, the start call, and the header comment change. Probe/noop logic, port handling, `GATE_STOP_FAILED` and the `--local-id` default `emdash-src` stay unchanged. The added cost is one `astro build` per live gate run; crawl-compare already pays the same build in the chain, and production parity is the contract (signpost Q1). The start deadline `LOCAL_EMDASH_START_DEADLINE_MS` (240 s) covers build + boot as it does for crawl-compare.
- **D2** The `external_cmp` grant in `verify-script-execution.js` self-verifies: the dispatch eval mirrors `consentAcceptExpression` — read `window.dataLayer.length` before dispatch, dispatch, then scan the new slice for `[0]==='consent' && [1]==='update'` matching the dispatched detail — answering `dispatched` or `no_update`. `no_update` fails with `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge` (names the bridge). `coverage: 'bridge'` is recorded only when the dispatch returns `dispatched`; pass fixtures keep `coverage: 'bridge'` unchanged, failing bridges no longer report coverage they did not prove. Provider polls after the dispatch are unchanged. Known limitation (accepted, recorded): a bridge that forwards asynchronously (microtask/timeout) is refused; the written contract is a synchronous listener body forwarding to `gtag`, and all shipped producers forward synchronously.
- **D3** `verify-consent-lifecycle.js` `CMP_BRIDGE_LISTENER_PATTERN` requires the window target: `/(?:^|[^\w$.])(?:window\.)?addEventListener\(\s*['"]consent_update['"]\s*,/g`. Bare `addEventListener` in a page script is `window.addEventListener` — the same runtime behavior — so it is accepted; `document.` and `element.` are refused. The leading-context group starts the match one character early; `hasListenerBlock`'s `indexOf('(', match.index)` still finds the same listener paren, so the body-extraction logic is unchanged.
- **D4** The EmDash fixtures' bridge moves to `window` in the 4 source files and all 18 committed `dist` HTML pages (7 under `fixture/dist`, 11 under `fixture-root-routes/dist`): exactly `document.addEventListener('consent_update'` → `window.addEventListener('consent_update'`, nothing else in those lines or files. `dist` must change because crawl-compare compares inline script bodies exactly and the conversion copies the layout scripts verbatim through `extractLayoutMarkup`.
- **D5** `spine.test.ts` mints its own browser runtime at module scope with `mintBrowserRuntime("bc-sp-")` from `.claude/skills/_shared/libraries/browser-owner/index.mjs` and sets `BLEPSIS_RUNTIME_DIR` + `CDP_PROFILE_DIR` as a pair (always, not `??=` — pairing a foreign runtime with this profile makes blepsis pin a profile it did not launch, per simple-banner's comment), restoring and `removeBrowserRuntime` in `afterAll`; the `/tmp/bc-sp` fixed line is deleted. No env-default lines are added to the test: `spine.ts` `setFixtureEnvDefaults()` already `??=`-sets every fixture-registry variable inside the CLI process, and the concurrent base run below confirms it. The retry-on-transient-launch shape stays.
- **D6** No `package.json` wiring change: the spine/route-fidelity concurrent proof invokes `bun test` directly (one direct invocation of the product test files), the gate self-test is reached by the existing `bun run test:script-execution-gate` and the consent-lifecycle self-test by `bun run test:sb-consent-lifecycle`; lane placement belongs to `emdash-directory-lane` (exclusion).
- **D7** No conversion-code repair exists. The probe (answers §1) shows identical bytes convert correctly and run on the production twin; write-profile copies `ANALYTICS_HEAD` verbatim and the served page carries all four scripts. `startProductionEmDash` and `startLocalEmDash` themselves stay unchanged (not owned).
- **D8** `verification-gates.json` (dev-build-astro) `script-execution` description: update the sentence "fails closed on … a bridge that never loads the provider" to cover a bridge whose listener never applies the dispatched consent update. The dev-build-emdash gates file entry, `verification-gates.json` script paths, and gate timeouts are unchanged. `timeout_ms: 60000` on the astro entry is unchanged — it bounds the inner verifier, not the wrapper; the wrapper is invoked from the dev-build-emdash gates file where the entry carries no tighter cap.
- **D9** Brief/design disagreement note for review: none — brief and design agree. Carried design notes: (a) the spine recordings stay valid because no recorded stage's inputs change (stages 2/4 replay); (b) a red appearing in a later spine stage after the gate passes is reported to the door as its own leaf (brief criterion 1); (c) F4's static false-pass is fixed in this leaf (same owner, same file) as decided.

## Read-first paths

- `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts` — the wrapper (D1)
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — verifier + embedded self-test + fixtures driver (D2)
- `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs` — stub adapter (D2/D5-proof)
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` — static checker + embedded self-test (D3)
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — both starters; not edited
- `.claude/skills/dev-build-emdash/test/spine.test.ts`, `route-fidelity.test.ts`, `simple-banner.test.ts` — runtime pattern source
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `mintBrowserRuntime`/`removeBrowserRuntime`
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — the contract (already `window`); not edited
- `learnings/LESSONS.md` — 2026-10-29 event-target proof lesson (from consent-script-execution, this same defect): assert real event delivery, never stubbed transitions; D2's self-verifying dispatch is exactly that lesson applied. U1+U3 retire its mechanism on every reachable path (the gate verifies, the checker refuses, the fixtures move), so the implement pass removes the lesson's line from `learnings/LESSONS.md` and appends the `Applied <date> by <path or commit>` line to `learnings/history/2026-10-29-event-target-proof-scope.md` in the same diff, per the lesson rule's retire clause.
- `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts`, `script-execution-base-url.test.ts` — consumers shown unaffected

## Needed interfaces (existing, no new ones)

- `startProductionEmDash({projectPath, port, localId, host?, deadlineMs?}) → {origin, stop()}` — `dev-build-astro/kit/emdash/local-dev.ts`
- `mintBrowserRuntime(prefix) → {link, dir}`, `removeBrowserRuntime({link, dir})` — browser-owner library
- blepsis CLI ops `open_tab / navigate / eval / network / stop` — unchanged

## Waves

Units own disjoint paths; verification of criteria runs centrally after all waves.

### Wave 1

- **U1** — gate bridge verification (D2) + lesson retirement.
  Owns: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (grant expression + `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge` failure + coverage assignment), `learnings/LESSONS.md` (one line removed) and `learnings/history/2026-10-29-event-target-proof-scope.md` (one `Applied` line appended) — the retire diff of the lesson this leaf stops, done in the commit that lands the gate verification. The stub edit, both new fixtures and the self-test case-table entries already landed in the planning test commit `6392bca9f4` and are not re-owned.
  Depends on: nothing.
- **U2** — consent-lifecycle target enforcement (D3).
  Owns: `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, new fixture `fixtures/consent-lifecycle/external_cmp-document-listener-fail/`.
  Depends on: nothing.
- **U3** — fixture bridge move (D4).
  Owns: `test/fixture/src/layouts/BaseLayout.astro`, `test/fixture/src/pages/404.astro`, `test/fixture-root-routes/src/layouts/BaseLayout.astro`, `test/fixture-root-routes/src/pages/404.astro`, and the 18 committed `dist/**/*.html` files under both fixtures.
  Depends on: nothing.

### Wave 2

- **U4** — gate server switch + doc lines (D1, D8).
  Owns: `.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts`, `.claude/skills/dev-build-emdash/kit/quickref.md` (step 9 line), `.claude/skills/dev-build-astro/verification-gates.json` (script-execution description).
  Depends on: nothing structurally; placed after wave 1 because the spine/route-fidelity green it enables needs U1+U3 landed anyway, and it never shares paths with wave 1.
- **U5** — spine runtime isolation (D5).
  Owns: `.claude/skills/dev-build-emdash/test/spine.test.ts`.
  Depends on: nothing.

Note: every unit is independent at implementation time; the only true ordering is the central proof sequence (below), which requires all units.

## Criterion proofs

Existing red-on-base evidence for criteria 1–2 (so no new base run is owed): spine red on `01b06a57e2` recorded at charting — `issues/chart/emdash-suite-truth/direct/check-spine-947-1796115558083-2483349.log` (P6, `emdash-compare: pass`, `script-execution: FAIL`); route-fidelity red probed by charting seat C (49.5 s, same `SCRIPT_EXECUTION_FAILED`, recorded in `issues/chart/emdash-suite-truth/slots/suite-fixes-C.md`). The base of this leaf IS `01b06a57e2`, so both are base-state reds with the leaf diff empty.

### C1 (done-criterion 1) — spine reaches past conversion while route-fidelity runs beside it

- Observation: before — spine dies in stage 1 conversion at script-execution; after — the spine run's conversion stage completes (stdout `[run-gates] script-execution: ok` or pass line and subsequent stage output) in the same run where route-fidelity runs in the adjacent worker.
- Command: `timeout 1500 bun test --isolate --parallel=2 ./.claude/skills/dev-build-emdash/test/spine.test.ts ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` (both files carry their own 600000 ms per-test timeouts; `--parallel=2` runs the two files in two workers with parallel-delay 5 ms, so they overlap).
- Exit expectation: 0. If the spine dies in a *later* stage while its output shows conversion green, criterion 1 is still met — conversion past + concurrent route-fidelity green — and the later-stage red is reported to the door as its own leaf (brief text); the full green is then `emdash-directory-lane`'s whole-directory pass.
- Size: minutes (~12-20). Rerun trigger: any change in the leaf head touching conversion-chain inputs; recordings replay (`test/recordings/emdash-launch/`), no fresh paid call ever.
- Boundary: the real chain — conversion scripts, wrangler twin, real Chrome via blepsis; nothing stubbed.
- Condition trace (per the synthesis rule): the criterion requires route-fidelity *concurrently beside* the spine. The shared `/tmp/bc-sp` violation lives in the browser-launch path inside the same processes; D5 mints per-file runtimes so no shared state can collide. The concurrent command above IS the failing case for a shared-directory violation (two simultaneous browsers), run where the decision's state lives.
- Red evidence at planning: this exact concurrent command run once on base state (head = base + the test-only commit, which no conversion-chain input reads — same command, same base verdicts), `implementation/check-concurrent-base-red-1796120834685-2967141.log`, exit 1 at 64.4 s: the spine file and the route-fidelity file fail in parallel workers, each with `SCRIPT_EXECUTION_FAILED ... containerGlobal=false loaderRequest=false (consent step: consent_update dispatch)` — the spine in its conversion stage (`16 pass, 1 fail` in run-gates), route-fidelity at its documented run-gates step. The smaller per-file reds are the charting records cited above.

### C2 (done-criterion 2) — route-fidelity conversion passes script-execution

- Observation: route-fidelity's own assertions F5 — `gate-script-execution.ts` exits 0 printing `script-execution: ok` (not noop) — inside its test.
- Command: `timeout 900 bun test --isolate ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` — plus the concurrent run of C1 already covers it in the beside form; this sequential run is the named proof.
- Size: minutes (~4-8 after the server switch adds one astro build). Rerun trigger: conversion-chain input changes. No paid content: the import leg uses the local dev-bypass on the dev server (stage-local, free).
- Product failure caught: a regression in any of D1/D4/D2 re-breaks the converted site's gate — before: `SCRIPT_EXECUTION_FAILED` (base red, same file, charting seat C probe); after: exit 0 with `script-execution: ok`.
- Condition trace: the criterion states one condition — the gate passing on the conversion output. Its violation on base is the dev-server artifact plus the false-pass bridge; the red evidence is the charting probe and the concurrent base run above. No additional condition is stated in the criterion text.

### C3 (done-criterion 3) — both checkers refuse non-window bridges, pass window

Two pairs:

- **Gate pair.** Test: new self-test case `external-cmp-document-listener-fail` in `verify-script-execution.js` + new fixture directory `fixtures/script-execution-gate/external-cmp-document-listener-fail/` (copy of `external-cmp-pass` with the listener on `document` plus the unconditional first-paint loader — the EmDash false-pass shape, so base passes it for the defect reason) + updated `external-cmp-bridge-fail` expectations + stub window-target modeling. Command: `timeout 120 bun run test:script-execution-gate`. Red-first on base, recorded `implementation/check-gate-selftest-redfirst-1796120684912-2946077.log`: `fixture external-cmp-document-listener-fail: expected exit 1, got 0` (base passes the document-target bridge — the criterion's violation) and `fixture external-cmp-bridge-fail: expected reason SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge, got checks did not hold within deadline (consent step: consent_update dispatch)` (base never names the bridge); all 16 pre-existing cases `[PASS]`, including `external-cmp-pass`, so the positive window leg already holds on base and must still hold on head.
- **Lifecycle pair.** Test: new self-test case `external_cmp-document-listener-fail` in `verify-consent-lifecycle.js` + new fixture `fixtures/consent-lifecycle/external_cmp-document-listener-fail/` (copy of `external_cmp-denied-pass` with the listener on `document`). Command: `timeout 120 bun run test:sb-consent-lifecycle`. Red-first on base, recorded `implementation/check-lifecycle-selftest-redfirst-1796120641977-2927490.log`: `fixture external_cmp-document-listener-fail expected exit 1, got 0` — the base regex is target-agnostic, so the document bridge passes; the head run must exit 1 through the existing `CONSENT_LIFECYCLE_OPEN: external_cmp lacks consent_update listener bridge` finding (names the bridge). Positive leg: existing `external_cmp-denied-pass` still passes.
- Size: seconds. Rerun trigger: any edit to the two verifiers or their fixtures.
- Condition trace: the criterion says both checkers must refuse *naming the bridge* and pass window. Decision D2's failure string is `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge` (literal word "bridge", mirroring the `accept` case form); D3's refusal is the existing `CONSENT_LIFECYCLE_OPEN: external_cmp lacks consent_update listener bridge` finding (already names the bridge). The violation cases are the fixtures themselves — the red-first outputs above are the demonstrated reds on base, run where the decision's kept state lives (the gate's own self-test invocation); no separate temporary break is owed because the defect exists in the base product, so base IS the broken state.

## Proof run order at implement end

1. `timeout 120 bun run test:script-execution-gate` and `timeout 120 bun run test:sb-consent-lifecycle` (C3, seconds).
2. `timeout 900 bun test --isolate ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` (C2).
3. `timeout 1500 bun test --isolate --parallel=2 ./.claude/skills/dev-build-emdash/test/spine.test.ts ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` (C1 end-to-end concurrent).
4. The leaf `checks` command `cheap` (`bun run framework:verify:cheap`). No whole-verify run: the brief names none, and merge_checks are the merge seat's, not this leaf's proof.

## Tests written at planning (before product code)

1. `fixtures/script-execution-gate/external-cmp-document-listener-fail/` + self-test case entry + stub window-target modeling + updated `external-cmp-bridge-fail` expectation (in the test commit; the stub modeling alone does not change any existing case's behavior on base — `external-cmp-pass` still dispatches successfully on window, `external-cmp-bridge-fail` still fails polls — only the expectation updates flip red).
2. `fixtures/consent-lifecycle/external_cmp-document-listener-fail/` + self-test case entry.

Both self-test case tables live inside the verifier files; the test commit touches only fixture directories, the stub, and the self-test case tables/expectations — no production logic (the grant expression, failure path, coverage assignment and the regex change are the product commit).

## Proof-machinery check

All proof commands use existing runners (`bun test` direct, `bun run test:script-execution-gate`, `bun run test:sb-consent-lifecycle`) — no new machinery. Credentials: the leaf needs none of the declared `GOOGLE_OAUTH_*` (spine stages 2/4 replay recordings; fill-local/dev-bypass are local) — `akrogon status` shows no `Missing:` lines and none are introduced.

## Environment/grants

`grants[]` is empty in readiness.yaml; no paid operation exists in this leaf. No `.env` writes. `pass_env` DISPLAY/XDG_RUNTIME_DIR cover the browser launches.

## Doc checklist

Affected docs, one line each:

- `.claude/skills/dev-build-emdash/kit/quickref.md` — step 9 line rewritten for the production twin (U4).
- `.claude/skills/dev-build-astro/verification-gates.json` — script-execution description sentence updated for the bridge verdict (U4).
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — unchanged; the contract already says `window` and this leaf enforces it.
- `.claude/skills/dev-build-emdash/subroutines/convert.md`, `dev-build-emdash/SKILL.md`, `dev-build-astro/SKILL.md` — no doc change needed: conversion route docs never name the gate's server kind, and no skill prose states the old behavior.
- `docs/` root — no doc affected.

## Implementation notes

- 2026-12-01: implementation-only constraint refining D1 — `.claude/skills/dev-build-emdash/verification-gates.json` `script-execution` `timeout_ms` rises 60000 → 300000. Constraint found at implement: the timeout applies to the whole gate spawn in the real consumer (`hooks/infrastructure/verification-gates.ts:800` `spawnSync(..., {timeout})` and `run-gates.ts:127` the same), and the production twin's `astro build` + `wrangler dev` boot cannot fit 60 s — the planning probe harness measured 39 s for one production-twin boot plus verifier plus a dev-server boot on a warm machine. 300000 is sourced from the kit's own `LOCAL_EMDASH_START_DEADLINE_MS` (240 s, covers build + boot) plus the verifier's browser budget (~60 s). This refines D1's consequence, changes no locked decision; the description in the same entry is rewritten for the production twin (U4).
- 2026-12-01: the same entry's description line "starts the local EmDash site" is updated with the quickref line under D8/D1's consumer-update clause.
- 2026-12-01: D3 means replacement under the locked-decisions rule: the stated result (lifecycle checker refuses document/element receivers, accepts window/bare) is unchanged; the named regex means was shown not to give it — a document receiver split after its dot (`document.\n  addEventListener`) matches as a bare call while still listening on document (review-B F1: red reproduction `implementation/check-repro-lifecycle-linebreak-red-1796127561733-2626099.log`). Replacement: receiver resolved from the parsed call in `hasCmpBridgeInBody` (bare callee or window-object receiver incl. self-chaining/computed access; forwarding tested on the parsed listener body source), green on all 22 self-test cases incl. the linebreak reproduction and both contiguous window positives (`implementation/check-fix-lifecycle-green-1796127575263-2627802.log`).
- 2026-12-01: D1 revision — implementation evidence showed the kit helper as-is breaks consumer invariants, so the wrapper isolates it. Facts: (1) `startProductionEmDash` always runs `astro build` in the project; that build rewrites `<project>/.build-published.json` to the SSR `dist/client` build (which never carries HTML — `dist-emdash` is the crawled snapshot) and wipes the conversion's `dist/client` tree, so route-fidelity's bare control reads a mutated project and halts `EMPTY_DIST` before consent is evaluated — deterministic, reproduced in a manual conversion-chain repro (`/tmp/spine-repro`: published rewrites to `97c94111…`/`dist/client` at the run-gates step, `dist/client` carries 0 html); (2) the production build is not byte-stable across ports (`SITE: origin` bakes the ephemeral port), so the gate cannot reuse a fixed artifact either. `startProductionEmDash` stays unchanged per design/D7, so the only repair inside the gate's own ownership is isolation: the wrapper copies the project tree with hardlinks (`cp -al`, fast, byte-shared, writes land in fresh directories the build recreates) into a fresh mkdtemp directory excluding nothing — `node_modules` is hardlinked too (writes during build/wrangler replace files through fresh output directories, never mutate shared inode content) — and runs `startProductionEmDash` on the copy. The probe and the verifier still run against the real project (dist binding and static HTML checks must read the true artifacts); only the server start is redirected. The copy is removed in `stop()`/error paths via the existing `GATE_STOP_FAILED` shape extended by a `rm -rf` of the scratch root. Cost measured in the repro copy: project minus nothing is ~91 MB hardlinked in <1 s; the build cost is unchanged from D1's accepted cost. Evidence: implementation/probe-spine-repro-pass + proof-concurrent2 bare EMPTY_DIST analysis in the implementation report.

- 2026-12-01: Criterion 3 in `brief.md` requires the runtime gate to refuse a document listener and name the bridge. Add the existing document-listener fixture to the real-browser runner with `timeout 300 bun run test:consent-ad-signals` to exercise the verifier's actual dispatch. Keep both planned self-tests and their cases.
