# Team Backlink Audit Report

## Audit Header

Site: fixture-heating.test

Run: 2026-10-14T00-00-00Z

Prior run: 2026-10-13T00-00-00Z

Manifest: seo/fixture-heating.test/backlink-pulls/2026-10-14T00-00-00Z/manifest.json

Input source: ahrefs-api

## Executive Summary

This is the second run for fixture-heating.test and the first with a prior pack to compare against. One new upload line, domain:spam-src-101.test, joins the disavow file: Ahrefs marks the link as spam and the toxic-link tiering puts it in Tier 3 [ahrefs-is-spam-field] [toxicity-tier-3]. spam-src-100.test, flagged last run, was not seen in this window. That absence is not evidence the host is clean. Branded anchors now cover 0.1667 of referring domains against 0.1798 last run [us-6285999]. The July 2022 target surge and the December 2022 fixture-rival-test surge both persist [us-8407231]. Two clusters changed identity: ac repair gained a second anchor and heating repair is new for the target. Both are unavailable in service-page coverage because their candidate pages were marked unclear.

## Scope and Inputs

| input | value |
|---|---|
| target links | 61 |
| target referring domains | 61 |
| target anchor rows | 45 |
| competitor pulls rebuilt | fixture-rival-test, fixture-rival-two-test |
| fixture-rival-test links / anchor rows | 30 / 31 |
| fixture-rival-two-test links / anchor rows | 3 / 4 |
| toxicity window (days) | 90 |
| disavow justification | justified (manual-action) |
| shared technical pack | .spec/shared/deliverables/seo/technical-seo-audit/fixture-heating.test |
| cluster taxonomy source | analyst |
| prior pack | .spec/shared/deliverables/seo/backlink-portfolio-audit/fixture-heating.test (run 2026-10-13T00-00-00Z) |

Competitor brand names come from manifest.competitor_brands and were reused from target-vocabulary.yaml without new extraction: fixture-rival-two.test (operator); fixture-rival.test (extracted from competitor anchor: "Fixture Rival heating service").

## Diff vs Prior Run

Compared run 2026-10-14T00-00-00Z against prior pack run 2026-10-13T00-00-00Z.

Bucket distribution (referring domains):

| bucket | current | prior | delta |
|---|---|---|---|
| branded | 15 | 16 | -1 |
| naked_url | 34 | 34 | 0 |
| exact_match | 23 | 21 | 2 |
| generic | 10 | 10 | 0 |
| other_spam | 8 | 8 | 0 |
| total | 90 | 89 | 1 |

Brand share: 0.1667 now, 0.1798 prior, delta -0.0131. The prior pack is schema_version 2, so both sides count brand share the same way [us-6285999].

Cluster shape (link_count from cluster.csv; null means the signature is absent on that side):

| cluster_signature | label | current | prior | delta |
|---|---|---|---|---|
| 01013a7f9a9d412629aa441648c2e4f756e4ad3e | heat pump | 4 | 4 | 0 |
| 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | generator | None | 1 | None |
| 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | ac repair | 2 | None | None |
| 437acec60aba16e8d888e35d9397ecd527156489 | ductless mini split | 1 | 1 | 0 |
| 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | heating repair | 2 | None | None |
| 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | ac repair | None | 1 | None |
| 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | hvac maintenance | 6 | 6 | 0 |
| d0e7967c903fbae17866768093d659b015c55e56 | cooling | 5 | 5 | 0 |
| fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | plumbing | 1 | 1 | 0 |

Added signatures: 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e (ac repair), 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 (heating repair). Removed signatures: 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b (generator), 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 (ac repair). The ac repair label now carries the anchor "Lakeside HVAC, AC Repair & House Generators" as well, so its signature changed, and the old generator signature no longer appears.

Surge clusters: 0 new, 0 resolved, 2 persisting (target window 2022-07-04 to 2022-07-17; fixture-rival-test window 2022-12-16 to 2022-12-29) [us-8407231].

Toxic tail: new flagged spam-src-101.test; no longer flagged spam-src-100.test; persistent none. No longer flagged means the host was not seen in this window. It is not evidence the host is clean [toxicity-tier-3].

Service-page coverage states:

| cluster_signature | label | current_state | prior_state | changed |
|---|---|---|---|---|
| 01013a7f9a9d412629aa441648c2e4f756e4ad3e | heat pump | covered | covered | false |
| 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | generator | unavailable | zero | false |
| 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | ac repair | unavailable | unavailable | false |
| 437acec60aba16e8d888e35d9397ecd527156489 | ductless mini split | one | one | false |
| 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | heating repair | unavailable | unavailable | false |
| 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | ac repair | unavailable | unavailable | false |
| 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | hvac maintenance | covered | covered | false |
| d0e7967c903fbae17866768093d659b015c55e56 | cooling | covered | covered | false |
| fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | plumbing | covered | covered | false |

Competitor benchmark rows:

| metric | target current | target prior | target delta | median current | median prior | median delta |
|---|---|---|---|---|---|---|
| branded_share_vs_competitor_median | 0.1667 | 0.1798 | -0.0131 | 0.2747 | 0.2748 | -0.0001 |
| exact_match_share_vs_competitor_median | 0.2556 | 0.236 | 0.0196 | 0.0294 | 0.0304 | -0.001 |
| naked_url_share_vs_competitor_median | 0.3778 | 0.382 | -0.0042 | 0.1364 | 0.1364 | 0 |
| target_only_clusters | 4 | 5 | -1 | 0 | 0.5 | -0.5 |
| zero_coverage_clusters | 0 | 1 | -1 | 0 | 0.5 | -0.5 |

## Anchor Bucket Distribution

| bucket | anchor rows | referring domains | share of referring domains |
|---|---|---|---|
| branded | 9 | 15 | 0.1667 |
| naked-url | 5 | 34 | 0.3778 |
| exact-match | 16 | 23 | 0.2556 |
| generic | 7 | 10 | 0.1111 |
| other-spam | 8 | 8 | 0.0889 |

Total referring domains across anchor rows: 90.

## Exact-match Cluster Map

| cluster_id | cluster_signature | link_count | member anchors |
|---|---|---|---|
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | 2 | cliffside fs home heating ac repair services comfort\|lakeside hvac ac repair house generators |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic\|air conditioning replacement\|cooling your home with central air conditioner\|turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | ductless mini split ac unit comfort |
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 24 7 heat pump service in maplewood springfield fs call now\|heat pump services |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | 2 | furnace repair springfield fs |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | furnace maintenance\|maintenance agreement\|spring hvac maintenance checklist comfort |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | tankless water heaters services in maplewood fs |

## Competitor Benchmark

Legacy benchmark shape with 2 competitors. Counts are referring domains per bucket.

| bucket | target | fixture-rival-test | fixture-rival-two-test |
|---|---|---|---|
| branded | 15 | 1 | 6 |
| naked_url | 34 | 0 | 3 |
| exact_match | 23 | 15 | 0 |
| generic | 10 | 3 | 2 |
| other_spam | 8 | 236 | 0 |
| total | 90 | 255 | 11 |

Benchmark rows from competitor-benchmark.csv:

| metric | target | competitor median |
|---|---|---|
| branded_share_vs_competitor_median | 0.1667 | 0.2747 |
| naked_url_share_vs_competitor_median | 0.3778 | 0.1364 |
| exact_match_share_vs_competitor_median | 0.2556 | 0.0294 |
| zero_coverage_clusters | 0 | 0 |
| target_only_clusters | 4 | 0 |

Cluster shape (referring domains on exact-match anchors per cluster):

| cluster | target | fixture-rival-test | fixture-rival-two-test |
|---|---|---|---|
| AC Repair | 2 | 0 | 0 |
| Cooling | 5 | 4 | 0 |
| Ductless Mini-Split | 1 | 0 | 0 |
| HVAC Maintenance | 6 | 0 | 0 |
| Heat Pump | 4 | 0 | 0 |
| Heating Repair | 2 | 1 | 0 |
| Plumbing | 1 | 2 | 0 |

No cluster has competitor links without target links this run. Clusters with target links only: AC Repair, Ductless Mini-Split, HVAC Maintenance, Heat Pump. fixture-rival-test has 236 of 255 referring domains on anchors in the other spam bucket, so its share figures sit far from the target's.

## Patent-bound Signals

| detector | pattern | severity | scope | citation | finding_id |
|---|---|---|---|---|---|
| patent-surge-detection | inbound link surge | critical | fixture-rival-test | [us-8407231] [us-8577893] | f62c65af4b258f6633cbf9f8a744a588203aaea1 |
| patent-surge-detection | no surge detected | info | fixture-rival-two-test | [us-8407231] [us-8577893] | f05bbbe5fa4efa72807d7d0f9ae715735359a813 |
| patent-surge-detection | inbound link surge | critical | target | [us-8407231] [us-8577893] | f8987d51fec972df3aa8f902947eed23f9176983 |
| patent-branded-share | branded share distribution | info | fixture-rival-test | [us-6285999] | 416a2e5ed144af02d50bf3741ba4c878abeb74de |
| patent-branded-share | branded share distribution | info | fixture-rival-two-test | [us-6285999] | 4a80346b77ca838e3a72cd26248b86549e43bd5d |
| patent-branded-share | branded share distribution | info | target | [us-6285999] | 77ba8ba201cfd36aab60b831fe8e6b69cbb270b3 |

The context fingerprint and source topicality detectors emitted no findings. See their sections below.

Branded share per scope:

| scope | branded rows | legitimate rows | branded_share (referring domains) | editorial_citation_gap | citation |
|---|---|---|---|---|---|
| fixture-rival-test | 1 | 10 | 0.0039 | -6 | [us-6285999] |
| fixture-rival-two-test | 2 | 4 | 0.5455 | 1 | [us-6285999] |
| target | 9 | 37 | 0.1667 | -12 | [us-6285999] |

The target branded_share of 0.1667 matches analysis/shares.json. It is context only, and the patent sets no anchor mix [us-6285999].

Source topicality: the pull carries no source text fields on referring-domain or link rows, so no exact-match anchor could be scored and the detector flagged nothing [us-7603345] [us-10235423].

## Service-page Coverage

| cluster_id | coverage_status | service_page_count | crawl_date | pages or unavailable_reason |
|---|---|---|---|---|
| heat pump | covered | 3 | 2026-04-20T11-40-45Z | https://fixture-heating.test/hvac/heat-pumps/ https://fixture-heating.test/hvac/heat-pumps/installation/ https://fixture-heating.test/hvac/heat-pumps/repair/ |
| ac repair | unavailable | 0 | 2026-04-20T11-40-45Z | unclear-mark:https://fixture-heating.test/air-conditioning/repair/ |
| ductless mini split | one | 1 | 2026-04-20T11-40-45Z | https://fixture-heating.test/air-conditioning/ductless-mini-splits/ |
| heating repair | unavailable | 0 | 2026-04-20T11-40-45Z | unclear-mark:https://fixture-heating.test/heating/furnaces/repair/;unclear-mark:https://fixture-heating.test/heating/repair/ |
| hvac maintenance | covered | 3 | 2026-04-20T11-40-45Z | https://fixture-heating.test/air-conditioning/maintenance/ https://fixture-heating.test/heating/maintenance/ https://fixture-heating.test/hvac/maintenance-program/ |
| cooling | covered | 7 | 2026-04-20T11-40-45Z | https://fixture-heating.test/air-conditioning/ https://fixture-heating.test/air-conditioning/air-handler-repair/ https://fixture-heating.test/air-conditioning/ductless-mini-splits/ https://fixture-heating.test/air-conditioning/emergency/ https://fixture-heating.test/air-conditioning/installation/ https://fixture-heating.test/air-conditioning/maintenance/ https://fixture-heating.test/air-conditioning/repair/ |
| plumbing | covered | 2 | 2026-04-20T11-40-45Z | https://fixture-heating.test/water-heaters/ https://fixture-heating.test/water-heaters/repair/ |

Both unavailable clusters come from analyst unclear marks. https://fixture-heating.test/air-conditioning/repair/ splits the ac repair phrase across two path segments. https://fixture-heating.test/heating/repair/ and https://fixture-heating.test/heating/furnaces/repair/ do the same for heating repair. The counting rule cannot decide whether these pages serve their clusters.

Matched pages that failed the live page rule:

- heat pump: fix this page: https://fixture-heating.test/how-do-i-know-if-my-heat-pump-is-working-properly/ (status 301, Non-Indexable)
- heat pump: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/Heat-Pump-XL18i-259x300-2.png (status 200, Indexable)
- heat pump: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/Pros-and-Cons-of-Ductless-Mini-Split-Heat-Pumps-1024x748-1.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/garrisonville-heating-air-conditioning-repair-300x200-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/hartwood-heating-air-conditioning-repair-300x200-1.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/hartwood-heating-air-conditioning-repair-300x200-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/heating-ac-repair-service-bowling-green-va-300x199-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/heating-ac-repair-service-in-corbinva-200x300-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/heating-ac-repair-service-in-locust-grove-222x300-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/heating-ac-repair-service-in-ruther-glenva-225x300-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/heating-ac-repair-service-in-staffordva-300x200-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/port-royal-heating-air-conditioning-repair-300x240-1.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/rappahannock-academy-heating-air-conditioning-repair-300x200-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/richardsville-heating-air-conditioning-repair-1.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/sealston-heating-air-conditioning-repair-300x161-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/spotsylvania-heating-air-conditioning-repair-1.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/sumerduck-heating-air-conditioning-repair-300x199-2.jpg (status 200, Indexable)
- ac repair: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/woodford-heating-air-conditioning-repair-300x232-2.jpg (status 200, Indexable)
- ductless mini split: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/ductless-hvac-and-indoor-air-quality-1024x683-3.jpg (status 200, Indexable)
- ductless mini split: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/ductless-hvac-installation-costs-1024x683-3.jpg (status 200, Indexable)
- ductless mini split: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/ductless-hvac-zoning-1024x683-3.jpg (status 200, Indexable)
- ductless mini split: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/Maintenance-Tips-for-Prolonging-the-Lifespan-of-Your-Ductless-HVAC-System-1.jpg (status 200, Indexable)
- ductless mini split: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/Pros-and-Cons-of-Ductless-Mini-Split-Heat-Pumps-1024x748-1.jpg (status 200, Indexable)
- heating repair: fix this page: https://fixture-heating.test/furnace-repair-vs-furnace-replacement-whats-right-choice/ (status 301, Non-Indexable)
- hvac maintenance: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/heater-maintenance-fredericksburg-va-300x200-2.jpg (status 200, Indexable)
- hvac maintenance: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/hvac-maintenance-programs-fredericksburg-va-300x203-2.jpg (status 200, Indexable)
- hvac maintenance: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/Maintenance-Tips-for-Prolonging-the-Lifespan-of-Your-Ductless-HVAC-System-1.jpg (status 200, Indexable)
- hvac maintenance: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/the-benefits-of-regular-air-conditioning-maintenance-1024x683-1.jpg (status 200, Indexable)
- hvac maintenance: fix this page: https://fixture-heating.test/wp-content/uploads/2025/11/Maintenance-check-on-an-HVAC-unit.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/air-conditioners/ (status 301, Non-Indexable)
- cooling: fix this page: https://fixture-heating.test/air-conditioners/installation/ (status 301, Non-Indexable)
- cooling: fix this page: https://fixture-heating.test/hvac-services/geothermal-heating-cooling/ (status 301, Non-Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/smush-webp/2024/04/Mitsubishi-Heating-and-Cooling-1-300x128.png.webp (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/1_6-basic-air-conditioning-components-you-should-know-1024x684-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/4-types-of-air-conditioning-systems-1024x925-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/6-Best-Commercial-Grade-Air-Conditioner-1024x703-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/air-conditioning-makes-clicking-1024x732-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/Do-Air-Conditioners-Dehumidify-1024x683-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/energy-saving-tips-for-your-air-conditioning-system-1024x768-3.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/garrisonville-heating-air-conditioning-repair-300x200-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/hartwood-heating-air-conditioning-repair-300x200-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/hartwood-heating-air-conditioning-repair-300x200-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/how-to-choose-the-right-size-air-conditioner-for-your-home-1024x808-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/how-to-lower-the-cooling-bills-for-your-business-1024x683-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/port-royal-heating-air-conditioning-repair-300x240-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/rappahannock-academy-heating-air-conditioning-repair-300x200-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/richardsville-heating-air-conditioning-repair-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/sealston-heating-air-conditioning-repair-300x161-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/spotsylvania-heating-air-conditioning-repair-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/sumerduck-heating-air-conditioning-repair-300x199-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/the-benefits-of-regular-air-conditioning-maintenance-1024x683-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/what-causes-an-air-conditioner-to-freeze-up.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/what-factors-affect-air-conditioning-efficiency-300x201-1.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/woodford-heating-air-conditioning-repair-300x232-2.jpg (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/xl16i-air-conditioners-lg-1.png (status 200, Indexable)
- cooling: fix this page: https://fixture-heating.test/wp-content/uploads/2025/10/Tools-on-an-air-conditioner-for-repair.jpg (status 200, Indexable)
- plumbing: fix this page: https://fixture-heating.test/wp-content/uploads/2024/04/State-Water-Heater-300x84-2.png (status 200, Indexable)

## Context Fingerprint Findings

Only 2 target link rows carry both snippet fields, below the 5 rows a cluster needs. fixture-rival-test has 28 rows with both snippets, but 27 of them repeat the same tokens, so those tokens exceed the rare token cutoff and no row pair shares 3 rare tokens. fixture-rival-two-test has no snippet rows. No finding was emitted [us-8577893].

## Link Surge Findings

| scope | window_start | window_end | window_link_count | lookback median daily | surge_ratio | severity | pattern | citation |
|---|---|---|---|---|---|---|---|---|
| fixture-rival-test | 2022-12-16 | 2022-12-29 | 25 | 0 | Infinity | critical | inbound link surge | [us-8407231] [us-8577893] |
| fixture-rival-two-test | 2024-11-05 | 2024-11-18 | 1 | 0 | Infinity | info | no surge detected | [us-8407231] [us-8577893] |
| target | 2022-07-04 | 2022-07-17 | 18 | 0 | Infinity | critical | inbound link surge | [us-8407231] [us-8577893] |

Target daily counts: 1, 0, 0, 5, 2, 0, 1, 2, 0, 0, 0, 2, 3, 2. fixture-rival-test daily counts: 17, 4, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0. Each 90-day lookback median is 0, so surge_ratio is unbounded. The patent sets no velocity threshold for manipulation, so these are review signals and do not by themselves justify disavow [us-8407231].

Target window evidence rows:

| first_seen | source URL | anchor | link type |
|---|---|---|---|
| 2022-07-04T11:07:23Z | https://src-065.test/ |  | image |
| 2022-07-07T06:56:00Z | https://src-064.test/ |  | image |
| 2022-07-07T07:13:28Z | https://src-065.test/category/Cliffside-fs/ |  | image |
| 2022-07-07T07:34:59Z | https://src-065.test/ |  | image |
| 2022-07-07T09:38:17Z | https://src-073.test/ | Fixture Heat Logo (1) | image |
| 2022-07-07T14:49:09Z | https://src-065.test/page/2/ |  | image |
| 2022-07-08T02:44:25Z | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ |  | image |
| 2022-07-08T13:59:44Z | https://src-065.test/tag/murder/ |  | image |
| 2022-07-10T19:37:05Z | https://src-064.test/category/news/ |  | image |
| 2022-07-11T08:43:32Z | https://src-065.test/tag/tracy-carter/ |  | image |
| 2022-07-11T17:16:29Z | https://src-065.test/tag/shooting/ |  | image |
| 2022-07-15T10:47:47Z | https://src-065.test/ |  | image |
| 2022-07-15T10:49:45Z | https://src-065.test/obituaries/ |  | image |
| 2022-07-16T04:11:52Z | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ |  | image |
| 2022-07-16T14:27:10Z | https://src-072.test/swap-shop-listings/ | www.fixture-heating.test | text |
| 2022-07-16T14:27:10Z | https://src-072.test/swap-shop-listings/ | www.fixture-heating.test | text |
| 2022-07-17T15:35:57Z | https://src-065.test/page/2/ |  | image |
| 2022-07-17T19:24:58Z | https://src-065.test/category/Cliffside-fs/ |  | image |

## Link quality audit (Ahrefs vendor signals)

| grade | target | fixture-rival-test | fixture-rival-two-test |
|---|---|---|---|
| clean | 2 | 0 | 1 |
| low | 4 | 2 | 0 |
| medium | 51 | 28 | 1 |
| high | 3 | 0 | 0 |
| critical | 1 | 0 | 1 |
| ungraded | 0 | 0 | 0 |

Total graded target links: 61. Grades follow the Ahrefs field rules. Ahrefs has no predefined numeric spam score, so none is shown [ahrefs-no-spam-score-note].

Grades per link (target):

| grade | source URL | target URL | detector | rule IDs | citation chain | ahrefs_signals |
|---|---|---|---|---|---|---|
| clean | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":16,"traffic":2860,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| clean | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":16,"traffic":2860,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| critical | https://spam-src-101.test/placements/hvac-seo | https://www.fixture-heating.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":true,"domain_rating_source":1.1,"url_rating_source":0.3,"traffic":0,"traffic_domain":0,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| high | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":0,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| high | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":6,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| high | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":6,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":93,"url_rating_source":4.6,"traffic":23,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":90,"url_rating_source":0,"traffic":25,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":16,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":81,"url_rating_source":1.6,"traffic":19,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":10,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":0.4,"traffic":58,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":7,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":29,"url_rating_source":8,"traffic":74,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":0.4,"traffic":58,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":66,"url_rating_source":4.7,"traffic":23,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":5,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":5,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.1,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.1,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.7,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.3,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":0,"traffic":18,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":31,"url_rating_source":4.4,"traffic":43,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":10,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":4.5,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":31,"url_rating_source":4.4,"traffic":43,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.2,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":11,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.9,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":0,"traffic":18,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |

Grades per link (fixture-rival-test):

| grade | source URL | target URL | detector | rule IDs | citation chain | ahrefs_signals |
|---|---|---|---|---|---|---|
| low | https://src-071.test/near-me/Fakestate/morrisville/hvac/ | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":81,"url_rating_source":0.5,"traffic":3,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | https://src-070.test/us/FS/Springfield/profile/heating-and-air-conditioning/fixture-rival-heating-air-plumbing-0593-90006757 | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":93,"url_rating_source":11,"traffic":1,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-104.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-108.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-120.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-124.test/ | https://src-075.test/s/https:/src-074.test | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-100.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-097.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-110.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":35,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-116.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-118.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-109.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-113.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-114.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-121.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-106.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-111.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-099.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-117.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-102.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-107.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-122.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-103.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-101.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-098.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-105.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-115.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-123.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-119.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-112.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":52,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |

Grades per link (fixture-rival-two-test):

| grade | source URL | target URL | detector | rule IDs | citation chain | ahrefs_signals |
|---|---|---|---|---|---|---|
| clean | https://src-201.test/reviews/local-hvac | https://fixture-rival-two.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":34,"url_rating_source":18,"traffic":120,"traffic_domain":120,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| critical | https://src-203.test/links | https://fixture-rival-two.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":true,"domain_rating_source":12,"url_rating_source":4,"traffic":8,"traffic_domain":8,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | https://src-202.test/guides/furnace-install | https://fixture-rival-two.test/install | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":9,"traffic":45,"traffic_domain":45,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |

Sponsored and UGC subset: no link in any scope carries a sponsored or ugc link type in this pull [ahrefs-link-attributes].

## Toxic-link audit (4-tier classification)

| tier | rows | citation |
|---|---|---|
| Tier 0 | 0 | [toxicity-tier-0] |
| Tier 1 | 0 | [toxicity-tier-1] |
| Tier 2 | 0 | [toxicity-tier-2] |
| Tier 3 | 1 | [toxicity-tier-3] |

Window: 90 days before 2026-10-14T00:00:00Z. One row entered tier evaluation: spam-src-101.test, anchor "buy backlinks cheap seo links", first seen 2026-10-10, reason spam-signal:spam-signal-vendor-tokens, Tier 3 [toxicity-tier-3] [spam-signal-vendor-tokens]. Flagged hosts: spam-src-101.test.

## Disavow Candidates

Upload advice: recommended

Nothing is uploaded automatically. Upload line provenance:

| entry | detector_ids | rule_ids | source_ids | reason_label | citation |
|---|---|---|---|---|---|
| domain:spam-src-101.test | 15, 16 | tier-primary-toxic-tail, link-grade-target-scope-consensus | spam-src-101.test | patent-flagged toxic tail corroborated by a second detector | [disavow-justification-stance] [toxicity-tier-3] |

Single-detector candidates:

| host | detector_ids | rule_ids | note | citation |
|---|---|---|---|---|
| src-073.test | 15 | link-grade-target-scope-consensus | No corroborating [16] or [08] signal - disavow withheld. | [ahrefs-domain-rating] |

disavow-cumulative.txt carries 2 lines: the new spam-src-101.test line plus 1 line from the prior list (uploaded, google-search-console). disavow-tld-aggressive.txt has no TLD review entries [disavow-justification-stance].

## Analyst Notes

The three links graded high all come from src-073.test (DR 8, traffic 13). Their anchors name the brand, and one reads as a sponsorship credit. Only the link grade detector flagged the host, so it stays off the upload file. Check the page by hand [ahrefs-domain-rating].

The spam-src-101.test link is the only target row with is_spam=true at link level. It was first seen on 2026-10-10, which makes it the only row inside the toxicity window [ahrefs-is-spam-field].

The ac repair and heating repair coverage vetoes came from analyst marks, not crawl data. If those repair pages are confirmed as the service pages, removing the marks and rerunning coverage will count them.

## Sources

[us-10235423] US 10,235,423 B2 — Ranking search results based on entity metrics

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[us-7603345] US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[us-8577893] US 8,577,893 B1 — Ranking based on reference contexts

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-link-attributes] Ahrefs, All backlinks API link attributes, retrieved 2026-05-04

[ahrefs-no-spam-score-note] Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04

[ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[toxicity-tier-0] Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract

[toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract

[toxicity-tier-2] Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
