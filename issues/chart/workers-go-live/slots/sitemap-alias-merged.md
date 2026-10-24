# Merged notes: sitemap-alias

Sources: A (door), [B](sitemap-alias-B.md), [C](sitemap-alias-C.md). 2026-10-21.

## Q1. Detecting a root that redirects to the other root

- 1a manual redirect (A,B,C): fetch roots with `redirect: "manual"`; a root is an alias only when its `Location`, resolved against the requested root URL with `URL.canParse` guarding a malformed value, equals the other root's full URL, and the other root itself answered 200. Classify from the pair already fetched, so the request count stays 2 (B,C). The target is verified as today.
- Redirect statuses: B and C bound it to 301/308. A: accept every redirect status Cloudflare `_redirects` emits (301, 302, 303, 307, 308). The bound comes from exact target-URL equality, not the status. Evidence: better-than-training, https://developers.cloudflare.com/workers/static-assets/redirects/ read 2026-10-21: "302 is used as the default status code"; redirects support 301, 302, 303, 307 and 308. So a plain `/sitemap-index.xml /sitemap.xml` line without a code serves 302, which a 301/308 bound would still halt.
- 1b default follow plus `response.url`: rejected. It hides the hop chain and cross-host round trips, and `redirected` cannot be set on a constructed `Response`, so the existing stubbed-fetch tests cannot reach the branch (B,C).
- 1c any redirect ending at a 200: rejected, it drops the exactly-one-root rule (A,B,C).
- 1d keep the halt: rejected, the message is false for this shape and it blocks smoke recording (A,B,C).
- Pitfalls: missing or unparseable `Location`, self-redirect, a 301/301 loop, other paths, query or fragment, other host, scheme or port all fall through to the existing `SITEMAP_HTTP_ERROR` with both statuses and the `Location` in context (B,C). An alias whose target is 404 or 500 reaches the existing halts unchanged (B,C).
- Chunks share `fetchSitemapResource`. A: one fetch rule for every sitemap URL (manual), so a redirecting chunk halts `SITEMAP_HTTP_ERROR` named in the handoff with one test; no mode flag. C offers a root-only redirect-mode parameter instead; B says do not change chunk behaviour silently.
- A measured, 2026-10-21, Bun 1.4.3: against a local `Bun.serve` 301, manual mode returns 301 with `Location: /sitemap.xml` and follow returns 200 `redirected: true`. Real read-only call: `fetch('https://developers.cloudflare.com/workers/static-assets/redirects', { redirect: 'manual' })` returned 307 with relative `Location: /workers/static-assets/redirects/`, server cloudflare, not followed.

## Q2. Evidence for an aliased root

- 2a unchanged `sitemap_verification` (A,B,C): the target's shape, URL and counts are the verified artifact; the schema has `additionalProperties: false` and no consumer reads an alias.
- 2b alias field: rejected, no consumer, three places to keep in agreement (B,C).
- Redirect details belong in halt context, not success evidence (B,C).

## Outside proof

- B: a disposable static Worker with the exact `_redirects` rule, read with Bun manual mode, before handoff.
- C: none; #351 observed the 301 with relative `Location` on the real site, and manual mode is local behaviour.
- A: the leaf adds no new outside operation; the GET already exists. The read-only real call above shows Bun manual mode against Cloudflare's edge returns the unfollowed 3xx with a relative `Location`.

## Unasked, both slots

- S7 (emdash-cms operations, 2026-09-29): an EmDash Worker served `sitemapindex` at `/sitemap.xml` with `/sitemap-index.xml` 404; the classifier calls that `flat` and requires `urlset`, so it would halt `SITEMAP_MALFORMED`. Shape from the XML container is a separate defect (B,C). A: outside both reports; record only.

## Where slots differ

1. Status set: A all five `_redirects` statuses; B, C 301/308.
2. Chunk fetches: A manual for all; C root-only parameter; B no silent change.
3. Outside proof: B yes; A, C no.
