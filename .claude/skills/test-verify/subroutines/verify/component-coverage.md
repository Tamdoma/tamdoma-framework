---
name: component-coverage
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
outputs:
  - key: repairs
    type: path
    description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."
---

# Component Coverage

Read:
- `phase_handoff_path`
- the composition map or component reference artifact from the current phase
- the component output directory referenced by the handoff

Cross-reference:
- For each referenced component identifier, verify a corresponding component file exists on disk.
- Typed nav markers: when the navigation spec or component map declares typed nav items (`type: "dropdown"` or `type: "mega-menu"`), grep the instantiated nav component sources (`src/components/**/Header*.astro`, `*MobileNav*.astro`, or the copied typed templates) for `data-nav-panel-type` and `data-nav-panel-label`. This greps component source at foundation-verify time, before built pages exist; it does not duplicate `verify/nav-render-coverage`'s built-HTML grep.

PASS threshold:
- PASS only if every referenced component resolves to a real file.
- Typed nav markers: PASS only if every instantiated nav component source carries `data-nav-panel-type` and `data-nav-panel-label`. Vacuous PASS when the project declares no typed nav items, mirroring `verify/nav-render-coverage`'s `allow_flat_navigation_fallback` behavior.

FAIL threshold:
- FAIL if any referenced component is missing or duplicated ambiguously.
- Typed nav markers: FAIL if any instantiated nav component source lacks `data-nav-panel-type` or `data-nav-panel-label`; cite the component file missing the marker.

coverage_basis: scope=census; surface=every referenced component identifier; renditions=component files on disk

Repairs mapping (route `development-foundation-verify`):

| finding | kind | items content |
|---|---|---|
| referenced component file missing or duplicated ambiguously | `unmappable` | the referenced component identifier and the cited component file |
| instantiated nav component source lacking `data-nav-panel-type` or `data-nav-panel-label` | `unmappable` | the missing marker name and the component file missing it |

Every FAIL finding here is unmappable: component files and nav markers are not extraction-batch units on the foundation route. Record each with `kind: unmappable`; emit exits 1 with the finding named, the blocked verdict stands, and no repairs file is written.

Repairs mapping (route `development-foundation-component-verify`):

| finding | kind | items content |
|---|---|---|
| referenced component file missing or duplicated ambiguously | `component` | missing behavior first, then facts |
| instantiated nav component source lacking `data-nav-panel-type` or `data-nav-panel-label` | `component` | missing behavior first, then facts |

Every FAIL finding here carries kind `component`: `unit_id` is the component identifier, `path` is the project-relative component file, `items[0]` is the missing behavior and the remaining items are facts, with `identifier`, `missing_behavior` and `facts` passed through. Findings `output_dir` is the Astro project root. The parent dispatches each finding to dev-build-astro `apply-change` per the repair lane; acceptance is a fresh run of this check with `repairs: []`.
