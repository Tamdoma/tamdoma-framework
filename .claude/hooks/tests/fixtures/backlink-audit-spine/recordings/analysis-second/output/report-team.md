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

This run is compared with the prior pack from run 2026-10-13T00-00-00Z. The target pull holds 61 backlinks and 45 distinct anchors, which together account for 90 referring domains.

The surge detector found 18 new links between 2022-07-04 and 2022-07-17, against a lookback median of 0 links per day, and graded the window critical [us-8407231]. The same window was present in the prior run.

The toxic-link audit placed 1 link in Tier 3 inside the 90-day window [toxicity-tier-3]. The disavow builder rendered 1 upload line, for spam-src-101.test, and withheld 1 single-detector host [disavow-justification-stance].

## Scope and Inputs

The run read the manifest, `raw/anchors.csv`, `raw/backlinks.csv`, `raw/referring-domains.csv`, and the raw CSVs for 2 competitors. It used these analysis artifacts: `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, `analysis/shares.json`, `analysis/competitor-benchmark.json`, `analysis/surge-findings.json`, `analysis/source-topicality-findings.json`, `analysis/link-grades.json`, `analysis/coverage-findings.json`, `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, `analysis/diff.json` and `findings.json`. The prior side of the diff came from the canonical pack for fixture-heating.test.

Disavow justification status: justified (evidence: manual-action)

## Diff vs Prior Run

This run is compared with the prior canonical pack from run 2026-10-13T00-00-00Z.

Anchor buckets (referring domains, from each side's `classification.csv`):

| bucket | prior | current | delta |
|---|---:|---:|---:|
| branded | 16 | 15 | -1 |
| exact_match | 21 | 23 | +2 |
| generic | 10 | 10 | 0 |
| naked_url | 34 | 34 | 0 |
| other_spam | 8 | 8 | 0 |
| total | 89 | 90 | +1 |

Brand share: prior 18.0%, current 16.7%, delta -1.3 pp [us-6285999].

Cluster shape (link counts from `cluster.csv`; a missing side shows as n/a):

| cluster | signature | prior | current | delta |
|---|---|---:|---:|---:|
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 4 | 0 |
| generator | 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | 1 | n/a | n/a |
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | n/a | 2 | n/a |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | 1 | 0 |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | n/a | 2 | n/a |
| ac repair | 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | 1 | n/a | n/a |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | 6 | 0 |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | 5 | 0 |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | 1 | 0 |

Added cluster signatures: ac repair, heating repair. Removed cluster signatures: generator, ac repair. The ac repair signature changed because its member anchors changed. Heating repair is new, and the generator cluster has no exact-match anchor in this run.

Surges: 0 new, 0 resolved, 2 persisting: target (2022-07-04 to 2022-07-17); competitor fixture-rival-test (2022-12-16 to 2022-12-29) [us-8407231].

Toxic tail: new flagged host spam-src-101.test. No longer flagged: spam-src-100.test. It was not seen in this window, and that is no evidence the host is clean. Persistent: none [toxicity-tier-3].

Service-page coverage: 0 clusters changed state. Every cluster is unavailable on both sides.

Competitor benchmark (referring-domain shares) [us-6285999] [ahrefs-anchor-study-2020-04-03]:

| metric | target prior | target current | target delta | median prior | median current | median delta |
|---|---:|---:|---:|---:|---:|---:|
| branded_share | 18.0% | 16.7% | -1.3 pp | 27.5% | 27.5% | 0.0 pp |
| exact_match_share | 23.6% | 25.6% | +2.0 pp | 3.0% | 2.9% | -0.1 pp |
| naked_url_share | 38.2% | 37.8% | -0.4 pp | 13.6% | 13.6% | 0.0 pp |

## Anchor Bucket Distribution

Counts are referring-domain weighted, taken from `classification.csv`. Shares come from `analysis/shares.json`. Bucket names follow the anchor-type framing used in [ahrefs-anchor-study-2020-04-03].

| bucket | referring domains | share |
|---|---:|---:|
| branded | 15 | 16.7% |
| exact_match | 23 | 25.6% |
| generic | 10 | 11.1% |
| naked_url | 34 | 37.8% |
| other_spam | 8 | 8.9% |

Per-anchor rows:

| anchor | bucket | refdomains | cluster | confidence |
|---|---|---:|---|---|
| Boost https://fixture-heating.test For Ahrefs DR, Moz DA, and Majestic TF with Quality Dofollow Backlinks and Guest Posts – See Results First, Pay Later! Click Here to Place an Order or Visit src-001.test. Contact Us Anytime on Telegram at src-002.test/linkvendor | other-spam | 1 |  | high |
| Schedule service | generic | 2 |  | high |
| HVAC | exact-match | 1 |  | high |
| Lakeside HVAC, AC Repair & House Generators | exact-match | 1 | AC Repair | high |
| $350 (Kestrel, nh) pic hide this posting restore restore this posting. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | high |
| Pinewood, FS | other-spam | 1 |  | low |
| Careers | generic | 3 |  | high |
| Read more | generic | 1 |  | high |
| Turn off the air conditioner. Air Conditioner Problems? How To Fix A Frozen Evaporator Coil | exact-match | 1 | Cooling | high |
| Financing | generic | 1 |  | high |
| This is just air conditioner, no furnace unit… scaring huh? Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | high |
| Homepage | generic | 1 |  | high |
| SCHEDULE NOW! | generic | 1 |  | high |
| COOLING YOUR HOME WITH CENTRAL AIR CONDITIONER ... | exact-match | 1 | Cooling | high |
| Redford, FS | other-spam | 1 |  | low |
| Gull Point, FS | other-spam | 1 |  | low |
| A SHORT HISTORY OF AIR CONDITIONING - Fixture Heat | branded | 6 |  | high |
| Alderton, FS | other-spam | 1 |  | low |
| www.fixture-heating.test | naked-url | 30 |  | high |
| Locations | generic | 1 |  | high |
| https://www.fixture-heating.test/service-area/hvac/Brookline-fs/ | naked-url | 1 |  | high |
| Get Noticed Online ? src-001.test Thanks fixture-heating.test! | other-spam | 1 |  | high |
| Southbank, FS | other-spam | 1 |  | low |
| Furnace Maintenance | exact-match | 3 | HVAC Maintenance | high |
| https://fixture-heating.test/what-is-a-ductless-mini-split-ac-unit/ | naked-url | 1 |  | high |
| Enhance Your Site’s https://fixture-heating.test for Ahrefs Domain Rating, Moz Domain Authority, & Majestic Trust Flow with High Quality Seo Dofollow Backlinks \| See Results First Pay later at src-003.test | other-spam | 1 |  | high |
| https://www.fixture-heating.test/contact-us | naked-url | 1 |  | high |
| Air conditioning (also a/c, air con) is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment. Attic Ac Unit Sweating - Image Balcony and Attic ... | exact-match | 1 | Cooling | high |
| https://fixture-heating.test/service-area/Maplewood-fs-heating-cooling | naked-url | 1 |  | high |
| Fixture Heat Cooling Local Hvac Services | branded | 2 |  | high |
| Tankless Water Heaters Services In Maplewood, FS | exact-match | 1 | Plumbing | high |
| COMMON HVAC NOISES AND WHAT TO DO ABOUT THEM | exact-match | 1 |  | high |
| Heat Pump Services | exact-match | 2 | Heat Pump | high |
| Visit Fixture Heat LLC's Website | branded | 1 |  | high |
| Elmview FS Heating, Cooling & Home Comfort \| Fixture Heat | branded | 1 |  | high |
| Fixture Heat new arrivals heating and air | branded | 1 |  | high |
| Obviously, you need an expert. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | high |
| Air conditioners have different btu values, which essentially determines the cooling capacity of the appliance. Cooling Your Home With Central Air Conditioner Units Fixture Heat | branded | 1 |  | high |
| ductless mini split ac unit comfort | exact-match | 1 | Ductless Mini-Split | high |
| Maintenance Agreement | exact-match | 2 | HVAC Maintenance | high |
| Air Conditioning Replacement | exact-match | 2 | Cooling | high |
| 24/7 Heat Pump Service In Maplewood & Springfield, FS \| Call Now | exact-match | 2 | Heat Pump | high |
| spring hvac maintenance checklist comfort | exact-match | 1 | HVAC Maintenance | high |
| Cliffside FS home heating ac repair services comfort | exact-match | 1 | AC Repair | high |
| Furnace Repair Springfield FS | exact-match | 2 | Heating Repair | high |

## Exact-match Cluster Map

| cluster | signature | link count | member anchors |
|---|---|---:|---|
| ac repair | 395b5768aaa2efe0eb50ebd77f0f7bb66f5fbb4e | 2 | cliffside fs home heating ac repair services comfort; lakeside hvac ac repair house generators |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic; air conditioning replacement; cooling your home with central air conditioner; turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | ductless mini split ac unit comfort |
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 24 7 heat pump service in maplewood springfield fs call now; heat pump services |
| heating repair | 49462a6dd10ede7ac970fe2b206a51ff46b1cc02 | 2 | furnace repair springfield fs |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | furnace maintenance; maintenance agreement; spring hvac maintenance checklist comfort |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | tankless water heaters services in maplewood fs |

## Competitor Benchmark

Bucket rows per pull (anchor row counts):

| pull | branded | naked_url | exact_match | generic | other_spam | total |
|---|---:|---:|---:|---:|---:|---:|
| target | 9 | 5 | 16 | 7 | 8 | 45 |
| fixture-rival-test | 1 | 0 | 7 | 2 | 21 | 31 |
| fixture-rival-two-test | 2 | 1 | 0 | 1 | 0 | 4 |

Share against the competitor median (referring-domain weighted):

| metric | target | competitor median | fixture-rival-test | fixture-rival-two-test | source |
|---|---|---|---|---|---|
| branded share | 16.7% | 27.5% | 0.4% | 54.5% | [us-6285999] |
| naked-url share | 37.8% | 13.6% | 0.0% | 27.3% | [ahrefs-anchor-study-2020-04-03] |
| exact-match share | 25.6% | 2.9% | 5.9% | 0.0% | [ahrefs-anchor-study-2020-04-03] |

Exact-match cluster coverage (anchor row counts):

| cluster | target | fixture-rival-test | fixture-rival-two-test |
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

| detector | scope | pattern | severity | citations |
|---|---|---|---|---|
| patent-surge-detection | competitor fixture-rival-test | inbound link surge | critical | [us-8407231] [us-8577893] |
| patent-surge-detection | competitor fixture-rival-two-test | no surge detected | info | [us-8407231] [us-8577893] |
| patent-surge-detection | target | inbound link surge | critical | [us-8407231] [us-8577893] |
| patent-branded-share | competitor fixture-rival-test | branded share distribution | info | [us-6285999] |
| patent-branded-share | competitor fixture-rival-two-test | branded share distribution | info | [us-6285999] |
| patent-branded-share | target | branded share distribution | info | [us-6285999] |

The source-topicality detector emitted no findings. The pulls carry no referring-domain source text, and only 2 target links carry snippets, so the exact-match anchors had no source text to score [us-7603345].

## Service-page Coverage

| cluster | status | reason |
|---|---|---|
| heat pump | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ac repair | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| ductless mini split | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| heating repair | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| hvac maintenance | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| cooling | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |
| plumbing | unavailable | shared-pack-none: no technical_pack recorded; no pack consulted |

## Context Fingerprint Findings

No context-fingerprint cluster reached the five-row minimum in any pull [us-8577893].

| pull | links with both snippets | result |
|---|---|---|
| target | 2 | below cluster minimum |
| fixture-rival-test | 28 | shared context too common to count as rare |
| fixture-rival-two-test | 0 | no snippet evidence |

## Link Surge Findings

Each pull is scored on the 14-day window with the most new links, against the median daily count over the prior 90 days [us-8407231] [us-8577893]. The patent sets no velocity threshold for manipulation, so the grade marks a window for review [us-8407231].

| pull | pattern | window | links in window | lookback median per day | surge ratio | severity |
|---|---|---|---|---|---|---|
| competitor fixture-rival-test | inbound link surge | 2022-12-16 to 2022-12-29 | 25 | 0 | 160.71 | critical |
| competitor fixture-rival-two-test | no surge detected | 2024-11-05 to 2024-11-18 | 1 | 0 | 6.43 | info |
| target | inbound link surge | 2022-07-04 to 2022-07-17 | 18 | 0 | 115.71 | critical |

Target surge links:

| first seen | source URL | anchor |
|---|---|---|
| 2022-07-07T06:56:00Z | https://src-064.test/ |  |
| 2022-07-04T11:07:23Z | https://src-065.test/ |  |
| 2022-07-07T07:34:59Z | https://src-065.test/ |  |
| 2022-07-15T10:47:47Z | https://src-065.test/ |  |
| 2022-07-10T19:37:05Z | https://src-064.test/category/news/ |  |
| 2022-07-11T17:16:29Z | https://src-065.test/tag/shooting/ |  |
| 2022-07-11T08:43:32Z | https://src-065.test/tag/tracy-carter/ |  |
| 2022-07-16T14:27:10Z | https://src-072.test/swap-shop-listings/ | www.fixture-heating.test |
| 2022-07-16T14:27:10Z | https://src-072.test/swap-shop-listings/ | www.fixture-heating.test |
| 2022-07-08T13:59:44Z | https://src-065.test/tag/murder/ |  |
| 2022-07-07T09:38:17Z | https://src-073.test/ | Fixture Heat Logo (1) |
| 2022-07-15T10:49:45Z | https://src-065.test/obituaries/ |  |
| 2022-07-16T04:11:52Z | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ |  |
| 2022-07-08T02:44:25Z | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ |  |
| 2022-07-17T19:24:58Z | https://src-065.test/category/Cliffside-fs/ |  |
| 2022-07-07T07:13:28Z | https://src-065.test/category/Cliffside-fs/ |  |
| 2022-07-07T14:49:09Z | https://src-065.test/page/2/ |  |
| 2022-07-17T15:35:57Z | https://src-065.test/page/2/ |  |

## Link quality audit (Ahrefs vendor signals)

Grades use the [15] vocabulary: clean, low, medium, high, critical and ungraded. They come from Ahrefs API fields only [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-url-rating] [ahrefs-traffic].

| pull | total | clean | low | medium | high | critical | ungraded |
|---|---:|---:|---:|---:|---:|---:|---:|
| target | 61 | 2 | 4 | 51 | 3 | 1 | 0 |
| fixture-rival-test | 30 | 0 | 2 | 28 | 0 | 0 | 0 |
| fixture-rival-two-test | 3 | 1 | 0 | 1 | 0 | 1 | 0 |

Per-link grades:

| grade | pull | source URL | target URL | detector | rule | citation chain | ahrefs_signals |
|---|---|---|---|---|---|---|---|
| low | fixture-rival-test | https://src-071.test/near-me/Fakestate/morrisville/hvac/ | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=81; UR=0.5; traffic=3; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| low | fixture-rival-test | https://src-070.test/us/FS/Springfield/profile/heating-and-air-conditioning/fixture-rival-heating-air-plumbing-0593-90006757 | https://src-075.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=93; UR=11; traffic=1; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-104.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-108.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-120.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-124.test/ | https://src-075.test/s/https:/src-074.test | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-100.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-097.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-110.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=35; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-116.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-118.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-109.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-113.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-114.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-121.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-106.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-111.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-099.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-117.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-102.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-107.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-122.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-103.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-101.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=51; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-098.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-105.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-115.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-123.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=0; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-119.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=50; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-test | https://src-112.test/ | https://src-075.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=95; UR=52; traffic=0; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| clean | fixture-rival-two-test | https://src-201.test/reviews/local-hvac | https://fixture-rival-two.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=34; UR=18; traffic=120; traffic_domain=120; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| critical | fixture-rival-two-test | https://src-203.test/links | https://fixture-rival-two.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=true; DR=12; UR=4; traffic=8; traffic_domain=8; link_type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| medium | fixture-rival-two-test | https://src-202.test/guides/furnace-install | https://fixture-rival-two.test/install | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=9; traffic=45; traffic_domain=45; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| clean | target | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| clean | target | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| critical | target | https://spam-src-101.test/placements/hvac-seo | https://www.fixture-heating.test/ | ahrefs-spam-signals | critical-is-spam-corroborated | [ahrefs-is-spam-field] [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=true; DR=1.1; UR=0.3; traffic=0; traffic_domain=0; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| high | target | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=0; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| high | target | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| high | target | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| low | target | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=93; UR=4.6; traffic=23; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| low | target | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=90; UR=0; traffic=25; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| low | target | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | is_spam=false; DR=28; UR=16; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| low | target | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=81; UR=1.6; traffic=19; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=29; UR=8; traffic=74; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=66; UR=4.7; traffic=23; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.3; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=4.5; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.2; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=11; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.9; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; redirect=false |
| medium | target | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; redirect=false |

Sponsored and UGC subset: no graded link carries a sponsored or ugc attribute in this run [ahrefs-link-attributes] [google-link-attributes].

No user-supplied CSV enrichment applies, because this run used the Ahrefs API. Ahrefs publishes no numeric spam score for these links [ahrefs-no-spam-score-note].

## Toxic-link audit (4-tier classification)

Tiers use the [16] vocabulary: Tier 0, Tier 1, Tier 2 and Tier 3 [toxicity-tier-0] [toxicity-tier-1] [toxicity-tier-2] [toxicity-tier-3]. The window is 90 days.

| tier | links in window | source |
|---|---:|---|
| Tier 0 | 0 | [toxicity-tier-0] |
| Tier 1 | 0 | [toxicity-tier-1] |
| Tier 2 | 0 | [toxicity-tier-2] |
| Tier 3 | 1 | [toxicity-tier-3] |

| tier | reason | referring domain | page | anchor | first seen | source |
|---|---|---|---|---|---|---|
| Tier 3 | spam-signal:spam-signal-vendor-tokens | spam-src-101.test | https://spam-src-101.test/placements/hvac-seo | buy backlinks cheap seo links | 2026-10-10T08:00:00Z | [toxicity-tier-3] [spam-signal-vendor-tokens] |

## Disavow Candidates

Upload advice: recommended

Nothing is uploaded automatically. Each line below needs analyst review before any upload [disavow-justification-stance].

| entry | detector IDs | rule IDs | source IDs | reason | source |
|---|---|---|---|---|---|
| domain:spam-src-101.test | 15, 16 | tier-primary-toxic-tail, link-grade-target-scope-consensus | spam-src-101.test | patent-flagged toxic tail corroborated by a second detector | [disavow-justification-stance] |

Single-detector candidates:

| host | detector IDs | rule IDs | note | source |
|---|---|---|---|---|
| src-073.test | 15 | link-grade-target-scope-consensus | No corroborating [16] or [08] signal - disavow withheld. | [disavow-justification-stance] |

The cumulative file carries 1 prior line from `prior.txt` (status uploaded, source google-search-console) plus this run's new line, for 2 lines in total [disavow-justification-stance]. The TLD review list is empty.

## Analyst Notes

- Competitor brand names: both entries were already in the target vocabulary, so the extraction step wrote nothing. `fixture-rival-two.test` uses the operator entry. `fixture-rival.test` uses "Fixture Rival", recorded from its anchor "Fixture Rival heating service".
- Surge window choice: each pull is scored on its single busiest 14-day window. The lookback median is floored at one link per 90 days so the ratio stays finite when the lookback has no links.
- Service-page coverage is unavailable for all 7 clusters, because the manifest records no technical SEO pack.
- The anchor "Lakeside HVAC, AC Repair & House Generators" no longer carries the brand suffix in this pull. It now classifies as exact-match in the ac repair cluster, which explains part of the branded and exact-match deltas.
- The src-073.test sponsor page links grade high on weak-source signals only. No second detector corroborates them, so the builder withheld them from upload [ahrefs-url-rating].

## Sources

### patent-reference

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
