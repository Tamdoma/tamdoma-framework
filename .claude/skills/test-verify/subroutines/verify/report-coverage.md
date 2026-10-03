---
name: report-coverage
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff; required because the upstream-comparison read condition is content-dependent.
  optional:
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

# Report Coverage

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` when the verification compares the rendered report to upstream analysis parts

Cross-reference:
- Read the rendered Journey Strategy report coverage slice for sections 3, 4, 11, and 15.
- Treat sections 11 and 15 as the prescriptive WHO/Personal Trust render side.
- Treat sections 3 and 4 as the audience-analysis producer side.
- PASS when sections 11/15 do not render WHO/Personal Trust.
- PASS when sections 11/15 render WHO/Personal Trust and both sections 3 and 4 carry the `social brain / Personal Trust / WHO` audience-analysis layer.
- FAIL when sections 11/15 render WHO/Personal Trust and either section 3 or section 4 lacks the social audience-analysis layer.

PASS threshold:
- PASS only when WHO/Personal Trust is not rendered, or when every required audience-analysis section carries the social layer.

FAIL threshold:
- FAIL on `SOCIAL_LAYER_MISSING` for each missing section 3/4 audience-side social layer when WHO/Personal Trust is rendered.

Fixture coverage:
- `.claude/skills/test-verify/kit/fixtures/report-coverage/`

coverage_basis: scope=census; surface=report sections 3, 4, 11, 15; renditions=rendered report slice
gate: both

The `gate:` field declares the WHO/social-layer quantifier as data for the
corpus checker: `both` means both audience sections 3 and 4 must carry the
social layer when sections 11/15 render WHO/Personal Trust; `either` would
mean one suffices; `vacuous-pass` means WHO-rendered never fails.
