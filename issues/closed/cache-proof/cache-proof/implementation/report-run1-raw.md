# Cache proof report — probe-20261019-cache-proof-1

Run 2026-10-19T07:53:27.622Z to 2026-10-19T08:19:48.194Z. Measured from the operator's colo on workers.dev; results are per-location.

## Route verdicts (maxAge 300, swr 86400)

| Route | Verdict | Failing edits | Stale pages |
|---|---|---|---|
| `/` | fail | menu, slug_change | /, /locations/north-town |
| `/about` | pass | — | — |
| `/locations/north-town` | fail | menu, slug_change | /, /locations/north-town |
| `/locations/south-town` | pass | — | — |
| `/spring-sale` | fail | offer_save | /spring-sale/v/base |
| `/spring-sale/v/alt` | fail | offer_save | /spring-sale/v/base |
| `/spring-sale/v/base` | fail | offer_save | /spring-sale/v/base |
| `/blog/cp-post-mveyx9eq` | pass | — | — |
| `/blog/cp-sched-mvez6q2t` | pass | — | — |
| `/cp-redirect` | pass | — | — |

`/cache-control` carries no verdict (control route); `/sitemap.xml` is measured only.

## Known gaps

- G1 redirects: writes purge no edge entry and other isolates keep old rules up to ~30 s with refill of the old page. Upstream offer: coherent redirect rule invalidation with edge purge.
- G5 menus: a linked entry's slug change does not purge menu tags. Upstream offer: collection tags on the core menu hint.
- Provider ignores the `cache.purge` result. Upstream offer: `@astrojs/cloudflare dist/cache/provider.js:49`.

## P1 rows

| Edit | Affected | Edit visible within s | Unaffected HIT |
|---|---|---|---|
| save | /about | 3 | true |
| offer_save | /spring-sale /spring-sale/v/alt /spring-sale/v/base | > bound | true |
| create | /blog/cp-post-mveyx9eq | 0 | true |
| publish | /blog/cp-post-mveyx9eq | 0 | true |
| save | /blog/cp-post-mveyx9eq | 1 | true |
| delete | /blog/cp-post-mveyx9eq | 1 | true |
| menu | / /locations/north-town | > bound | true |
| settings | / /about | 3 | true |
| slug_change | /locations/north-town / | > bound | true |
| scheduled | /blog/cp-sched-mvez6q2t | 97 | true |
| redirect_create | /cp-redirect | 7 | true |
| redirect_change | /cp-redirect | 23 | true |
| redirect_delete | /cp-redirect | 310 | false |

## Criteria

```json
{
  "c1": {
    "status": "fail",
    "missing_edits": [],
    "stale_edits": [
      "offer_save",
      "menu",
      "slug_change"
    ],
    "unaffected_failures": [
      "scheduled",
      "redirect_delete"
    ]
  },
  "c2": {
    "status": "pass",
    "observed_stale_or_updating": true,
    "purge_statuses": [
      "MISS"
    ],
    "expiry_statuses": [
      "UPDATING",
      "UPDATING"
    ]
  },
  "c3": {
    "status": "fail",
    "incomplete_families": [
      "/locations/[slug]",
      "sitemap",
      "/locations/south-town",
      "/sitemap.xml"
    ]
  },
  "c4": {
    "status": "pass",
    "missing_verdicts": [],
    "recorded_gaps": [
      "/: menu,slug_change",
      "/locations/north-town: menu,slug_change",
      "/spring-sale: offer_save",
      "/spring-sale/v/alt: offer_save",
      "/spring-sale/v/base: offer_save"
    ]
  }
}
```
