# Network-wide slug draw

## Question

1. Where does a repeated pool-drawn URL slug get stopped? 1a (rec) at the draw: the plan preview excludes slugs other sites in the network already hold, the way it already excludes record ids and QA slugs, and pool building counts the slug need across sites so a short pool halts at pool build; 1b raise only the about pool's count at pool build; 1c add a cross-site URL check after planning.
2. Which page kinds? 2a (rec) every kind whose URL slug comes from a shared network pool: slug-pool kinds (about, service, blog_post and the rest drawn in `generate-sitemap.ts`) and `service_city` (neighborhoods); 2b about only.
3. What happens to networks already planned with repeats (dr-v-wellness-2026-11)? 3a (rec) nothing in the framework: kept sites keep their recorded sitemaps, and the operator re-plans or hand-edits; 3b a repair command that redraws slugs for unpurchased sites.

### Carries

- Signposts (forks/signposts.md, Taken): 2a reading-layer fix first, repair command only when no reading-layer fix exists and a named network is stuck now; 3a never fake difference, no new judge; 4a never widen what passes; 5a framework only, paid launches only when no recorded replay can prove the criterion.
- Operator Q1 asked in door pane t3k 2026-11-05 (O1 no paid runs, O2 at most 2 paid pool sessions), unanswered at charting. This chart is built under O1, which needs no approval.
- Intake #564 (INTAKE.md).

## Findings

Single slot (A), read 2026-11-05 at 49c5e2f7c6. better-than-training unless marked.

- `generate-sitemap.ts` `buildPages`: each slug-pool kind draws `drawWithoutReplacement(random, pool, count)` from `slug-pools/<page_kind>/<route_key>.json` with no exclusion; `service_city` draws from the geography's neighborhoods the same way. Within a site slugs are distinct; across sites nothing stops a repeat.
- `site-draws.ts` `previewSiteDraws` already carries network-wide exclusion for other draws: `excludedRecordIds` and `excludedQa*Slugs`, seeded from recorded peers and grown after each drawn site, passed to `generate-sitemap.ts` as `excluded_record_ids` and `excluded_qa`. Slug-pool and neighborhood draws have no such input.
- `build-pools.ts` `expectedFiles`: slug pools and neighborhoods use `put`, which keeps the largest single-site need; page records, QA questions, QA topics and QA geo scopes sum needs across sites. So a 2-slug about pool passes for 10 sites. The discover session already sizes pools from `POOL_COUNT_INSUFFICIENT` output (`subroutines/discovery/search-pools-citations.md` step 4), so a summed need reaches the session through existing machinery with no instruction change.
- `generate-sitemap.ts` already refuses a short pool at plan time (`SLUG_POOL_TOO_SMALL`, `NEIGHBORHOOD_POOL_TOO_SMALL`), so a filtered pool that runs short halts with an existing code.
- Fixture network: the four sites share no pool-drawn slug today (weave-manifest slugs; about slugs awards-and-recognition, licensed-bonded-and-insured, our-story, licenses-certifications-and-insurance), and fixture supply covers summed needs (about/default 22, neighborhoods albuquerque-nm 21, tucson-az 20; `00-network/pool-observations.json`). A draw that only replaces a pick another site holds, and otherwise consumes the random sequence as today, leaves every fixture sitemap and recording unchanged, so no re-record and no paid launch.
- Not counted (tooling outage at charting): the frozen bookstore fixture's slug supply against summed needs. `fixture-network-bookstore.test.ts` runs `build-pools.ts` on it and expects exit 0; the leaf design states the stop if it falls short.
- 3b would need fresh slugs for dr-v-wellness, whose frozen about pool holds 2; new slugs need a sourced pool session (paid) or hand-supplied values, and the network is client `.spec` (5a).

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. The plan preview carries one more network-wide exclusion: URL slugs of pool-drawn pages already held by recorded peers or by sites drawn earlier in config order, per page kind. `generate-sitemap.ts` takes it as an input beside `excluded_record_ids`. A pick that another site holds is replaced by a draw from the pool's remaining unheld values; a site whose picks collide with nothing consumes the random sequence exactly as today, so networks without repeats draw the same sitemaps. A pool too short after exclusion halts with the existing `SLUG_POOL_TOO_SMALL` or `NEIGHBORHOOD_POOL_TOO_SMALL`. `build-pools.ts` sums slug-pool and neighborhood needs across sites per file, as it already does for QA and page records, so a short pool halts `POOL_COUNT_INSUFFICIENT` at pool build. Decided by signposts 3a (the repeat is removed at the producer, no new judge) and 4a (nothing new passes; a short pool now halts where it repeated). Rejected 1b (fixes one kind, leaves the class), 1c (adds a check where the draw can make the repeat impossible).
- 2a. Every pool-drawn URL slug, slug-pool kinds and `service_city`. Reason: one mechanism, removing the class (systems thinking). Rejected 2b (the same repeat stays on service and blog pages and on same-city neighborhood pages).
- 3a. No framework repair. Already planned networks keep their recorded sitemaps; dr-v-wellness needs the operator's re-plan or hand edit. Reason: a redraw needs new sourced slugs (paid, excluded under the open Q1 O1) and touches client `.spec` (5a); the finite stock has a stated workaround, as #518 was ruled. Rejected 3b. Recorded for the operator in the pass-end line.
- Accepted cost: an existing network adding a site whose frozen pool is too short after exclusion halts instead of repeating a slug.
