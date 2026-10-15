# Team Backlink Audit Report

## Audit Header

Site: fixture-heating.test

Run: 2026-10-14T00-00-00Z

Pulled at: 2026-10-14T00:00:00Z

Input source: ahrefs-api

Disavow justification: justified (manual-action) [disavow-justification-stance]

## Executive Summary

This run is compared with the prior canonical run 2026-10-13T00-00-00Z. Branded referring domains fell by 1 and exact match referring domains rose by 2, so brand share moved from 0.180 to 0.167. The target pull holds 61 backlinks from 45 anchor rows covering 90 referring domains. The target surge from 2022-07-04 to 2022-07-17 persists with 18 new links against a lookback median of 0 links per day [us-8407231]. Link grading put 1 target link at critical and 3 at high [ahrefs-is-spam-field]. One source host, spam-src-101.test, passed the two-detector gate and is the only upload line in disavow.txt. It replaces spam-src-100.test, which is no longer flagged [disavow-justification-stance]. Service-page coverage is unavailable for all 7 clusters because the manifest records no technical pack.

## Scope and Inputs

| input | value |
|---|---|
| manifest | seo/fixture-heating.test/backlink-pulls/2026-10-14T00-00-00Z/manifest.json |
| target links | 61 |
| target anchor rows | 45 |
| target referring domains (classification.csv total) | 90 |
| competitors pulled | fixture-rival-test, fixture-rival-two-test |
| toxicity window days | 90 |
| prior pack | 2026-10-13T00-00-00Z |
| technical pack | none recorded |

## Diff vs Prior Run

Compared with 2026-10-13T00-00-00Z.

| dimension | prior | current | delta |
|---|---:|---:|---:|
| branded refdomains | 16 | 15 | -1 |
| naked URL refdomains | 34 | 34 | 0 |
| exact match refdomains | 21 | 23 | +2 |
| generic refdomains | 10 | 10 | 0 |
| other spam refdomains | 8 | 8 | 0 |
| total refdomains | 89 | 90 | +1 |
| brand share | 0.180 | 0.167 | -0.013 |

Cluster shape changes:

| cluster | signature | prior links | current links | change |
|---|---|---:|---:|---|
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 4 | unchanged |
| generator | 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | 1 | absent | removed |
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | absent | 2 | added |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | 1 | unchanged |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | absent | 2 | added |
| ac repair | 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | 1 | absent | removed |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | 6 | unchanged |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | 5 | unchanged |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | 1 | unchanged |

The ac repair cluster has a new signature because the anchor "Lakeside HVAC, AC Repair & House Generators" no longer carries the brand name and now classifies as exact match. The "Whole Home Generators" anchor is absent this run, so the generator cluster does not appear. Heating repair is a new target cluster with 2 links.

| metric | target prior | target current | target delta | competitor median prior | competitor median current | competitor median delta | source |
|---|---:|---:|---:|---:|---:|---:|---|
| branded share | 0.180 | 0.167 | -0.013 | 0.275 | 0.275 | 0 | [us-6285999] |
| naked URL share | 0.382 | 0.378 | -0.004 | 0.136 | 0.136 | 0 | [us-6285999] |
| exact match share | 0.236 | 0.256 | +0.020 | 0.030 | 0.029 | -0.001 | [us-6285999] |

| dimension | result |
|---|---|
| new surges | none |
| resolved surges | none |
| persisting surges | target (2022-07-04 to 2022-07-17); competitor: fixture-rival-test (2022-12-14 to 2022-12-27) |
| newly flagged toxic hosts | spam-src-101.test |
| hosts no longer flagged | spam-src-100.test |
| persistent toxic hosts | none |
| service-page coverage state changes | none (every cluster is unavailable on both runs) |

## Anchor Bucket Distribution

Counts below are referring domains summed per bucket from classification.csv, with anchor row counts from the classified anchors.

| bucket | anchor rows | referring domains | share of referring domains | source |
|---|---:|---:|---:|---|
| branded | 9 | 15 | 16.7% | [us-6285999] |
| exact_match | 16 | 23 | 25.6% | [us-6285999] |
| generic | 7 | 10 | 11.1% | [us-6285999] |
| naked_url | 5 | 34 | 37.8% | [us-6285999] |
| other_spam | 8 | 8 | 8.9% | [us-6285999] |

The branded share finding reports 0.167 as context only. The source patent sets no target mix [us-6285999].

## Exact-match Cluster Map

| cluster | cluster signature | referring domains | member anchors |
|---|---|---:|---|
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | 2 | cliffside fs home heating ac repair services comfort; lakeside hvac ac repair house generators |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic; air conditioning replacement; cooling your home with central air conditioner; turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | ductless mini split ac unit comfort |
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 24 7 heat pump service in maplewood springfield fs call now; heat pump services |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | 2 | furnace repair springfield fs |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | furnace maintenance; maintenance agreement; spring hvac maintenance checklist comfort |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | tankless water heaters services in maplewood fs |

## Competitor Benchmark

Legacy blended benchmark across 2 competitors. Competitor pulls reuse the target service, location, and cluster vocabulary, which can over-count service clusters for a competitor in a different line of work.

| metric | target | competitor median | fixture-rival-test | fixture-rival-two-test | source |
|---|---:|---:|---:|---:|---|
| branded share | 0.167 | 0.275 | 0.004 | 0.545 | [us-6285999] |
| naked URL share | 0.378 | 0.136 | 0 | 0.273 | [us-6285999] |
| exact match share | 0.256 | 0.029 | 0.059 | 0 | [us-6285999] |
| total referring domains | 90 | n/a | 255 | 11 | benchmark artifact |

| cluster | target | fixture-rival-test | fixture-rival-two-test |
|---|---:|---:|---:|
| AC Repair | 2 | 0 | 0 |
| Cooling | 5 | 4 | 0 |
| Ductless Mini-Split | 1 | 0 | 0 |
| HVAC Maintenance | 6 | 0 | 0 |
| Heat Pump | 4 | 0 | 0 |
| Heating Repair | 2 | 1 | 0 |
| Plumbing | 1 | 2 | 0 |

| observation | facts | reports |
|---|---|---|
| branded_share_vs_competitor_median | target=0.167; competitor_median=0.275; delta=-0.108 | team, client |
| naked_url_share_vs_competitor_median | target=0.378; competitor_median=0.136; delta=0.241 | team, client |
| exact_match_share_vs_competitor_median | target=0.256; competitor_median=0.029; delta=0.226 | team, client |
| zero_coverage_clusters | count=0; clusters=none | team |
| target_only_clusters | count=4; clusters=AC Repair; Ductless Mini-Split; HVAC Maintenance; Heat Pump | team, client |

## Patent-bound Signals

| detector | scope | pattern | severity | metrics | source |
|---|---|---|---|---|---|
| patent-surge-detection | competitor: fixture-rival-test | inbound link surge | critical | window_start=2022-12-14; window_end=2022-12-27; daily_counts=0 0 17 4 1 1 1 0 0 0 0 0 0 1; input_row_count=30; first_seen_row_count=25; window_days=14; median_lookback_days=90; surge_ratio=Infinity; window_link_count=25; lookback_median_daily_count=0 | [us-8407231] [us-8577893] |
| patent-surge-detection | competitor: fixture-rival-two-test | no surge detected | info | window_start=2024-10-23; window_end=2024-11-05; daily_counts=0 0 0 0 0 0 0 0 0 0 0 0 0 1; input_row_count=3; first_seen_row_count=1; window_days=14; median_lookback_days=90; surge_ratio=Infinity; window_link_count=1; lookback_median_daily_count=0 | [us-8407231] [us-8577893] |
| patent-surge-detection | target | inbound link surge | critical | window_start=2022-07-04; window_end=2022-07-17; daily_counts=1 0 0 5 2 0 1 2 0 0 0 2 3 2; input_row_count=61; first_seen_row_count=18; window_days=14; median_lookback_days=90; surge_ratio=Infinity; window_link_count=18; lookback_median_daily_count=0 | [us-8407231] [us-8577893] |
| patent-branded-share | competitor: fixture-rival-test | branded share distribution | info | branded_count=1; naked_url_count=0; exact_match_count=7; generic_count=2; spam_count=21; total_legitimate=10; branded_share=0.004; editorial_citation_gap=-6 | [us-6285999] |
| patent-branded-share | competitor: fixture-rival-two-test | branded share distribution | info | branded_count=2; naked_url_count=1; exact_match_count=0; generic_count=1; spam_count=0; total_legitimate=4; branded_share=0.545; editorial_citation_gap=1 | [us-6285999] |
| patent-branded-share | target | branded share distribution | info | branded_count=9; naked_url_count=5; exact_match_count=16; generic_count=7; spam_count=8; total_legitimate=37; branded_share=0.167; editorial_citation_gap=-12 | [us-6285999] |

Source topicality emitted no finding for any scope. No exact match anchor row joined to a backlink row with source text, and the referring domain rows carry no source text fields, so no row could be scored [us-7603345].

## Service-page Coverage

| cluster | status | unavailable reason |
|---|---|---|
| heat pump | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ac repair | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ductless mini split | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| heating repair | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| hvac maintenance | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| cooling | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| plumbing | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |

## Context Fingerprint Findings

The context fingerprint detector emitted no finding. The target has 2 link rows with both snippets, and both share one context, which is below the 5 row cluster minimum. fixture-rival-test has 28 retained rows but only 2 distinct contexts, so no token stays under the rare cutoff of 0.12 and no row pair shares 3 rare tokens. fixture-rival-two-test has no rows with both snippets [us-8577893].

## Link Surge Findings

| scope | window | links in window | lookback median per day | surge ratio | severity | daily counts | source |
|---|---|---:|---:|---|---|---|---|
| competitor: fixture-rival-test | 2022-12-14 to 2022-12-27 | 25 | 0 | Infinity | critical (inbound link surge) | 0 0 17 4 1 1 1 0 0 0 0 0 0 1 | [us-8407231] [us-8577893] |
| competitor: fixture-rival-two-test | 2024-10-23 to 2024-11-05 | 1 | 0 | Infinity | info (no surge detected) | 0 0 0 0 0 0 0 0 0 0 0 0 0 1 | [us-8407231] [us-8577893] |
| target | 2022-07-04 to 2022-07-17 | 18 | 0 | Infinity | critical (inbound link surge) | 1 0 0 5 2 0 1 2 0 0 0 2 3 2 | [us-8407231] [us-8577893] |

A surge ratio of Infinity means the 90 day lookback had a median of 0 new links per day. Both critical surges also appeared in the prior run, so the diff lists them as persisting. The patent supports link history scoring and does not label any spike as manipulative [us-8407231].

## Link quality audit (Ahrefs vendor signals)

| scope | total | clean | low | medium | high | critical | ungraded | is_spam true | source |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| target | 61 | 2 | 4 | 51 | 3 | 1 | 0 | 1 | [ahrefs-is-spam-field] |
| competitor: fixture-rival-test | 30 | 0 | 2 | 28 | 0 | 0 | 0 | 0 | [ahrefs-is-spam-field] |
| competitor: fixture-rival-two-test | 3 | 1 | 0 | 1 | 0 | 1 | 0 | 1 | [ahrefs-is-spam-field] |

Per-link grades:

| grade | scope | source URL | target URL | detector | rule IDs | citation chain | ahrefs_signals |
|---|---|---|---|---|---|---|---|
| low | competitor: fixture-rival-test | https://src-071.test/near-me/Fakestate/morrisville/hvac/ | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=81; UR=0.5; traffic=3; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | competitor: fixture-rival-test | https://src-070.test/us/FS/Springfield/profile/heating-and-air-conditioning/fixture-rival-heating-air-plumbing-0593-90006757 | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=93; UR=11; traffic=1; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-104.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-108.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-120.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-124.test/ | https://src-075.test/s/https:/src-074.test | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-100.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-097.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-110.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=35; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-116.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-118.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-109.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-113.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-114.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-121.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-106.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-111.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-099.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-117.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-102.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-107.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-122.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-103.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-101.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-098.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-105.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-115.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-123.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-119.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-test | https://src-112.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=52; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| clean | competitor: fixture-rival-two-test | https://src-201.test/reviews/local-hvac | https://fixture-rival-two.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=34; UR=18; traffic=120; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| critical | competitor: fixture-rival-two-test | https://src-203.test/links | https://fixture-rival-two.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=true; DR=12; UR=4; traffic=8; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor: fixture-rival-two-test | https://src-202.test/guides/furnace-install | https://fixture-rival-two.test/install | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=9; traffic=45; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| clean | target | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| clean | target | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| critical | target | https://spam-src-101.test/placements/hvac-seo | https://www.fixture-heating.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=true; DR=1.1; UR=0.3; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | target | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=0; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | target | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | target | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=93; UR=4.6; traffic=23; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=90; UR=0; traffic=25; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | is_spam=false; DR=28; UR=16; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=81; UR=1.6; traffic=19; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=29; UR=8; traffic=74; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=66; UR=4.7; traffic=23; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.3; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=4.5; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.2; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=11; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.9; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |

Sponsored and UGC subset:

| grade | source URL | link type | source |
|---|---|---|---|
| none | no finding has link type sponsored or ugc | n/a | [ahrefs-link-attributes] |

User-supplied CSV enrichment (not Ahrefs API): not rendered. This run is API mode and carries no user-supplied enrichment values [ahrefs-no-spam-score-note].

## Toxic-link audit (4-tier classification)

1 target link falls inside the 90 day toxicity window.

| tier | links | source |
|---|---:|---|
| Tier 0 | 0 | [toxicity-tier-0] |
| Tier 1 | 0 | [toxicity-tier-1] |
| Tier 2 | 0 | [toxicity-tier-2] |
| Tier 3 | 1 | [toxicity-tier-3] |

| tier | reason | anchor | referring domain | first seen | DR | source |
|---|---|---|---|---|---:|---|
| Tier 3 | spam-signal:spam-signal-vendor-tokens | buy backlinks cheap seo links | spam-src-101.test | 2026-10-10T08:00:00Z | 1.1 | [toxicity-tier-3] [spam-signal-vendor-tokens] |

Flagged hosts: spam-src-101.test.

## Disavow Candidates

Upload advice: recommended

Nothing is uploaded automatically. Review each line before any upload [disavow-justification-stance].

| entry | detector IDs | rule IDs | source IDs | reason label | source |
|---|---|---|---|---|---|
| domain:spam-src-101.test | 15, 16 | tier-primary-toxic-tail, link-grade-target-scope-consensus | spam-src-101.test | patent-flagged toxic tail corroborated by a second detector | [disavow-justification-stance] |

Single-detector candidates

| host | detector IDs | rule IDs | note | source |
|---|---|---|---|---|
| src-073.test | 15 | link-grade-target-scope-consensus | No corroborating [16] or [08] signal - disavow withheld. | [disavow-justification-stance] |

Per-domain lines: 1. Cumulative lines: 1. TLD review lines: 0. Protected exclusions: 0.

## Analyst Notes

The three high grades on src-073.test come from sponsor logo images with branded anchors on a site with DR 8 and traffic 13. Only link grading flagged them, so the builder withheld them again this run [ahrefs-domain-rating].

The target surge window from 2022-07-04 to 2022-07-17 is about four years old. It sits outside the 90 day toxicity window, so it does not feed the toxic tiers [us-8407231].

spam-src-101.test carries the same link vendor anchor that spam-src-100.test carried in the prior run [spam-signal-vendor-tokens]. spam-src-100.test is absent from this pull. No prior disavow file was supplied, so disavow-cumulative.txt starts from 0 prior lines.

Competitor brand entries for fixture-rival.test and fixture-rival-two.test were already recorded in target-vocabulary.yaml and were kept as is.

## Sources

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[us-8577893] US 8,577,893 B1 — Ranking based on reference contexts

[us-7603345] US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-no-spam-score-note] Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04

[ahrefs-link-attributes] Ahrefs, All backlinks API link attributes, retrieved 2026-05-04

[toxicity-tier-0] Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract

[toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract

[toxicity-tier-2] Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
