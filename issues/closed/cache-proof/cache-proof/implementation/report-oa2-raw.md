# Cache proof report — probe-20261019-cache-proof-3

Run 2026-10-19T15:35:41.802Z to 2026-10-19T16:05:36.664Z. Measured from the operator's colo on workers.dev; results are per-location.

## Route verdicts (maxAge 300, swr 86400)

| Route | Verdict | Failing edits | Stale pages |
|---|---|---|---|
| `/` | fail | menu, slug_change | — |
| `/about` | fail | menu, slug_change | /about |
| `/locations/north-town` | fail | menu, slug_change | /locations/north-town |
| `/locations/south-town` | fail | menu, slug_change | /locations/south-town |
| `/spring-sale` | fail | menu, slug_change | /spring-sale |
| `/spring-sale/v/alt` | fail | menu, slug_change | /spring-sale/v/alt |
| `/blog/cp-post-mvfffg84` | fail | menu, slug_change | — |
| `/blog/cp-sched-mvffm02w` | fail | menu, slug_change | — |
| `/cp-redirect` | fail | redirect_delete | /cp-redirect |

Keep maxAge 300 and swr 86400 for every route. No lifetime increase is authorized by this proof; failing shared dependencies block eligibility.

`/cache-control` carries no verdict (control route); `/sitemap.xml` is measured only.

## Known gaps

- G1 redirects: writes purge no edge entry and other isolates keep old rules up to ~30 s with refill of the old page. Upstream offer: coherent redirect rule invalidation with edge purge.
- G5 menus: a linked entry's slug change does not purge menu tags. Upstream offer: collection tags on the core menu hint.
- Provider ignores the `cache.purge` result. Upstream offer: `@astrojs/cloudflare dist/cache/provider.js:49`.

## P1 rows

| Edit | Affected | Edit visible within s | Unaffected HIT |
|---|---|---|---|
| save | /about | 1 | true |
| offer_save | /spring-sale /spring-sale/v/alt | 1 | true |
| create | /blog/cp-post-mvfffg84 | 0 | true |
| publish | /blog/cp-post-mvfffg84 | 0 | true |
| save | /blog/cp-post-mvfffg84 | 1 | true |
| delete | /blog/cp-post-mvfffg84 | 1 | true |
| menu | /about /locations/north-town /locations/south-town /spring-sale /spring-sale/v/alt | > bound | true |
| settings | /about /locations/north-town /locations/south-town /spring-sale /spring-sale/v/alt | 3 | true |
| slug_change | /locations/north-town /about /locations/south-town /spring-sale /spring-sale/v/alt | > bound | true |
| scheduled | /blog/cp-sched-mvffm02w | 128 | true |
| redirect_create | /cp-redirect | 32 | false |
| redirect_change | /cp-redirect | 0 | false |
| redirect_delete | /cp-redirect | 310 | false |

## Criteria

```json
{
  "c1": {
    "status": "fail",
    "missing_edits": [],
    "required_edits_without_visible_bound": [],
    "stale_edits": [
      "menu",
      "slug_change"
    ],
    "unaffected_failures": [
      "redirect_create:/about",
      "redirect_change:/about",
      "redirect_delete:/about"
    ]
  },
  "c2": {
    "status": "pass",
    "missing_refills": [],
    "observed_stale_or_updating": true,
    "purge_statuses": [
      "MISS",
      "HIT"
    ],
    "expiry_statuses": [
      "UPDATING",
      "UPDATING",
      "HIT"
    ]
  },
  "c3": {
    "status": "fail",
    "incomplete_families": [],
    "missing_families": [
      "/"
    ],
    "reconstructed_families": []
  },
  "c4": {
    "status": "pass",
    "missing_verdicts": [],
    "recorded_gaps": [
      "/: menu,slug_change",
      "/about: menu,slug_change",
      "/locations/north-town: menu,slug_change",
      "/locations/south-town: menu,slug_change",
      "/spring-sale: menu,slug_change",
      "/spring-sale/v/alt: menu,slug_change",
      "/blog/cp-post-mvfffg84: menu,slug_change",
      "/blog/cp-sched-mvffm02w: menu,slug_change",
      "/cp-redirect: redirect_delete"
    ]
  }
}
```
