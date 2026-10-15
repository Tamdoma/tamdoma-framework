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
    description: "Manifest updated with canonical target identity, target_site_tokens, competitor_brands, and cluster_taxonomy_source."
  - path: "seo/[site_slug]/target-vocabulary.template.yaml"
    description: "Template vocabulary file written when target-vocabulary.yaml is missing."
outputs:
  - key: "manifest_path"
    type: "path"
    description: "Manifest containing canonical target identity, target_site_tokens, competitor_brands, and cluster_taxonomy_source."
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
2. Read `libraries/url-normalisation.md` and the manifest. The slug rule itself lives in `scripts/resolve-run-identity.ts` — the single rule shared by writers and checkers — so this subroutine never derives or re-derives `site_slug` from `manifest.target_url`.
3. Compare `manifest.site_slug` and `manifest.run_id` to the `seo/[site_slug]/backlink-pulls/[run_id]/` segments of the manifest's own path; HALT `TARGET_SITE_SLUG_MISMATCH` naming the disagreeing value and the path segment when they differ.
4. Canonicalize `manifest.target_url` per the library rules; HALT `MALFORMED_URL` when it cannot be canonicalized. As an independent check, compare the canonical host to `manifest.site_slug` under the resolver-derived convention — the host must equal the slug or carry it as a dot-suffix parent, the same acceptance shape the resolver applies to overrides — and HALT `TARGET_SITE_SLUG_MISMATCH` naming the host and slug when they disagree.
5. Derive `domain_tokens` mechanically from canonical `target_url`: include `site_slug`, `www.[site_slug]`, and the first label when it is not a public suffix edge-case override.
6. Resolve the vocabulary path from `target_vocabulary_path` or `seo/[site_slug]/target-vocabulary.yaml`.
7. If the vocabulary file is missing, write `seo/[site_slug]/target-vocabulary.template.yaml` with empty `brand_tokens`, `service_tokens`, `body_scrape_sentinels`, `location_tokens`, `competitor_domain_tokens`, and `competitor_brands` (empty map), and scaffold `cluster_taxonomy` from the Default Fallback Taxonomy in `analysis/anchor-cluster-keywords`, then HALT `MISSING_TARGET_VOCABULARY`. `scripts/resolve-run-identity.ts` prints the same template content before dispatch when its new-audit vocabulary check fails.
8. Read the vocabulary YAML. Require `brand_tokens`, `service_tokens`, and `body_scrape_sentinels` to be non-empty arrays. HALT `EMPTY_TARGET_SITE_TOKENS` listing every empty required field.
9. Treat `location_tokens`, `competitor_domain_tokens`, and `cluster_taxonomy` as analyst-authored conditional fields; preserve their provided values and document emptiness in `preflight_doctor_notes` only when the tiering scheme does not require them. Derive `cluster_taxonomy_source` from the resolved vocabulary file: `"analyst"` when its `cluster_taxonomy` is a mapping (an empty mapping counts as analyst-authored), `"default"` when `cluster_taxonomy` is absent, non-object, or an array.
10. Import the vocabulary's optional `competitor_brands` map verbatim into `manifest.competitor_brands`. The map is keyed by registrable apex host with shape `competitor_brands: { "<apex>": { brands: [string], source: "<short note>" } }`; entries for sites not in this run are preserved, and the analysis-phase extraction step never overwrites an existing entry (operator edit wins). When `manifest.pulled_at` is set — the analysis phase's post-pull re-dispatch (see `phases/whole-skill-analysis`), where extraction has already had its pass — resolve each pulled competitor folder under `raw/competitors/` the way `scripts/lib/pull-rebuild.ts` `resolveCompetitorHost` does (`manifest.competitors[].host` keyed by `competitor_slug`, else the folder's side `manifest.json` `target_url` host) and HALT `MISSING_COMPETITOR_BRANDS` naming the host when the resolved apex host has no `competitor_brands` entry. When `pulled_at` is absent this is the setup-phase run: no pull has happened yet, so in CSV mode the operator's `raw/competitors/` folders may already exist while extraction has not run — skip the HALT and still import whatever `competitor_brands` entries exist, so operator-authored entries land in the manifest at setup.
11. Update `target_url`, `site_slug`, `target_resolved_at`, `toxicity_window_days` (defaulting to `90` only when absent), `cluster_taxonomy_source`, the `competitor_brands` import, and the full `target_site_tokens` block in the manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| manifest_path | `[manifest_path]` | Manifest containing canonical target identity, target_site_tokens, competitor_brands, and cluster_taxonomy_source. |
| target_vocabulary_template_path | `seo/[site_slug]/target-vocabulary.template.yaml` | Template path written when vocabulary is missing. |

## Verification

After completion, verify:

- [ ] Manifest contains canonical `target_url` and `site_slug`.
- [ ] Manifest contains `target_resolved_at`.
- [ ] `target_site_tokens.brand_tokens`, `.service_tokens`, and `.body_scrape_sentinels` are non-empty.
- [ ] `target_site_tokens.domain_tokens` is mechanically derivable from canonical `target_url`.
- [ ] `manifest.competitor_brands` mirrors the vocabulary `competitor_brands` map verbatim, entries for un-pulled sites included.
- [ ] A pulled competitor whose resolved apex host lacks a `competitor_brands` entry HALTs `MISSING_COMPETITOR_BRANDS` naming the host.
- [ ] `cluster_taxonomy_source` is recorded in the manifest: `"analyst"` when the vocabulary's `cluster_taxonomy` is a mapping (empty included), `"default"` when absent, non-object, or array.
- [ ] Missing vocabulary writes `target-vocabulary.template.yaml` and still HALTs `MISSING_TARGET_VOCABULARY`.
- [ ] Manifest mutation used temp-file write plus atomic rename.

## HALT Conditions

- `HALT: MISSING_INPUT: [manifest_path]` - Required input missing.
- `HALT: MALFORMED_URL: [target_url]` - Target URL cannot be canonicalized.
- `HALT: TARGET_SITE_SLUG_MISMATCH: [value, path-segment]` - Recorded manifest identity disagrees with its run path or the resolver-derived slug convention.
- `HALT: MISSING_TARGET_VOCABULARY: [path]` - Analyst-authored vocabulary file missing after template write.
- `HALT: EMPTY_TARGET_SITE_TOKENS: [fields]` - Required analyst-authored token arrays are empty.
- `HALT: MISSING_COMPETITOR_BRANDS: [host]` - A pulled competitor's resolved apex host has no `competitor_brands` entry in the vocabulary.
