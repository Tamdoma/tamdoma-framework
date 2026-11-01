---
bindings:
  skill: test-audit-satellite-network
---

# satellite network Network Audit Quickref

## Per-Site Invocation

```bash
bun .claude/skills/test-audit-satellite-network/scripts/run-per-site.ts path/to/handoff.json
```

The handoff must provide `mode: "per-site"`, `site_root`, `network_config_path`, `ledger_path`, `outputs.site_audit_dir`, and `outputs.log_path`.

## Network-Comparison Invocation

```bash
bun .claude/skills/test-audit-satellite-network/scripts/run-network-comparison.ts path/to/handoff.json
```

The handoff must provide `mode: "network-comparison"`, `payload_paths`, `network_config_path`, `network_root`, `ledger_path`, `outputs.network_dir`, and `outputs.log_path`.

## Failure Trace Lookup

Read `deploy-readiness.json` for per-site halt codes. Read `network-comparison.json` for failed site pairs and metric details. Failed audit output directories use `08-audit.failed.event-<N>/`, where `<N>` is the ledger event sequence number.

## Expected Duration

| scope | expected local duration |
|---|---|
| preflight | under 10 seconds with recorded fixtures |
| per-site audit | 1-3 minutes with recorded Lighthouse, longer with real Lighthouse |
| network comparison | under 2 minutes for starter or standard networks |
| post-audit validation | under 10 seconds |

## Calibration Halt Workflow

If preflight halts with `THRESHOLDS_NOT_CALIBRATED`, update every pending threshold in `satellite-network-config.json` before rerunning. Keep the recommended starts below as calibration inputs, not hidden runtime fallbacks. `cross_site_content_overlap_threshold` is the exception: the shipped default policy is `0.3` (the schema `default`), and the legacy `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` marker resolves to it at the comparison gate; every other pending field still halts.

## Threshold Reference

| field | calibration start |
|---|---|
| `cross_site_content_overlap_threshold` | `0.3` (shipped schema default; the legacy marker resolves to it) |
| `url_slug_jaccard_threshold` | `0.6` |
| `dom_structural_similarity_threshold` | `0.7` |
| `sitemap_lastmod_band_days_min` | `30` |
| `sitemap_lastmod_band_days_max` | `90` |

## Test Harness

```bash
bun run test:audit-satellite-network
```

Default tests use fixture sites and recorded Lighthouse JSON when a fixture needs Lighthouse evidence. The optional integration command exercises real Lighthouse when the local `lighthouse` CLI is installed; otherwise it exits with an explicit skip message.

| halt code | fixture coverage |
|---|---|
| `STALE_PAYLOAD_DETECTED` | cross-pass mutation fixture |
| `THRESHOLDS_NOT_CALIBRATED` | uncalibrated threshold fixture |
| `PAYLOAD_SCHEMA_VERSION_MISMATCH` | old per-site payload fixture |
| `MISSING_INPUTS` | missing image manifest fixture |
| `LIGHTHOUSE_SAMPLE_DRIFT` | recorded Lighthouse page-count drift |
| `LIGHTHOUSE_NOINDEX_META_MISSING` | sitemap-flagged noindex page without the rendered robots meta |
| `LIGHTHOUSE_FLOOR_FAILED` | no run of a sampled page met every applicable floor; names every run |
| `LIGHTHOUSE_RUN_FAILED` | Lighthouse run failed without parseable report JSON |
| `CONTRAST_BELOW_AA` | recorded dark-desync and link-on-dark evidence below AA |
| `CONTRAST_BACKGROUND_UNRESOLVED` | malformed tokens, static carrier, and evidence-boundary fixtures |
| `CONTRAST_DARK_SCHEME_INVALID` | declaration/emission mismatch fixtures |
| `CONTRAST_SAMPLE_DRIFT` | recorded contrast route/scheme drift and malformed evidence shape |
| `AUDIT_SKILL_VERSION_DRIFT` | recorded audit skill version mismatch |
| `LIGHTHOUSE_VERSION_MISMATCH` | incompatible Lighthouse version fixture |
| `EXIFTOOL_VERSION_MISMATCH` | incompatible ExifTool version fixture |
| `TOKENIZER_VERSION_MISMATCH` | incompatible tokenizer fixture |
| `CLIENT_LINK_PAYLOAD_MISSING` | rendered client-link counts differ from the plan |
| `DILUTOR_LIVENESS_FAILED` | dilutor liveness manifest failure |
| `IMAGE_SLOT_MISSING` | image manifest slot missing from disk |
| `IMAGE_EXIF_NOT_STRIPPED` | ExifTool metadata output contains EXIF/IPTC/XMP keys |
| `GENERATOR_METADATA_FOUND` | generator meta or Astro marker found in HTML |
| `SCHEMA_VALIDITY_FAILED` | invalid JSON-LD fixture |
| `SITEMAP_OR_ROBOTS_INVALID` | invalid sitemap or robots fixture |
| `INSUFFICIENT_SITES` | one-site network |
| `FAVICON_PAYLOAD_MISSING` | held site with no listed or existing payload |
| `FAVICON_RECORD_MISSING` | held site with no `07-build/favicon-assignment.json` or a pre-3.2.0 payload |
| `FAVICON_MARK_SHARED` | two held sites recording the same mark id |
| `FAVICON_HASH_SHARED` | two held sites linking identical favicon bytes |
| `FAVICON_RECORD_MISMATCH` | record, redrawn PNG and linked bytes disagree in a per-site audit |
| `ICON_LINK_TARGET_MISSING` | recordless site links a local icon href that resolves outside dist or to no file |
| `POST_AUDIT_VALIDATION_FAILED` | emitted artifact or ledger validation failure |

## Future Improvements

- Dilutor freshness window.
- Retention policy for audit history.
- Nested config namespace migration.
- Consuming Leaf 6 per-slot output hashes if that upstream field is added later.
