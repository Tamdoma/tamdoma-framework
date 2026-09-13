# Meta Content Coverage

Render-layer slice: meta

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` when needed for upstream render inputs
- the built output directory referenced by the handoff
- `seo-planning`'s `meta-mapping.md` when discoverable from the workspace root
- the rendered route's indexability signal from `<meta name="robots" content="...">`

Meta mapping discovery:
- Derive the workspace root from `phase_handoff_path.outputs.log_path` by walking up to the nearest `.spec/workspaces/<name>/` ancestor.
- Glob `<workspace_root>/deliverables/testing/seo-planning/*/meta-mapping.md`.
- Workspace root not found: emit `INFO: meta_mapping_path unresolved (workspace root not found)` and skip plan-correspondence assertions.
- Zero matches: emit `INFO: meta_mapping_path unresolved (no seo-planning meta-mapping.md in workspace deliverables)` and skip plan-correspondence assertions.
- One match: parse that mapping.
- Two or more matches: FAIL with `META_PLAN_AMBIGUOUS:<count>`.

Meta mapping parser shape:
- Parse the markdown Quick Reference Table whose columns are `Page URL`, `Title Tag`, and `Meta Description`.
- If the Quick Reference Table is absent, parse the Page-by-Page Mapping tables with `URL`, `Title Tag`, and `Meta Description` rows.
- Normalize route keys before comparison by lowercasing, stripping fragments, retaining the leading slash, and trimming trailing slashes except `/`.

Indexable route filter:
- Routes whose rendered `<meta name="robots">` `content` attribute contains the case-insensitive substring `noindex` are excluded from per-route title, description, uniqueness, plan-correspondence, and H1 assertions.
- The 404 route is still asserted for the default `noindex` rule.

Cross-reference:
1. Resolve `dist_path` from the phase handoff or the build artifact named by the phase contract.
2. Invoke `.claude/skills/test-verify/scripts/extract-meta-slice.js <dist_path>` and collect one JSONL record per built HTML route.
3. For each indexable route, assert a non-empty `<title>`.
4. For each indexable route, assert title length is at or below 60 characters unless a stricter or looser cap is documented inline in `meta-mapping.md`.
5. For each indexable route, assert a non-empty `<meta name="description" content="...">`.
6. For each indexable route, assert description length is at or below 160 characters unless a stricter or looser cap is documented inline in `meta-mapping.md`.
7. For indexable routes, assert title exact-string uniqueness.
8. For indexable routes, assert description exact-string uniqueness.
9. When `meta_mapping_path` is set, assert rendered title exact-string correspondence to the route's planned title.
10. When `meta_mapping_path` is set, assert rendered description exact-string correspondence to the route's planned description.
11. For each indexable route, assert exactly one non-empty `<h1>`. Count only whitespace-normalized non-empty H1 text and skip empty or `&nbsp;`-only elements.
12. Assert the rendered 404 route ships `<meta name="robots" content="noindex">`.

PASS threshold:
- PASS only if every applicable assertion passes.

FAIL threshold:
- FAIL with `META_TITLE_MISSING:<route>` when an indexable route has no title.
- FAIL with `META_TITLE_OVERCAP:<route>:<len>` when an indexable route title exceeds the cap.
- FAIL with `META_DESCRIPTION_MISSING:<route>` when an indexable route has no meta description.
- FAIL with `META_DESCRIPTION_OVERCAP:<route>:<len>` when an indexable route description exceeds the cap.
- FAIL with `META_TITLE_DUPLICATE:<route-a>,<route-b>` when two indexable routes share the same title.
- FAIL with `META_DESCRIPTION_DUPLICATE:<route-a>,<route-b>` when two indexable routes share the same description.
- FAIL with `META_PLAN_MISMATCH:<route>:title` when a rendered title differs from the planned title.
- FAIL with `META_PLAN_MISMATCH:<route>:description` when a rendered description differs from the planned description.
- FAIL with `META_H1_EMPTY:<route>` when an indexable route has no non-empty H1.
- FAIL with `META_H1_DUPLICATE:<route>:<count>` when an indexable route has more than one non-empty H1.
- FAIL with `META_ERROR_PAGE_INDEXABLE:<route>` when a 404 route lacks a `noindex` robots meta signal.
- FAIL with `META_PLAN_AMBIGUOUS:<count>` when more than one candidate `meta-mapping.md` exists.
- FAIL with `META_PLAN_UNREADABLE:<path>` when the selected `meta-mapping.md` cannot be read.

coverage_basis: scope=census; surface=every built HTML route (indexable subset for per-route assertions); renditions=rendered meta slice plus meta-mapping.md
