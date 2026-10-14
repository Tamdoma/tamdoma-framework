# Canonical Pull Fixture

Synthetic backlink pull fixture for `test-audit-backlink-portfolio`. All domains use the reserved `.test` TLD and no rows are copied from Ahrefs or customer exports.

## Files

| file | rows | role |
|---|---:|---|
| `raw/backlinks.csv` | 280 | Per-link records across the detector clusters. |
| `raw/anchors.csv` | 32 | Aggregate anchor rows derived from `raw/backlinks.csv`. |
| `raw/referring-domains.csv` | 280 | One row per unique referring domain in `raw/backlinks.csv`. |
| `raw/toxic-links.csv` | 114 | Builder-produced [16]+[11] toxic-link tiering output for the canonical fixture. |
| `raw/toxic-links-summary.json` | 1 | [16] expected summary object for the canonical fixture. |
| `toxicity-tiering-fixtures.json` | 1 | [16] regression cases for tier spread, off-window filtering, empty-window, token HALT ownership, vocabulary swap, and sponsored Tier 1. |
| `raw/competitors/acme-services-test/backlinks.csv` | 3 | Per-link competitor records for CSV-mode envelope verification. |
| `raw/competitors/acme-services-test/anchors.csv` | 3 | Aggregate competitor anchor rows with sidecar brand token override. |
| `raw/competitors/acme-services-test/referring-domains.csv` | 3 | Competitor referring-domain rows. |
| `raw/competitors/acme-services-test/manifest.json` | 1 | Competitor sidecar with `brand_tokens` and `target_url` host record. |
| `raw/competitors/northside-services-test/backlinks.csv` | 3 | Per-link competitor records for fallback brand token verification. |
| `raw/competitors/northside-services-test/anchors.csv` | 3 | Aggregate competitor anchor rows without sidecar override. |
| `raw/competitors/northside-services-test/referring-domains.csv` | 3 | Competitor referring-domain rows. |
| `raw/competitors/northside-services-test/manifest.json` | 1 | Competitor sidecar with `target_url` host record; brand falls back to the host's second-level label. |
| `serp-mocks/top-clusters.json` | 1 | Offline SERP discovery fixture with self-filter, aggregator filter, filter override, and slug dedupe cases. |
| `manifest.json` | 1 | Synthetic run manifest for CSV mode. |
| `analysis/link-grades.json` | 3 | [15] target-scope findings consumed by `build-disavow.ts`. |
| `analysis/source-topicality-findings.json` | 1 | [08] target-scope finding consumed by `build-disavow.ts`. |
| `disavow.txt` | 4 upload lines | Builder-produced per-run disavow file. |
| `disavow-tld-aggressive.txt` | 1 | Builder-produced TLD review file (comments only). |
| `disavow-cumulative.txt` | 1 | Builder-produced cumulative file (no prior list in fixture). |

| `expected-normalised.json` | 1 | Test oracle only; not a runtime artifact. |

## Backlink Clusters

| cluster | rows | intended downstream signal |
|---|---:|---|
| `branded-baseline` | 80 | [06] branded anchors and healthy baseline signals. |
| `exact-match` | 30 | [06] exact-match anchor classification. |
| `naked-url` | 25 | [06] naked URL anchor classification. |
| `generic` | 20 | [06] generic anchors and nofollow handling. |
| `surge` | 50 | [08] narrow first-seen surge detection. |
| `context-fingerprint` | 30 | [08] repeated context fingerprint detection. |
| `off-topic` | 15 | [10]/[11] topicality mismatch and [15] low-quality context. |
| `explicit-toxic` | 10 | [15] spam signal and [16] toxic tiering. |
| `sponsored` | 5 | [15] sponsored rel handling without over-flagging. |
| `ugc` | 5 | [15] UGC rel handling without over-flagging. |
| `toxicity-tier` | 10 | [16] tier spread rows consumed by the disavow builder (tiers 0-3 plus one off-window row). |

## Notes

- `spam_score_raw` is populated on a sparse subset only; toxicity is encoded by `is_spam`, DR, traffic, rel attributes, topicality, and first-seen narrowness.
- `source_cluster` is an intentional unknown fixture header used by the verifier to prove row-level `extra` and `manifest.unknown_headers` behavior.
- Competitor folders exercise `BacklinkPullResult.competitors`, sidecar `brand_tokens`, fallback brand-token derivation, and competitor-owned domain tokens.
- `serp-mocks/top-clusters.json` exercises deterministic discovery without live Ahrefs calls.
