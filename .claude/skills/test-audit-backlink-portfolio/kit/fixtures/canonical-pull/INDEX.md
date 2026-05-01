# Canonical Pull Fixture

Synthetic backlink pull fixture for `test-audit-backlink-portfolio`. All domains use the reserved `.test` TLD and no rows are copied from Ahrefs or customer exports.

## Files

| file | rows | role |
|---|---:|---|
| `raw/backlinks.csv` | 270 | Per-link records across the detector clusters. |
| `raw/anchors.csv` | 32 | Aggregate anchor rows derived from `raw/backlinks.csv`. |
| `raw/referring-domains.csv` | 270 | One row per unique referring domain in `raw/backlinks.csv`. |
| `manifest.json` | 1 | Synthetic run manifest for CSV mode. |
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

## Notes

- `spam_score_raw` is populated on a sparse subset only; toxicity is encoded by `is_spam`, DR, traffic, rel attributes, topicality, and first-seen narrowness.
- `source_cluster` is an intentional unknown fixture header used by the verifier to prove row-level `extra` and `manifest.unknown_headers` behavior.
