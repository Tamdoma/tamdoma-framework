# Blind notes: sitemap-alias (slot C)

Inspected 2026-10-21: `deploy-core.ts` (`fetchSitemapResource`, `requireSitemapResponses`, `classifySitemapRoots`, `verifyDeployedSitemap`, `checkLiveness`), `SitemapVerification` in `libraries/contracts.ts`, `sitemapVerification` in `data/deploy-log.schema.json`, sitemap tests in `test/deploy-core.test.ts`, INTAKE.md #351, SKILL.md Invariants, emdash-cms operations S7.

## Q1. Detecting and accepting a root-to-root redirect

### Pick

Fetch roots with `redirect: "manual"`. Accept a root as an alias only when its status is 301 or 308 and its `Location`, resolved against the requested root URL, equals the other root's URL exactly. Then verify the target root as today. No extra fetch is needed: both roots are already fetched as a pair, each result carries its requested `url`, so `classifySitemapRoots` can compare the resolved `Location` against the other result's `url` and return the target. Reason: manual is the only option that sees the true per-root status. Today default follow makes both roots read 200, and `classifySitemapRoots` halts `SITEMAP_MULTIPLE_ARTIFACTS` on a site serving one sitemap. Manual also turns a redirect loop between the roots into a visible 301/301 pair that halts `SITEMAP_HTTP_ERROR`, where follow throws and is retried as a transport failure. `checkLiveness` in the same file already uses `redirect: "manual"`. Cost: `SitemapFetchResult` gains a `location` field on its response variant, and the alias bound is strict by design. Absolute `Location` to the canonical host, 302/307, and `Location` with a query string all still halt.

### Rejected

1. Keep follow, accept when `response.redirected` and `response.url` equals the other root. It also needs new result fields, so it is not smaller. It hides the hop chain, so a path that leaves the host and returns is invisible. It depends on final-URL semantics of the fetch implementation, fetches the target body twice, and a loop still surfaces as retried transport failure. Worst in this codebase: the tests stub `globalThis.fetch` with handlers returning plain `Response` objects, and `redirected` cannot be set on a constructed `Response`, so the alias branch is not unit-testable with the existing fixture style. A 301 `Response` with a `Location` header is trivial to stub.
2. Accept any redirect that ends at a 200 sitemap. It removes the exactly-one-root identity. A root redirecting to a chunk file, an old sitemap path, or another host serving a copy would pass, and `resolved_url` would record whatever URL landed rather than one of the two known roots. Misconfigurations the distinct halts exist to name become silent passes.
3. Leave the halt and document the `_redirects` line as unsupported. The halt message is factually wrong for this shape: only one artifact is served. It also blocks `persistConfigSyncSmoke` downstream, which is what turned #351 into a go-live failure two weeks later. The cost lands on every consumer site that aliases its sitemap roots, a normal shape when one canonical sitemap URL is chosen.

### Evidence

1. Practitioner: `/sitemap.xml` 200 with one `urlset`, `/sitemap-index.xml` 301 `Location: /sitemap.xml` from `public/_redirects`, bring-up halted `SITEMAP_MULTIPLE_ARTIFACTS` and smoke was never recorded. INTAKE.md #351 Observation, run 2026-10-06.
2. Better-than-training (code): `fetchSitemapResource` calls `fetch(url, { signal })` with no `redirect` option and records the requested `url` with the final status, so an alias root is indistinguishable from a second 200 artifact. `checkLiveness` passes `redirect: "manual"`. `deploy-core.ts`, inspected 2026-10-21.
3. Operator: bring-up "requires exactly one served sitemap root" and missing, empty, malformed, ambiguous, unexpected-HTTP, transport-failure and wrong-host states "halt distinctly". SKILL.md Invariants.
4. Model-knowledge: under the fetch standard, `redirect: "manual"` returns the 3xx response itself with its `Location` header readable, and a constructed `Response` has `redirected` fixed false. No local source; the local reliance is `checkLiveness` already shipping manual mode.

### Pitfalls

1. Chunk fetches share `fetchSitemapResource`. Switching it to manual turns a redirecting chunk from silently followed into `SITEMAP_HTTP_ERROR` in `requireChunkResponse`. Chunk URLs are rebuilt from `url.pathname` onto the deployed origin, so a chunk redirect is not an expected shape. What removes the surprise either way: state the choice in the handoff and add one chunk-redirect test. A redirect-mode parameter used only by the two root calls removes the behavior change entirely.
2. A malformed `Location` makes `new URL(location, rootUrl)` throw a raw `TypeError`. What removes it: guard with `URL.canParse(location, rootUrl)` and treat unparseable or missing `Location` as a non-alias, falling through to the existing `SITEMAP_HTTP_ERROR` halt with both statuses in context.
3. Alias whose target root is 404 or 500. The alias must count only when the target result is the 200 root. What removes it: the classify cases pair alias status on one side with 200 on the other; every other combination reaches the existing missing or HTTP-error halts unchanged.
4. The existing topology test asserts exactly 2 requests and no retry on 404. Alias cases must be added to that table without adding a third request. What removes it: classify from the pair already fetched, as the pick states, and assert request count stays 2.

### Unasked question

Should shape come from the XML container instead of which root URL answered? Today a 200 at `/sitemap.xml` is classified `flat` and must contain `urlset`. S7 observed a deployed Worker serving `sitemapindex` at `/sitemap.xml` with `/sitemap-index.xml` 404 (emdash-cms operations, 2026-09-29). Such a site has one valid sitemap and no redirect, yet `sitemapLocs` halts `SITEMAP_MALFORMED` for the wrong container. The alias fix does not touch this. If root shape ever comes from the container, redirect handling and shape detection should change together.

Outside call: none needed before handoff. The live behavior of `_redirects` on workers.dev is already practitioner-proven in #351 (301 with `Location` observed on the real site), and manual-mode fetch is exercised locally by stubbed tests.

## Q2. Evidence for an aliased root

### Pick

Existing `sitemap_verification` shape unchanged. Record the target's `shape`, `resolved_url`, `expected_host`, `chunk_count`, `leaf_entry_count` as today. Reason: the evidence proves properties of the verified sitemap artifact, and those are identical whether the other root answered 404 or 301. `resolved_url` already names the root that was verified. The SKILL invariant lists exactly these fields. Cost, accepted: evidence cannot distinguish "index root 404" from "index root 301 to flat" after the fact. Recovering that later means a fresh fetch against the live site, which may have changed.

### Rejected

1. Add an `alias` field naming the redirecting root and its status. No consumer reads it; searches show `sitemap_verification` written in bring-up and asserted in its own tests only. It splits the success record into two shapes for a routing detail outside the verified artifact. It also forces coordinated edits in three places that must stay in agreement: the `SitemapVerification` type in `contracts.ts`, the `sitemapVerification` schema in `deploy-log.schema.json` (`additionalProperties: false`, so an undeclared field fails validation), and the exact-equality evidence assertions in the tests.

### Evidence

1. Operator: bring-up "records its resolved shape, URL, canonical host, chunk count, and leaf-entry count". No routing or alias field is in that list. SKILL.md Invariants.
2. Better-than-training (code): `SitemapVerification` success variant is exactly `skipped, shape, resolved_url, expected_host, chunk_count, leaf_entry_count, status` in both `contracts.ts` and `deploy-log.schema.json`, with `additionalProperties: false` in the schema. Inspected 2026-10-21.

### Pitfalls

1. If the door later wants alias provenance, the field must be optional. Historical evidence files written before the change carry no `alias` and would fail a schema that requires it. What removes it: optional property in type and schema, present only when an alias was used.
2. Exact-equality tests (`toEqual` on the whole `sitemap_verification` object in the sitemap verifier tests) break on any added field. What removes it under the pick: nothing changes, and the new alias tests assert the same object the direct case produces, which is itself the proof the shapes match.

### Unasked question

Should halt context for a bad target name the alias that led there? If `/sitemap-index.xml` 301s to `/sitemap.xml` and the target body is malformed, `sitemapLocs` halts with `resolved_url` set to the target only. That tells the operator which file to fix. Whether the operator also needs to know a redirect delivered them there, for example to check `robots.txt` sitemap lines pointing at the alias root, is a diagnostics question the evidence options do not cover.

Outside call: none. This is a schema and contract decision, settled by the local type, schema and tests.
