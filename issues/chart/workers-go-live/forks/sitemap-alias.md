# Sitemap root alias at bring-up

## Question

Q1. When one sitemap root answers with a redirect to the other root (for example `/sitemap-index.xml` 301 `Location: /sitemap.xml` from `public/_redirects`), how does bring-up's served-sitemap check detect it and treat it as one served sitemap? Options seen so far: fetch roots with `redirect: "manual"` and accept a 301/308 whose resolved `Location` is exactly the other root on the same host, then verify the target as today; keep the default follow and accept when `response.redirected` and `response.url` equals the other root's URL; accept any redirect that ends at a 200 sitemap; leave the halt and document the `_redirects` line as unsupported.

Q2. What does the evidence record for an aliased root? Options seen so far: the existing `sitemap_verification` shape unchanged (target's shape and URL); add an `alias` field naming the redirecting root and its status.

### Carries

- dev-cf-workers-deploy SKILL.md invariant: non-dry-run `bring_up` requires exactly one served sitemap root and records its resolved shape, URL, canonical host, chunk count and leaf-entry count; missing, empty, malformed, ambiguous, unexpected-HTTP, transport-failure and wrong-host states halt distinctly.
- emdash-cms operations S7 (2026-09-29): an EmDash Worker served `/sitemap.xml` 200 `sitemapindex` and `/sitemap-index.xml` 404. [forks/operations.md](../../emdash-cms/forks/operations.md)
- Opening map: #351 holds at main bdf91be0b; manual redirect with bounded same-host alias (A,B,C). [map-merged](../../handback-offer-withdrawn/slots/map-merged.md)

## Findings

Inspected at main bdf91be0b, 2026-10-21 (A).

- better-than-training: `deploy-core.ts` `fetchSitemapResource` calls `fetch(url, { signal })` with the default redirect follow; `checkLiveness` uses `redirect: "manual"`; `classifySitemapRoots` halts `SITEMAP_MULTIPLE_ARTIFACTS` on 200/200 and `SITEMAP_HTTP_ERROR` on any other non-200/404 pair.
- better-than-training: `verifyDeployedSitemap` also fetches index chunks through `fetchSitemapResource`; only bring-up calls it.

Blind notes [B](../slots/sitemap-alias-B.md), [C](../slots/sitemap-alias-C.md); merged [notes](../slots/sitemap-alias-merged.md); rebuttals [B](../slots/sitemap-alias-rebuttal-B.md), [C](../slots/sitemap-alias-rebuttal-C.md).

- Q1 (A,B,C): `redirect: "manual"`, alias only when the resolved `Location` equals the other root's full URL and that root answered 200; classify from the pair already fetched, request count stays 2 (B,C). `redirected` cannot be set on a constructed `Response`, so follow-mode would be untestable with the stubbed-fetch style (C).
- better-than-training, https://developers.cloudflare.com/workers/static-assets/redirects/ read 2026-10-21: "302 is used as the default status code"; redirects support 301, 302, 303, 307, 308 (A). B and C first bounded to 301/308 and accepted all five in rebuttal.
- Measured, Bun 1.4.3, 2026-10-21 (A): local `Bun.serve` 301 `Location: /sitemap.xml`: manual returns 301 with that `Location`; follow returns 200 `redirected: true`.
- Proof, 2026-10-21T16:43:22Z (A): `bun -e "fetch('https://developers.cloudflare.com/workers/static-assets/redirects', { redirect: 'manual' })"`, unauthenticated read-only GET, Bun 1.4.3: 307, `Location: /workers/static-assets/redirects/`, `server: cloudflare`, `redirected: false`. Cleanup: none (read-only). Limits: a trailing-slash redirect on Cloudflare's own docs site, not a `_redirects` line on a framework Worker; the `_redirects` 301 with relative `Location` on a framework workers.dev host is the #351 reporter's observation (practitioner, run 2026-10-06).
- Q2 (A,B,C): `sitemap_verification` unchanged; `deploy-log.schema.json` `sitemapVerification` has `additionalProperties: false`; no consumer reads an alias.
- Unasked (B,C): S7 EmDash Worker served `sitemapindex` at `/sitemap.xml`; the classifier calls it `flat` and requires `urlset`. Separate defect, outside both reports.
- Standing dissent B: (1) chunk fetches should keep following redirects (no chunk failure reported); C accepts one manual rule; (2) a disposable static Worker should prove the exact `_redirects` rule before handoff; C disagrees (each link already observed; classifier covered by stubbed tests).

## Taken

A's pick under autopilot, 2026-10-21: "1a 2a".

- 1a: every sitemap fetch (roots and chunks) uses `redirect: "manual"`. A root is an alias when it answers 301, 302, 303, 307 or 308 with a `Location` that parses (`URL.canParse` against the requested URL) and resolves to exactly the other root's full URL, and the other root answered 200; bring-up then verifies the other root as today. Every other redirect (missing or bad `Location`, self, loop, other path, query, fragment, host, scheme or port) halts the existing `SITEMAP_HTTP_ERROR` with both statuses and the `Location` in context; a redirecting chunk halts `SITEMAP_HTTP_ERROR` through `requireChunkResponse`. Two root requests, as today. Reason: one fetch rule for every sitemap URL, bounded by exact target equality rather than status. Rejected 1b follow plus final URL (hides hops; untestable with constructed responses), any-redirect-to-200 (drops the one-root rule), keep the halt (false message, blocks smoke).
- 2a: `sitemap_verification` unchanged; redirect details live only in halt context.
- No new outside proof beyond the recorded read-only call: the decision locks Bun's fetch mode, proven against Cloudflare's edge, not a `_redirects` setting. Standing dissent B recorded under Findings.
