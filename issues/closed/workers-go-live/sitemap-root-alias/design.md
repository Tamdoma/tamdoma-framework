# Design: sitemap-root-alias

## Binding decisions, verbatim

### sitemap-alias (issues/chart/workers-go-live/forks/sitemap-alias.md), A's pick under autopilot 2026-10-21: "1a 2a"

- 1a: every sitemap fetch (roots and chunks) uses `redirect: "manual"`. A root is an alias when it answers 301, 302, 303, 307 or 308 with a `Location` that parses (`URL.canParse` against the requested URL) and resolves to exactly the other root's full URL, and the other root answered 200; bring-up then verifies the other root as today. Every other redirect (missing or bad `Location`, self, loop, other path, query, fragment, host, scheme or port) halts the existing `SITEMAP_HTTP_ERROR` with both statuses and the `Location` in context; a redirecting chunk halts `SITEMAP_HTTP_ERROR` through `requireChunkResponse`. Two root requests, as today. Reason: one fetch rule for every sitemap URL, bounded by exact target equality rather than status. Rejected 1b follow plus final URL (hides hops; untestable with constructed responses), any-redirect-to-200 (drops the one-root rule), keep the halt (false message, blocks smoke).
- 2a: `sitemap_verification` unchanged; redirect details live only in halt context.
- No new outside proof beyond the recorded read-only call: the decision locks Bun's fetch mode, proven against Cloudflare's edge, not a `_redirects` setting. Standing dissent B: chunk fetches should keep following redirects; a disposable static Worker should prove the exact `_redirects` rule.

Excluded here: the go-live-preconditions decisions (owner: go-live-preflight). The S7 shape (an EmDash Worker serving `sitemapindex` at `/sitemap.xml`) is off route.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the bug fix shows its 301 test red before and green after. Each criterion is proven by the smallest test at the real boundary: the existing sitemap verifier tests already stub `globalThis.fetch`; a constructed 3xx `Response` with a `Location` header is the boundary manual mode exposes (measured on Bun 1.4.3 against a local `Bun.serve` and Cloudflare's edge, recorded in the fork). No live run, no outside call, no new machinery. The existing tests "sitemap verifier classifies root topology and does not retry 404" and its request-count assertion stay; alias cases join that table rather than duplicating it.

## Leaf architecture

- Owned: `fetchSitemapResource`, `SitemapFetchResult` (response variant gains the redirect `Location`, or null), `requireSitemapResponses`, `classifySitemapRoots`, `requireChunkResponse` context, and the sitemap verifier tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- `fetchSitemapResource` passes `redirect: "manual"`; for a 3xx response it records the raw `Location` header and no body. `retryableSitemapStatus` behaviour is unchanged.
- `classifySitemapRoots` gains the alias case: one side 3xx in {301, 302, 303, 307, 308} whose `Location` passes `URL.canParse(location, side.url)` and `new URL(location, side.url).toString() === other.url`, other side status 200 → returns the other side's shape and root. All other combinations keep today's outcomes, with `SITEMAP_HTTP_ERROR` context extended by each side's `Location` when present.
- Consumers of the changed state: `verifyDeployedSitemap` (bring-up, `validation/sitemap-host`) reads the classified root; `requireChunkResponse` already halts any non-200 chunk, so a 3xx chunk halts there with its status. `persistConfigSyncSmoke` runs after the check unchanged.
- `BringUpEvidence["sitemap_verification"]`, `libraries/contracts.ts` and `data/deploy-log.schema.json` are not changed.
- Open for the plan: whether `SITEMAP_HTTP_ERROR` context keys for the `Location` are named `flat_location` / `index_location`; whatever is chosen is asserted in the criterion-2 test.
