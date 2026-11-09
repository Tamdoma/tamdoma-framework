# Brief: network-distinct-slugs

## What

When a satellite network is planned, each site's pool-drawn page URL slugs are excluded for every later site in the same network, per page kind. This covers the slug-pool kinds whose drawn value becomes the page's URL slug (about, service, blog_post and the others drawn in `generate-sitemap.ts`) and `service_city` (neighborhoods). `site-draws.ts` `previewSiteDraws` carries the exclusion, holding the slugs of recorded peers and of sites drawn earlier in config order. It passes them to `generate-sitemap.ts` as an input beside `excluded_record_ids` and `excluded_qa`.

A pick that another site holds is replaced by a draw from the pool's remaining unheld values. A site whose picks collide with nothing consumes the random sequence exactly as it does today, so networks without repeats keep the same sitemaps. A pool that is too short after exclusion halts with the existing `SLUG_POOL_TOO_SMALL` or `NEIGHBORHOOD_POOL_TOO_SMALL`.

`build-pools.ts` sizes the same slug-pool files and each geography's neighborhoods file by the sum of every site's need, as it already does for QA pools and page records. Before a network's first completed plan, a short pool halts at pool build with `POOL_COUNT_INSUFFICIENT` and in `--check` with `FROZEN_POOLS_INVALID`, each naming the size and need. Recorded-network maintenance keeps its existing path. (A,B)

Networks already planned keep their recorded sitemaps. A page already in a site's recorded sitemap keeps its slug even when a peer repeats it, so update cycles and dilutor swaps on such a network keep working. Only picks that are not yet recorded are subject to the exclusion. (A,B)

## Why

Tamdoma/tamdoma-framework#564: in `dr-v-wellness-2026-11`, a 2-slug about pool gave 10 sites only `/our-mission/` and `/description-and-history/`. Every check passed it. The sitemap draw has no cross-site exclusion for slug pools or neighborhoods (`generate-sitemap.ts` `buildPages`). `build-pools.ts` `expectedFiles` sizes those files to the largest single-site need, so the short pool passed pool build. A repeated URL path is a cross-site footprint on a network about to be bought and deployed.

## Done-criteria

1. Planning a network whose sites draw from one slug-pool file never gives a newly drawn page a URL slug that another site already holds for the same page kind. Recorded peers' slugs are excluded as well as those of sites drawn earlier in the same run. (A,B) The same holds for `service_city` slugs drawn from one geography's neighborhoods. `previewSiteDraws` and `network-plan.ts` give the same draws for the same inputs.
2. A network whose sites' picks collide with nothing gets the same sitemaps as before the change. The plumbing fixture network's plan outputs stay byte-identical to the recorded baseline.
3. When a slug-pool file or neighborhoods file holds fewer unheld values than a site needs, planning halts with `SLUG_POOL_TOO_SMALL` or `NEIGHBORHOOD_POOL_TOO_SMALL` naming the file, instead of repeating a slug.
4. Before a network's first completed plan, the pool build halts `POOL_COUNT_INSUFFICIENT` (file, have, need) and `build-pools.ts --check` halts `FROZEN_POOLS_INVALID` (file, size, need) when a slug-pool file whose values become URL slugs, or a geography's neighborhoods file, holds fewer values than the summed need of every site drawing from it. A pool that meets the summed need passes both. A slug need for a page kind whose URL slug comes from another pool keeps today's sizing. A recorded network's check keeps its existing path. (A,B)
5. A network with a 2-slug about pool and 10 sites, the #564 case, halts at pool build instead of planning repeated about slugs.
6. On a network whose recorded sitemaps already repeat a pool-drawn slug across sites, an update cycle that re-plans an affected site keeps every recorded page's slug. It halts neither `PLAN_DRIFT` nor a pool-size halt because of the exclusion, and recorded dilutor swaps still apply. (A,B)
