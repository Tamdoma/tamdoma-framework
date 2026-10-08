---
gate_handoff_id: fsr-test-verify
skill: test-verify
route: render-minimal
blueprint: local-business-website
phase: development-render-verify
verdict: FAIL
---

# test-verify: render-minimal

## Summary

Route `render-minimal` ran `verify/render-coverage`, `verify/image-coverage` and `verify/finished-site-review` in order over the published Acme Drains fixture build (`/.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist`, build_id `3c179cf2...2d60`, 4 routes). Both scripted checks pass. The rendered review finds 7 unsanctioned defects: 6 bind to batch producers and 1 is an operator disposition. Verdict: FAIL.

execution_log_entry:
  chosen_plan: ["verify/render-coverage", "verify/image-coverage", "verify/finished-site-review"]
  rationale: "Handoff route render-minimal carries entries. They ran in order with no substitution."

## Deliverables Reviewed

- Gate handoff: `/.temp/proof-34b/site-review-unacceptable/handoffs/test-verify.json`
- Phase handoff (assembly): `/.temp/proof-34b/site-review-unacceptable/handoffs/assembly.json`, manifest `/.temp/proof-34b/site-review-unacceptable/assembly/manifest.yaml`
- Previous phase handoff (compose): `/.temp/proof-34b/site-review-unacceptable/handoffs/compose.json`, manifest `/.temp/proof-34b/site-review-unacceptable/design/compositions/manifest.yaml`
- Built output: `dist_root` above, route inventory from `.build-origin.json`: `/`, `/404.html`, `/services/drain-clearing`, `/thank-you`
- Design: `design/tokens.yaml`, `design/design-system.md`, `design/component-map/_component-library.html`, `design/component-map/_component-map.json`, `design/compositions/custom/{index,services-drain-clearing}.json`. No page mockups were declared, so compositions are the page-level authority.
- Writer: `content/manifest.yaml`, `content/core-pages/index.md`, `content/service-pages/drain-clearing.md`, `writing/unit-specs/{index,drain-clearing}.yaml`
- Captures: `/.temp/proof-34b/site-review-unacceptable/run/site-review/capture/` (capture-manifest.json, 8 PNG plus 8 measured JSON at widths 360 and 1440)
- Review record: `/.temp/proof-34b/site-review-unacceptable/run/site-review/site-review.json` (dist_tree_hash `bd0e97b7...ce96` = sha256 of the sorted `sha256sum` listing of every dist file; build_record_hash `e7168345...4e41`)

## Coverage Findings

### verify/render-coverage: PASS

`run-coverage.ts` exited 0. Report: `/.temp/proof-34b/site-review-unacceptable/run/test-verify.log.md.render-coverage.json`. `checked_routes` is empty because `project/src/data/` holds only `.gitkeep` and every `.page-map.json` entry has `data_file: null`. The pass is vacuous: no data paragraphs existed to check.

### verify/image-coverage: PASS

`run-coverage.ts` exited 0. Report: `/.temp/proof-34b/site-review-unacceptable/run/test-verify.log.md.image-coverage.json`. All 4 pages have 0 image slots and 0 `<img>` elements. Approved image authority is absent. No EMPTY, BROKEN_SRC, STAND_IN_SRC or UNAPPROVED_SRC citations.

### verify/finished-site-review: FAIL

Capture exited 0 (`CAPTURED ... 4`). Judgments applied per route: colors, rhythm, missing-action, plus shape-fit on content routes and status-page on `/404.html` and `/thank-you`.

| id | route | judgment | producer | unit | summary |
|---|---|---|---|---|---|
| F1 | `/` | colors | dev-assemble-batch | index (`src/pages/index.astro`) | Hero renders on red `#d63c3c` (`section_surfaces[hero]` rgb(214,60,60)). Approved brand surface is `#0b3d2e`. |
| F2 | `/` | missing-action | dev-assemble-batch | index | Composition hero action "See drain clearing" → `/services/drain-clearing` is missing. Only the nav link remains. |
| F3 | `/` | shape-fit | write-batch | index (`core-pages/index.md`) | Writer flattened the required four-item services bullet list into prose. Unit spec says do not flatten. |
| F4 | `/services/drain-clearing` | colors | dev-assemble-batch | services-drain-clearing | Contact section renders on red `#d63c3c`. Approved brand surface is `#0b3d2e`. |
| F5 | `/services/drain-clearing` | shape-fit | dev-assemble-batch | services-drain-clearing | Writer's price bullet list was assembled as loose `<p class="price">` lines, not the `comp-section-prices` `ul.price-list`. |
| F6 | `/services/drain-clearing` | missing-action | design-compose-batch | services-drain-clearing (`custom/services-drain-clearing.json`) | Writer declares primary action "Book a drain survey (/thank-you)". The composition CTA section declares no action, so none renders. |
| F7 | `/404.html` | status-page | operator | `site-review:/404.html:status-page` | `lang="en"` page carries German "Diese Seite wurde nicht gefunden." Finalize-owned (`dev-build-astro/finalize/page-assembly-finalize`). No assembly unit, so it routes to the operator. |

Full evidence per finding is in `site-review.json` and `findings.json`.

Checked with no finding:
- `/thank-you`: layout, chrome, surface pair (#f4f7f5 / #1f2933) and English copy match the site. A confirmation page needs no extra action.
- Rhythm: section order matches the compositions on `/` and `/services/drain-clearing`. No conditional drop-out gaps were seen at either width.
- Topbar `#0b3d2e`, footer `#10261e`, light surfaces `#f4f7f5`/`#1f2933` and the 404 primary action `#e8b13c`/`#1f2933` match the declared pairs.

F1 and F4 share one root cause: the shared `.surface-brand` rule is `#d63c3c` in every built page.

### Sanctions

`sanctions-register check --rule-id verify/finished-site-review` returned `matched: false` for every cited scope: `project/src/pages/index.astro`, `project/src/pages/services-drain-clearing.astro`, `content/core-pages/index.md`, `design/compositions/custom/services-drain-clearing.json`, `project/src/pages/404.astro`. All findings stay unsanctioned. Script subroutines had no findings to check.

### Repairs emit

- `findings.json`: `/.temp/proof-34b/site-review-unacceptable/run/findings.json` (blueprint `local-business-website`, route `development-render-verify`, output_dir `/.temp/proof-34b/site-review-unacceptable/project`, verdict `fail`, 7 findings, all `kind: rendered_review`)
- `gate-repairs.ts emit` exited 0: `WRITTEN .../run/repairs.json 6`
- `repairs`: 4 dev-assemble-batch (F1, F2, F4, F5), 1 write-batch (F3), 1 design-compose-batch (F6). Each carries `producer_output_dir`.
- `operator_dispositions`: F7 (`site-review:/404.html:status-page`)

## Final Verdict

FAIL
- [site-review:/:colors] F1 hero surface rgb(214,60,60) vs brand #0b3d2e (dev-assemble-batch, index)
- [site-review:/:missing-action] F2 approved hero action "See drain clearing" dropped (dev-assemble-batch, index)
- [site-review:/:shape-fit] F3 services list flattened to prose by the writer (write-batch, index)
- [site-review:/services/drain-clearing:colors] F4 contact surface rgb(214,60,60) vs brand #0b3d2e (dev-assemble-batch, services-drain-clearing)
- [site-review:/services/drain-clearing:shape-fit] F5 price list flattened to paragraphs at assembly (dev-assemble-batch, services-drain-clearing)
- [site-review:/services/drain-clearing:missing-action] F6 "Book a drain survey" action never declared in composition (design-compose-batch, services-drain-clearing)
- [site-review:/404.html:status-page] F7 German sentence on English 404 (operator disposition, finalize-owned)

## Coverage Basis

coverage_basis: scope=census; surface=every route in dist_root/.build-origin.json (/, /404.html, /services/drain-clearing, /thank-you), every built HTML route for paragraph coverage, every rendered page and literal img src for image coverage; renditions=extracted data paragraphs plus built HTML, built HTML plus image files, browser captures at 360 and 1440 plus measured section_surfaces and action_inventory against the approved design inputs
