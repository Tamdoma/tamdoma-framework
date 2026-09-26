---
name: content-writing-coverage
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
    description: Repairs envelope at the directory of outputs.log_path, written by the test-verify SKILL Step 4 repairs epilogue.
---

# Content Writing Coverage

Render-layer slice: body

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path`
- the IA or wireframe artifact that defines required sections
- the written content deliverable from the current phase
- the write-content unit spec when it carries `inputs.seo.keywords.primary`
- `seo-planning`'s `meta-mapping.md` when the unit spec has no primary keyword and the mapping is discoverable from the workspace root

Cross-reference:
- For each required IA or wireframe section, verify the written output contains a corresponding section with real copy.
- For each route whose unit spec carries `inputs.seo.keywords.primary`, verify the writer-source title for that route contains the primary keyword with a case-insensitive substring match. If the unit spec has no primary keyword, fall back to `<workspace_root>/deliverables/testing/seo-planning/*/meta-mapping.md` when discoverable. If neither source resolves a primary keyword for the route, skip this assertion for that route.

PASS threshold:
- PASS only if every required section is present and not placeholder content.

FAIL threshold:
- FAIL if any required section is missing, empty, or placeholder text.
- FAIL with `WRITE_TITLE_KEYWORD_MISSING:<route>:<primary_keyword>` if the writer-source title omits the resolved primary keyword.

coverage_basis: scope=census; surface=every required IA/wireframe section plus routes with a resolvable primary keyword; renditions=written content deliverable

Repairs mapping (route `content-writing-verify`):

| finding | kind | items content |
|---|---|---|
| required section missing, empty, or placeholder | `missing_sections` | the missing or placeholder section ids, one entry each |
| `WRITE_TITLE_KEYWORD_MISSING:<route>:<primary_keyword>` | `violations` | the code plus the resolved primary keyword and the observed title |

Resolve each failing page to its write-content batch unit through the verified phase handoff's manifest/assignments refs: read `inputs.manifest_path` when declared, else derive `<inputs.output_path>/manifest.yaml` per the write-content `manifest_path_pattern` (the live handoff shape carries no manifest ref on the non-batch path, so this derivation is explicit). Read `inputs.batch_assignments_path` when declared, else `_batch-assignments.yaml` in the directory the unit `spec_path`s share. Match the flagged page on the manifest unit's `path` or `route`; the unit supplies `unit_id`, `path`, and `spec_path`.

A FAIL finding that names no batch unit is unmappable: record it with `kind: unmappable`, emit exits 1 with the finding named, and no repairs file is written.
