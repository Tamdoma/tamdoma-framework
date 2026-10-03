Commit: 12bb3c87b52237c58b8a7ddbba5d81d34f7a09f5

Changed files and reasons:
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts` and `test/emdash-kit/site/src/middleware.ts`: 404 responses use Astro's supported `context.cache.set(false)` and `Cache-Control: no-store`. This suppresses route-rule TTL headers and prevents default edge negative caching. Successful pages retain their cache configuration. Response-side behavior comments describe the added behavior.
- `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` and `scripts/run-acceptance.ts`: removed query-string draft probes. Both draft and published reads use the same URL again.
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts`: retained-404 simulations now require the verifier and acceptance runner to fail rather than accepting a changed cache key.
- `.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts`: runs the actual kit middleware, Astro cache runtime, installed memory cache provider and Cloudflare provider. Tests use the installed fixture dependencies, installed frozen on demand and removed when test-created.

Tests run:
- Before fix: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` failed the same-URL publication assertion, expected HTTP 200 and received HTTP 404. The actual Astro memory cache retained the draft response.
- After fix: `AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2 bun test ./.claude/skills/dev-build-emdash/test/first-boot.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` passed 39 tests, 117 expectations, zero failures in 114.22s.
- Final middleware position and test fixture lifecycle: cache-response tests passed again, 2 tests, 14 expectations. Same URL returns draft 404 with no-store, then published 200 MISS and subsequent 200 HIT, with only two origin renders. The actual Cloudflare provider emits no Cloudflare-CDN-Cache-Control for 404 but keeps public max-age=300/stale-while-revalidate=86400 for 200.
- `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --types bun .claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` passed.
- `bun run hooks:parity` passed 17 tests, zero failures. `bun run contracts:verify` passed with existing backlink-contract warnings.
- `git diff --check` passed. Worktree clean after commit.

Concrete installed API trace:
- Astro 7.3.3 `dist/core/cache/handler.js` applies matching routeRules to AstroCache before rendering, then applies its provider headers after middleware returns, without a response-status guard.
- Astro `dist/core/cache/runtime/cache.js`: `set(false)` disables caching, clears accumulated options/tags, and causes final header application to return without emitting TTL headers.
- Cloudflare adapter 14.3.3 `dist/cache/provider.js` emits Cloudflare-CDN-Cache-Control from those route options and adds path cache tags regardless of response status. A missing/unpublished page never obtained the published content tags, so the draft 404 survived content-tag invalidation.
- Astro's real memory provider similarly caches any response whose CDN maxAge is positive. Its actual retained-404 behavior reproduces the problem without a cache stub.

Known limitations:
- Cache suppression prevents new negative-cache entries. Already-cached 404s must be purged or allowed to expire before verifying old URLs. Root owns any live purge.
- No provider, DNS, repository or browser mutation was performed by this unit. No credential file was read, printed or written.

Unverified criteria:
- Deployed Cloudflare proof is parent-owned. Apply the updated generated `src/middleware.ts` by writing the profile with the repaired template, or copy only the new 404 response-side branch to the retained live fixture, then build/deploy before running the restored same-key firstboot and acceptance commands. The fixture must also contain the image field required by acceptance. No dependency on the domain worker's code.
