# Final-shape check: domain-ready-resolver, delegation-check, round 1 (Slot C)

Two concrete conflicts with inspected test code in Q4 4a's deletion list (additions 3 and 4); no conflicts in additions 1, 2, or 5, or with `forks/signposts.md`:

1. **`cf-transport.test.ts` — the live `ENOTFOUND` check is an assertion inside a `fetch`-fallback test, not a standalone test to delete.**
   In `.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts`, `transport.resolveNs("nonexistent.invalid")` sits at the end of `"transport falls back to the current global fetch and node:dns without a preload"`, which also proves `transport.fetch` delegates to the current `globalThis.fetch`. Deleting that test would drop the `fetch` fallback proof; only the `resolveNs` line should be removed (along with the `resolveNs` property and assertion inside `"transport returns the registered preload transport verbatim"`).

2. **`self-test.test.ts` — also reads `call.kind === "dns"` and has two `resolveNs` probes inside multi-surface tests.**
   Deleting `"dns"` from `OfflineCall["kind"]` in `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` fails typecheck/tests not only in `redeploy-reconcile.test.ts`, but also in `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts`, which asserts `calls.some((call) => call.kind === "dns" && call.detail.startsWith("lookup"))`. In addition, `self-test.test.ts` calls `transport.resolveNs("example.test")` in two multi-surface tests (`"preload answers api, liveness, doh and pinned; unmatched requests are recorded and fail"` and `"argv --preload loads the offline transport from a path with space, #, % and +"`), so those lines must be updated/removed in place rather than deleting whole tests.
