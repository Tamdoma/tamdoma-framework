---
name: invariant-adherence
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  optional:
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff when verification needs upstream context
  - key: existing_url_inventory_path
    type: path
    description: Canonical crawled-200 URL inventory.
  - key: approved_redirect_map_path
    type: path
    description: Frozen approved redirect map.
  - key: public_redirects_path
    type: path
    description: Source public/_redirects file.
  - key: dist_root
    type: path
    description: Freshly rebuilt Astro dist directory.
  - key: redirect_coverage_report_path
    type: path
    description: Destination for coverage-report.json.
  - key: wrangler_config_path
    type: path
    description: Optional Wrangler static-assets config when deployment prep already exists.
---

# Invariant Adherence

Read:
- `phase_handoff_path`
- the active workspace invariant declarations referenced by `operator_invariant_refs[]`

Cross-reference:
- For each referenced invariant declaration, dispatch by `verify_recipe.kind`.
- `artifact-matrix`: every declared target must appear as a deliverable in the phase handoff's `outputs`.
- `artifact-presence`: the declared path must exist on disk.
- Any other `verify_recipe.kind` must hard-fail with `FAIL: INV_UNSUPPORTED_RECIPE_KIND: <value>`.

PASS threshold:
- PASS only if every referenced invariant has a supported recipe and every recipe check passes with path-level citations.

FAIL threshold:
- FAIL if any referenced declaration is missing, uses an unsupported recipe kind, or fails its recipe check.

coverage_basis: scope=census; surface=every operator_invariant_refs[] declaration; renditions=declared target artifacts
