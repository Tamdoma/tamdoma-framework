# Plan: scheduled-sweep-purge

Provenance: charted leaf of issue Tamdoma/tamdoma-framework#873/#874. Base: worktree at `6b79477e56` plus test-only commit `eeb9b0d199` (red harnesses for this leaf). Env: no credentials needed (`akrogon status` shows no `Missing:` lines; every proof runs offline against pinned packages). Blockers: none.

## Decisions

- D1: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` default export becomes `class KitWorker extends WorkerEntrypoint` (from `cloudflare:workers`): `fetch` preserves the redirect/security-header/CSP/noindex wrapper byte-for-behavior; `async scheduled(controller: ScheduledController)` awaits `(this.ctx.exports as unknown as { default: Fetcher<KitWorker> }).default.sweep(controller.cron)`; `async sweep(cron: string)` runs `createScheduledHandler()` unchanged with a collecting `waitUntil` (a `Pick<ExecutionContext, "waitUntil">` whose array is complete when the synchronous handler returns, per the pinned package internals) and awaits `Promise.allSettled` of the collected promises. `PluginBridge` stays a named export. The doc block is rewritten to the class contract. The double cast through `unknown` is required: `Cloudflare.Exports` resolves to the empty default without generated `GlobalProps` (`wrangler types` is not generated at conversion time), proven at planning with `@cloudflare/workers-types@5.20260930.2` — a direct `as Fetcher` cast errors TS2339 on the property access itself.
- D2: The fixture copy `.claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts` is byte-identical to the pattern after conversion (`write-profile.ts` writes it byte-unchanged; `convert-fit.test.ts` green with the class entry at planning proves the replacement map).
- D3: `renderEmdashWranglerConfig` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (:114) emits `compatibility_flags: ["nodejs_compat", "enable_ctx_exports"]`. `renderEmdashDrillConfig` (:130) is untouched — that is sibling-leaf scope per the design.
- D4: Docs updated in the same implementation commit: `kit/README.md` (:374), `kit/quickref.md` (:63), `libraries/emdash-runtime-guide.md` (:17) describe the class entry and the sweep routing. No other doc names the scheduled wiring.
- D5: Left alone with reasons: the fixture `wrangler.jsonc`/`local-dev.ts` local config (`["nodejs_compat"]`) — the design locks local dev as out of scope; `dist-configs/*.json` fixtures — flag-agnostic representativeness, and at planning `emdash-build-site` is green with the class entry under unchanged fixtures.
- D6: Harness adaptations already in the test commit `eeb9b0d199` (not implementation): `worker-response.test.ts` converted to real Miniflare dispatch; `emdash-profile.test.ts` flag assertion; `csp-spine.test.ts` stage 6 bundles with a constructor-only `cloudflare:workers` shim; `offer-hub-end.ts` marks `cloudflare:workers` external.
- D7: `sweep` accepts no props: `scheduled` passes only the cron. No env override, no batching, no generalized collector helper — YAGNI per design.
- D8: Serial-solo run: every unit shares the same files and the same fixture resource, so implement-issue's rule has A implement the plan itself with no workers.

## Read-first

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` — the conversion unit, byte-mirrored by `test/emdash-kit/site/src/worker.ts`.
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (:394 area) and `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (:51) — the byte-copy emission path.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (:104-135) — production and drill renderers.
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` — the committed Miniflare harness: boot (:112-186), `dispatch`/`direct` header mechanism (:188-215), cron-event test (:428-478).
- `.claude/hooks/tests/csp-spine.test.ts` stage 6 (:634-710) — the shimmed-bundle in-process proof.
- Pinned package internals in the fixture install (`test/emdash-kit/site/node_modules` after setup): `@emdash-cms/cloudflare/dist/worker.mjs` `createScheduledHandler` (synchronous handler, exactly one `ctx.waitUntil`, no options passed) and `@astrojs/cloudflare@14.3.3 dist/entrypoints/server.js` (default export carries `fetch` only — at these pins nothing else is lost by the class).
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` `bundleProjectWorker` (:152-176) — bundling external already in the test commit.
- `learnings/LESSONS.md` — no `expect().rejects` around heavy async promises; the cron-event test uses direct polling assertions instead.

## Interfaces

- `cloudflare:workers` `WorkerEntrypoint`: `constructor(ctx, env)` assigns protected `ctx`/`env` (probed live in pinned workerd: instances own `ctx` and `env`); `Fetcher<KitWorker>` exposes the class's public methods through the RPC loopback type.
- EmDash handler shape (pinned 1.0.1): `(controller, _env, ctx) => ctx.waitUntil(promise)` — synchronous, exactly one waitUntil, ignores env.
- Miniflare scheduled trigger: `GET /cdn-cgi/local/scheduled?cron=<expr>` with `unsafeTriggerHandlers: true` settles its response with the scheduled event (probed at planning: response does not settle while the handler's waitUntil promise is parked, then returns 200).

## Checklist (ordered, serial-solo)

Wave 1 (single unit, all paths owned by the same conversion):

1. Rewrite `pattern-emdash-worker.ts` per D1 and copy it byte-for-byte to `test/emdash-kit/site/src/worker.ts` (D2). Paths owned: both files.
2. `emdash-profile.ts` production render: insert `"enable_ctx_exports"` after `"nodejs_compat"` (D3). Path owned: `scripts/libraries/emdash-profile.ts`.
3. Docs (D4): `kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md`.
4. Verify with the criterion commands below, then `bun run framework:verify:cheap`.

Affected docs: `kit/README.md` (:374), `kit/quickref.md` (:63), `libraries/emdash-runtime-guide.md` (:17), the doc block inside `pattern-emdash-worker.ts`. No other doc affected.

## Criterion mapping

### Criterion 1 — sweep reaches the cached pages and settlement orders after the purge

Proof command: `bun test --isolate --timeout=180000 ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` (committed in `eeb9b0d199`). Size: seconds. Rerun trigger: any edit to `pattern-emdash-worker.ts`, the fixture copy, or the pinned emdash/astro versions.

Observed boundary: real Miniflare 5.20260926.1-alpha / workerd 1.20260926.1 dispatch into the real fixture `src/worker.ts` (bundled with only `@emdash-cms/cloudflare/worker` stubbed; the stub's `createScheduledHandler` drives a hanging fetch against a loopback control server so the sweep's waitUntil promises are observable end-to-end through real RPC). The stub records `handler` (it ran), `realctx` (the ctx it received is the real event ctx — must be false, proving the collector), `cron` (passthrough), `done` (the parked work completed after release). The event response is sampled while the work is parked: it must not have settled.

Conditions traced before writing the tests, each shown red at planning by a temporary edit, discarded before the test commit:

- D1/RPC routing — a scheduled event that never reaches `ctx.exports.default.sweep` must fail. Case: the `handler` assertion. Red evidence: `implementation/check-red-plan-c1-no-rpc-break-1795583633238-1732747.log` (`(fail)` the cron-event test).
- D1/direct invocation — calling `createScheduledHandler()` directly in `scheduled` with the real event ctx must fail even though settlement alone looks correct. Case: the `realctx` assertion. Red evidence: `implementation/check-red-plan-c1-direct-call-break-1795583556186-1724340.log` (`(fail)` at the realctx assertion).
- D1/settlement ordering — `sweep` not awaiting the collected promises must fail. Case: `eventSettled` sampled while parked plus post-release settle. Red evidence: `implementation/check-red-plan-c1-ordering-break-1795583540938-1721705.log` (`(fail)`, event never settles in 15 s).
- D1/cron passthrough — dropping or altering the cron before the handler must fail. Case: cron equality assertion. Red evidence: `implementation/check-red-plan-c1-cron-drop-break-1795583617480-1732574.log` (`(fail)`).
- Missing implementation — object-entry fixture with the class test: red at the realctx assertion, all ten fetch assertions green. Red evidence: `implementation/check-red-plan-worker-response-missing3-1795583499644-1720717.log`.
- Throwaway green with the correct class implementation (discarded): `implementation/check-green-plan-worker-response-throwaway-1795583519693-1721416.log` (11/11 pass, 93 expects).

Traced-not-breakable: the collector's array completeness depends on the pinned handler calling `waitUntil` synchronously exactly once — verified by reading the pinned package internals and by the pinned lockfile; any version drift moves through the locked pin with the same harness rerun.

### Criterion 2 — fetch behavior and the named export are preserved

Proof command: same suite (the ten existing cases now run through real dispatch). Every assertion is byte-for-behavior the pre-conversion contract: 301/410 redirect table, merged security headers outside `/_emdash`, upstream-CSP preservation inside `/_emdash`, noindex on non-canonical hosts, `PluginBridge` presence is proven implicitly (the module loads the class entry with the export; `end-offer` boots the real worker). Baseline pre-edit green: `implementation/check-baseline-worker-response-1795582976933-1249462.log` (10 tests, 85 expects).

Condition shown red: dropping the CSP stamp in the wrapper fails the fetch assertions — `implementation/check-red-plan-c2-csp-drop-break-1795583643435-1733547.log` (`(fail)` on the redirect/miss/header cases). The in-process stage-6 proof (`csp-spine.test.ts`) additionally holds the worker's own redirect response CSP-equal-to-written-policy assertion through the shimmed bundle.

### Criterion 3 — real kit build compiles the class entry

Proof command: `bun test --isolate --timeout=600000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` (the harness per the design correction). Size: seconds (~15 s). Observed boundary: real `astro build` with the real adapter over the real fixture.

- Throwaway green with the class entry (discarded): `implementation/check-green-plan-build-throwaway-1795583579485-1724890.log` (2/2, 23 expects).
- Deliberate-break red: unresolvable entry import fails both build cases — `implementation/check-red-plan-c3-unbundlable-entry-break-1795583594462-1726069.log` (`(fail)` both).
- Baseline pre-edit green: `implementation/check-baseline-build-site-1795583002154-1251246.log`.

### Criterion 4 — deployed config carries enable_ctx_exports

Proof command: `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`. Observed boundary: the production renderer's emitted config object asserted exactly (`["nodejs_compat", "enable_ctx_exports"]` in that order; `toEqual` on the array is order-sensitive).

- Red-on-missing (test committed, implementation absent): `implementation/check-red-plan-profile-flags-missing-1795583508709-1721108.log` (`(fail)` the production-renderer test, drill renderers still green).
- Throwaway green with the one-line render change (discarded): `implementation/check-green-plan-profile-flags-throwaway-1795584320830-1992243.log` (52/52, 551 expects).
- Baseline pre-edit green: `implementation/check-baseline-profile-1795582983129-1250538.log`.

### Criterion 5 — dependent harnesses still pass with the class entry

Not a named brief criterion but the design's blast-radius requirement; proven at planning with the implementation planted and re-proven after implementation:

- `end-offer.test.ts`: red without the bundling external — `implementation/check-proof-plan-end-offer-class-worker2-1795583941850-1837016.log` (`Could not resolve: "cloudflare:workers"`); green with the external plus the class entry — `implementation/check-proof-plan-end-offer-class-worker3-1795584063017-1925368.log` (64 tests, 117 expects). The external fix is in the test commit.
- `csp-spine.test.ts`: red in-process without adaptation — `implementation/check-proof-plan-csp-spine-class-worker-red-1795584282407-1990438.log` (`Cannot find package 'cloudflare:workers'`); green with the shimmed bundle — `implementation/check-proof-plan-csp-spine-class-worker-green-1795584311734-1991493.log` (20/20, stage 6 pass). Adaptation is in the test commit.
- `convert-fit.test.ts` + `write-profile.test.ts` + `local-dev.test.ts` green with the class entry: `implementation/check-proof-plan-convert-fit-class-worker-1795584149044-1980279.log`, `implementation/check-proof-plan-convert-localdev-class-worker-1795584142434-1973192.log`.
- `deploy-core.test.ts` green with the implementation planted: `implementation/check-proof-plan-deploy-suite-class-worker-1795584351279-1992441.log` (467 tests, 2899 expects).
- `framework:verify:cheap` green with the implementation planted: `implementation/check-proof-plan-verify-cheap-impl-1795584401164-2001573.log`.
- Setup evidence: `implementation/check-setup-1795582972506-1249183.log`.

Red state of the committed test-only head (as of `eeb9b0d199`): worker-response cron-event test red at realctx — `implementation/check-red-final-tests-commit-state-1795584441115-2021486.log`; csp-spine stage 6 red (object entry is not a constructor) — `implementation/check-red-final-csp-spine-commit-state-1795584442568-2022783.log`; emdash-profile production render red. All three go green only with the implementation.

## Open limitation

- The production `enable_ctx_exports` flag is unverifiable against live Cloudflare in this leaf (no live deploy in scope); pinned workerd 1.20260926.1 already honors `ctx.exports` without the flag (probed), so the harness cannot distinguish it. The flag is emitted because the platform requires it for declared workers — proven only as render output (criterion 4), not as a deployed behavior.
- Drill deployments get no flag: sibling-leaf scope per the design, so drill cron behavior stays as-is.
- The collecting waitUntil relies on the pinned handler calling `waitUntil` synchronously exactly once (verified in the pinned 1.0.1 source). A future EmDash version changing that shape must come through the locked pin with the same harness rerun.

## Implementation notes

(none yet)
