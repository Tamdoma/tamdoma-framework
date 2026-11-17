---
name: meta-content-coverage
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

# Meta Content Coverage

Render-layer slice: meta

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` when needed for upstream render inputs
- the built output directory referenced by the handoff
- `seo-planning`'s `meta-mapping.md` when discoverable from the workspace root
- the JSON summary emitted by `.claude/skills/test-verify/scripts/meta-plan-summary.js` when a mapping is resolved
- the rendered route's indexability signal from `<meta name="robots" content="...">`

Meta mapping discovery:
- Derive the workspace root from `phase_handoff_path.outputs.log_path` by walking up to the nearest `.spec/workspaces/<name>/` ancestor.
- Glob `<workspace_root>/deliverables/testing/seo-planning/*/meta-mapping.md`.
- Workspace root not found: emit `INFO: meta_mapping_path unresolved (workspace root not found)` and skip plan-correspondence assertions.
- Zero matches: emit `INFO: meta_mapping_path unresolved (no seo-planning meta-mapping.md in workspace deliverables)` and skip plan-correspondence assertions.
- One match: record it as `meta_mapping_path`; the summary script runs in Cross-reference step 2 after `dist_root` is resolved.
- Two or more matches: FAIL with `META_PLAN_AMBIGUOUS:<count>`.

Meta plan summary script:
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` owns the `meta-mapping.md` parse and the rendered slice. Do not re-derive the parse in this subroutine.
- Invoke it as `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta_mapping_path> --dist <dist_root>` and read its stdout JSON: `{plan, plan_violations, rendered}`.
- `plan` rows are `{route, title, description, h1, primary_keyword}` keyed by normalized route; `rendered` rows are the same records `extract-meta-slice.js` emits.
- Route keys are normalized by lowercasing, stripping fragments, retaining the leading slash, and trimming trailing slashes except `/`.
- `plan_violations` is data, not a verdict; this subroutine's FAIL verdicts come only from the codes below.
- A script exit of 2 with `META_PLAN_UNREADABLE:<path>` on stderr maps to FAIL `META_PLAN_UNREADABLE:<path>`.
- A script exit of 2 carrying the `extract-meta-slice.js` stderr verbatim (for example `MISSING_DIST`) maps to FAIL with that extractor code and path.

Indexable route filter:
- Routes whose rendered `<meta name="robots">` `content` attribute contains the case-insensitive substring `noindex` are excluded from per-route title, description, uniqueness, plan-correspondence, and H1 assertions.
- The 404 route is still asserted for the default `noindex` rule.

Cross-reference:
1. Resolve `dist_root` from `inputs.dist_root`.
2. Collect the rendered slice, one record per built HTML route. When `meta_mapping_path` is set, run `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <meta_mapping_path> --dist <dist_root>` and use its `rendered` array. When `meta_mapping_path` is unset, invoke `.claude/skills/test-verify/scripts/extract-meta-slice.js <dist_root>` and collect one JSONL record per built HTML route.
3. For each indexable route, assert a non-empty `<title>`.
4. For each indexable route, assert title length is at or below 60 characters unless a stricter or looser cap is documented inline in `meta-mapping.md`.
5. For each indexable route, assert a non-empty `<meta name="description" content="...">`.
6. For each indexable route, assert description length is at or below 160 characters unless a stricter or looser cap is documented inline in `meta-mapping.md`.
7. For indexable routes, assert title exact-string uniqueness.
8. For indexable routes, assert description exact-string uniqueness.
9. When `meta_mapping_path` is set, assert rendered title exact-string correspondence to the route's planned title from the script's `plan` records, matched by normalized route key.
10. When `meta_mapping_path` is set, assert rendered description exact-string correspondence to the route's planned description from the script's `plan` records, matched by normalized route key.
11. When `meta_mapping_path` is set, assert the rendered first non-empty H1 text (`h1_first_nonempty_text`) exact-string correspondence to the route's planned `h1` from the script's `plan` records, matched by normalized route key.
12. For each indexable route, assert exactly one non-empty `<h1>`. Count only whitespace-normalized non-empty H1 text and skip empty or `&nbsp;`-only elements.
13. Assert the rendered 404 route ships `<meta name="robots" content="noindex">`.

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
- FAIL with `META_PLAN_MISMATCH:<route>:h1` when a rendered first H1 differs from the planned H1.
- FAIL with `META_H1_EMPTY:<route>` when an indexable route has no non-empty H1.
- FAIL with `META_H1_DUPLICATE:<route>:<count>` when an indexable route has more than one non-empty H1.
- FAIL with `META_ERROR_PAGE_INDEXABLE:<route>` when a 404 route lacks a `noindex` robots meta signal.
- FAIL with `META_PLAN_AMBIGUOUS:<count>` when more than one candidate `meta-mapping.md` exists.
- FAIL with `META_PLAN_UNREADABLE:<path>` when the selected `meta-mapping.md` cannot be read or the parser refuses it (for example `META_MAPPING_H1_MISSING` when the Quick Reference Table has no H1 column).
- FAIL with the extractor code carried on `meta-plan-summary.js` stderr (for example `MISSING_DIST`) when the rendered slice cannot be produced.

coverage_basis: scope=census; surface=every built HTML route (indexable subset for per-route assertions); renditions=rendered meta slice plus meta-mapping.md

Repairs mapping (route `development-render-verify`):

| finding | kind | items content |
|---|---|---|
| `META_TITLE_MISSING:<route>` | `failing_checks` | the check code plus the page |
| `META_TITLE_OVERCAP:<route>:<len>` | `failing_checks` | the check code, the page, and the observed title |
| `META_DESCRIPTION_MISSING:<route>` | `failing_checks` | the check code plus the page |
| `META_DESCRIPTION_OVERCAP:<route>:<len>` | `failing_checks` | the check code, the page, and the observed description |
| `META_TITLE_DUPLICATE:<route-a>,<route-b>` | `failing_checks` | the check code, both routes, and the shared title |
| `META_DESCRIPTION_DUPLICATE:<route-a>,<route-b>` | `failing_checks` | the check code, both routes, and the shared description |
| `META_PLAN_MISMATCH:<route>:title` or `:description` | `failing_checks` | the check code, the page, and the rendered versus planned value |
| `META_PLAN_MISMATCH:<route>:h1` | `failing_checks` | the check code, the page, and the rendered versus planned H1 |
| `META_H1_EMPTY:<route>` | `failing_checks` | the check code plus the page |
| `META_H1_DUPLICATE:<route>:<count>` | `failing_checks` | the check code, the page, and the cited H1 texts |
| `META_ERROR_PAGE_INDEXABLE:<route>` | `failing_checks` | the check code plus the page |
| extractor code carried on `meta-plan-summary.js` stderr (for example `MISSING_DIST`) | `unmappable` | the extractor code plus the cited path |
| `META_PLAN_AMBIGUOUS:<count>` | `unmappable` | the check code plus the matched mapping paths |
| `META_PLAN_UNREADABLE:<path>` | `unmappable` | the check code plus the unreadable path |

Resolve each flagged page to its page-assembly batch unit per the page-unit derivation in `verify/render-coverage.md` (slug from the finding's route). Duplicate findings resolve either cited route to its unit. `META_PLAN_AMBIGUOUS`, `META_PLAN_UNREADABLE`, and the plan-summary extractor codes (which name no page) are not page units: record them with `kind: unmappable`; emit exits 1 with the finding named, the blocked verdict stands, and no repairs file is written. Any other FAIL finding that names no batch unit (for example the finalize-written 404 page under `META_ERROR_PAGE_INDEXABLE`) is recorded the same way; unmappable findings still carry the finding's identifying token in `unit_id` so emit's `UNMAPPABLE_FINDING` line names it.
