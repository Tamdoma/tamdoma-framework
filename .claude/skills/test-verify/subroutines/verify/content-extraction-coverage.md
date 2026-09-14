---
name: content-extraction-coverage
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

# Content Extraction Coverage

Read:
- `phase_handoff_path`
- the source markdown path named in `phase_handoff.inputs`
- the extracted JSON path named in `phase_handoff.outputs`

Cross-reference:
- For each user-authored section marker or heading in the source markdown, verify a corresponding extracted data key or structured record exists in the JSON output.

PASS threshold:
- PASS only if every required source section is represented in the extracted output.

FAIL threshold:
- FAIL if any required source section is missing, renamed beyond recognition, or mapped to an empty value.

coverage_basis: scope=census; surface=every user-authored section marker/heading in source markdown; renditions=extracted JSON output
