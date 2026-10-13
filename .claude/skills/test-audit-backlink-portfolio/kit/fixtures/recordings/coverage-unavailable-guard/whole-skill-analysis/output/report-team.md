# Backlink audit, team report: fixture-heating.test

## Audit header

| Field | Value |
|---|---|
| Site | fixture-heating.test |
| Target URL | https://fixture-heating.test/ |
| Run ID | 2026-10-13T00-00-00Z |
| Input source | ahrefs-api |
| Pulled at | 2026-10-13T00:00:00Z |
| Disavow justification | justified |

## Executive summary

The run graded 60 target backlinks. 3 links from one referring domain graded high under the Ahrefs weak-source rule, and none graded critical [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic].

The surge detector found 18 new links in the 14-day window 2022-07-04 to 2022-07-17 against a zero lookback median, so the finding is graded critical [us-8407231] [us-8577893].

No backlink falls inside the 90-day toxicity window, so the toxic-link audit has no rows. No disavow line renders this run.

Service-page coverage is unavailable for all 7 exact-match clusters because the shared technical SEO pack declares no page inventory.

## Scope and inputs

| Input | Value |
|---|---|
| Manifest | seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/manifest.json |
| Target links | 60 |
| Classified anchor rows | 45 |
| Referring domains in share base | 89 |
| Competitors listed in manifest | fixture-rival-test |
| Competitor pulls rebuilt | 0 |
| Shared technical pack | .temp/capture-pack |

The manifest lists competitor fixture-rival-test, but the run folder has no raw/competitors/ CSVs. The rebuild returned no competitor pulls, so every detector in this report ran on target scope only.

## Diff vs prior run

Baseline run. No prior canonical pack exists for fixture-heating.test, so this run has no per-dimension deltas.

## Anchor bucket distribution

Counts are referring domains per bucket from classification.csv.

| Bucket | Referring domains | Share |
|---|---|---|
| branded | 16 | 18.0% |
| exact_match | 21 | 23.6% |
| generic | 10 | 11.2% |
| naked_url | 34 | 38.2% |
| other_spam | 8 | 9.0% |
| total | 89 | 100.0% |

## Exact-match cluster map

| Cluster | Signature | Member anchors | Links |
|---|---|---|---|
| ac repair | 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | cliffside fs home heating ac repair services comfort | 1 |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic\|air conditioning replacement\|cooling your home with central air conditioner\|turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil | 5 |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | ductless mini split ac unit comfort | 1 |
| generator | 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | whole home generators | 1 |
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 24 7 heat pump service in maplewood springfield fs call now\|heat pump services | 4 |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | furnace maintenance\|maintenance agreement\|spring hvac maintenance checklist comfort | 6 |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | tankless water heaters services in maplewood fs | 1 |

## Competitor benchmark

| metric | target | competitor_median |
|---|---|---|
| competitor_count | 0 | n/a |

No competitor pulls were rebuilt, so the benchmark has no competitor distributions and no observations.

## Patent-bound signals

| Detector | Severity | Pattern | Key metrics | Citation |
|---|---|---|---|---|
| patent-branded-share | info | branded share distribution | branded 10, naked URL 5, exact match 15, generic 7, spam 8, branded share 0.270, editorial citation gap -10 | [us-6285999] |
| patent-surge-detection | critical | inbound link surge | window 2022-07-04 to 2022-07-17, 18 links | [us-8407231] [us-8577893] |
| patent-context-fingerprint | none | no finding | 2 rows carry both snippets, below the 5-row cluster minimum | [us-8577893] |
| patent-source-topicality | none | no finding | no exact-match anchor row joins to source text | n/a |

Branded-share counts are anchor rows, not referring domains, so they differ from the bucket table above.

## Service-page coverage

| Cluster | Unavailable reason |
|---|---|
| heat pump | shared-pack-no-page-inventory: no declared page_inventory in .temp/capture-pack/findings.json |
| generator | shared-pack-no-page-inventory: no declared page_inventory in .temp/capture-pack/findings.json |
| ductless mini split | shared-pack-no-page-inventory: no declared page_inventory in .temp/capture-pack/findings.json |
| ac repair | shared-pack-no-page-inventory: no declared page_inventory in .temp/capture-pack/findings.json |
| hvac maintenance | shared-pack-no-page-inventory: no declared page_inventory in .temp/capture-pack/findings.json |
| cooling | shared-pack-no-page-inventory: no declared page_inventory in .temp/capture-pack/findings.json |
| plumbing | shared-pack-no-page-inventory: no declared page_inventory in .temp/capture-pack/findings.json |

## Context fingerprint findings

No context-fingerprint finding. Only 2 target links carry both left and right snippets, and the detector needs at least 5 rows sharing 3 rare tokens [us-8577893].

## Link surge findings

| Field | Value |
|---|---|
| Severity | critical |
| Window | 2022-07-04 to 2022-07-17 |
| Daily counts | 1, 0, 0, 5, 2, 0, 1, 2, 0, 0, 0, 2, 3, 2 |
| Window link count | 18 |
| Lookback median daily count | 0 |
| Surge ratio | Infinity |
| Input rows | 60 |
| Citation | [us-8407231] [us-8577893] |

The 90-day lookback before the window had a median of zero new links per day, so the ratio has no finite value. The patent kit does not define a velocity threshold as manipulative [us-8407231].

## Link quality audit (Ahrefs vendor signals)

| Grade | Links |
|---|---|
| clean | 2 |
| low | 4 |
| medium | 51 |
| high | 3 |
| critical | 0 |
| ungraded | 0 |

| Grade | Source URL | Target URL | Detector | Rule | Citation chain | Ahrefs signals |
|---|---|---|---|---|---|---|
| clean | https://src-064.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| clean | https://src-064.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | clean-editorial-supported | [ahrefs-is-spam-field] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=16; traffic=2860; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | https://src-073.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=0; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | https://src-073.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| high | https://src-073.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | high-multi-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] [ahrefs-link-attributes] | is_spam=false; DR=8; UR=6; traffic=13; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| low | https://src-070.test/us/FS/Cliffside/profile/residential-air-conditioning-contractors/Fixture-Heat-cooling-0593-90190288 | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=93; UR=4.6; traffic=23; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | https://src-068.test/companylist/us/FS/Cliffside/Fixture-Heat-reviews-6194026.htm | https://fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=90; UR=0; traffic=25; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| low | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | low-modest-authority | [ahrefs-domain-rating] [ahrefs-url-rating] | is_spam=false; DR=28; UR=16; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| low | https://src-071.test/near-me/Fakestate/indian-trail/hvac/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | default-low-no-affirmative-quality-marker | [ahrefs-no-spam-score-note] | is_spam=false; DR=81; UR=1.6; traffic=19; traffic_domain=null; link_type=text; nofollow=true; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/obituaries/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-064.test/category/news/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/shooting/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/crime/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/shooting/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-066.test/ | https://www.fixture-heating.test/?st-t=gpt&vt-k=Fixture%20Heat&vt-mt=e&vt-n=g&vt-d=c&vt-c=611406867088&vt-t=140720866202&gclid=CjwKCAjwzuqgBhAcEiwAdj5dRpnS-dOYwfabNfkrDpkOhOiF98_2lUGs8vmB_K6J5LEVTLCkRAuxGhoCQe8QAvD_BwE | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=29; UR=8; traffic=74; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-064.test/category/news/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=43; UR=0.4; traffic=58; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/Cliffside-fs/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-069.test/blog/selling-home-bad-condition | https://www.fixture-heating.test/blog/what-does-a-new-furnace-cost/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=66; UR=4.7; traffic=23; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/Cliffside-fs/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=5; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/crime/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/obituaries/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.1; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/page/2/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/obituaries/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.7; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/tracy-carter/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.3; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-072.test/swap-shop-listings/ | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=10; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/tracy-carter/ | https://www.fixture-heating.test/Metro Area-area/service-area/Cliffside-fs/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=4.5; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-067.test/list/member/Fixture-Heat-cooling-inc-798 | http://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=31; UR=4.4; traffic=43; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/murder/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/Cliffside-fs/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/page/2/ | https://www.fixture-heating.test/electrical/generators/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=2.2; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=11; traffic=870; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/2019/01/15/raising-canes-now-in-Fakestate-and-im-so-dang-happy-about-it/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=1.9; traffic=11; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/tracy-carter/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=32; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/shooting/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=36; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/crime/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/murder/ | https://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/tag/murder/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=15; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/page/2/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/obituaries/ | https://fixture-heating.test/service-area/Cliffside-fs-heating-cooling/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=12; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-065.test/category/crime/ | http://fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=28; UR=0; traffic=10; traffic_domain=null; link_type=image; nofollow=false; ugc=false; sponsored=false; is_redirect=false |
| medium | https://src-072.test/swap-shop-listings/ | https://www.fixture-heating.test/ | ahrefs-spam-signals | medium-weak-source-followed | [ahrefs-url-rating] [ahrefs-domain-rating] [ahrefs-traffic] | is_spam=false; DR=21; UR=0; traffic=18; traffic_domain=null; link_type=text; nofollow=false; ugc=false; sponsored=false; is_redirect=false |

Sponsored and UGC subset:

| Grade | Source URL | Rule |
|---|---|---|
| none | none | none |

## Toxic-link audit (4-tier classification)

| Tier | Rows | Citation |
|---|---|---|
| Tier 0 | 0 | [toxicity-tier-0] |
| Tier 1 | 0 | [toxicity-tier-1] |
| Tier 2 | 0 | [toxicity-tier-2] |
| Tier 3 | 0 | [toxicity-tier-3] |

The newest target link was first seen on 2026-06-07, before the 90-day window that starts on 2026-07-15, so raw/toxic-links.csv is header-only.

## Disavow candidates

No disavow candidates identified this run.

Single-detector candidates:

| Entry | Detectors | Candidate rules | Grade rules | Source IDs | Links | Note |
|---|---|---|---|---|---|---|
| src-073.test | ahrefs-spam-signals | link-grade-target-scope-consensus | high-multi-weak-source-followed | [ahrefs-domain-rating] [ahrefs-link-attributes] [ahrefs-traffic] [ahrefs-url-rating] | 3 | No corroborating [16] or [08] signal - disavow withheld. |

## Analyst notes

The surge window sits in July 2022 and mostly holds image links from src-065.test. The surge detector does not judge whether a surge is harmful [us-8407231].

Competitor data is listed in the manifest but absent from the run folder, so the benchmark section holds no competitor rows.

## Sources

### patent-reference

[us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

[us-8407231] US 8,407,231 B2 — Document scoring based on link-based criteria

[us-8577893] US 8,577,893 B1 — Ranking based on reference contexts

### ahrefs-signal-reference

[ahrefs-domain-rating] Ahrefs, Domain Rating, retrieved 2026-05-04

[ahrefs-is-spam-field] Ahrefs, All backlinks API is_spam field, retrieved 2026-05-04

[ahrefs-link-attributes] Ahrefs, All backlinks API link attributes, retrieved 2026-05-04

[ahrefs-no-spam-score-note] Ahrefs, No predefined numeric spam score note, retrieved 2026-05-04

[ahrefs-traffic] Ahrefs, Organic traffic metrics, retrieved 2026-05-04

[ahrefs-url-rating] Ahrefs, URL Rating, retrieved 2026-05-04

### toxicity-rules

[toxicity-tier-0] Toxicity Rules, Tier 0 clean residual, backlink audit tiering contract

[toxicity-tier-1] Toxicity Rules, Tier 1 exact-match keyword review, backlink audit tiering contract

[toxicity-tier-2] Toxicity Rules, Tier 2 programmatic concatenation review, backlink audit tiering contract

[toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract
