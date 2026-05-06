---
name: phases/full-pipeline
parent_skill: dev-anonymize-dom
version: "1.0.0"
description: Run the complete post-build DOM anonymization pipeline.
---

# Subroutine: phases/full-pipeline

## Purpose

Run the full deterministic per-site anonymization pipeline over a built `dist/` directory and emit the success or failure artifacts consumed by downstream audit and deploy leaves.

## Procedure

1. Load the parent handoff and validate `dist_path`, `site_seed`, and `network_config_path`.
2. Execute `scripts/run-pipeline.ts` with the handoff JSON path.
3. Treat `ALREADY_ANONYMIZED` as a clean idempotent outcome.
4. Treat `DIST_DRIFT_DETECTED`, `MANIFEST_CORRUPTED`, `JS_AMBIGUOUS_CLASS_CONSTRUCTION`, `NETWORK_FILENAME_COLLISION`, and `VERIFY_FAILED` as typed anonymizer halts.
5. Confirm success artifacts and failure artifacts are never both emitted for the same run.

## Output

- Anonymized `dist/` in place on success.
- `07-build/anonymizer-summary.json` and `07-build/anonymizer-report.json` on success.
- `07-build/anonymizer-failure.json` plus quarantined failed dist on typed pipeline failure.
