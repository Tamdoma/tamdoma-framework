---
name: mockup-content-coverage
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: The mockups-prep design-create-mockup handoff (design-create-mockup prep)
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
  - key: assignments_path
    type: path
    description: Variant assignments file declaring the planned mockup set, read from this gate handoff; defaults to the walk's _variant-assignments.yaml.
  - key: state_path
    type: path
    description: Workspace runtime state.md carrying the selection record, read from this gate handoff; defaults to the active workspace state.
---

# Mockup Content Coverage

Read:
- `phase_handoff_path`
- the mockups-prep design-create-mockup handoff named by the test-verify handoff
- the writer content manifest and mockup HTML deliverables named by the producer handoff

Cross-reference:
- Run `bun run .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff [test_verify_handoff_path]`.

PASS threshold:
- PASS only if every non-skipped writer paragraph appears in every paired mockup HTML file.

FAIL threshold:
- FAIL if any non-skipped writer paragraph is missing.
- HALT if any mockup file cannot be paired or any `mockup-skip` marker is malformed.

coverage_basis: scope=census; surface=every non-skipped writer paragraph; renditions=every paired mockup HTML file
