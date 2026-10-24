# Cache proof report — probe-20261019-cache-proof-4

Run 2026-10-19T16:12:21.104Z to 2026-10-19T16:37:11.577Z. Measured from the operator's colo on workers.dev; results are per-location.

## Route verdicts (maxAge 300, swr 86400)

| Route | Verdict | Failing edits | Stale pages |
|---|---|---|---|
| `/` | fail | menu, slug_change | / |
| `/about` | fail | menu, slug_change | /about |
| `/locations/north-town` | fail | menu, slug_change | /locations/north-town |
| `/locations/south-town` | fail | menu, slug_change | /locations/south-town |
| `/spring-sale` | fail | menu, slug_change | /spring-sale |
| `/spring-sale/v/alt` | fail | menu, slug_change | /spring-sale/v/alt |
| `/blog/cp-post-mvfgqrbs` | fail | menu, slug_change | — |
| `/blog/cp-sched-mvfgxn43` | fail | menu, slug_change | — |
| `/cp-redirect` | pass | — | — |

Keep maxAge 300 and swr 86400 for every route. No lifetime increase is authorized by this proof; failing shared dependencies block eligibility.

`/cache-control` carries no verdict (control route); `/sitemap.xml` is measured only.

## Known gaps

- G1 redirects: writes purge no edge entry and other isolates keep old rules up to ~30 s with refill of the old page. Upstream offer: coherent redirect rule invalidation with edge purge.
- G5 menus: a linked entry's slug change does not purge menu tags. Upstream offer: collection tags on the core menu hint.
- Provider ignores the `cache.purge` result. Upstream offer: `@astrojs/cloudflare dist/cache/provider.js:49`.

## P1 rows

| Edit | Affected | Edit visible within s | Unaffected HIT |
|---|---|---|---|
| save | /about | 7 | true |
| offer_save | /spring-sale /spring-sale/v/alt | 3 | true |
| create | /blog/cp-post-mvfgqrbs | 0 | true |
| publish | /blog/cp-post-mvfgqrbs | 0 | true |
| save | /blog/cp-post-mvfgqrbs | 1 | true |
| delete | /blog/cp-post-mvfgqrbs | 2 | true |
| menu | / /about /locations/north-town /locations/south-town /spring-sale /spring-sale/v/alt | > bound | true |
| settings | / /about /locations/north-town /locations/south-town /spring-sale /spring-sale/v/alt | 7 | true |
| slug_change | /locations/north-town / /about /locations/south-town /spring-sale /spring-sale/v/alt | > bound | true |
| scheduled | /blog/cp-sched-mvfgxn43 | 127 | true |
| redirect_create | /cp-redirect | 0 | true |
| redirect_change | /cp-redirect | 7 | true |
| redirect_delete | /cp-redirect | 2 | true |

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
      "redirect_change:/about"
    ]
  },
  "c2": {
    "status": "pass",
    "missing_refills": [],
    "observed_stale_or_updating": true,
    "purge_statuses": [
      "HIT",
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
    "status": "pass",
    "incomplete_families": [],
    "missing_families": [],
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
      "/blog/cp-post-mvfgqrbs: menu,slug_change",
      "/blog/cp-sched-mvfgxn43: menu,slug_change"
    ]
  }
}
```

## Waiver and provenance

This is the live OA3 artifact (`probe-20261019-cache-proof-4`), the only run with the fully repaired capture. c2, c3, c4 proved live. c1 is red on one read: `redirect_change`'s post-poll unaffected pair showed age 0→0 on a copy warmed seconds earlier — age granularity, not a purge. **Operator waiver W1 (2026-10-19, "Waive the c1 and let's merge it")** accepts criterion 1 on this artifact as is. The repaired capture — immediate post-write pair reads with repopulation detection, commit `153a5267f` — ships unproven live; the readiness grant permits no further pass.

Redirect delete timing was non-deterministic across passes (~310 s, ~2 s): `/cp-redirect` passed here because the edge propagated the delete before expiry. Earlier raw runs (`report-run1-raw`, `report-run2-raw`, `report-oa1-raw`, `report-oa2-raw`, `report-oa3-raw`) are retained for audit.
