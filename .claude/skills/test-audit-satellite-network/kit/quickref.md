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

The handoff must provide `mode: "network-comparison"`, `payload_paths`, `network_config_path`, `ledger_path`, `outputs.network_dir`, and `outputs.log_path`.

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

If preflight halts with `THRESHOLDS_NOT_CALIBRATED`, update every pending threshold in `satellite-network-config.json` before rerunning. Keep the recommended starts below as calibration inputs, not hidden runtime fallbacks.

## Threshold Reference

| field | calibration start |
|---|---|
| `cross_site_semantic_similarity_threshold` | `0.82` |
| `url_slug_jaccard_threshold` | `0.6` |
| `dom_structural_similarity_threshold` | `0.7` |
| `banned_word_threshold_per_1k_words` | `0.5` |
| `sentence_length_variance_min` | `0.35` |
| `sentence_length_variance_max` | `0.85` |
| `sitemap_lastmod_band_days_min` | `30` |
| `sitemap_lastmod_band_days_max` | `90` |

## Embedding Bootstrap

```bash
bun .claude/skills/test-audit-satellite-network/scripts/bootstrap-embedding-fixture.ts --provider local-sentence-transformers
```

| provider | default use | bootstrap requirements |
|---|---|---|
| `local-sentence-transformers` | default deterministic local provider | no API credentials |
| `cf-workers-ai` | Cloudflare production override | `CF_WORKERS_AI_TOKEN`, `CF_WORKERS_AI_URL` |
| `openai` | OpenAI production override | `OPENAI_API_KEY` |

Unbootstrapped configured providers halt with `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`. A configured model that differs from the bootstrapped fixture halts with `EMBEDDING_MODEL_MISMATCH`.

## Test Harness

```bash
bun run test:audit-satellite-network
```

Default tests use fixture sites and recorded Lighthouse JSON when a fixture needs Lighthouse evidence. The optional integration command exercises real Lighthouse when the local `lighthouse` CLI is installed; otherwise it exits with an explicit skip message.

| halt code | fixture coverage |
|---|---|
| `STALE_PAYLOAD_DETECTED` | cross-pass mutation fixture |
| `THRESHOLDS_NOT_CALIBRATED` | uncalibrated threshold fixture |
| `EMBEDDING_PROVIDER_DRIFT` | fixture hash mismatch |
| `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED` | missing configured provider entry |
| `MISSING_INPUTS` | missing image manifest fixture |
| `LIGHTHOUSE_SAMPLE_TOO_SMALL` | page-kind count above sample size |
| `LIGHTHOUSE_SAMPLE_DRIFT` | recorded Lighthouse page-count drift |
| `LIGHTHOUSE_FLOOR_FAILED` | recorded Lighthouse score below floor |
| `CONTRAST_BELOW_AA` | recorded dark-desync and link-on-dark evidence below AA |
| `CONTRAST_BACKGROUND_UNRESOLVED` | malformed tokens, unbacked image, and evidence-boundary fixtures |
| `CONTRAST_DARK_SCHEME_INVALID` | declaration/emission mismatch fixtures |
| `CONTRAST_SAMPLE_DRIFT` | recorded contrast route/scheme drift and malformed evidence shape |
| `AUDIT_SKILL_VERSION_DRIFT` | recorded audit skill version mismatch |
| `LIGHTHOUSE_VERSION_MISMATCH` | incompatible Lighthouse version fixture |
| `EXIFTOOL_VERSION_MISMATCH` | incompatible ExifTool version fixture |
| `EMBEDDING_MODEL_MISMATCH` | configured model differs from fixture entry |
| `TOKENIZER_VERSION_MISMATCH` | incompatible tokenizer fixture |
| `BROWSER_CORE_CONNECTION_LOST` | browser-core connection-loss fixture |
| `CLIENT_LINK_PAYLOAD_MISSING` | required client link absent from HTML |
| `DILUTOR_LIVENESS_FAILED` | dilutor liveness manifest failure |
| `LLM_TIC_DETECTED` | banned LLM tic threshold breach |
| `IMAGE_SLOT_MISSING` | image manifest slot missing from disk |
| `IMAGE_EXIF_NOT_STRIPPED` | ExifTool metadata output contains EXIF/IPTC/XMP keys |
| `GENERATOR_METADATA_FOUND` | generator meta or Astro marker found in HTML |
| `SCHEMA_VALIDITY_FAILED` | invalid JSON-LD fixture |
| `SITEMAP_OR_ROBOTS_INVALID` | invalid sitemap or robots fixture |
| `INSUFFICIENT_SITES` | one-site network |
| `POST_AUDIT_VALIDATION_FAILED` | emitted artifact or ledger validation failure |

## Future Improvements

- Banned-word override path.
- Dilutor freshness window.
- Retention policy for audit history.
- Nested config namespace migration.
- Consuming Leaf 6 per-slot output hashes if that upstream field is added later.
