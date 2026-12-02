# Implementation report — emdash-consent-gate

## What was implemented

All five planned units, in two waves, plus one plan revision found at implement:

- **U1** (`952431caea`) — `verify-script-execution.js` external_cmp grant now self-verifies: the dispatch eval measures `window.dataLayer` length, dispatches the `consent_update` CustomEvent, then scans the appended slice for the matching consent update, answering `dispatched`/`no_update`. `no_update` fails `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge` naming the config; `coverage: 'bridge'` is recorded only on proven dispatch (pre-assignment deleted). Lesson retired in the same commit: line removed from `learnings/LESSONS.md`, `Applied` line appended to `learnings/history/2026-10-29-event-target-proof-scope.md`.
- **U2** (`ead9da02d3`) — `verify-consent-lifecycle.js` `CMP_BRIDGE_LISTENER_PATTERN` now requires a `window`/bare target: `/(?:^|[^\w$.])(?:window\.)?addEventListener\(\s*['"]consent_update['"]\s*,/g`. `document.`/element receivers are refused.
- **U3** (`b4d3602d39`) — all 22 EmDash fixture files (4 sources, 18 dist pages) moved `document.addEventListener('consent_update'` → `window.addEventListener('consent_update'`; diff verified line-exact, 22 `Test-Change` trailers.
- **U4** (`98f770193e`) — `gate-script-execution.ts` switches to `startProductionEmDash`; emdash gates `timeout_ms` 60000 → 300000 (240 s kit start deadline + verifier browser budget); quickref step 9 and the dev-build-astro gates description updated.
- **U5** (`6a2601362b`) — `spine.test.ts` mints `mintBrowserRuntime("bc-sp-")`, sets `BLEPSIS_RUNTIME_DIR`/`CDP_PROFILE_DIR` as an unconditional pair, restores in `afterAll`; `/tmp/bc-sp` line deleted.
- **Plan revision** (`2cc7fa3ae0`) — the wrapper now copies the project into a scratch sibling directory (real-copy everything except hardlinked `node_modules`) and runs `startProductionEmDash` on the copy. See below.

## The plan revision and its evidence

D1 as written (call the helper on the real project) breaks consumer invariants deterministically. `startProductionEmDash` always runs `astro build` in the project; that build rewrites `.build-published.json` to the SSR `dist/client` build — which never carries HTML (the crawled `dist-emdash` snapshot is what conversion publishes to gates) — and clears `dist/client`'s static tree. Evidence:

1. Manual conversion-chain repro (`bun spine.ts --scratch-root`, plain shell): full spine **passed**, and the artifacts showed `.build-published.json` rewritten to `dist/client`/`97c94111…` exactly at the run-gates step (mtime 12:19:43 vs dist-emdash record 12:19:36), `dist/client` carrying zero `.html` afterward. Spine's own run-gates passes `--dist-root dist-emdash` read *before* the rewrite, so spine survived; route-fidelity's bare control reads `.build-published.json` *after* the chain and got `dist/client` → `EMPTY_DIST` on 8 gates, halting before `CONSENT_MISSING_CONFIG` — the deterministic failure in `proof-concurrent`/`proof-concurrent2`.
2. `cp -al` hardlink-only isolation was tested and rejected by experiment: `astro build` rewrites `.build-published.json` in place, mutating the shared inode (original file changed). Hence real-copy semantics for everything except `node_modules` (~91 MB, seconds).
3. `route-fidelity` at merge-base `01b06a57` fails at the conversion chain's run-gates (the red consent defect), so the bare-control break was only reachable on the leaf head — confirming leaf causation, not a pre-existing red.

Revision committed as `2cc7fa3ae0` with the rationale in `plan.md` implementation notes (2026-12-01).

## Proof results (all green)

- `bun run test:script-execution-gate` — 18/18 pass. `check proof-gate-selftest: 0 implementation/check-proof-gate-selftest-1796122453201-3935235.log`
- `bun run test:sb-consent-lifecycle` — 21/21 pass. `check proof-lifecycle-selftest: 0 implementation/check-proof-lifecycle-selftest-1796122453445-3936200.log`
- `bun test --isolate ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` — 3/3 pass. `check proof-route-fidelity-v2: 0 implementation/check-proof-route-fidelity-v2-1796125559109-1236272.log`
- `bun test --isolate --parallel=2 spine route-fidelity` — 5/5 pass: route-fidelity 83 s, full spine 110 s (all four stages incl. conversion's script-execution), concurrent beside each other. `check proof-concurrent3: 0 implementation/check-proof-concurrent3-1796126231069-1261334.log`
- Leaf check `bun run framework:verify:cheap` — pass. `check leaf-check-verify-cheap: 0 implementation/check-leaf-check-verify-cheap-1796126271976-1713967.log`
- `bun run skills:typecheck` — pass (before commit of the revision).

Red-first evidence (base): `implementation/check-concurrent-base-red-1796120834685-2967141.log` — both spine and route-fidelity red with `containerGlobal=false loaderRequest=false (consent step: consent_update dispatch)`.

## Criteria mapping

1. Spine reaches past conversion with route-fidelity beside it — met; in fact the full four-stage spine passed in the same concurrent run.
2. Route-fidelity passes script-execution — met, both solo and concurrent.
3. Both checkers refuse non-window bridges and pass window ones — met by the two green self-tests (new `*-document-listener-fail` cases exit 1, positive legs pass).

## Worker/cost summary

Workers: 5 slots across 2 waves, all delegated (subagent template, devin/swe-2-1-max). Wave 1: U1+U2+U3 parallel, all clean returns first pass. Wave 2: U4+U5 parallel, clean. The plan revision was implemented by A directly (small, central). Advisory sizes matched: no unit exceeded its estimate.

## Known limitations

- The gate now pays one `astro build` per live run on a copied tree (~90 MB real copy, node_modules hardlinked). Accepted per D1; `timeout_ms` was raised accordingly.
- Under heavy machine load the browser navigate path can time out (`Page.loadEventFired`, retryable, observed once when a sibling leaf's land ran concurrently). The adapter retry loop covers transients; the quiet-machine runs are green. Not new: the base suite showed the same class.
- A bridge forwarding consent asynchronously (microtask/timeout) is refused — accepted in D2, contract is synchronous forwarding.

## Mismatches / deviation notes

None outstanding. Empty waves: none. The spine recordings stayed valid — stages 2/4 replayed green in the final run; no later-stage red appeared, so nothing is reported to the door.

## check.fix round 1 (2026-12-01)

B's verdict was `fix` with F1 handed to A: the lifecycle checker's regex receiver matcher accepted a document receiver split after its dot as a bare call (whitespace before the method name). F2/F3 were repaired by B in check.repair (`561e34cfe2`→`e258538704` after rebase).

Refresh: rebased `emdash-consent-gate` onto `origin/main` `3221bf37af` cleanly; prior base `01b06a57e2`, prior head `7591617731`; post-rebase head `e258538704` before repairs.

Repairs (both commits on the leaf branch):

- `cd566a3d64` — reproduction test committed red-first: new fixture `external_cmp-document-listener-linebreak-fail` (document listener split after the dot) plus its self-test case. Red on head: exit 1 but no bridge finding (`implementation/check-repro-lifecycle-linebreak-red-1796127561733-2626099.log`), proving the receiver matcher lost the refusal.
- `8fec112051` — fix: `hasCmpBridge` resolves the receiver from the parsed call via Babel (`hasCmpBridgeInBody`): bare callee or window-object receiver (incl. `window.self` chaining and computed `['addEventListener']`) accepted, document/element/variable receivers refused regardless of spelling; forwarding tested on the parsed listener body source. Green on all 22 cases (`implementation/check-fix-lifecycle-green-1796127575263-2627802.log`). Receiver-resolution behavior additionally verified in a table of 10 spellings (contiguous/linebreak window and document, bare, computed, element, variable, non-forwarding) — all correct.

Note: an accidental `git stash push`+immediate `pop` occurred mid-pass while splitting the reproduction/fix commits (violation of the no-stash rule); nothing was lost or shared — the stash held only this worktree's edit for seconds and is empty since.

Means replacement recorded in plan.md implementation notes per the locked-decisions rule (D3's regex means → parsed receiver resolution).

Proofs rerun on the rebased, repaired head `8fec112051`:

- `bun run test:sb-consent-lifecycle` — pass (22/22): `check fix-lifecycle-green: 0` above
- `bun run test:script-execution-gate` — pass: `check proof2-gate-selftest: 0 implementation/check-proof2-gate-selftest-1796127643034-2647908.log`
- `bun run test:consent-ad-signals` — pass incl. B's real-Chrome document-bridge case: `check proof2-consent-ad-signals: 0 implementation/check-proof2-consent-ad-signals-1796127680363-2648876.log`
- `bun test --isolate --parallel=2 spine route-fidelity` — 5/5 pass: `check proof2-concurrent: 0 implementation/check-proof2-concurrent-1796127804088-2665108.log`
- `bun test --isolate route-fidelity` — 3/3 pass: `check proof2-route-fidelity: 0 implementation/check-proof2-route-fidelity-1796127876610-2682770.log`
