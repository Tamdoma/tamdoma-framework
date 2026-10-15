# Team Backlink Audit Report

## Audit Header

Site: fixture-heating.test

Target URL: https://fixture-heating.test/

Run: 2026-10-14T00-00-00Z

Pulled at: 2026-10-14T00:00:00Z

Input source: ahrefs-api

Competitors: fixture-rival-test, fixture-rival-two-test

Prior run compared: 2026-10-13T00-00-00Z

## Executive Summary

This run is compared with the promoted prior pack from run 2026-10-13T00-00-00Z. The target pull holds 61 backlinks and 45 distinct anchors across 90 referring domains.

The prior pack was written under schema_version 1, before the brand-share counting rules changed. Brand share reads 0.1667 (16.67%) now and 0.1798 (17.98%) in the prior pack, but each side is counted under its own rules, so the difference is not a like-for-like change [us-6285999].

The surge detector graded one target window critical: 18 new links between 2022-07-04 and 2022-07-17 against a lookback median of 0 links per day [us-8407231]. The same window was present in the prior run.

The toxic-link audit placed 1 link in Tier 3 inside the 90-day window [toxicity-tier-3]. The disavow builder rendered 1 new upload line, for spam-src-101.test, and withheld 1 single-detector host [disavow-justification-stance].

## Scope and Inputs

The run read the manifest, `raw/anchors.csv`, `raw/backlinks.csv`, `raw/referring-domains.csv`, and the raw CSVs for 2 competitors. The analysis artifacts used are `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, `analysis/shares.json`, `analysis/clustered-anchors.json`, `analysis/competitor-benchmark.json`, `analysis/surge-findings.json`, `analysis/source-topicality-findings.json`, `analysis/link-grades.json`, `analysis/coverage-findings.json`, `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, `analysis/diff.json` and `findings.json`. The prior side of the diff came from the promoted pack for this site.

Disavow justification status: justified (evidence: manual-action)

## Diff vs Prior Run

This run is compared with the prior pack from run 2026-10-13T00-00-00Z.

Anchor buckets (referring domains, from each side's `classification.csv`):

| Bucket | Prior | Current | Delta |
|---|---|---|---|
| branded | 16 | 15 | -1 |
| naked_url | 34 | 34 | 0 |
| exact_match | 21 | 23 | +2 |
| generic | 10 | 10 | 0 |
| other_spam | 8 | 8 | 0 |
| total | 89 | 90 | +1 |

Brand-share counting changed: the prior pack reports schema_version 1, and brand-share counting rules changed between that pack and this run. Prior brand share is 0.1798 (17.98%) and current brand share is 0.1667 (16.67%). The -0.0131 difference mixes the counting change with any real movement, so it should not be read as a change in the number of branded referring domains [us-6285999].

Cluster shape (link counts from `cluster.csv`; a side without the signature shows n/a):

| Cluster signature | Label | Prior | Current | Delta |
|---|---|---|---|---|
| 01013a7f9a9d412629aa441648c2e4f756e4ad3e | heat pump | 4 | 4 | 0 |
| 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | generator | 1 | n/a | n/a |
| 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | ac repair | n/a | 2 | n/a |
| 437acec60aba16e8d888e35d9397ecd527156489 | ductless mini split | 1 | 1 | 0 |
| 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | heating repair | n/a | 2 | n/a |
| 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | ac repair | 1 | n/a | n/a |
| 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | hvac maintenance | 6 | 6 | 0 |
| d0e7967c903fbae17866768093d659b015c55e56 | cooling | 5 | 5 | 0 |
| fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | plumbing | 1 | 1 | 0 |

Added signatures: ac repair (395b5768), heating repair (49462a6d). Removed signatures: generator (043c0ba4), ac repair (7eaa41ce). The ac repair signature changed because a second anchor joined the cluster. Heating repair is new, and the generator cluster has no exact-match anchor in this run.

Surges: 0 new, 0 resolved, 2 persisting: target (2022-07-04 to 2022-07-17); competitor fixture-rival-test (2022-12-16 to 2022-12-29) [us-8407231].

Toxic tail: new flagged hosts: spam-src-101.test. No longer flagged: spam-src-100.test; that host was not seen in this window, which is not evidence that it is clean. Persistent: none [toxicity-tier-3].

Service-page coverage: 0 clusters changed state. Every cluster is unavailable on both sides.

Competitor benchmark (referring-domain shares) [us-6285999] [ahrefs-anchor-study-2020-04-03]:

| Metric | Target prior | Target current | Target delta | Competitor median prior | Competitor median current | Competitor median delta |
|---|---|---|---|---|---|---|
| branded_share | 0.1798 | 0.1667 | -0.0131 | 0.2748 | 0.2747 | -0.0001 |
| exact_match_share | 0.236 | 0.2556 | +0.0196 | 0.0304 | 0.0294 | -0.001 |
| naked_url_share | 0.382 | 0.3778 | -0.0042 | 0.1364 | 0.1364 | 0 |

## Anchor Bucket Distribution

Counts are referring-domain weighted and come from `classification.csv`. Shares come from `analysis/shares.json`. Bucket names follow the anchor-type framing in [ahrefs-anchor-study-2020-04-03].

| Bucket | Referring domains | Share |
|---|---|---|
| branded | 15 | 0.1667 |
| exact_match | 23 | 0.2556 |
| generic | 10 | 0.1111 |
| naked_url | 34 | 0.3778 |
| other_spam | 8 | 0.0889 |

Per-anchor rows:

| Anchor | Bucket | Cluster | Referring domains | Links | Confidence | Spam kind |
|---|---|---|---|---|---|---|
| Boost https://fixture-heating.test For Ahrefs DR, Moz DA, and Majestic TF with Quality Dofollow Backlinks and Guest Posts – See Results First, Pay Later! Click Here to Place an Order or Visit src-001.test. Contact Us Anytime on Telegram at src-002.test/linkvendor | other-spam | n/a | 1 | 1 | high | spam |
| Schedule service | generic | n/a | 2 | 2 | high | n/a |
| HVAC | exact-match | n/a | 1 | 311 | high | n/a |
| Lakeside HVAC, AC Repair & House Generators | exact-match | AC Repair | 1 | 1 | high | n/a |
| $350 (Kestrel, nh) pic hide this posting restore restore this posting. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | n/a | 1 | 1 | high | n/a |
| Pinewood, FS | other-spam | n/a | 1 | 2 | low | other |
| Careers | generic | n/a | 3 | 13 | high | n/a |
| Read more | generic | n/a | 1 | 1 | high | n/a |
| Turn off the air conditioner. Air Conditioner Problems? How To Fix A Frozen Evaporator Coil | exact-match | Cooling | 1 | 1 | high | n/a |
| Financing | generic | n/a | 1 | 8 | high | n/a |
| This is just air conditioner, no furnace unit… scaring huh? Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | n/a | 1 | 1 | high | n/a |
| Homepage | generic | n/a | 1 | 1 | high | n/a |
| SCHEDULE NOW! | generic | n/a | 1 | 8 | high | n/a |
| COOLING YOUR HOME WITH CENTRAL AIR CONDITIONER ... | exact-match | Cooling | 1 | 1 | high | n/a |
| Redford, FS | other-spam | n/a | 1 | 2 | low | other |
| Gull Point, FS | other-spam | n/a | 1 | 2 | low | other |
| A SHORT HISTORY OF AIR CONDITIONING - Fixture Heat | branded | n/a | 6 | 7 | high | n/a |
| Alderton, FS | other-spam | n/a | 1 | 2 | low | other |
| www.fixture-heating.test | naked-url | n/a | 30 | 209 | high | n/a |
| Locations | generic | n/a | 1 | 490 | high | n/a |
| https://www.fixture-heating.test/service-area/hvac/Brookline-fs/ | naked-url | n/a | 1 | 1 | high | n/a |
| Get Noticed Online ? src-001.test Thanks fixture-heating.test! | other-spam | n/a | 1 | 2 | high | spam |
| Southbank, FS | other-spam | n/a | 1 | 2 | low | other |
| Furnace Maintenance | exact-match | HVAC Maintenance | 3 | 14 | high | n/a |
| https://fixture-heating.test/what-is-a-ductless-mini-split-ac-unit/ | naked-url | n/a | 1 | 7 | high | n/a |
| Enhance Your Site’s https://fixture-heating.test for Ahrefs Domain Rating, Moz Domain Authority, & Majestic Trust Flow with High Quality Seo Dofollow Backlinks \| See Results First Pay later at src-003.test | other-spam | n/a | 1 | 1 | high | spam |
| https://www.fixture-heating.test/contact-us | naked-url | n/a | 1 | 1 | high | n/a |
| Air conditioning (also a/c, air con) is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment. Attic Ac Unit Sweating - Image Balcony and Attic ... | exact-match | Cooling | 1 | 1 | high | n/a |
| https://fixture-heating.test/service-area/Maplewood-fs-heating-cooling | naked-url | n/a | 1 | 13 | high | n/a |
| Fixture Heat Cooling Local Hvac Services | branded | n/a | 2 | 2 | high | n/a |
| Tankless Water Heaters Services In Maplewood, FS | exact-match | Plumbing | 1 | 2 | high | n/a |
| COMMON HVAC NOISES AND WHAT TO DO ABOUT THEM | exact-match | n/a | 1 | 1 | high | n/a |
| Heat Pump Services | exact-match | Heat Pump | 2 | 9 | high | n/a |
| Visit Fixture Heat LLC's Website | branded | n/a | 1 | 3 | high | n/a |
| Elmview FS Heating, Cooling & Home Comfort \| Fixture Heat | branded | n/a | 1 | 1 | high | n/a |
| Fixture Heat new arrivals heating and air | branded | n/a | 1 | 1 | high | n/a |
| Obviously, you need an expert. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | n/a | 1 | 1 | high | n/a |
| Air conditioners have different btu values, which essentially determines the cooling capacity of the appliance. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | n/a | 1 | 1 | high | n/a |
| ductless mini split ac unit comfort | exact-match | Ductless Mini-Split | 1 | 1 | high | n/a |
| Maintenance Agreement | exact-match | HVAC Maintenance | 2 | 9 | high | n/a |
| Air Conditioning Replacement | exact-match | Cooling | 2 | 11 | high | n/a |
| 24/7 Heat Pump Service In Maplewood & Springfield, FS \| Call Now | exact-match | Heat Pump | 2 | 2 | high | n/a |
| spring hvac maintenance checklist comfort | exact-match | HVAC Maintenance | 1 | 3 | high | n/a |
| Cliffside FS home heating ac repair services comfort | exact-match | AC Repair | 1 | 1 | high | n/a |
| Furnace Repair Springfield FS | exact-match | Heating Repair | 2 | 2 | high | n/a |

## Exact-match Cluster Map

| Cluster signature | Label | Member anchors | Links |
|---|---|---|---|
| 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | ac repair | cliffside fs home heating ac repair services comfort\|lakeside hvac ac repair house generators | 2 |
| d0e7967c903fbae17866768093d659b015c55e56 | cooling | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic\|air conditioning replacement\|cooling your home with central air conditioner\|turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil | 5 |
| 437acec60aba16e8d888e35d9397ecd527156489 | ductless mini split | ductless mini split ac unit comfort | 1 |
| 01013a7f9a9d412629aa441648c2e4f756e4ad3e | heat pump | 24 7 heat pump service in maplewood springfield fs call now\|heat pump services | 4 |
| 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | heating repair | furnace repair springfield fs | 2 |
| 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | hvac maintenance | furnace maintenance\|maintenance agreement\|spring hvac maintenance checklist comfort | 6 |
| fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | plumbing | tankless water heaters services in maplewood fs | 1 |

## Competitor Benchmark

Bucket rows per pull (anchor row counts):

| Pull | branded | naked_url | exact_match | generic | other_spam | total |
|---|---|---|---|---|---|---|
| target | 9 | 5 | 16 | 7 | 8 | 45 |
| fixture-rival-test | 1 | 0 | 7 | 2 | 21 | 31 |
| fixture-rival-two-test | 2 | 1 | 0 | 1 | 0 | 4 |

Share against the competitor median (referring-domain weighted) [us-6285999] [ahrefs-anchor-study-2020-04-03]:

| Observation | Target | Competitor median | fixture-rival-test | fixture-rival-two-test |
|---|---|---|---|---|
| branded_share_vs_competitor_median | 0.1667 | 0.2747 | 0.0039 | 0.5455 |
| naked_url_share_vs_competitor_median | 0.3778 | 0.1364 | 0 | 0.2727 |
| exact_match_share_vs_competitor_median | 0.2556 | 0.0294 | 0.0588 | 0 |

Exact-match cluster coverage (anchor row counts):

| Cluster | Target | fixture-rival-test | fixture-rival-two-test |
|---|---|---|---|
| AC Repair | 2 | 0 | 0 |
| Cooling | 4 | 2 | 0 |
| Ductless Mini-Split | 1 | 0 | 0 |
| HVAC Maintenance | 3 | 0 | 0 |
| Heat Pump | 2 | 0 | 0 |
| Heating Repair | 1 | 1 | 0 |
| Plumbing | 1 | 1 | 0 |

Clusters where only competitors have exact-match anchors: none. Clusters where only the target has them: AC Repair, Ductless Mini-Split, HVAC Maintenance, Heat Pump [ahrefs-anchor-study-2020-04-03].

## Patent-bound Signals

| Detector | Scope | Pattern | Severity | Metrics | Citations |
|---|---|---|---|---|---|
| patent-surge-detection | competitor:fixture-rival-test | inbound link surge | critical | window_start=2022-12-16; window_end=2022-12-29; input_row_count=30; first_seen_row_count=25; window_days=14; median_lookback_days=90; surge_ratio=160.7143; window_link_count=25; lookback_median_daily_count=0 | [us-8407231] [us-8577893] |
| patent-surge-detection | competitor:fixture-rival-two-test | no surge detected | info | window_start=2024-11-05; window_end=2024-11-18; input_row_count=3; first_seen_row_count=1; window_days=14; median_lookback_days=90; surge_ratio=6.4286; window_link_count=1; lookback_median_daily_count=0 | [us-8407231] [us-8577893] |
| patent-surge-detection | target | inbound link surge | critical | window_start=2022-07-04; window_end=2022-07-17; input_row_count=61; first_seen_row_count=18; window_days=14; median_lookback_days=90; surge_ratio=115.7143; window_link_count=18; lookback_median_daily_count=0 | [us-8407231] [us-8577893] |
| patent-branded-share | competitor:fixture-rival-test | branded share distribution | info | branded_count=1; naked_url_count=0; exact_match_count=7; generic_count=2; spam_count=21; total_legitimate=10; branded_share=0.0039; editorial_citation_gap=-6 | [us-6285999] |
| patent-branded-share | competitor:fixture-rival-two-test | branded share distribution | info | branded_count=2; naked_url_count=1; exact_match_count=0; generic_count=1; spam_count=0; total_legitimate=4; branded_share=0.5455; editorial_citation_gap=1 | [us-6285999] |
| patent-branded-share | target | branded share distribution | info | branded_count=9; naked_url_count=5; exact_match_count=16; generic_count=7; spam_count=8; total_legitimate=37; branded_share=0.1667; editorial_citation_gap=-12 | [us-6285999] |

Branded share is reported as context only. The patent sets no branded-share target, so no severity is attached [us-6285999].

The source-topicality detector emitted no findings. The pulls carry no referring-domain or backlink source text, so no exact-match anchor had source text to score [us-7603345] [us-10235423].

## Service-page Coverage

| Cluster | Status | Reason |
|---|---|---|
| heat pump | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ac repair | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ductless mini split | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| heating repair | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| hvac maintenance | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| cooling | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| plumbing | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |

## Context Fingerprint Findings

No context-fingerprint cluster reached the five-row minimum. Only 2 target links carry both snippets. The 28 fixture-rival-test links with both snippets formed no group of five rows sharing three rare tokens, and fixture-rival-two-test has no snippet rows [us-8577893].

## Link Surge Findings

Each pull is scored on its busiest 14-day window against the median daily count over the prior 90 days [us-8407231] [us-8577893]. The patent names no velocity threshold for manipulation, so the grade marks a window for review only [us-8407231].

| Scope | Pattern | Severity | Window | Window links | Lookback median | Surge ratio | Daily counts |
|---|---|---|---|---|---|---|---|
| competitor:fixture-rival-test | inbound link surge | critical | 2022-12-16 to 2022-12-29 | 25 | 0 | 160.7143 | 17 4 1 1 1 0 0 0 0 0 0 1 0 0 |
| competitor:fixture-rival-two-test | no surge detected | info | 2024-11-05 to 2024-11-18 | 1 | 0 | 6.4286 | 1 0 0 0 0 0 0 0 0 0 0 0 0 0 |
| target | inbound link surge | critical | 2022-07-04 to 2022-07-17 | 18 | 0 | 115.7143 | 1 0 0 5 2 0 1 2 0 0 0 2 3 2 |

Target surge links:

| Link ID | Source URL | Anchor | First seen |
|---|---|---|---|
| 78aa4ebbb442 | https://src-064.test/ | (empty) | 2022-07-07T06:56:00Z |
| 59edc6d7933f | https://src-065.test/ | (empty) | 2022-07-04T11:07:23Z |
| af5d83cafb92 | https://src-065.test/ | (empty) | 2022-07-07T07:34:59Z |
| 885d15ac9c70 | https://src-065.test/ | (empty) | 2022-07-15T10:47:47Z |
| 15063cde6c9f | https://src-064.test/category/news/ | (empty) | 2022-07-10T19:37:05Z |
| 2db8c74f4c64 | https://src-065.test/tag/shooting/ | (empty) | 2022-07-11T17:16:29Z |
| 827d634bfd96 | https://src-065.test/tag/tracy-carter/ | (empty) | 2022-07-11T08:43:32Z |
| 80410ef883da | https://src-072.test/swap-shop-listings/ | www.fixture-heating.test | 2022-07-16T14:27:10Z |
| fe7d11fa9a41 | https://src-072.test/swap-shop-listings/ | www.fixture-heating.test | 2022-07-16T14:27:10Z |
| 9ac7d618d5ce | https://src-065.test/tag/murder/ | (empty) | 2022-07-08T13:59:44Z |
| 97dbf98993e0 | https://src-073.test/ | Fixture Heat Logo (1) | 2022-07-07T09:38:17Z |
| 6e1d0d380bfb | https://src-065.test/obituaries/ | (empty) | 2022-07-15T10:49:45Z |
| 6c0686d2d312 | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | (empty) | 2022-07-16T04:11:52Z |
| bdb8973132e3 | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | (empty) | 2022-07-08T02:44:25Z |
| d54a8b76a503 | https://src-065.test/category/Cliffside-fs/ | (empty) | 2022-07-17T19:24:58Z |
| 53308c10ca66 | https://src-065.test/category/Cliffside-fs/ | (empty) | 2022-07-07T07:13:28Z |
| 48ac17e9bbb9 | https://src-065.test/page/2/ | (empty) | 2022-07-07T14:49:09Z |
| a82aa92ee935 | https://src-065.test/page/2/ | (empty) | 2022-07-17T15:35:57Z |

## Link quality audit (Ahrefs vendor signals)

Grades use the [15] vocabulary: clean, low, medium, high, critical and ungraded. They come from Ahrefs API fields only [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-url-rating] [ahrefs-traffic].

| Scope | Total | clean | low | medium | high | critical | ungraded |
|---|---|---|---|---|---|---|---|
| target | 61 | 2 | 4 | 51 | 3 | 1 | 0 |
| competitor:fixture-rival-test | 30 | 0 | 2 | 28 | 0 | 0 | 0 |
| competitor:fixture-rival-two-test | 3 | 1 | 0 | 1 | 0 | 1 | 0 |

Per-link grades:

| Scope | Grade | Source URL | Target URL | Detector | Rule IDs | Citation chain | Ahrefs signals |
|---|---|---|---|---|---|---|---|
| competitor:fixture-rival-test | low | https://src-071.test/near-me/Fakestate/morrisville/hvac/ | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=81; UR=0.5; traffic=3; traffic_domain=null; type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | low | https://src-070.test/us/FS/Springfield/profile/heating-and-air-conditioning/fixture-rival-heating-air-plumbing-0593-90006757 | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=93; UR=11; traffic=1; traffic_domain=null; type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-104.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-108.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-120.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-124.test/ | https://src-075.test/s/https:/src-074.test | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-100.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-097.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-110.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=35; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-116.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-118.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-109.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-113.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-114.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-121.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-106.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-111.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-099.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-117.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-102.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-107.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-122.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-103.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-101.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-098.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-105.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-115.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-123.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-119.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-test | medium | https://src-112.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=52; traffic=0; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-two-test | clean | https://src-201.test/reviews/local-hvac | https://fixture-rival-two.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=34; UR=18; traffic=120; traffic_domain=120; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-two-test | critical | https://src-203.test/links | https://fixture-rival-two.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=true; DR=12; UR=4; traffic=8; traffic_domain=8; type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| competitor:fixture-rival-two-test | medium | https://src-202.test/guides/furnace-install | https://fixture-rival-two.test/install | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=9; traffic=45; traffic_domain=45; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | clean | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | clean | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | critical | https://spam-src-101.test/placements/hvac-seo | https://www.fixture-heating.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=true; DR=1.1; UR=0.3; traffic=0; traffic_domain=0; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | high | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=0; traffic=13; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | high | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | high | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | low | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=93; UR=4.6; traffic=23; traffic_domain=null; type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| target | low | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=90; UR=0; traffic=25; traffic_domain=null; type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| target | low | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | is_spam=false; DR=28; UR=16; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | low | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=81; UR=1.6; traffic=19; traffic_domain=null; type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=7; traffic=12; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=29; UR=8; traffic=74; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=66; UR=4.7; traffic=23; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=12; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=11; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.7; traffic=12; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.3; traffic=32; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=870; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=4.5; traffic=32; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.2; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=11; traffic=870; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.9; traffic=11; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| target | medium | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |

Sponsored and UGC subset: no graded link has a sponsored or ugc link type in this run [ahrefs-link-attributes] [google-link-attributes].

No user-supplied CSV enrichment applies, because this run used the Ahrefs API. Ahrefs publishes no numeric spam score for these links [ahrefs-no-spam-score-note].

## Toxic-link audit (4-tier classification)

Tiers use the [16] vocabulary: Tier 0, Tier 1, Tier 2 and Tier 3 [toxicity-tier-0] [toxicity-tier-1] [toxicity-tier-2] [toxicity-tier-3]. The window is 90 days and holds 1 link.

| Tier | Links in window |
|---|---|
| Tier 0 | 0 |
| Tier 1 | 0 |
| Tier 2 | 0 |
| Tier 3 | 1 |

| Tier | Reason | Anchor | Referring domain | Referring page URL | First seen | DR | Ahrefs is_spam | Citation |
|---|---|---|---|---|---|---|---|---|
| Tier 3 | spam-signal:spam-signal-vendor-tokens | buy backlinks cheap seo links | spam-src-101.test | https://spam-src-101.test/placements/hvac-seo | 2026-10-10T08:00:00Z | 1.1 | true | [toxicity-tier-3] [spam-signal-vendor-tokens] |

## Disavow Candidates

Upload advice: recommended

Nothing is uploaded automatically. Each line below needs analyst review before any upload [disavow-justification-stance].

| Entry | Detector IDs | Rule IDs | Source IDs | Reason | Citation |
|---|---|---|---|---|---|
| domain:spam-src-101.test | 15, 16 | tier-primary-toxic-tail, link-grade-target-scope-consensus | spam-src-101.test | patent-flagged toxic tail corroborated by a second detector | [toxicity-tier-3] [ahrefs-is-spam-field] [disavow-justification-stance] |

Single-detector candidates:

| Host | Detector IDs | Rule IDs | Note | Citation |
|---|---|---|---|---|
| src-073.test | 15 | link-grade-target-scope-consensus | No corroborating [16] or [08] signal - disavow withheld. | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [disavow-justification-stance] |

The cumulative file carries 1 prior line from `prior.txt` (status uploaded, source google-search-console) plus this run's new line, for 2 lines in total [disavow-justification-stance]. The TLD review list is empty.

## Analyst Notes

- Competitor brand names: both competitor hosts already had entries in the target vocabulary, so the extraction step wrote nothing and the re-import left `manifest.competitor_brands` unchanged.
- The anchor "Lakeside HVAC, AC Repair & House Generators" no longer carries the brand suffix in this pull. It now classifies as exact-match in the ac repair cluster, which accounts for part of the branded and exact-match bucket deltas.
- Surge window choice: each pull is scored on its busiest 14-day window. The lookback median is floored at one link per 90 days so the ratio stays finite when the lookback holds no links [us-8407231].
- Brand-share counting: the prior pack predates the counting change, so the brand-share delta is shown with both values and is not read as movement in branded referring domains [us-6285999].
- Service-page coverage is unavailable for all 7 clusters, because the manifest records no technical SEO pack.
- The src-073.test sponsor page links grade high on weak-source signals only. No second detector corroborates them, so the builder withheld them from upload [ahrefs-url-rating].

## Sources

### patent-reference

- [us-10235423] US 10,235,423 B2 — Ranking search results based on entity metrics
- [us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database
- [us-7603345] US 7,603,345 B2 — Detecting spam documents in a phrase based information retrieval system
- [us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria
- [us-8577893] US 8,577,893 B1 — Ranking based on reference contexts

### data-studies

- [ahrefs-anchor-study-2020-04-03] Ahrefs, Anchor Text: A Data-Driven Guide, 384,614 web pages studied, 2020-04-03

### ahrefs-signal-reference

- [ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04
- [ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04
- [ahrefs-link-attributes] Ahrefs, All backlinks API link attributes, retrieved 2026-05-04
- [ahrefs-no-spam-score-note] Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04
- [ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04
- [ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04
- [google-link-attributes] Google Search Central, Qualify outbound links, retrieved 2026-05-04

### toxicity-rules

- [toxicity-tier-0] Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract
- [toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract
- [toxicity-tier-2] Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract
- [toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

### spam-signals

- [spam-signal-vendor-tokens] Spam Signals, vendor-token denylist, backlink audit tiering contract

### disavow-rules

- [disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
