# Cache proof report — probe-20261019-cache-proof-2

Run 2026-10-19T15:24:50.187Z to 2026-10-19T15:28:33.950Z. Measured from the operator's colo on workers.dev; results are per-location.

## Route verdicts (maxAge 300, swr 86400)

| Route | Verdict | Failing edits | Stale pages |
|---|---|---|---|

Keep maxAge 300 and swr 86400 for every route. No lifetime increase is authorized by this proof; failing shared dependencies block eligibility.

`/cache-control` carries no verdict (control route); `/sitemap.xml` is measured only.

## Known gaps

- G1 redirects: writes purge no edge entry and other isolates keep old rules up to ~30 s with refill of the old page. Upstream offer: coherent redirect rule invalidation with edge purge.
- G5 menus: a linked entry's slug change does not purge menu tags. Upstream offer: collection tags on the core menu hint.
- Provider ignores the `cache.purge` result. Upstream offer: `@astrojs/cloudflare dist/cache/provider.js:49`.

## P1 rows

| Edit | Affected | Edit visible within s | Unaffected HIT |
|---|---|---|---|

## Criteria

```json
{}
```
