---
name: css-output-coverage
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

# CSS Output Coverage

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` when needed for the component map and template directory
- the built CSS output directory (`dist/_astro/*.css`) referenced by the handoff
- `/.claude/skills/_shared/constants/plugin-class-catalogue.json`

Cross-reference:
1. Resolve `dist_path`. When `phase_handoff_path` carries a fresh `dist_path` from a sibling `phases/build-verify` run, read it directly. Otherwise run the project build command declared by the phase contract.
2. Build `template_classes`: scan source templates (`.astro`, `.svelte`) under `<project>/src/` for literal class attribute strings, literal `class:list` array string entries, and literal `class={"..."}` strings. Skip dynamic constructs: variable references, template literals with interpolation, and helper-function returns.
3. Build `css_classes`: invoke `.claude/skills/test-verify/scripts/extract-css-classes.js` with the dist CSS glob; collect class selector tokens from stdout.
4. Compute `dead_classes = template_classes - css_classes`.
5. Compute `catalogue_matches`: intersect `dead_classes` against the union of all catalogue `class_prefixes` using the word-boundary prefix matcher (`c === p` or `c.startsWith(p + '-')`).
6. Compute `residual_dead = dead_classes - catalogue_matches`.

PASS threshold:
- PASS only if `catalogue_matches` is empty.

FAIL threshold:
- FAIL with `FAIL: CSS_OUTPUT_MISSING_RULE:<class>` citation per catalogue match.

Informational:
- Report `residual_dead` in the log, but do not flip the verdict for non-catalogue dead classes.

coverage_basis: scope=census; surface=literal class attributes in source templates vs dist CSS selectors; renditions=dist/_astro/*.css
