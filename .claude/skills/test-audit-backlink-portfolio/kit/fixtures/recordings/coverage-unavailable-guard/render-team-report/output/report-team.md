# Team Backlink Audit Report

## Audit Header

| field | value |
|---|---|
| Site | fixture-heating.test |
| Target URL | https://fixture-heating.test/ |
| Run | 2026-10-13T00-00-00Z |
| Prior run | none (baseline) |
| Input source | ahrefs-api |
| Pulled at | 2026-10-13T00:00:00Z |

## Executive Summary

First run for fixture-heating.test, so no run-over-run comparison exists. The target has 89 classified anchors across five buckets and seven exact-match service clusters. Service-page coverage is unavailable for all seven clusters because the shared pack declares no page inventory. One Tier 3 toxic link was recorded. No [15] vendor-signal findings and no disavow candidates were produced. The manifest records no justified disavow status, so the disavow caveat banner is rendered.

## Scope and Inputs

| input | value |
|---|---|
| manifest_path | seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/manifest.json |
| findings_json | seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/findings.json |
| classification_csv | seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/classification.csv |
| cluster_csv | seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/cluster.csv |
| toxic_links_csv | seo/fixture-heating.test/backlink-pulls/2026-10-13T00-00-00Z/raw/toxic-links.csv |
| competitors in manifest | fixture-rival.test |
| patent findings | 1 |
| coverage findings | 7 |
| link-grade findings | 0 |

## Diff vs Prior Run

Baseline run: no prior canonical pack exists for fixture-heating.test, so per-dimension deltas are not rendered. Current run ID: 2026-10-13T00-00-00Z.

## Anchor Bucket Distribution

| bucket | count | share |
|---|---:|---:|
| branded | 16 | 18.0% |
| naked_url | 34 | 38.2% |
| exact_match | 21 | 23.6% |
| generic | 10 | 11.2% |
| other_spam | 8 | 9.0% |
| total | 89 | 100.0% |

## Exact-match Cluster Map

| cluster | cluster_signature | link_count | member anchors |
|---|---|---:|---|
| ac repair | 7eaa41ce34ae821d7e11b091873df5ea031ce2c6 | 1 | cliffside fs home heating ac repair services comfort |
| cooling | d0e7967c903fbae17866768093d659b015c55e56 | 5 | air conditioning also a c air con is the process of removing heat and controlling the humidity of the air within a building or vehicle to achieve a more comfortable interior environment attic ac unit sweating image balcony and attic\|air conditioning replacement\|cooling your home with central air conditioner\|turn off the air conditioner air conditioner problems how to fix a frozen evaporator coil |
| ductless mini split | 437acec60aba16e8d888e35d9397ecd527156489 | 1 | ductless mini split ac unit comfort |
| generator | 043c0ba4bf9f90b40e703fad85f9ba8c1be2803b | 1 | whole home generators |
| heat pump | 01013a7f9a9d412629aa441648c2e4f756e4ad3e | 4 | 24 7 heat pump service in maplewood springfield fs call now\|heat pump services |
| hvac maintenance | 86cf21b46dc4f7b1f2a58cc9875befa08317b1f5 | 6 | furnace maintenance\|maintenance agreement\|spring hvac maintenance checklist comfort |
| plumbing | fd3ffa88d18f0b7d1f7eca6eb8a84b6882bee0fb | 1 | tankless water heaters services in maplewood fs |

## Competitor Benchmark

### Cohort sig-alpha

| field | value |
|---|---|
| cluster_id | sig-alpha |
| cohort_source | serp |
| competitor_count | 0 |
| service_tokens | (none) |
| cluster_taxonomy | (none) |
| location_tokens | (none) |
| body_scrape_sentinels | (none) |

| side | branded | naked_url | exact_match | generic | other_spam | total |
|---|---:|---:|---:|---:|---:|---:|
| target | 0 | 0 | 0 | 0 | 0 | 0 |

Observations: none recorded for this cohort.

## Patent-bound Signals

| finding_id | detector_id | pattern_name | severity | flagged referring domains | source |
|---|---|---|---|---:|---|
| pt-1 | patent-source-topicality | topic mismatch | info | 0 | [us-6285999] |

## Service-page Coverage

| cluster_id | unavailable_reason |
|---|---|
| heat pump | shared-pack-no-page-inventory: no declared page_inventory in /tmp/coverage-guard-capture-kT9xYv/consumer/.temp/capture-pack/findings.json |
| generator | shared-pack-no-page-inventory: no declared page_inventory in /tmp/coverage-guard-capture-kT9xYv/consumer/.temp/capture-pack/findings.json |
| ductless mini split | shared-pack-no-page-inventory: no declared page_inventory in /tmp/coverage-guard-capture-kT9xYv/consumer/.temp/capture-pack/findings.json |
| ac repair | shared-pack-no-page-inventory: no declared page_inventory in /tmp/coverage-guard-capture-kT9xYv/consumer/.temp/capture-pack/findings.json |
| hvac maintenance | shared-pack-no-page-inventory: no declared page_inventory in /tmp/coverage-guard-capture-kT9xYv/consumer/.temp/capture-pack/findings.json |
| cooling | shared-pack-no-page-inventory: no declared page_inventory in /tmp/coverage-guard-capture-kT9xYv/consumer/.temp/capture-pack/findings.json |
| plumbing | shared-pack-no-page-inventory: no declared page_inventory in /tmp/coverage-guard-capture-kT9xYv/consumer/.temp/capture-pack/findings.json |

## Context Fingerprint Findings

No patent-context-fingerprint findings were supplied for this run.

## Link Surge Findings

No patent-surge-detection findings were supplied for this run.

> Disavow caveat: this run does not have a justified disavow status. Treat disavow candidates as analyst-review material only, and confirm the site has a manual action, known PBN/paid-link history, or coordinated negative-SEO surge before upload. Source: [disavow-justification-stance].

## Link quality audit (Ahrefs vendor signals)

| grade | count |
|---|---:|
| clean | 0 |
| low | 0 |
| medium | 0 |
| high | 0 |
| critical | 0 |
| ungraded | 0 |

Per-link findings: none. The [15] detector supplied zero link-grade findings for this run.

Sponsored/UGC subset: none.

## Toxic-link audit (4-tier classification)

| tier | count |
|---|---:|
| Tier 0 | 0 |
| Tier 1 | 0 |
| Tier 2 | 0 |
| Tier 3 | 1 |

| source_url | target_url | tier | source |
|---|---|---|---|
| https://a.test/ | https://fixture-heating.test/ | Tier 3 | [toxicity-tier-3] |

## Disavow Candidates

No disavow candidates identified this run.

| metric | value |
|---|---:|
| per_domain_count | 0 |
| url_count | 0 |
| tld_aggressive_count | 0 |
| cumulative_count | 0 |

Single-detector candidates: none.

## Analyst Notes

- Service-page coverage could not be assessed for any cluster. The shared pack has no declared page_inventory.
- The manifest has no `disavow_justification` record, so the caveat banner is rendered.
- The competitor benchmark cohort sig-alpha has zero competitors and zero target counts, although the manifest lists fixture-rival.test as a competitor.

## Sources

### patent-reference

- [us-6285999] US 6,285,999 B1 — Method for node ranking in a linked database

### toxicity-rules

- [toxicity-tier-3] Toxicity Rules, Tier 3 direct spam review, backlink audit tiering contract

### disavow-rules

- [disavow-justification-stance] Google Search Console Help, Disavow links to your site, retrieved 2026-05-03
