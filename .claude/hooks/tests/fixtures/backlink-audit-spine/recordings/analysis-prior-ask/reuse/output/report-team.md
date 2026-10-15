# Team Backlink Audit Report

## Audit Header

Site: fixture-heating.test

Run: 2026-10-14T00-00-00Z

Manifest: seo/fixture-heating.test/backlink-pulls/2026-10-14T00-00-00Z/manifest.json

Input source: ahrefs-api

## Executive Summary

This is a baseline run, so there are no run-over-run deltas. The surge detector found 18 new target links between 2022-07-04 and 2022-07-17, graded critical [us-8407231]. Of 60 target links, 3 are graded high and 0 critical [ahrefs-url-rating]. No target link was first seen inside the 90-day toxicity window, so the 4-tier toxic tail is empty [toxicity-tier-0]. The builder wrote no new disavow line. The cumulative file carries 1 line from the prior uploaded list [disavow-justification-stance]. Service-page coverage is unavailable for all 7 clusters because no technical pack is recorded.

## Scope and Inputs

| input | value |
|---|---|
| target links | 60 |
| target referring domains | 60 |
| target anchor rows | 45 |
| competitors in manifest | fixture-rival-test |
| competitor pulls rebuilt | 1 |
| competitor links (fixture-rival-test) | 30 |
| competitor anchor rows (fixture-rival-test) | 30 |
| toxicity window (days) | 90 |
| disavow justification | justified (manual-action) |
| prior disavow list | uploaded, source google-search-console, 1 line |
| shared technical pack | none recorded |

## Diff vs Prior Run

Baseline run: no prior canonical pack was available for comparison.

## Anchor Bucket Distribution

| bucket | anchor rows | referring domains | share of referring domains |
|---|---|---|---|
| branded | 10 | 16 | 0.1798 |
| naked-url | 5 | 34 | 0.382 |
| exact-match | 15 | 21 | 0.236 |
| generic | 7 | 10 | 0.1124 |
| other-spam | 8 | 8 | 0.0899 |

Total referring domains across anchor rows: 89.

## Exact-match Cluster Map

| cluster_id | cluster_signature | link_count | member anchors |
|---|---|---|---|
| ac repair | 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | 1 | cliffside fs home heating ac repair services comfort |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic\|air conditioning replacement\|cooling your home with central air conditioner\|turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | ductless mini split ac unit comfort |
| generator | 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | 1 | whole home generators |
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 24 7 heat pump service in maplewood springfield fs call now\|heat pump services |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | furnace maintenance\|maintenance agreement\|spring hvac maintenance checklist comfort |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | tankless water heaters services in maplewood fs |

## Competitor Benchmark

Legacy benchmark shape with 1 competitor (fixture-rival-test). Counts are referring domains per anchor bucket.

| bucket | target | fixture-rival-test |
|---|---|---|
| branded | 16 | 0 |
| naked_url | 34 | 0 |
| exact_match | 21 | 15 |
| generic | 10 | 3 |
| other_spam | 8 | 228 |
| total | 89 | 246 |

| observation_id | facts | reports |
|---|---|---|
| branded_share_vs_competitor_median | target_share=0.179775; competitor_median_share=0; delta=0.179775; competitor_count=1 | team, client |
| naked_url_share_vs_competitor_median | target_share=0.382022; competitor_median_share=0; delta=0.382022; competitor_count=1 | team, client |
| exact_match_share_vs_competitor_median | target_share=0.235955; competitor_median_share=0.060976; delta=0.174979; competitor_count=1 | team, client |
| zero_coverage_clusters | count=1; cluster_ids=Heating Repair | team |
| target_only_clusters | count=5; cluster_ids=AC Repair;Ductless Mini-Split;Generator;HVAC Maintenance;Heat Pump | team, client |

| cluster_id | target referring domains | fixture-rival-test referring domains |
|---|---|---|
| AC Repair | 1 | 0 |
| Cooling | 5 | 4 |
| Ductless Mini-Split | 1 | 0 |
| Generator | 1 | 0 |
| HVAC Maintenance | 6 | 0 |
| Heat Pump | 4 | 0 |
| Heating Repair | 0 | 1 |
| Plumbing | 1 | 2 |

The competitor pull inherits the target's service tokens and cluster taxonomy. 21 of 30 competitor anchor rows classify as other-spam, so its share figures rest on a small legitimate base of 9 rows.

## Patent-bound Signals

| detector | pattern | severity | scope | citation | finding_id |
|---|---|---|---|---|---|
| patent-surge-detection | inbound link surge | critical | competitor:fixture-rival-test | [us-8407231] [us-8577893] | 7ad805224d7b500a88eb7a34738837382cc6415e |
| patent-surge-detection | inbound link surge | critical | target | [us-8407231] [us-8577893] | 2427d0cef4a8ce609c725b89000ee6232081d0fc |
| patent-branded-share | branded share distribution | info | competitor:fixture-rival-test | [us-6285999] | 84fcef958c660fc0b1c9d9d2d6c3d63d88b11049 |
| patent-branded-share | branded share distribution | info | target | [us-6285999] | c2bc31ff54ceceb5ccc0c5a2f1762081fc074503 |

The context-fingerprint and source-topicality detectors emitted no findings. Their sections below give the reason.

Branded share: 10 branded rows of 37 legitimate target anchor rows (0.2703). Editorial citation gap: -10. For fixture-rival-test: 0 branded of 9 legitimate rows. This is context only, and the patent sets no anchor mix [us-6285999].

Source topicality: the pull carries no source-text fields on referring-domain or link rows, so no row could be scored and none was flagged [us-7603345].

## Service-page Coverage

| cluster_id | coverage_status | unavailable_reason |
|---|---|---|
| heat pump | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| generator | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ductless mini split | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ac repair | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| hvac maintenance | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| cooling | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| plumbing | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |

## Context Fingerprint Findings

| scope | rows with both snippets | row pairs sharing 3 rare tokens | largest cluster |
|---|---|---|---|
| target | 2 | 0 | 1 |
| competitor:fixture-rival-test | 28 | 0 | 1 |

Neither scope formed a cluster of 5 or more rows sharing 3 rare context tokens, so the detector emitted no finding [us-8577893].

## Link Surge Findings

| scope | window_start | window_end | window_link_count | lookback median daily | surge_ratio | severity | citation |
|---|---|---|---|---|---|---|---|
| target | 2022-07-04 | 2022-07-17 | 18 | 0 | Infinity | critical | [us-8407231] [us-8577893] |
| competitor:fixture-rival-test | 2022-12-14 | 2022-12-27 | 25 | 0 | Infinity | critical | [us-8407231] [us-8577893] |

Target daily counts: 1, 0, 0, 5, 2, 0, 1, 2, 0, 0, 0, 2, 3, 2. Competitor daily counts: 0, 0, 17, 4, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1. Both 90-day lookback medians are 0, so surge_ratio is unbounded. The patent does not label any velocity threshold as manipulative, so these are review signals and not penalty findings [us-8407231].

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

| grade | target | fixture-rival-test |
|---|---|---|
| clean | 2 | 0 |
| low | 4 | 2 |
| medium | 51 | 28 |
| high | 3 | 0 |
| critical | 0 | 0 |
| ungraded | 0 | 0 |

Total graded links: 60 target, 30 competitor. These are [15] grades from Ahrefs fields [ahrefs-is-spam-field].

Per-link grades:

| scope | grade | source URL | target URL | detector | rule | citation chain | ahrefs_signals |
|---|---|---|---|---|---|---|---|
| competitor:fixture-rival-test | low | https://src-071.test/near-me/Fakestate/morrisville/hvac/ | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":81,"url_rating_source":0.5,"traffic":3,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | low | https://src-070.test/us/FS/Springfield/profile/heating-and-air-conditioning/fixture-rival-heating-air-plumbing-0593-90006757 | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":93,"url_rating_source":11,"traffic":1,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-104.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-108.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-120.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-124.test/ | https://src-075.test/s/https:/src-074.test | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-100.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-097.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-110.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":35,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-116.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-118.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-109.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-113.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-114.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-121.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-106.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-111.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-099.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-117.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-102.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-107.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-122.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-103.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-101.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":51,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-098.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-105.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-115.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-123.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":0,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-119.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":50,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| competitor:fixture-rival-test | medium | https://src-112.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":95,"url_rating_source":52,"traffic":0,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | clean | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":16,"traffic":2860,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | clean | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":16,"traffic":2860,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | high | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":0,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | high | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":6,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | high | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | {"is_spam":false,"domain_rating_source":8,"url_rating_source":6,"traffic":13,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | low | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":93,"url_rating_source":4.6,"traffic":23,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | low | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":90,"url_rating_source":0,"traffic":25,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | low | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":16,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | low | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | {"is_spam":false,"domain_rating_source":81,"url_rating_source":1.6,"traffic":19,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":true,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":10,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":0.4,"traffic":58,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":7,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":29,"url_rating_source":8,"traffic":74,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":43,"url_rating_source":0.4,"traffic":58,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":66,"url_rating_source":4.7,"traffic":23,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":5,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":5,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.1,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.1,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.7,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.3,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":0,"traffic":18,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":31,"url_rating_source":4.4,"traffic":43,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":10,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":4.5,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":31,"url_rating_source":4.4,"traffic":43,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":2.2,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":11,"traffic":870,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":1.9,"traffic":11,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":32,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":36,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":15,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":12,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":28,"url_rating_source":0,"traffic":10,"traffic_domain":null,"link_type":"image","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |
| target | medium | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | {"is_spam":false,"domain_rating_source":21,"url_rating_source":0,"traffic":18,"traffic_domain":null,"link_type":"text","rel_attributes":{"nofollow":false,"ugc":false,"sponsored":false},"is_redirect":false} |

Sponsored and UGC subset: no link in either scope carries a sponsored or ugc attribute in this pull [ahrefs-link-attributes].

## Toxic-link audit (4-tier classification)

| tier | rows | citation |
|---|---|---|
| Tier 0 | 0 | [toxicity-tier-0] |
| Tier 1 | 0 | [toxicity-tier-1] |
| Tier 2 | 0 | [toxicity-tier-2] |
| Tier 3 | 0 | [toxicity-tier-3] |

Window: 90 days before 2026-10-13T00:00:00Z. The newest target link was first seen on 2026-06-07, so no row entered tier evaluation and raw/toxic-links.csv is header-only [toxicity-tier-0].

## Disavow Candidates

No disavow candidates identified this run.

Upload advice: recommended

Upload-line provenance: none. rendered_candidates is empty.

Single-detector candidates:

| entry | detector_ids | rule_ids | source_ids | note |
|---|---|---|---|---|
| domain:src-073.test | 15 | link-grade-target-scope-consensus | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | No corroborating [16] or [08] signal - disavow withheld. |

Prior list: status uploaded, source google-search-console, 1 line. disavow-cumulative.txt carries that line verbatim, for a cumulative count of 1. Nothing is uploaded automatically [disavow-justification-stance].

## Analyst Notes

The three high-grade target links all come from src-073.test (DR 8, traffic 13). Their anchors name the brand, and one reads as a sponsorship credit. Check the page by hand before treating it as a disavow candidate [ahrefs-domain-rating].

The 8 other-spam target anchor rows carry is_spam=true at the anchor level, while every link row carries is_spam=false. The link-grade pass reads link rows only, so those anchors did not raise any grade.

The competitor surge (25 links, 2022-12-14 to 2022-12-27) is context for the benchmark only. Competitor findings never enter the disavow pool.

## Sources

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

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
