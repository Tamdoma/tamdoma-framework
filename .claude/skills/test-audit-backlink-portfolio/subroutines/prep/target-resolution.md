---
name: "prep/target-resolution"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "prep"
description: |
  Canonicalize the backlink audit target and load analyst-authored target vocabulary.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
  optional:
    - key: "target_vocabulary_path"
      type: "path"
      description: "Override path for the target vocabulary YAML."
outputs_written:
  - path: "[manifest_path]"
    description: "Manifest updated with canonical target identity and target_site_tokens."
  - path: "seo/<site-slug>/target-vocabulary.template.yaml"
    description: "Template vocabulary file written when target-vocabulary.yaml is missing."
outputs:
  - key: "manifest_path"
    type: "path"
    description: "Manifest containing canonical target identity and target_site_tokens."
  - key: "target_vocabulary_template_path"
    type: "path"
    description: "Template path written when vocabulary is missing."
---

# Subroutine: prep/target-resolution

## Purpose

Canonicalize the backlink audit target and load analyst-authored target vocabulary.

## Downstream Contract

[10]'s diff-vs-prior-run subroutine consumes `site_slug` verbatim from this subroutine's resolved current run state; downstream diff code must not re-normalize it.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |

## Procedure

1. Validate inputs. Confirm `manifest_path` is present and points to an existing `manifest.json`; otherwise HALT with the matching condition.
2. Read `libraries/url-normalisation.md` and the manifest.
3. Apply the library rules to `manifest.target_url`; HALT `MALFORMED_URL` when it cannot be canonicalized.
4. Compare derived `site_slug` to `manifest.site_slug`. If they differ and there is no upstream multi-segment-TLD override reason, HALT `TARGET_SITE_SLUG_MISMATCH`.
5. Derive `domain_tokens` mechanically from canonical `target_url`: include `site_slug`, `www.<site_slug>`, and the first label when it is not a public suffix edge-case override.
6. Resolve the vocabulary path from `target_vocabulary_path` or `seo/<site-slug>/target-vocabulary.yaml`.
7. If the vocabulary file is missing, write `seo/<site-slug>/target-vocabulary.template.yaml` with empty `brand_tokens`, `service_tokens`, `body_scrape_sentinels`, `location_tokens`, and `competitor_domain_tokens`, and scaffold `cluster_taxonomy` from the Default Fallback Taxonomy in `analysis/anchor-cluster-keywords`, then HALT `MISSING_TARGET_VOCABULARY`.
8. Read the vocabulary YAML. Require `brand_tokens`, `service_tokens`, and `body_scrape_sentinels` to be non-empty arrays. HALT `EMPTY_TARGET_SITE_TOKENS` listing every empty required field.
9. Treat `location_tokens`, `competitor_domain_tokens`, and `cluster_taxonomy` as analyst-authored conditional fields; preserve their provided values and document emptiness in `preflight_doctor_notes` only when the tiering scheme does not require them.
10. Update `target_url`, `site_slug`, `target_resolved_at`, `toxicity_window_days` (defaulting to `90` only when absent), and the full `target_site_tokens` block in the manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| manifest_path | `[manifest_path]` | Manifest containing canonical target identity and target_site_tokens. |
| target_vocabulary_template_path | `seo/<site-slug>/target-vocabulary.template.yaml` | Template path written when vocabulary is missing. |

## Verification

After completion, verify:

- [ ] Manifest contains canonical `target_url` and `site_slug`.
- [ ] Manifest contains `target_resolved_at`.
- [ ] `target_site_tokens.brand_tokens`, `.service_tokens`, and `.body_scrape_sentinels` are non-empty.
- [ ] `target_site_tokens.domain_tokens` is mechanically derivable from canonical `target_url`.
- [ ] Missing vocabulary writes `target-vocabulary.template.yaml` and still HALTs `MISSING_TARGET_VOCABULARY`.
- [ ] Manifest mutation used temp-file write plus atomic rename.

## HALT Conditions

- `HALT: MISSING_INPUT: [manifest_path]` - Required input missing.
- `HALT: MALFORMED_URL: [target_url]` - Target URL cannot be canonicalized.
- `HALT: TARGET_SITE_SLUG_MISMATCH: [derived, manifest]` - Derived and supplied site slug disagree outside an accepted override.
- `HALT: MISSING_TARGET_VOCABULARY: [path]` - Analyst-authored vocabulary file missing after template write.
- `HALT: EMPTY_TARGET_SITE_TOKENS: [fields]` - Required analyst-authored token arrays are empty.
