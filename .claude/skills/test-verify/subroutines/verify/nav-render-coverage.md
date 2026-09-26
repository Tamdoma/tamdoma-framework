---
name: nav-render-coverage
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
outputs:
  - key: repairs
    type: path
    description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."
---

# Nav Render Coverage

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` for the upstream `_navigation-spec.json`
- the built output directory named in the handoff

Cross-reference:
1. Locate `_navigation-spec.json`; when absent, empty, or `allow_flat_navigation_fallback: true` is present, record a vacuous PASS.
2. For each top-level `desktop.items[]` entry with `type: "dropdown"` or `type: "mega-menu"`, grep built HTML for the documented `data-nav-panel-type` marker and `data-nav-panel-label`.
3. For each typed panel item, sample at least one nested label and one nested href from `groups[].items[]` or `categories[].items[]`.
4. Grep the same built HTML sample set for each sampled label and href.

PASS threshold:
- PASS only if every typed panel item has its marker plus sampled nested label and href in built HTML.

FAIL threshold:
- FAIL if any typed panel item lacks its marker, sampled nested label, or sampled nested href; cite the source item and built file path.

coverage_basis: scope=census of typed panels, sample of nested labels/hrefs; surface=_navigation-spec.json typed items; renditions=built HTML

Repairs mapping (route `development-render-verify`):

| finding | kind | items content |
|---|---|---|
| typed panel item missing its `data-nav-panel-type`/`data-nav-panel-label` marker, a sampled nested label, or a sampled nested href in built HTML | `failing_checks` | the missing element (marker name, sampled label, or sampled href), the `_navigation-spec.json` source item, and the cited built page |

Resolve each flagged page to its page-assembly batch unit per the page-unit derivation in `verify/render-coverage.md` (slug from the cited built file). A FAIL finding whose built file names no batch unit is unmappable: record it with `kind: unmappable`, emit exits 1 with the finding named, and no repairs file is written.
