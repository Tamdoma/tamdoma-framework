---
version: "1.0.0"
skill: dev-anonymize-dom
---

# DOM Anonymizer Quick Reference

Default-loaded context for `dev-anonymize-dom`. This skill runs after `dev-build-astro` has produced `07-build/dist/` and before deploy or network audit consumers inspect the built files.

## Invocation

Use a handoff JSON with:

- `inputs.dist_path`: built `07-build/dist/` path.
- `inputs.site_seed`: deterministic per-site seed.
- `inputs.network_config_path`: JSON matching `schemas/network-config.schema.json`.
- `outputs.log_path`: execution log path.

A resolved route with no entries runs the full pipeline. Explicit diagnostic targets are:

| Target | Purpose |
|---|---|
| `phases/full-pipeline` | Runs generator strip, class hash, asset rename, inner hash re-salt, optional DOM permutation, ledger update, validation, and artifacts. |
| `targeted/css-classes-only-diagnostic` | Runs the CSS class hashing pass and emits `class-name-map.json` only when `reversibility_map_emit` is true. |
| `validation/post-anonymization` | Re-scans anonymized output for residual fingerprints, residual `_astro/`/`data-astro`, primitive class names, and ledger collision evidence. |

## Runtime State

Success writes:

- `07-build/anonymizer-summary.json`
- `07-build/anonymizer-report.json`
- `07-build/verification-report.json`

Failure writes:

- `07-build/anonymizer-failure.json`
- `07-build/dist.failed.<timestamp>/`

A second run against unchanged anonymized output returns `ALREADY_ANONYMIZED`. If neither the recorded source hash nor output hash matches the current tree hash, the skill halts with `DIST_DRIFT_DETECTED`.

## Config Notes

`dom_permutation_enabled` defaults false. Leave it off unless the site explicitly marks safe sibling groups and accepts the semantic risk. The pass halts on CSS `:first-child` or `:last-child` dependencies.

`reversibility_map_emit` defaults false. When enabled, `class-name-map.json` includes `DO NOT DEPLOY`; it is diagnostic only.

`network_filename_ledger_path` is orchestrator-owned. This skill atomically appends final asset filenames with an exclusive lock and temp-file rename so parallel per-site runs do not race.

`data/meta-create-provenance.json` preserves the scaffold handoff and execution-log summary because framework `.gitignore` intentionally excludes `.spec/` runtime state.

## Audit Handoff

Leaf 9 consumes `dom_shape_hash` from `anonymizer-summary.json` and forensic `class_token_snapshot` from `anonymizer-report.json`. Pairwise cross-site comparison belongs to Leaf 9, not this skill's hot path. The open threshold semantics question is Leaf 9-owned: `dom_shape_hash` is binary match evidence, not a graded similarity score.
