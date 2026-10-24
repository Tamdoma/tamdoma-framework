# Cache proof report — probe-20261019-cache-proof-1

Run 2026-10-19T08:23:57.396Z to 2026-10-19T08:50:14.293Z. Measured from the operator's colo on workers.dev; results are per-location.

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
| `/blog/cp-post-mvezzurl` | pass | — | — |
| `/blog/cp-sched-mvf091hg` | pass | — | — |
| `/cp-redirect` | pass | — | — |

`/cache-control` carries no verdict (control route); `/sitemap.xml` is measured only.

## Known gaps

- G1 redirects: writes purge no edge entry and other isolates keep old rules up to ~30 s with refill of the old page. Upstream offer: coherent redirect rule invalidation with edge purge.
- G5 menus: a linked entry's slug change does not purge menu tags. Upstream offer: collection tags on the core menu hint.
- Provider ignores the `cache.purge` result. Upstream offer: `@astrojs/cloudflare dist/cache/provider.js:49`.

## P1 rows

| Edit | Affected | Edit visible within s | Unaffected HIT |
|---|---|---|---|
| save | /about | 1 | true |
| offer_save | /spring-sale /spring-sale/v/alt /spring-sale/v/base | > bound | true |
| create | /blog/cp-post-mvezzurl | 0 | true |
| publish | /blog/cp-post-mvezzurl | 0 | true |
| save | /blog/cp-post-mvezzurl | 1 | true |
| delete | /blog/cp-post-mvezzurl | 1 | true |
| menu | / /locations/north-town | > bound | true |
| settings | / /about | 3 | true |
| slug_change | /locations/north-town / | > bound | true |
| scheduled | /blog/cp-sched-mvf091hg | 127 | true |
| redirect_create | /cp-redirect | 7 | true |
| redirect_change | /cp-redirect | 22 | false |
| redirect_delete | /cp-redirect | 310 | false |

## Criteria

```json
{
  "c1": {
    "status": "fail",
    "missing_edits": [],
    "required_edits_without_visible_bound": [
      "offer_save"
    ],
    "stale_edits": [
      "offer_save",
      "menu",
      "slug_change"
    ],
    "unaffected_failures": [
      "redirect_change:/about",
      "redirect_delete:/about"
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
    "status": "pass",
    "incomplete_families": []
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
