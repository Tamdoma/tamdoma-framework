# Team Backlink Audit Report

## Audit Header

Site: fixture-heating.test
Run: 2026-10-14T00-00-00Z
Prior run: 2026-10-13T00-00-00Z
Target URL: https://fixture-heating.test/
Input source: ahrefs-api
Disavow justification: justified (manual-action)

## Executive Summary

This is the second audit of fixture-heating.test. It is compared with run 2026-10-13T00-00-00Z, the current canonical pack.

The target pull holds 61 links and 90 referring domains across the anchor summary. The surge detector again found 18 links first seen between 2022-07-04 and 2022-07-17, against a lookback median of 0 links per day [us-8407231] [us-8577893].

One host, spam-src-101.test, carries two independent detector signals and is the only new upload line in disavow.txt [toxicity-tier-3] [ahrefs-is-spam-field]. The host flagged last run, spam-src-100.test, was not seen in this window. One more host, src-073.test, has a vendor-signal grade only and is withheld [ahrefs-url-rating] [ahrefs-domain-rating].

## Scope and Inputs

Inputs read for this report: the run manifest, classification.csv, cluster.csv, findings.json, analysis/link-grades.json, raw/toxic-links.csv, raw/toxic-links-summary.json, analysis/coverage-findings.json, analysis/competitor-benchmark.json, analysis/diff.json and the manifest disavow summary.

| scope | slug | links | anchor rows |
|---|---|---|---|
| target | fixture-heating.test | 61 | 45 |
| competitor | fixture-rival-test | 30 |  |
| competitor | fixture-rival-two-test | 3 |  |

Competitors were taken from the manifest: fixture-rival-test, fixture-rival-two-test. The toxicity window is 90 days.

## Diff vs Prior Run

Compared with run 2026-10-13T00-00-00Z. Counts are referring-domain sums from each run's classification.csv and cluster.csv.

| bucket | prior | current | delta |
|---|---|---|---|
| branded | 16 | 15 | -1 |
| naked_url | 34 | 34 | 0 |
| exact_match | 21 | 23 | 2 |
| generic | 10 | 10 | 0 |
| other_spam | 8 | 8 | 0 |
| total | 89 | 90 | 1 |

Brand share moved from 18.0% to 16.7% (delta -0.0131) [us-6285999].

| cluster | signature | prior | current | delta | change |
|---|---|---|---|---|---|
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 4 | 0 | unchanged |
| generator | 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | 1 | absent | n/a | removed |
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | absent | 2 | n/a | added |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | 1 | 0 | unchanged |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | absent | 2 | n/a | added |
| ac repair | 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | 1 | absent | n/a | removed |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | 6 | 0 | unchanged |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | 5 | 0 | unchanged |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | 1 | 0 | unchanged |

The ac repair signature changed because its member anchors changed. "Lakeside HVAC, AC Repair & House Generators" lost its brand suffix and now joins the cluster as an exact-match anchor. The generator cluster is gone because "Whole Home Generators" is absent from this pull. The heating repair cluster is new and holds "Furnace Repair Springfield FS".

Surge clusters: 2 persisting, 0 new, 0 resolved. The persisting windows are the target window 2022-07-04 to 2022-07-17 and the fixture-rival-test window 2022-12-14 to 2022-12-27 [us-8407231] [us-8577893].

Toxic tail: newly flagged spam-src-101.test. No longer flagged: spam-src-100.test. Persistent: none. A host that is no longer flagged was not seen in this window. That is not evidence the host is clean [toxicity-tier-3].

Service-page coverage is unavailable on both sides for all 9 signatures, so no coverage change is reported.

| metric | target prior | target current | target delta | competitor median prior | competitor median current | competitor median delta | citation |
|---|---|---|---|---|---|---|---|
| branded_share | 0.1798 | 0.1667 | -0.0131 | 0.2748 | 0.2747 | -0.0001 | [us-6285999] |
| exact_match_share | 0.236 | 0.2556 | 0.0196 | 0.0304 | 0.0294 | -0.001 | [us-6285999] |
| naked_url_share | 0.382 | 0.3778 | -0.0042 | 0.1364 | 0.1364 | 0 | [us-6285999] |

## Anchor Bucket Distribution

Bucket counts are referring-domain sums from classification.csv [us-6285999].

| bucket | referring domains | share |
|---|---:|---:|
| branded | 15 | 16.7% |
| exact_match | 23 | 25.6% |
| generic | 10 | 11.1% |
| naked_url | 34 | 37.8% |
| other_spam | 8 | 8.9% |

Per-anchor classification for the target, in findings.json order [us-6285999]:

| anchor_text | bucket | refdomains | cluster | citation |
|---|---|---:|---|---|
| Boost https://fixture-heating.test For Ahrefs DR, Moz DA, and Majestic TF with Quality Dofollow Backlinks and Guest Posts – See Results First, Pay Later! Click Here to Place an Order or Visit src-001.test. Contact Us Anytime on Telegram at src-002.test/linkvendor | other-spam | 1 |  | [us-6285999] |
| Schedule service | generic | 2 |  | [us-6285999] |
| HVAC | exact-match | 1 |  | [us-6285999] |
| Lakeside HVAC, AC Repair & House Generators | exact-match | 1 | AC Repair | [us-6285999] |
| $350 (Kestrel, nh) pic hide this posting restore restore this posting. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | [us-6285999] |
| Pinewood, FS | other-spam | 1 |  | [us-6285999] |
| Careers | generic | 3 |  | [us-6285999] |
| Read more | generic | 1 |  | [us-6285999] |
| Turn off the air conditioner. Air Conditioner Problems? How To Fix A Frozen Evaporator Coil | exact-match | 1 | Cooling | [us-6285999] |
| Financing | generic | 1 |  | [us-6285999] |
| This is just air conditioner, no furnace unit… scaring huh? Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | [us-6285999] |
| Homepage | generic | 1 |  | [us-6285999] |
| SCHEDULE NOW! | generic | 1 |  | [us-6285999] |
| COOLING YOUR HOME WITH CENTRAL AIR CONDITIONER ... | exact-match | 1 | Cooling | [us-6285999] |
| Redford, FS | other-spam | 1 |  | [us-6285999] |
| Gull Point, FS | other-spam | 1 |  | [us-6285999] |
| A SHORT HISTORY OF AIR CONDITIONING - Fixture Heat | branded | 6 |  | [us-6285999] |
| Alderton, FS | other-spam | 1 |  | [us-6285999] |
| www.fixture-heating.test | naked-url | 30 |  | [us-6285999] |
| Locations | generic | 1 |  | [us-6285999] |
| https://www.fixture-heating.test/service-area/hvac/Brookline-fs/ | naked-url | 1 |  | [us-6285999] |
| Get Noticed Online ? src-001.test Thanks fixture-heating.test! | other-spam | 1 |  | [us-6285999] |
| Southbank, FS | other-spam | 1 |  | [us-6285999] |
| Furnace Maintenance | exact-match | 3 | HVAC Maintenance | [us-6285999] |
| https://fixture-heating.test/what-is-a-ductless-mini-split-ac-unit/ | naked-url | 1 |  | [us-6285999] |
| Enhance Your Site’s https://fixture-heating.test for Ahrefs Domain Rating, Moz Domain Authority, & Majestic Trust Flow with High Quality Seo Dofollow Backlinks \| See Results First Pay later at src-003.test | other-spam | 1 |  | [us-6285999] |
| https://www.fixture-heating.test/contact-us | naked-url | 1 |  | [us-6285999] |
| Air conditioning (also a/c, air con) is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment. Attic Ac Unit Sweating - Image Balcony and Attic ... | exact-match | 1 | Cooling | [us-6285999] |
| https://fixture-heating.test/service-area/Maplewood-fs-heating-cooling | naked-url | 1 |  | [us-6285999] |
| Fixture Heat Cooling Local Hvac Services | branded | 2 |  | [us-6285999] |
| Tankless Water Heaters Services In Maplewood, FS | exact-match | 1 | Plumbing | [us-6285999] |
| COMMON HVAC NOISES AND WHAT TO DO ABOUT THEM | exact-match | 1 |  | [us-6285999] |
| Heat Pump Services | exact-match | 2 | Heat Pump | [us-6285999] |
| Visit Fixture Heat LLC's Website | branded | 1 |  | [us-6285999] |
| Elmview FS Heating, Cooling & Home Comfort \| Fixture Heat | branded | 1 |  | [us-6285999] |
| Fixture Heat new arrivals heating and air | branded | 1 |  | [us-6285999] |
| Obviously, you need an expert. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | [us-6285999] |
| Air conditioners have different btu values, which essentially determines the cooling capacity of the appliance. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | [us-6285999] |
| ductless mini split ac unit comfort | exact-match | 1 | Ductless Mini-Split | [us-6285999] |
| Maintenance Agreement | exact-match | 2 | HVAC Maintenance | [us-6285999] |
| Air Conditioning Replacement | exact-match | 2 | Cooling | [us-6285999] |
| 24/7 Heat Pump Service In Maplewood & Springfield, FS \| Call Now | exact-match | 2 | Heat Pump | [us-6285999] |
| spring hvac maintenance checklist comfort | exact-match | 1 | HVAC Maintenance | [us-6285999] |
| Cliffside FS home heating ac repair services comfort | exact-match | 1 | AC Repair | [us-6285999] |
| Furnace Repair Springfield FS | exact-match | 2 | Heating Repair | [us-6285999] |

## Exact-match Cluster Map

| cluster | signature | target links | fixture-rival-test | fixture-rival-two-test | member anchors |
|---|---|---:|---:|---:|---|
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | 2 | 0 | 0 | cliffside fs home heating ac repair services comfort\|lakeside hvac ac repair house generators |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | 4 | 0 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic\|air conditioning replacement\|cooling your home with central air conditioner\|turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | 0 | 0 | ductless mini split ac unit comfort |
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 0 | 0 | 24 7 heat pump service in maplewood springfield fs call now\|heat pump services |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | 2 | 1 | 0 | furnace repair springfield fs |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | 0 | 0 | furnace maintenance\|maintenance agreement\|spring hvac maintenance checklist comfort |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | 2 | 0 | tankless water heaters services in maplewood fs |

No cluster appears only in competitor anchors this run [us-6285999].

## Competitor Benchmark

Blended benchmark across 2 competitors. Shares are referring-domain shares and the competitor column is the median across competitors [us-6285999].

| metric | target | competitor median | citation |
|---|---:|---:|---|
| branded_share | 16.7% | 27.5% | [us-6285999] |
| naked_url_share | 37.8% | 13.6% | [us-6285999] |
| exact_match_share | 25.6% | 2.9% | [us-6285999] |

| scope | branded | naked_url | exact_match | generic | other_spam | total | citation |
|---|---|---|---|---|---|---|---|
| target | 15 | 34 | 23 | 10 | 8 | 90 | [us-6285999] |
| fixture-rival-test | 1 | 0 | 15 | 3 | 236 | 255 | [us-6285999] |
| fixture-rival-two-test | 6 | 3 | 0 | 2 | 0 | 11 | [us-6285999] |

| observation | facts | reports | citation |
|---|---|---|---|
| branded_share_vs_competitor_median | metric=branded_share; target=0.1667; competitor_median=0.2747; delta=-0.108 | team, client | [us-6285999] |
| naked_url_share_vs_competitor_median | metric=naked_url_share; target=0.3778; competitor_median=0.1364; delta=0.2414 | team, client | [us-6285999] |
| exact_match_share_vs_competitor_median | metric=exact_match_share; target=0.2556; competitor_median=0.0294; delta=0.2261 | team, client | [us-6285999] |
| zero_coverage_clusters | count=0; clusters=none | team | [us-6285999] |
| target_only_clusters | count=4; clusters=AC Repair\|Ductless Mini-Split\|HVAC Maintenance\|Heat Pump | team, client | [us-6285999] |

## Patent-bound Signals

| detector | scope | competitor | pattern | severity | finding_id | citation |
|---|---|---|---|---|---|---|
| patent-surge-detection | competitor | fixture-rival-test | inbound link surge | critical | 7ad805224d7b500a88eb7a34738837382cc6415e | [us-8407231] [us-8577893] |
| patent-surge-detection | competitor | fixture-rival-two-test | no surge detected | info | 99e2de9eddb20d6cf7bef3c0b5d82807e4e010f7 | [us-8407231] [us-8577893] |
| patent-surge-detection | target |  | inbound link surge | critical | 2427d0cef4a8ce609c725b89000ee6232081d0fc | [us-8407231] [us-8577893] |
| patent-branded-share | competitor | fixture-rival-test | branded share distribution | info | 416a2e5ed144af02d50bf3741ba4c878abeb74de | [us-6285999] |
| patent-branded-share | competitor | fixture-rival-two-test | branded share distribution | info | 2c28fbbaeeb8831763b3bdebd84c951e1254540b | [us-6285999] |
| patent-branded-share | target |  | branded share distribution | info | 71c96fdc875569d93bcff5f00948f35952133381 | [us-6285999] |

| scope | competitor | branded rows | naked rows | exact rows | generic rows | spam rows | branded share | editorial gap | citation |
|---|---|---|---|---|---|---|---|---|---|
| competitor | fixture-rival-test | 1 | 0 | 7 | 2 | 21 | 0.4% | -6 | [us-6285999] |
| competitor | fixture-rival-two-test | 2 | 1 | 0 | 1 | 0 | 54.5% | 1 | [us-6285999] |
| target |  | 9 | 5 | 16 | 7 | 8 | 16.7% | -12 | [us-6285999] |

Branded share is reported as context only. The patent does not set an anchor mix [us-6285999]. The source topicality detector emitted no findings because no referring-domain or backlink row carries source text to compare with the exact-match anchors [us-7603345] [us-10235423].

## Service-page Coverage

| cluster_id | cluster_signature | status | unavailable_reason |
|---|---|---|---|
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |

## Context Fingerprint Findings

No context fingerprint cluster was found. Only rows with both snippets count. No group of five or more such rows shared three rare tokens in any scope [us-8577893].

## Link Surge Findings

| scope | competitor | pattern | severity | window | links in window | lookback median per day | surge ratio | input rows | citation |
|---|---|---|---|---|---|---|---|---|---|
| competitor | fixture-rival-test | inbound link surge | critical | 2022-12-14 to 2022-12-27 | 25 | 0 | Infinity | 30 | [us-8407231] [us-8577893] |
| competitor | fixture-rival-two-test | no surge detected | info | 2024-10-23 to 2024-11-05 | 1 | 0 | Infinity | 3 | [us-8407231] [us-8577893] |
| target |  | inbound link surge | critical | 2022-07-04 to 2022-07-17 | 18 | 0 | Infinity | 61 | [us-8407231] [us-8577893] |

The lookback median is zero for every scope, so the ratio is unbounded wherever the window holds links. A surge reading is evidence of timing only and does not mark the links as manipulative [us-8407231].

Target surge links, 2022-07-04 to 2022-07-17 [us-8407231]:

| source URL | anchor | first seen | citation |
|---|---|---|---|
| https://src-064.test/ | (empty) | 2022-07-07T06:56:00Z | [us-8407231] |
| https://src-065.test/ | (empty) | 2022-07-04T11:07:23Z | [us-8407231] |
| https://src-065.test/ | (empty) | 2022-07-07T07:34:59Z | [us-8407231] |
| https://src-065.test/ | (empty) | 2022-07-15T10:47:47Z | [us-8407231] |
| https://src-064.test/category/news/ | (empty) | 2022-07-10T19:37:05Z | [us-8407231] |
| https://src-065.test/tag/shooting/ | (empty) | 2022-07-11T17:16:29Z | [us-8407231] |
| https://src-065.test/tag/tracy-carter/ | (empty) | 2022-07-11T08:43:32Z | [us-8407231] |
| https://src-072.test/swap-shop-listings/ | www.fixture-heating.test | 2022-07-16T14:27:10Z | [us-8407231] |
| https://src-072.test/swap-shop-listings/ | www.fixture-heating.test | 2022-07-16T14:27:10Z | [us-8407231] |
| https://src-065.test/tag/murder/ | (empty) | 2022-07-08T13:59:44Z | [us-8407231] |
| https://src-073.test/ | Fixture Heat Logo (1) | 2022-07-07T09:38:17Z | [us-8407231] |
| https://src-065.test/obituaries/ | (empty) | 2022-07-15T10:49:45Z | [us-8407231] |
| https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | (empty) | 2022-07-16T04:11:52Z | [us-8407231] |
| https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | (empty) | 2022-07-08T02:44:25Z | [us-8407231] |
| https://src-065.test/category/Cliffside-fs/ | (empty) | 2022-07-17T19:24:58Z | [us-8407231] |
| https://src-065.test/category/Cliffside-fs/ | (empty) | 2022-07-07T07:13:28Z | [us-8407231] |
| https://src-065.test/page/2/ | (empty) | 2022-07-07T14:49:09Z | [us-8407231] |
| https://src-065.test/page/2/ | (empty) | 2022-07-17T15:35:57Z | [us-8407231] |

## Link quality audit (Ahrefs vendor signals)

Grades use the [15] vocabulary: clean, low, medium, high, critical and ungraded [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-url-rating] [ahrefs-traffic].

| scope | competitor | total | clean | low | medium | high | critical | ungraded | citation |
|---|---|---|---|---|---|---|---|---|---|
| competitor | fixture-rival-test | 30 | 0 | 2 | 28 | 0 | 0 | 0 | [ahrefs-is-spam-field] |
| competitor | fixture-rival-two-test | 3 | 1 | 0 | 1 | 0 | 1 | 0 | [ahrefs-is-spam-field] |
| target |  | 61 | 2 | 4 | 51 | 3 | 1 | 0 | [ahrefs-is-spam-field] |

| grade | scope | competitor | source URL | target URL | detector | rule | citation chain | ahrefs_signals |
|---|---|---|---|---|---|---|---|---|
| low | competitor | fixture-rival-test | https://src-071.test/near-me/Fakestate/morrisville/hvac/ | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":81,"url_rating_source":0.5,"traffic":3,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | competitor | fixture-rival-test | https://src-070.test/us/FS/Springfield/profile/heating-and-air-conditioning/fixture-rival-heating-air-plumbing-0593-90006757 | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":93,"url_rating_source":11,"traffic":1,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-104.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-108.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-120.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-124.test/ | https://src-075.test/s/https:/src-074.test | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-100.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-097.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-110.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":35,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-116.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-118.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-109.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-113.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-114.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-121.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-106.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-111.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-099.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-117.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-102.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-107.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-122.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-103.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-101.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-098.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-105.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-115.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-123.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-119.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-test | https://src-112.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":52,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| clean | competitor | fixture-rival-two-test | https://src-201.test/reviews/local-hvac | https://fixture-rival-two.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":34,"url_rating_source":18,"traffic":120,"traffic_domain":120,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| critical | competitor | fixture-rival-two-test | https://src-203.test/links | https://fixture-rival-two.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":true,"domain_rating_source":12,"url_rating_source":4,"traffic":8,"traffic_domain":8,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | competitor | fixture-rival-two-test | https://src-202.test/guides/furnace-install | https://fixture-rival-two.test/install | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":9,"traffic":45,"traffic_domain":45,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| clean | target |  | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":16,"traffic":2860,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| clean | target |  | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":16,"traffic":2860,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| critical | target |  | https://spam-src-101.test/placements/hvac-seo | https://www.fixture-heating.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":true,"domain_rating_source":1.1,"url_rating_source":0.3,"traffic":0,"traffic_domain":0,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| high | target |  | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":0,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| high | target |  | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":6,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| high | target |  | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":6,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | target |  | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":93,"url_rating_source":4.6,"traffic":23,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | target |  | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":90,"url_rating_source":0,"traffic":25,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | target |  | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":16,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| low | target |  | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":81,"url_rating_source":1.6,"traffic":19,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":10,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":0.4,"traffic":58,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":7,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":29,"url_rating_source":8,"traffic":74,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":0.4,"traffic":58,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":66,"url_rating_source":4.7,"traffic":23,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":5,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":5,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.1,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.1,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.7,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.3,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":0,"traffic":18,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":31,"url_rating_source":4.4,"traffic":43,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":10,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":4.5,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":31,"url_rating_source":4.4,"traffic":43,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.2,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":11,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.9,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| medium | target |  | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":0,"traffic":18,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |

Sponsored and UGC subset:

No link in any scope carries a sponsored or UGC attribute [ahrefs-link-attributes] [google-link-attributes].

No CSV enrichment was supplied, so no spam score column is rendered [ahrefs-no-spam-score-note].

## Toxic-link audit (4-tier classification)

Tiers use the [16] vocabulary: Tier 0, Tier 1, Tier 2 and Tier 3. Counts cover the 90-day window [toxicity-tier-0] [toxicity-tier-1] [toxicity-tier-2] [toxicity-tier-3].

| tier | links in window | citation |
|---|---|---|
| Tier 0 | 0 | [toxicity-tier-0] |
| Tier 1 | 0 | [toxicity-tier-1] |
| Tier 2 | 0 | [toxicity-tier-2] |
| Tier 3 | 1 | [toxicity-tier-3] |

| tier | reason | anchor | referring domain | referring page | first seen | DR | Ahrefs is_spam | citation |
|---|---|---|---|---|---|---|---|---|
| Tier 3 | spam-signal:spam-signal-vendor-tokens | buy backlinks cheap seo links | spam-src-101.test | https://spam-src-101.test/placements/hvac-seo | 2026-10-10T08:00:00Z | 1.1 | true | [toxicity-tier-3] [spam-signal-vendor-tokens] |

## Disavow Candidates

Upload advice: recommended

Nothing is uploaded automatically. The advice is recommended because the recorded justification is manual-action [disavow-justification-stance].

| entry | detector IDs | rule IDs | source IDs | reason | citation |
|---|---|---|---|---|---|
| domain:spam-src-101.test | 15 (ahrefs-spam-signals), 16 (toxicity-tiering) | tier-primary-toxic-tail, link-grade-target-scope-consensus | spam-src-101.test | patent-flagged toxic tail corroborated by a second detector | [toxicity-tier-3] [ahrefs-is-spam-field] [disavow-justification-stance] |

Single-detector candidates:

| host | detector IDs | rule IDs | note | citation |
|---|---|---|---|---|
| src-073.test | 15 (ahrefs-spam-signals) | link-grade-target-scope-consensus | No corroborating [16] or [08] signal - disavow withheld. | [ahrefs-url-rating] [ahrefs-domain-rating] |

The prior list is uploaded (source google-search-console, 1 line). disavow-cumulative.txt carries 2 lines after merging it with this run [disavow-justification-stance]. disavow-tld-aggressive.txt has no TLD review lines.

## Analyst Notes

The src-073.test links use Fixture Heat sponsor and logo anchors. Their high grade comes from weak source metrics alone [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic].

spam-src-100.test dropped out of the toxic tail and spam-src-101.test entered it with the same anchor text and page path. The prior upload line stays in disavow-cumulative.txt through the prior list. Check whether the two hosts belong to one operator before the next run [toxicity-tier-3] [spam-signal-vendor-tokens].

Coverage is unavailable for all 7 clusters because the manifest records no technical pack. Context fingerprint and topicality depend on snippet and source text, which is sparse in this pull.

## Sources

- [us-10235423] US 10,235,423 B2 — Ranking search results based on entity metrics (patent-reference)

- [us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database (patent-reference)

- [us-7603345] US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system (patent-reference)

- [us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria (patent-reference)

- [us-8577893] US 8,577,893 B1 — Ranking based on reference contexts (patent-reference)

- [ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-link-attributes] Ahrefs, All backlinks API link attributes, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-no-spam-score-note] Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04 (ahrefs-signal-reference)

- [ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04 (ahrefs-signal-reference)

- [google-link-attributes] Google Search Central, Qualify outbound links, retrieved 2026-05-04 (ahrefs-signal-reference)

- [toxicity-tier-0] Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract (toxicity-rules)

- [toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract (toxicity-rules)

- [toxicity-tier-2] Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract (toxicity-rules)

- [toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract (toxicity-rules)

- [spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract (spam-signals)

- [disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03 (disavow-rules)
