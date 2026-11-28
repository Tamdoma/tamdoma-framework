# Leaf review & final-shape check: emdash-cache-purge (slot C)

## Leaf 1: `scheduled-sweep-purge`

- **Fix — unowned consumer breaks full verify**: `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` (`bundleProjectWorker`, used by `end-offer.test.ts`) runs `Bun.build` on a converted project's `src/worker.ts` without `external: ["cloudflare:workers"]` (it stubs only `@emdash-cms/cloudflare/worker`). Importing `WorkerEntrypoint` from `"cloudflare:workers"` in `pattern-emdash-worker.ts` breaks `end-offer.test.ts`. Add `offer-hub-end.ts` to Owned surfaces so the plan can externalize `cloudflare:workers`.
- **Fix — criterion 2 asks to expose non-existent keys**: `brief.md` criterion 2 requires every non-`fetch`, non-`scheduled` key of `@emdash-cms/cloudflare/worker`'s default export to remain exposed, and `design.md` leaves it open. Inspected `@emdash-cms/cloudflare@1.0.1/dist/worker.mjs` + `@astrojs/cloudflare@14.3.3/dist/entrypoints/server.js`: `astroHandler` is `{ fetch: handle }` only, so zero extra keys exist at `1.0.1` (and ES `WorkerEntrypoint` classes cannot dynamically spread unknown keys). Rewrite criterion 2 to assert the pinned default export has only `fetch` and `scheduled` (guarding future pin bumps) and `PluginBridge` stays exported.
- **Fix — `design.md` invites hand-patching recordings**: `design.md` (`Leaf architecture` / `Open for the plan`) says `data/recordings/wrangler-4.143.1/emdash/*/case.json` may pin `compatibility_flags` and *"any pin moves with the render."* Those files hold capture metadata (`context.fixture.generated_config`), are not asserted against `renderEmdashWranglerConfig` (`emdash-profile.test.ts` is the only test pin), and standing design forbids hand-patching recordings (*"re-recorded never hand-patched"*). State explicitly that recordings are untouched.
- **Note — `worker-response.test.ts` `loadWorkerFetch`**: Imports the bundle in Bun via a `data:` URL and reads `mod.default.fetch`, which breaks on `cloudflare:workers` and class-prototype `fetch`. Owned surface includes `worker-response.test.ts`, so the plan must adapt `loadWorkerFetch` (Miniflare or a Bun `WorkerEntrypoint` stub).
- **Note — minor**: `site/src/worker.ts` is byte-identical to `pattern-emdash-worker.ts` including the header (`diff -u` empty), not only below it. `state.yaml` lists both `#873` and `#874` (fine if issue-scoped). Kit docs (`kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md`) describe `pattern-emdash-worker.ts`—exclude or add to Owned surfaces.
- **Binding decisions without a home / other gaps**: none.

## Leaf 2: `purge-refusal-log`

- **Fix — missing owned surface (`export.ts`)**: `.claude/skills/dev-build-emdash/scripts/export.ts` (`computeWrittenPaths`) hardcodes every `src/emdash/*.ts` file `write-profile.ts` copies, and `write-profile.test.ts` asserts `computeWrittenPaths` includes conversion-written `src/emdash/*` files. `design.md` omits `export.ts` from Owned surfaces and criterion 4 omits `computeWrittenPaths`, so conversion receipts (`written_paths`) would miss the new provider module. Add `export.ts` to Owned surfaces and include `computeWrittenPaths` in criterion 4.
- **Fix — contradictory file location**: `design.md` (`Binding decisions` Q1, from `forks/refusal-log.md`) says *"a kit cache provider module beside the astro config"* (project root), whereas `brief.md` and `design.md` (`Leaf architecture`) put it under `src/emdash/`. Reconcile Q1 to `src/emdash/` so the plan does not guess.
- **Note — entrypoint resolution**: Inspected `astro@7.3.3/dist/core/cache/vite-plugin.js`: it resolves `provider.entrypoint` against `<root>/package.json` (`this.resolve`), so `'./src/emdash/<file>.ts'` works; criterion 3 still proves it in a real build.
- **Note — minor**: `state.yaml` lists both `#873` and `#874`; kit docs (`kit/README.md`, `kit/quickref.md`, `emdash-runtime-guide.md`) name `cacheCloudflare()`—exclude or add to Owned surfaces.
- **Proof gaps / wrong claims / missing exclusions**: none beyond above.

## Final-shape check

**Accept (no conflict with evidence or my rebuttal).**
- `sweep-route.md`: P2 proves the RPC hop clears pages under `placement: smart` while `scheduled` clears nothing; P3 proves `enable_ctx_exports` deploys at `2026-09-01`—matches my rebuttal (conceded K1b to the flag).
- `refusal-log.md`: P4 proves the 1134 refusal shape and run 3 proves fresh-deploy rejections; Q1 incorporates my K2 deletion-trigger fix (no longer contradicting Astro PR #18291).
- `proof-split.md`: Cutting `cache-proof-live.ts` to `Off route` respects N4 (`akrogon-proof-*` Workers only; `cache-proof-live.ts` creates GitHub/D1/KV/R2/Builds/Access resources). My rebuttal preferred one leaf only conditional on one shared live run; without that live run, two parallel leaves with no `blocked-by` matches my position.
