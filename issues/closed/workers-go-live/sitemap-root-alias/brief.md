# Brief: sitemap-root-alias

## What

In `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, every sitemap fetch (`fetchSitemapResource`, used for both roots and index chunks) stops following redirects. Bring-up's served-sitemap check (`verifyDeployedSitemap`, `classifySitemapRoots`) accepts a root that answers 301, 302, 303, 307 or 308 with a `Location` resolving to exactly the other root's full URL, when the other root answered 200, and then verifies the other root exactly as today. Every other redirect halts the existing `SITEMAP_HTTP_ERROR` with both statuses and the `Location` in context. The `sitemap_verification` evidence shape does not change.

## Why

Tamdoma/tamdoma-framework#351: a site whose `public/_redirects` sends `/sitemap-index.xml` to `/sitemap.xml` with 301 serves one sitemap, but the default redirect follow reads both roots as 200, bring-up halts `SITEMAP_MULTIPLE_ARTIFACTS` before `persistConfigSyncSmoke`, and the confirmed `go_live` later halts `CONFIG_SYNC_SMOKE_REQUIRED` inside the cutover window.

## Done-criteria

1. Bring-up's sitemap check passes and records the flat root's `sitemap_verification` (shape `flat`, `resolved_url` the `/sitemap.xml` URL, counts as for a direct flat root) when `/sitemap-index.xml` answers 301 with relative `Location: /sitemap.xml` and `/sitemap.xml` answers 200 with one `urlset`; the same holds in the reverse direction for an index root, and for each of 302, 303, 307 and 308; exactly two root requests are made. Proven by the leaf's own test in `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, red before the change for the 301 flat case.
2. A root redirect that does not resolve to exactly the other root's URL (missing or unparseable `Location`, a different path, an added query, another host, a self-redirect, or both roots redirecting to each other), or whose target root answers an HTTP status other than 200, halts `SITEMAP_HTTP_ERROR` with both statuses and the redirect `Location` in the halt context, never `SITEMAP_MULTIPLE_ARTIFACTS`. Proven by the same test file. A transport failure on either root still halts `SITEMAP_FETCH_FAILED` as today (`deploy-core.ts:1207`, test at `deploy-core.test.ts:3191`). (A,B)
3. A redirecting index chunk halts `SITEMAP_HTTP_ERROR` naming the chunk URL and status, and two independent 200 roots still halt `SITEMAP_MULTIPLE_ARTIFACTS`. Proven by the same test file.
