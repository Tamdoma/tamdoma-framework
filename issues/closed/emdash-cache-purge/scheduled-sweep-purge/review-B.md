# Slot B review

Phase **check.review**. Verdict **fix**.

Base `b38129ce3edbee38da398a84131573ff691bedc3`. Reviewed head `db8f418572c65833126ca4a3ecd72370fce4cc05`.

## Fixes

**F1. Criterion 1 needs a runtime assertion for the default-entrypoint RPC hop.** The scheduled case in `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts:428` uses the presence of `ctx.passThroughOnException` to distinguish the real event context from the collector. That catches passing the real event context to EmDash's handler, as the planned red log shows. It cannot distinguish `ctx.exports.default.sweep(cron)` from `this.sweep(cron)`. Both routes give the handler the same collector and can await the same work.

On a scratch copy of the reviewed fixture, I replaced only the RPC call at `src/worker.ts:112` with `await this.sweep(controller.cron)`. The unchanged planned test command ran all 11 cases and passed on both the committed code and the broken routing. The check exited zero in [the scratch proof log](implementation/check-review-b-confirm-inline-sweep-1795586627092-3723928.log). The production worker on this head does use RPC.

The real scenario is a cron publish on a kit-built EmDash site with an already cached sitemap or list page. Calling the method on the scheduled event instance leaves the purge in that event's cache scope. Charting P2 reproduced the consequence three times under smart placement. The cron-scoped purge reported success and served the same cached body. The default-entrypoint RPC purge produced a cache miss. Strengthen the existing pinned-workerd case to observe the separate RPC invocation. Show it fails with the direct method call and passes with the committed routing, while retaining the planned handler and settlement checks. [Charting proof P2](../../../chart/emdash-cache-purge/forks/sweep-route.md) · [Planned direct-handler break](implementation/check-red-plan-c1-direct-call-break-1795583556186-1724340.log)

## Verification

- The committed Worker preserves the fetch wrapper, re-exports `PluginBridge`, awaits `ctx.exports.default.sweep` and settles the collected promises. The fixture Worker is byte-identical to the pattern. The production renderer emits both flags, and the drill renderer, cache provider and recorded deployments are outside the diff.
- I read the kept results from the planned commands on the rebased head. The Worker response suite had 11 passes, subject to F1. The real kit builds had 2 passes and the renderer suite had 52. The CSP spine, end-offer plus conversion suites, and deploy core had 20, 140 and 467 passes respectively. The diff does not filter or disable planned cases, and the report records no proof-command correction. [Worker responses](implementation/check-impl2-worker-response-1795586152232-3329875.log) · [Kit build](implementation/check-impl2-build-site-1795586193054-3650938.log) · [Production renderer](implementation/check-impl2-profile-1795586177766-3650851.log) · [CSP spine](implementation/check-impl2-csp-spine-1795586194104-3652192.log) · [End-offer and conversion](implementation/check-impl2-end-offer-convert-1795586361510-3652938.log) · [Deploy core](implementation/check-impl2-deploy-core-1795586388336-3683016.log)
- The configured `cheap` check exited zero on the reviewed SHA and base, receipt `c8e6f97d-f573-4db4-8b79-6323cce450ec`. The abandoned earlier convert-suite run has a cleanup record and a complete replacement on this head. No paid sessions or live operations. [Configured check](implementation/check-cheap-1795586412344-3691206.log) · [Cleanup record](implementation/cleared-5cf0bde6-6a17-46ce-8a29-7781862a7770.md)
- The kit README, quickref and runtime guide match the class entry and sweep routing. The deploy config guidance remains accurate for the production renderer and the named Worker pattern exists. No area or index files changed. The implementation's Miniflare hostname lesson matches the recorded ENOTFOUND and the passing tests that use the original-URL header. [Hostname failure](implementation/check-red-plan-worker-response-missing-1795583160487-1383183.log)
- The design leaves a live kit site's cron publish followed by a cache miss unproven. The flag is verified as production renderer output.

## Test-Change trailers

All five changed test paths in the reviewed range are covered by the path rule in akrogon's `src/test-files.ts`.

| Commit | `Test-Change:` path | Cited source and judgment |
| --- | --- | --- |
| `1ce6aad673` | `.claude/hooks/tests/csp-spine.test.ts` | Plan D6. The class entry makes the existing in-process import fail on `cloudflare:workers`. The constructor shim restores the real wrapper checks with the original assertions. |
| `1ce6aad673` | `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` | Plan criterion 1 and brief criteria 1–2. The brief requires moving the original fetch cases to workerd and adding a scheduled case. The original assertions survive the move. F1 covers the new case's RPC claim. |
| `1ce6aad673` | `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` | Plan criterion 5. Bun's bundler fails to resolve `cloudflare:workers` as recorded in the end-offer planning run. Externalizing it lets the real workerd runtime provide it. |
| `1ce6aad673` | `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` | Brief and plan criterion 4 explicitly require the two flags. The production renderer assertion failed with the old array and passes on this head. |
| `db8f418572` | `.claude/skills/dev-build-astro/test/emdash-kit/site/src/worker.ts` | The trailer cites byte identity and the successful planning build and workerd runs. The relevant plan decision is D2 and the design's owned-surfaces clause. `cmp` confirms exact identity on the reviewed head. |

## 2026-11-25 check.repair

**F1 repaired in `ddedae25a2d82360636ee8697361b9147e729014`.** Brief criterion 1 requires the default-entrypoint RPC hop. The old Miniflare case observed only the collector passed to EmDash, which both routes could supply. The case now also observes the actual workerd contexts of `scheduled` and `sweep` with a test-only subclass that delegates both methods to the kit class. The same 11 cases and all original assertions remain. The repair changes only `worker-response.test.ts`.

- Old proof with the RPC hop replaced by `await this.sweep(controller.cron)` in scratch passed 11/11. The revised proof with the same break fails at the new context assertion, which observes reuse of the scheduled context. All ten fetch cases pass. [Old proof](implementation/check-review-b-confirm-inline-sweep-1795586627092-3723928.log) · [Corrected proof with the RPC break](implementation/check-repair-b-inline-sweep-red-1795587126654-3750238.log)
- The brief's original deliberate break, calling EmDash's handler directly with the real event context, still fails at the collector assertion. [Direct handler break](implementation/check-repair-b-direct-handler-red-1795587171131-3759124.log)
- The unchanged plan command, `bun test --isolate --timeout=180000 ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`, passed 11/11 on the repair commit, including the cron passthrough and settlement assertions. Criterion 3 and 4 proofs have the same inputs as their previous green runs. [Repaired head](implementation/check-repair-b-criteria-1-2-1795587171580-3759131.log)

Slot A reported strict TypeScript diagnostics in the emitted Worker (N1). A classified them as deferred because the current kit build and deploy paths transpile the Worker and no strict typecheck is a leaf criterion. [Slot A review](review-A.md)

`akrogon verify` was green on the committed repair, with the configured `cheap` check exiting zero. Receipt `8b69e4d2-21d7-499b-8271-31794e8f575c`. [Configured check](implementation/check-cheap-1795587193573-3759450.log)
