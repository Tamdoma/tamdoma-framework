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
outputs:
  - key: repairs
    type: path
    description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."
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

Repairs mapping (route `development-foundation-verify`):

| finding | kind | items content |
|---|---|---|
| required source section missing, renamed beyond recognition, or mapped to an empty value in the extracted JSON | `missing_fields` | the source section marker or heading id, the extracted data key it should feed, and the extracted file path |

Resolve each failing data file to its extraction batch unit through the verified phase handoff's manifest/assignments refs: read `inputs.manifest_path` — the extraction lane's manifest beside `_content-batch-assignments.yaml` under `.spec/workspaces/[workspace]/context/development/[project]/` (prep/compute-content-batch-assignments Step 4.5); `<output_path>/manifest.yaml` is the page-assembly manifest, never the extraction manifest. Read `inputs.content_batch_assignments_path` (or `inputs.batch_assignments_path`) when declared, else the prep output `_content-batch-assignments.yaml` under `.spec/workspaces/[workspace]/context/development/[project]/`. Match the flagged data file on the manifest unit's `path`; the unit supplies `unit_id`, `path`, `spec_path`, and `context_paths`. Non-representative script-extracted family pages are not manifest units, so a flagged file belonging only to a `script_families` page has no repair unit.

A FAIL finding that names no batch unit is unmappable: record it with `kind: unmappable`, emit exits 1 with the finding named, and no repairs file is written.

Repairs mapping (route `development-foundation-data-verify`):

Unit-backed findings resolve exactly as above with kind `missing_fields`. A FAIL finding on a script-generated page with no batch unit names its real producer instead: kind stays `missing_fields`, `unit_id` is `script:<family>/<page-id>`, `producer` and `spec_path` name the extraction script (`.claude/skills/dev-build-astro/scripts/extract-template-family.ts`), and `path` is the flagged data file. Include `context_paths` with the page's writer source resolved through the writer manifest, the family's composition map, and the shared meta lookup when present, using the extraction prep's repo-rooted path convention. This key is required by dev-extract-batch even when the list is empty. The data lane corrects the data file; fixing the generator script itself is a human follow-up.
