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
