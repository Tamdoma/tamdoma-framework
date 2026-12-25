---
name: image-coverage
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

# Image Coverage

Render-layer slice: image-slot presence, src resolution, stand-in provenance, and approved-source provenance when authority is present.

Read:
- `phase_handoff_path`
- optional `previous_phase_handoff_path`
- optional `known_external_allowlist`
- optional `approved_image_sources`
- optional `local_provenance_exceptions`
- the built output directory resolved by `.claude/skills/_shared/libraries/image-slot-coverage/`

Cross-reference:
1. Run `.claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff-path>`.
2. Consume `.render-coverage-report.json` plus post-wiring data files as the primary slot inventory when present.
3. Fall back to `_component-map.json` `requiresImage: true`, satellite `image-manifest.json`, then rendered `data-slot="image"` markup.
4. Enumerate every rendered HTML page and resolve every literal `<img src>` against the build output or typed known-external allowlist. `<video>` `poster`/`src`/`source` bindings are covered the same way as `media_kind: 'video'`; a missing `poster` binding is `EMPTY`. A video's file is its `src`, else its `data-src`.
4a. Open each page with an `EMPTY` slot or poster once in the shared browser. At 1440 and 360 px, read visible CSS background layers in the relevant section, including pseudo-elements. Skip `data:` backgrounds. Check every other file and apply approval to each slot filler, including responsive variants. An SVG can fill a slot only if the approved list names it. Assign separate photos to separate slots. A photo can also supply a poster if its box covers that specific video and its layer paints at least as wide or as tall at the same width. Posters need no approval. Without a missing picture the browser stays closed. A startup error stops the check.
5. Record present local stand-ins as `STAND_IN_SRC` review findings; they do not fail the run.
6. When approved image authority is present, fail slot-bearing local images that are not approved or locally excepted.

PASS threshold:
- PASS requires no failing classification. `STAND_IN_SRC` is a review citation. A local provenance exception cannot make an unlisted SVG eligible for a slot.

FAIL threshold:
- FAIL with per-page citations for `EMPTY`, `BROKEN_SRC`, `UNAPPROVED_SRC`, or `IMAGE_COVERAGE_NO_DIST`.

coverage_basis: scope=census; surface=every rendered HTML page, every literal img src, every video binding (file is src else data-src; poster included), and CSS backgrounds read in a browser for pages with a missing-picture finding; renditions=built HTML plus image files

Repairs mapping (route `development-render-verify`):

| finding | kind | items content |
|---|---|---|
| `EMPTY`, `BROKEN_SRC`, or `UNAPPROVED_SRC` per-page citation | `failing_checks` | the check code, the page, and the cited slot or src |
| `IMAGE_COVERAGE_NO_DIST` | `unmappable` | the code plus the missing dist path |

Resolve each flagged page to its page-assembly batch unit per the page-unit derivation in `verify/render-coverage.md`. `IMAGE_COVERAGE_NO_DIST` and any per-page citation that names no batch unit are unmappable: record them with `kind: unmappable`; emit exits 1 with the finding named and no repairs file is written.
