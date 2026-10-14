# Team Backlink Audit Report

## Audit Header

Site: fixture-heating.test

Run: 2026-10-13T00-00-00Z

Pulled at: 2026-10-13T00:00:00Z

Input source: ahrefs-api

Disavow justification: justified (manual-action) [disavow-justification-stance]

## Executive Summary

This is the first canonical run for fixture-heating.test, so the diff section records a baseline only. The target pull shows one link surge between 2022-07-04 and 2022-07-17: 18 new links against a lookback median of 0 links per day [us-8407231].

Vendor grading puts 51 of 60 target links in the medium grade and 3 in the high grade, all three from src-073.test [ahrefs-url-rating]. No target link was first seen inside the 90 day toxicity window, so every tier count is 0 [toxicity-tier-0]. The only candidate host had one detector, so no new upload line was written [disavow-justification-stance].

Service-page coverage is unavailable for all 7 clusters because the manifest records no technical pack. One competitor, fixture-rival-test, was pulled and benchmarked.

## Scope and Inputs

| input | value |
|---|---|
| manifest | seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/manifest.json |
| target backlinks | 60 |
| target referring domains | 60 |
| target anchor rows | 45 |
| competitor pulls | 1 (fixture-rival-test) |
| competitor backlinks | 30 |
| competitor referring domains | 30 |
| competitor anchor rows | 30 |
| toxicity window days | 90 |
| technical pack | none recorded |

## Diff vs Prior Run

Baseline run: no prior canonical pack exists for fixture-heating.test, so this run has no deltas. Current run id: 2026-10-13T00-00-00Z. Current brand share by referring domains: 0.1798.

## Anchor Bucket Distribution

Bucket counts by referring domains, from classification.csv and the benchmark artifact. Brand share is reported as context only. The anchor study found weak correlations and sets no target mix [ahrefs-anchor-study-2020-04-03].

| scope | branded | naked_url | exact_match | generic | other_spam | total |
|---|---|---|---|---|---|---|
| target | 16 | 34 | 21 | 10 | 8 | 89 |
| competitor:fixture-rival-test | 0 | 0 | 15 | 3 | 228 | 246 |

Bucket counts by anchor rows:

| scope | branded | naked-url | exact-match | generic | other-spam |
|---|---|---|---|---|---|
| target | 10 | 5 | 15 | 7 | 8 |
| competitor:fixture-rival-test | 0 | 0 | 7 | 2 | 21 |

## Exact-match Cluster Map

Target clusters from cluster.csv:

| cluster_signature | normalized_label | link_count | member anchors |
|---|---|---|---|
| 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | ac repair | 1 | cliffside fs home heating ac repair services comfort |
| d0e7967c903fbae17866768093d659b015c55e56 | cooling | 5 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic\|air conditioning replacement\|cooling your home with central air conditioner\|turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil |
| 437acec60aba16e8d888e35d9397ecd527156489 | ductless mini split | 1 | ductless mini split ac unit comfort |
| 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | generator | 1 | whole home generators |
| 01013a7f9a9d412629aa441648c2e4f756e4ad3e | heat pump | 4 | 24 7 heat pump service in maplewood springfield fs call now\|heat pump services |
| 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | hvac maintenance | 6 | furnace maintenance\|maintenance agreement\|spring hvac maintenance checklist comfort |
| fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | plumbing | 1 | tankless water heaters services in maplewood fs |

Cluster counts by referring domains, target against competitor:

| cluster_id | target_count | fixture-rival-test |
|---|---|---|
| AC Repair | 1 | 0 |
| Cooling | 5 | 4 |
| Ductless Mini-Split | 1 | 0 |
| Generator | 1 | 0 |
| HVAC Maintenance | 6 | 0 |
| Heat Pump | 4 | 0 |
| Heating Repair | 0 | 1 |
| Plumbing | 1 | 2 |

## Competitor Benchmark

Legacy blended benchmark with 1 competitor. With one competitor, the median equals that competitor's share. These shares are observations and carry no target range [ahrefs-anchor-study-2020-04-03].

| metric | target | competitor_median | delta |
|---|---|---|---|
| branded_share | 0.1798 | 0.0000 | 0.1798 |
| naked_url_share | 0.3820 | 0.0000 | 0.3820 |
| exact_match_share | 0.2360 | 0.0610 | 0.1750 |

| observation_id | facts | reports |
|---|---|---|
| branded_share_vs_competitor_median | target_share=0.1798; competitor_median_share=0; delta=0.1798; competitor_count=1 | team, client |
| naked_url_share_vs_competitor_median | target_share=0.382; competitor_median_share=0; delta=0.382; competitor_count=1 | team, client |
| exact_match_share_vs_competitor_median | target_share=0.236; competitor_median_share=0.061; delta=0.175; competitor_count=1 | team, client |
| zero_coverage_clusters | count=1; clusters=Heating Repair | team |
| target_only_clusters | count=5; clusters=AC Repair; Ductless Mini-Split; Generator; HVAC Maintenance; Heat Pump | team, client |

The competitor profile sits mostly in the other-spam bucket: 228 of 246 referring domains. One anchor, src-074.test, carries 198 of them and matched the Ahrefs is_spam flag [ahrefs-is-spam-field]. The other 20 anchor rows in that bucket fell through as unclassified other text.

## Patent-bound Signals

| detector_id | scope | severity | pattern_name | finding_id | citations |
|---|---|---|---|---|---|
| patent-surge-detection | competitor:fixture-rival-test | critical | inbound link surge 2022-12-16 to 2022-12-29 | d2c7b6c1800019bcd6025c6f01b224862b4e85f0 | [us-8407231] [us-8577893] |
| patent-surge-detection | target | critical | inbound link surge 2022-07-04 to 2022-07-17 | 8a2e323ae58f4e9202b751fd2b202f64174e378f | [us-8407231] [us-8577893] |
| patent-branded-share | competitor:fixture-rival-test | info | branded anchor share | e48207846093db8f4a225bf4a5e5c9e3673b79a5 | [us-6285999] |
| patent-branded-share | target | info | branded anchor share | 0e1227024b2d803b65422e1a505b383926421846 | [us-6285999] |

Branded share metrics per scope [us-6285999]:

| scope | branded | naked_url | exact_match | generic | spam | total_legitimate | branded_share | editorial_citation_gap |
|---|---|---|---|---|---|---|---|---|
| target | 10 | 5 | 15 | 7 | 8 | 37 | 0.2703 | -10 |
| competitor:fixture-rival-test | 0 | 0 | 7 | 2 | 21 | 9 | 0.0000 | -7 |

Source topicality produced no finding in either scope. None of the 13 clustered exact-match target anchors or 4 competitor anchors joined to a link row with source text, and the detector does not infer topic from domain names [us-7603345].

Caveat carried on the branded share findings [us-6285999]: This patent does not prescribe anchor text mix, branded-anchor thresholds, toxic-link tiers, or a safe percentage range. It describes scoring linked documents from linking-document signals. The assignee field uses the original assignee shown on the USPTO grant front page; later assignments are outside this kit entry. USPTO PatentCenter and the USPTO PDF direct link were treated as authoritative records; Google Patents text was used as an accessible mirror for claim text because unauthenticated USPTO text retrieval returned unauthorized during implementation.

## Service-page Coverage

| cluster_id | cluster_signature | coverage_status | unavailable_reason |
|---|---|---|---|
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| generator | 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ac repair | 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |

## Context Fingerprint Findings

No context fingerprint cluster met the five-row minimum [us-8577893]. The target kept 2 rows with both snippets. The competitor kept 28 rows, but 27 of them repeat the same snippet text, so their shared tokens sit far above the rare token cutoff of 0.12 and do not count as rare.

## Link Surge Findings

| scope | severity | window_start | window_end | window_link_count | lookback_median_daily_count | surge_ratio | daily_counts | citations |
|---|---|---|---|---|---|---|---|---|
| target | critical | 2022-07-04 | 2022-07-17 | 18 | 0 | Infinity | 1 0 0 5 2 0 1 2 0 0 0 2 3 2 | [us-8407231] [us-8577893] |
| competitor:fixture-rival-test | critical | 2022-12-16 | 2022-12-29 | 25 | 0 | Infinity | 17 4 1 1 1 0 0 0 0 0 0 1 0 0 | [us-8407231] [us-8577893] |

Both windows fire because the 90 day lookback median is 0, which makes the ratio unbounded. The patent supports link history scoring and does not call every spike harmful [us-8407231]. Temporal sanity check: SANITY_OK.

## Link quality audit (Ahrefs vendor signals)

Grade summary [ahrefs-url-rating] [ahrefs-domain-rating]:

| scope | total | clean | low | medium | high | critical | ungraded | is_spam true | dofollow | nofollow |
|---|---|---|---|---|---|---|---|---|---|---|
| target | 60 | 2 | 4 | 51 | 3 | 0 | 0 | 0 | 57 | 3 |
| competitor:fixture-rival-test | 30 | 0 | 2 | 28 | 0 | 0 | 0 | 0 | 28 | 2 |

Per-link findings:

| grade | scope | source_url | target_url | detector_id | rule_ids | citation_chain | ahrefs_signals |
|---|---|---|---|---|---|---|---|
| low | competitor:fixture-rival-test | https://src-071.test/near-me/Fakestate/morrisville/hvac/ | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; domain_rating_source=81; url_rating_source=0.5; traffic=3; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | competitor:fixture-rival-test | https://src-070.test/us/FS/Springfield/profile/heating-and-air-conditioning/fixture-rival-heating-air-plumbing-0593-90006757 | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; domain_rating_source=93; url_rating_source=11; traffic=1; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-104.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-108.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-120.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-124.test/ | https://src-075.test/s/https:/src-074.test | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-100.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-097.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-110.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=35; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-116.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-118.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-109.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-113.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-114.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-121.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-106.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-111.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-099.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-117.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-102.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-107.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-122.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-103.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-101.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-098.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-105.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-115.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-123.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-119.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | competitor:fixture-rival-test | https://src-112.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=95; url_rating_source=52; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| clean | target | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=43; url_rating_source=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| clean | target | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=43; url_rating_source=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | target | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; domain_rating_source=8; url_rating_source=0; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | target | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; domain_rating_source=8; url_rating_source=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | target | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; domain_rating_source=8; url_rating_source=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; domain_rating_source=93; url_rating_source=4.6; traffic=23; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; domain_rating_source=90; url_rating_source=0; traffic=25; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | is_spam=false; domain_rating_source=28; url_rating_source=16; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| low | target | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; domain_rating_source=81; url_rating_source=1.6; traffic=19; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=10; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=43; url_rating_source=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=29; url_rating_source=8; traffic=74; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=43; url_rating_source=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=66; url_rating_source=4.7; traffic=23; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=5; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=5; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=1.1; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=1.1; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=2.7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=2.3; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=21; url_rating_source=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=31; url_rating_source=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=10; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=4.5; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=31; url_rating_source=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=2.2; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=11; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=1.9; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=28; url_rating_source=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | target | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; domain_rating_source=21; url_rating_source=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |

Sponsored or UGC subset [google-link-attributes]:

No graded link carries a sponsored or ugc attribute in this run [google-link-attributes].

User-supplied CSV enrichment (not Ahrefs API): none. This run used API mode and no enrichment values were sourced [ahrefs-no-spam-score-note].

## Toxic-link audit (4-tier classification)

| tier | links in window | citation |
|---|---|---|
| Tier 0 | 0 | [toxicity-tier-0] |
| Tier 1 | 0 | [toxicity-tier-1] |
| Tier 2 | 0 | [toxicity-tier-2] |
| Tier 3 | 0 | [toxicity-tier-3] |

Total links in the 90 day window: 0. Flagged hosts: none. raw/toxic-links.csv holds the header row only [toxicity-tier-0].

## Disavow Candidates

No disavow candidates identified this run.

Upload advice: recommended

Rendered candidates: 0. disavow.txt holds header comments only. disavow-cumulative.txt carries 1 prior line from prior.txt (status uploaded, source google-search-console) for a final count of 1 [disavow-justification-stance].

Single-detector candidates:

| host | detector_ids | rule_ids | note | citation |
|---|---|---|---|---|
| src-073.test | 15 | link-grade-target-scope-consensus | No corroborating [16] or [08] signal - disavow withheld. | [ahrefs-domain-rating] [disavow-justification-stance] |

## Analyst Notes

The three high grade links from src-073.test come from a followed source with domain rating 8 and traffic 13 [ahrefs-domain-rating]. Review them by hand before any manual disavow decision [disavow-justification-stance].

The competitor pull is dominated by one host anchor that Ahrefs flags as spam [ahrefs-is-spam-field]. Read the benchmark deltas with that skew in mind [ahrefs-anchor-study-2020-04-03].

Coverage stays unavailable until a technical SEO pack with a page inventory is bound to the manifest.

## Sources

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[us-8577893] US 8,577,893 B1 — Ranking based on reference contexts

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[us-7603345] US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system

[ahrefs-anchor-study-2020-04-03] Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-no-spam-score-note] Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04

[ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04

[ahrefs-link-attributes] Ahrefs, All backlinks API link attributes, retrieved 2026-05-04

[google-link-attributes] Google Search Central, Qualify outbound links, retrieved 2026-05-04

[toxicity-tier-0] Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract

[toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract

[toxicity-tier-2] Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

[disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
