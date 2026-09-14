---
name: render-coverage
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

# Render Coverage

Read:
- `phase_handoff_path`
- the producer handoff named by the test-verify handoff
- the built output directory, project data files, and composition maps named by the handoffs

Cross-reference:
- Run `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts --handoff [test_verify_handoff_path]`.

PASS threshold:
- PASS only if the runner exits 0: every extracted data paragraph appears in its paired route's built HTML.

FAIL threshold:
- FAIL if the runner exits 1. Cite `RENDER_PARAGRAPH_MISSING:<route>:<count>` for each route in the report's `failed_routes`, using that route's `missing_count`.
- HALT if the runner exits 2. Propagate the halt code: `MISSING_INPUT`, `MISSING_DIST`, `PAIRING_UNMATCHED_FILE`, `PAIRING_AMBIGUOUS_ROUTE`, or `MANIFEST_SHAPE_MISMATCH`.

coverage_basis: scope=census; surface=every built HTML route; renditions=extracted data paragraphs plus built HTML
