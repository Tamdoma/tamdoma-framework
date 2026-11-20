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
outputs:
  - key: repairs
    type: path
    description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."
---

# Render Coverage

Read:
- `phase_handoff_path`
- the producer handoff named by the test-verify handoff
- the built output directory and project data files named by the handoffs, plus the `.page-map.json` route map at the project root

Cross-reference:
- Run `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts --handoff [test_verify_handoff_path]`.

PASS threshold:
- PASS only if the runner exits 0: every extracted data paragraph appears in its paired route's built HTML and no data field is unclassified.

FAIL threshold:
- FAIL if the runner exits 1. For each route in the report's `failed_routes`, cite `RENDER_PARAGRAPH_MISSING:<route>:<count>` when `missing_count > 0`, using that count. For every field path in the route's `unclassified` array, cite `RENDER_DATA_UNCLASSIFIED:<route>:<path>`. A route may emit both kinds of findings; an unclassified-only failure never emits a zero-count missing-paragraph finding.
- HALT if the runner exits 2. Propagate the halt code: `MISSING_INPUT` (including a handoff that supplies no `composition_maps_path`, which render coverage requires to read the build's composition maps), `MISSING_DIST`, `MISSING_PAGE_MAP`, `PAIRING_UNMATCHED_FILE`, `PAIRING_AMBIGUOUS_ROUTE`, or `MANIFEST_SHAPE_MISMATCH`.

coverage_basis: scope=census; surface=every built HTML route; renditions=extracted data paragraphs plus built HTML

Repairs mapping (route `development-render-verify`):

| finding | kind | items content |
|---|---|---|
| `RENDER_PARAGRAPH_MISSING:<route>:<count>` | `failing_checks` | the code plus the report's missing paragraph excerpts for that route |
| `RENDER_DATA_UNCLASSIFIED:<route>:<path>` | `failing_checks` | the code plus the route report's `data_file` and unclassified field path; classify the field through the shared role/composition contract rather than dropping it |

Page-unit derivation (shared by every render-route subroutine): resolve each flagged page to its page-assembly batch unit through the verified phase handoff's manifest/assignments refs: read `inputs.manifest_path` when declared, else derive `<inputs.output_path>/manifest.yaml` (prep/compute-batch-assignments Step 4.5 writes it to `output_path`). Read `inputs.batch_assignments_path` when declared, else the prep output `_batch-assignments.yaml` under `.spec/workspaces/[workspace]/context/development/[project]/unit-specs/`. If the finding cites a built HTML file without a route, use its path relative to the dist root. The root `index.html` maps to `/`, and in directory-format builds a nested `index.html` maps to its containing directory's route. For other files, prefix the relative path with `/`. Look the finding's route up in the project's `.page-map.json` at the project root, compared without a trailing slash or `.html`. The entry's one `src/pages/` source equals the page-assembly manifest unit's `path`, and that unit owns the page. The page map's `unit_id` is not matched: it names the template member, not the batch unit. Several flagged routes of one unit become one repair entry whose `items` name each route. The unit supplies `unit_id` and `path`. When the unit carries no `spec_path`, resolve it as the page's composition map (`<inputs.composition_maps_path>/custom/<slug>.json`, or `templates/<family>.json` for a family page), else the `inputs.component_map` file, first existing winning, mirroring the extraction prep doc's spec resolution order; `<slug>` there derives from the finding's route (leading/trailing slashes trimmed, segments joined with hyphens) or from a cited data file's `slug` (or filename stem). A route the page map does not carry, or whose `src/pages/` source no manifest unit owns, has no repair unit: the finalize status pages (`/404`, `/thank-you`, `/form-error`) keep having no batch unit.

A FAIL finding that names no batch unit is unmappable: record it with `kind: unmappable`, emit exits 1 with the finding named, and no repairs file is written. HALT codes (`MISSING_INPUT`, `MISSING_DIST`, `MISSING_PAGE_MAP`, `PAIRING_UNMATCHED_FILE`, `PAIRING_AMBIGUOUS_ROUTE`, `MANIFEST_SHAPE_MISMATCH`) stay halt: no findings or repairs file per the epilogue.
