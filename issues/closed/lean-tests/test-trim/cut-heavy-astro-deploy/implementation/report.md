# cut-heavy-astro-deploy — implementation report

Base: `38692cd833` (rebased onto `origin/main` `efd22dd76c`-era tip during closeout, 38 upstream commits absorbed, two conflicts resolved: package.json lane lines, port-contract.test.ts). Committed head: branch `cut-heavy-astro-deploy`, 8 commits.

## What changed and why

Executed the corrected cut order (`issues/chart/lean-tests/forks/cut-order.md`): scripted caller analysis first, deletions second, mode strips third, same-diff only-catcher replacements last.

**Step 1 — scripted delete** (`83036bbee9` at pre-rebase base). `implementation/caller-table.ts` classified every owned-area path on `verify-on-demand.txt` by its readers; `cut-decisions.json` holds the verdicts, `cut-step1-report.json` the executed table. 46 nominated test files plus orphaned fixture trees deleted: action-activation, hero-first-paint, hero-small-h1, lead-trigger, declared-surfaces, ga4-click-binding, committed-site-env, remote-image runner, version-migration heavy fixtures and runner, thin-build spine, sb-hero-first-paint surfaces. Restored on caller evidence: remote-image recorder/probe (in-process `net` test) and the mpa-navigation skeleton (product caller `blueprint-fixture.ts` copies it). `test-run-isolation-fixture-roots.test.ts` died with its probe targets; `port-contract.test.ts` died in the rebase resolution — main's half probed configs this leaf deletes and the sibling-deleted serve.mjs fixtures, leaving the file empty of living probes. Reader fixes in the same diffs: emptied lane scripts to `"true"` (lane lines untouched per W1), on-demand lines dropped with their files, verify-aliases spec-runner map emptied, schema-plan dead reference removed.

**Step 2 — heavy-mode strips** (`7188187510`). `verify-variant-parity.ts` (bound verification gate), `record-expectations.ts` (called from freeze-renderer), `run-fixture-network.ts` (library for capture-chain-evidence and record-fixture-weave) lost their build/boot/browser self-test and sweep modes; product paths unchanged, exports intact, all three import-verified.

**Step 3 — same-diff only-catcher replacements** (`297966f07e`, `a7c1a4cdde`, `d6a0f50ba9`, plus post-rebase fixes):

- `worker-response.test.ts` (deleted: 232s workerd boot lane) rewritten in-process: the fixture site worker is bundled through Bun.build with shims for `cloudflare:workers` and the emdash handler. 9 cases cover redirect-table 301 + security headers + CSP, frozen-headers upstream survival, canonical/noindex rules, /_emdash CSP exemption, never-slash no-redirect, skip rules, 410. Harness hardened post-rebase so frozen headers and Response.redirect headers throw on mutation exactly as workerd — without that, the in-place-mutation plant stayed green in Bun.
- `media-checker.test.ts` +8 serveMediaRange in-process cases: 206 exact byte windows, foreign/matching If-Range etag fallback (the per-path-etag learning), 416 length disclosure, HEAD, stream-counted length, passthrough, frozen headers.
- `upload-worker.test.ts` +3 lens-review-wrapper cases: upload POST and download GET non-2xx bodies leak no `"url"` key, conditional validators stripped. Required the HTMLRewriter passthrough shim and the discovered Bun/deviation fix: `new Request(orig, {headers})` with an empty headers init falls back to orig's headers in Bun but not workerd.
- `deploy-core.test.ts` +3 buildEmdashProject failure-classification cases over sentinel-stderr probe projects. Browser capture cases (reset asset, gzip fulfillment, service-worker refusal criteria, settle-bound drives, injected-browser wiring, dist traversal capture) and the pinned-Wrangler dry-run deleted with their test-only helpers (~920 lines). Lane file now 258 tests in ~11s (was 54.5s lane).
- `consent-ad-signals.test.ts` rewritten in-process: fixture consent scripts execute in a node:vm harness against a minimal document/localStorage shim and the gate's ordered cases (accept, accept_saved, reject, reject_saved, reject_scope_expand, accept_scope_change, legacy_granted) are walked statically. 17 tests, 19ms (was ~43s browser lane). Key harness fact: gtag pushes `arguments` objects, array-like never Array — matching the gate's own fold expression.
- `committed-site-env-migration.test.mjs`: the 19s applied-migration case ran the engine's two-build `--apply` against an installed fixture; stepEnvProduction coverage holds in-process. File now 400ms.
- `helper-loading.test.mjs` rewritten onto a new `stepHelperLoading` engine export — the apply ran two astro builds per invocation; now 306ms.
- W2 scan: no test timeout above 10000 anywhere in the owned areas.

## Proof results

| Proof | Command | Commit | Result |
|---|---|---|---|
| cheap lane | `bun run framework:verify:cheap` | post-rebase head | exit 0 |
| release-tree cheap | release-drop probe (clone + buildReleaseCommit + cheap) | post-rebase head | STATUS: 0 |
| cf-deploy lane green | `check cf-deploy-lane-green: 0 implementation/check-cf-deploy-lane-green-1796632270796-3143718.log` | post-rebase head | 397 pass, 10.4s |
| emdash-kit lane green | `check astro-lanes-green: 0 implementation/check-astro-lanes-green-1796632277368-3147744.log` | post-rebase head | 108 pass, 3.2s |
| consent green | `check consent-green: 0 implementation/check-consent-green-1796632277511-3148387.log` | post-rebase head | 17 pass, 20ms |
| plant red: wrapResponse in-place mutation | `check plant-worker-response-red2: 1 implementation/check-plant-worker-response-red2-1796632330232-3151760.log` | post-rebase head | 2 fails naming the defect (first plant run `check-plant-worker-response-red` exit 0 exposed the harness gap; hardened, replanted red) |
| plant red: ifRangeMatches always-true | `check plant-media-range-red: 1 implementation/check-plant-media-range-red-1796632338968-3152393.log` | post-rebase head | foreign-etag case red |
| plant red: validator strip removed | `check plant-upload-review-red: 1 implementation/check-plant-upload-review-red-1796632351336-3153990.log` | post-rebase head | strips-304 case red |
| plant red: requireIsNotDefined forced true | `check plant-buildemdash-red: 1 implementation/check-plant-buildemdash-red-1796632358207-3154793.log` | post-rebase head | both classification cases red |
| verify-aliases + default-browser-policy | bun test both files | post-rebase head | 42 + 11 pass |

Per the watch order there is no full `akrogon verify` in seat; proofs are the cheap lane plus named-file run-checks. consent-ad-signals red-proofing is structural: the suite's mutation reproductions (default-instead-of-update, apply bypass, visible-banner) are the same plant shapes the deleted browser suite rewrote into fixtures, and each fails red in-file.

## Known limitations

- The deleted captureSite browser behaviors (service-worker registration refusals, settle-bound order proofs) have no fast replacement — per the door order, untranslatable cases are dropped, and several were cost-driven repairs of the capture harness itself rather than deploy-product defects.
- `committed-site-env-migration`'s end-to-end applied-migration assertion (full engine --apply compare) is reduced to its pure core; the full-apply path is exercised by no remaining test.
- Version-migration lane (`test:version-migration`) ran 0 bun tests before this leaf and still does — the file is a node-style probe script; unchanged pre-existing behavior.
- emdash-profile.test.ts and wrangler-replay.test.ts were verified fast/replay-driven and kept untouched.


### F5 repaired

Commit: `1a78ec63204fecdfb8e76de6047d072262dd7d8a`. Changed only the response fixture, not media-range.mjs. Old input: Object.freeze(Headers), whose mutation methods still work. New input: set/append/delete throw TypeError, matching the platform input named in design only-catcher 1. All 16 cases and assertions remain.

- Old suite on the in-place-mutation plant: `check repair-media-old-plant: 0 implementation/check-repair-media-old-plant-1796633252872-3256610.log`, 16 pass. This reproduces the false green on the reviewed head.
- Corrected suite on that same plant: `check repair-media-plant: 1 implementation/check-repair-media-plant-1796633267189-3257277.log`, 15 pass and the immutable-header case fails at passthrough's set call.
- Unmodified product: `check repair-media-green: 0 implementation/check-repair-media-green-1796633272212-3257631.log`, 16 pass, 157 ms total, immutable-header case 0.03 ms.

Plant command: `python implementation/prove-repair.py media` through run-check. It creates a new scratch worktree under run-check's TMPDIR, performs the configured frozen setup under its install lock, copies the current test, changes only the first header-copy assignment, runs every case, and removes the worktree on either result. All three kept logs were read back with akrogon log.


### F4 repaired

Commit: `a9b83b7c521bea87511494da5864481c4288a08b`. Two cases added to existing wired `test/emdash-kit/baseline.test.ts`. Existing four cases remain unchanged. The production local-dev module stays unchanged. `test:emdash-kit` already wires this file.

The readiness case calls real startLocalEmDash with a tiny bunx substitute. Its child writes an old-owner lock, then its own lock after 250 ms, and refuses a missing ASTRO_DEV_BACKGROUND=1. An in-process port-0 socket represents the already-listening old server. The case requires the final PID to equal the child actually launched, verifies the default deadline exceeds the old 30-second cap, and calls the real stop path. Spawn tracking preserves the real spawn and only records child handles for cleanup. Each handle is killed and awaited, the socket closes, PATH and the spy are restored, and scratch is removed in finally. No Astro, workerd, Wrangler or browser runs.

The Node case loads an exact byte copy of the kit module as `.mts`, matching its ESM consumer context and avoiding the framework root's CommonJS package context. It starts no server. Its temporary module is removed in finally. Node version for this run: v26.13.1.

Current proofs, every six-case file invocation unfiltered:

- `check repair-local-wrong-owner-current: 1 implementation/check-repair-local-wrong-owner-current-1796633572021-3297122.log`: replace only ownsDevLock's sameProcessGroup return with true. The PID assertion fails with the old owner's actual PID, 5 pass / 1 fail.
- `check repair-local-background-current: 1 implementation/check-repair-local-background-current-1796633626234-3310063.log`: ASTRO_DEV_BACKGROUND=0 makes the tiny child refuse startup. The readiness case fails, 5 pass / 1 fail.
- `check repair-local-node-current: 1 implementation/check-repair-local-node-current-1796633632932-3310613.log`: insert Bun.sleep into the kit module's load path. The Node case fails ReferenceError, 5 pass / 1 fail.
- `check repair-baseline-static-final: 0 implementation/check-repair-baseline-static-final-1796633553498-3283156.log`: targeted TypeScript compilation, repository Biome lint over both repaired files, and all 6 baseline cases pass. New cases: 643.41 ms readiness and 41.55 ms Node load.
- `check repair-area-lanes: 0 implementation/check-repair-area-lanes-1796633656226-3313769.log`: configured frozen setup, `bun run test:emdash-kit`, then `bun run test:cf-workers-deploy`, on committed head `a9b83b7c521bea87511494da5864481c4288a08b`. 110 emdash-kit tests and 397 deploy tests pass. No individual case reaches 5 seconds (maximum 1.467 s). The new port-0 socket exists for the readiness case, under one second. Existing media-checker port-0 doubles also pass in their recorded millisecond cases.

These logs were read back with akrogon log. The plant script creates/removes a fresh scratch worktree for each run. A final git worktree listing contains no astro-repair worktree. The hc terminal running the lanes exited 0 and was removed.

Iteration records: the first local-green attempt failed because the direct Node import inherited the framework's CommonJS package context. The corrected probe keeps every test and loads identical module bytes as ESM, matching the generated consumer contract. A targeted typecheck then rejected a forwarding spy's collapsed overload, fixed with its original overloaded function type. Biome then rejected a throw in finally, fixed by using the tracked child handle's kill/exited lifecycle. All are corrected proof implementation failures, not base reds. Earlier green/plants before those changes are superseded by the current runs above. `repair-local-owner-plant` and `repair-local-owner-plant-final` tested the broader readiness bypass. The final wrong-owner plant narrows it to the process-group decision and fails on the actual wrong PID.

### Repair result

F4 and F5 are repaired. F1, F2 and F3 remain under Handed to A above. The nomination correction, final postcut output and aggregate cut/time closeout stay with F1's final cut, since a remaining browser call prevents an honest empty-heavy result today. The current report does not claim leaf completion or merge readiness. No operator action is open. Per the repair rule, check.fix requires no branch-wide verify receipt and none was run.

Repair trailers:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts cut-heavy-astro-deploy F5, brief criterion 4 and design only-catcher 1: replace ineffective Object.freeze with workerd-style throwing mutators; preserve every case and expectation
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts cut-heavy-astro-deploy F4, brief criterion 4 and design only-catcher 5: add delayed-child ownership, cold-start environment and Node ESM-load cases in the existing wired file; no existing case or expectation changed
```


### F6 repaired — round 2

Commit: `2bb5f6122c`. The teardown is now Bun afterAll, registered before the first scratch root is created. All three creation sites register their root before copying or rewriting fixture content, so teardown covers partial setup. The product gate, new adapter, and all 16 consent cases stay unchanged. F7 is still open.

Old value: process.on("exit") never runs under Bun test. New value: the existing runner's afterAll owns the root cleanup. Search of the owned consent file found one old exit hook and three scratch registration sites. No exit hook remains in this file. The earlier adapter repair missed this because it relied on a normal process exit callback rather than the test runner's lifecycle.

- Before: `check rereview-repair-contracts: 0 implementation/check-rereview-repair-contracts-1796636680056-416293.log`, 276 cases pass but 17 roots remain.
- After: `check repair-consent-cleanup: 0 implementation/check-repair-consent-cleanup-1796636996856-450866.log`, the same 276 cases pass, 0 owned roots remain, absence readback true.
- Deliberate break: `check repair-consent-cleanup-plant: 1 implementation/check-repair-consent-cleanup-plant-1796637063080-459719.log`. A fresh scratch worktree copies the corrected test and restores only the old exit-hook registration. All 276 cases still pass, but the cleanup observer records the 17 leaked roots, removes them and fails. Thus the red result observes cleanup, not changed test membership. Scratch worktree removal completes on both outcomes.

The observer is `implementation/prove-consent-cleanup.py`, derived from the exact previous review command with an explicit nonzero exit for leftovers. It invokes the configured setup and unchanged full two-file test command, then inspects its private TMPDIR before run-check can remove it. Both observers clean any found roots and read absence back. Kept output was read with akrogon log.

Test-Change: .claude/skills/dev-build-astro/test/consent-ad-signals.test.ts cut-heavy-astro-deploy F6: replace the unused process exit hook with afterAll registered before scratch setup; preserve every case and the production gate


### F3 repaired — round 2

Commit: `304c399e5a62a2af6adc5fac89f79f436736cf7c`. One case was added to the existing wired deploy-core.test.ts. All 260 prior cases remain unchanged. No product file, runner, dependency declaration or lockfile changed.

The case executes the actual EmDash config's `site` expression, selected from its AST using the already installed @babel/parser, with the actual Vite loadEnv and kit resolveSiteUrl functions. node:vm supplies only the expression's process env/cwd input. This is a direct call of the small production consumer, not a copied site-selection implementation and not a new dispatcher or fixture factory. The fixture contains one canonical SITE value. Parser/consumer loading completes before a scratch directory is allocated; fixture setup, invocation and removal are covered by finally.

It checks three real outcomes: absent SITE/CF_PAGES_URL resolves the committed production canonical value by the config's default mode; NODE_ENV=test selects the wrong env set and produces the existing SITE_URL_MISSING failure; deleting the only production canonical input also produces SITE_URL_MISSING. Parent SITE and CF_PAGES_URL are restored exactly. The existing actual-child env/argv observations remain alongside it.

Why the earlier F3 repair missed: it observed an unconditional echo program after the spawn, so it could succeed with site=null without ever loading the real config consumer. The new case invokes the config expression and shared site-URL helper. A search of the kit's resolveSiteUrl/loadEnv call sites found the static template and the EmDash template, sharing pattern-site-url.cjs. This leaf's required EmDash consumer is now exercised, without changing either product path.

Proofs:

- `check repair-canonical-final: 0 implementation/check-repair-canonical-final-1796637298482-499535.log`: configured frozen setup, repository Biome lint over both repaired files, and the full current deploy-core file: 261 pass, new case 3.64 ms.
- `check repair-canonical-halt-plant: 1 implementation/check-repair-canonical-halt-plant-1796637249649-494627.log`: new case in a fresh scratch worktree, only the real site resolver's missing-input guard disabled. 260 prior cases pass and the new case fails because the selected env lacks a URL but no SITE_URL_MISSING is raised. This is the current added-case deliberate-break proof. Same cases and full-file invocation as the green run.
- Supplemental iteration runs `repair-canonical-mode-plant` and `repair-canonical-file-plant` each produced 260 pass/1 fail by forcing the real config to test mode or removing the real resolver's file-env fallback. They precede only the move of scratch allocation after parser/consumer loading. Final acceptance uses the current halt plant and current full-file green above. Their kept logs were read back: implementation/check-repair-canonical-mode-plant-1796637152451-479350.log and implementation/check-repair-canonical-file-plant-1796637191438-486248.log.
- `check repair-round2-final: 0 implementation/check-repair-round2-final-1796637348134-510175.log`: on committed head `304c399e5a62a2af6adc5fac89f79f436736cf7c`, all 277 cases in the current consent and deploy-core files pass; the new canonical case takes 3.71 ms, no cas-* root remains, and absence readback is true. This reruns F6's observer after the added deploy case. All own hc command terminals and scratch worktrees were removed.

No existing expectation was widened. No test was skipped, deleted or filtered. The only source changes this pass are F6 teardown and F3's added case. Product gate/config/resolver code stays unchanged. All new runs completed with a check line. Expected plant reds are leaf-owned proof evidence, not base reds, and no known-red cover was used.

### Round 2 handoff

F3 and F6 are repaired in separate commits. F7 is the only open Fix, handed to A as the code-plus-proof pair recorded at the start of this round. The final postcut nomination and cut/time closeout must reflect that final consent proof shape before leaf completion, as already requested. No operator-only action is open. No branch-wide verify ran, as the skill requires for a check.fix handoff. The branch is clean and its repair diff passes git diff --check.

Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts cut-heavy-astro-deploy F3, brief criterion 4 and design only-catcher 3: add the real config site-expression proof for committed canonical input, missing SITE refusal and NODE_ENV=test selection; no existing case or expectation changed


## 2026-12-07 — B merge-conflict repair

Refreshed the branch from reviewed head f59f9ecc02b3af8801b106e8308980bc0c8d3831 (base efd22dd76cf0bd5ebb5bd8e65df269635f617055) onto the recorded merge target bbe12070d9ee0fa5098a5744ca2a638b9d705db3. Resolved head: f23a137e5e092bbda666810212edde51f8cd90a0. The satellite fixture-runner conflict preserves main's already-landed runner removal and restored network trap. No Astro/Workers source or test differs from the accepted head. The range-diff, conflict trace, retirement helper result (none), current lane proofs (527 Bun cases pass, plus migration/gate/motion self-tests), cleanup readback and green configured verify receipt are recorded in review-B.md under “check.repair, merge conflict exit”. No proof is skipped, no expected result changes, and no action is handed to A.
