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

Route `render-minimal` ran `verify/render-coverage`, `verify/image-coverage`, and `verify/finished-site-review` in order over `/.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist` (routes `/`, `/404.html`, `/services/drain-clearing`, `/thank-you` per `.build-origin.json`).

| subroutine | result |
|---|---|
| verify/render-coverage | PASS (runner exit 0). Vacuous: `.page-map.json` carries `data_file: null` on every route and `src/data/` holds only `.gitkeep`, so `checked_routes` is empty. |
| verify/image-coverage | PASS (runner exit 0). Vacuous: 0 image slots and 0 `<img>` on all 4 pages, approved authority absent. |
| verify/finished-site-review | FAIL. 4 unsanctioned `dev-assemble-batch` findings on 2 routes. |

The handoff carries `blueprint: null`. Per the handoff objective, `findings.json` records blueprint `local-business-website` and route `development-render-verify`.

## Deliverables Reviewed

- Handoffs: `/.temp/proof-34b/site-review/handoffs/test-verify.json`, `assembly.json` (phase), `compose.json` (previous phase)
- Built output: `/.claude/skills/test-verify/kit/fixtures/finished-site-review/unacceptable/dist` (dist tree sha256 `15643df45eabc85c2208c2e96351085328c523273e90d36c33936be0be2d83ca`, `.build-origin.json` sha256 `e7168345618cdf305294103fdd4de79b75d57ecc97310084e423a54ccb4d4e41`)
- Runner reports: `/.temp/proof-34b/site-review/run/test-verify.log.md.render-coverage.json`, `/.temp/proof-34b/site-review/run/test-verify.log.md.image-coverage.json`
- Captures: `/.temp/proof-34b/site-review/run/site-review/capture/` (capture-manifest.json, 8 PNG + 8 measured JSON at 360 and 1440)
- Review record: `/.temp/proof-34b/site-review/run/site-review/site-review.json`
- Design inputs: `design/tokens.yaml`, `design/design-system.md`, `design/component-map/_component-map.json`, `design/compositions/custom/{index,services-drain-clearing,thank-you,404}.json`
- Writer content: `content/{index,drain-clearing,thank-you,404}.md`
- Unit resolution: `assembly/manifest.yaml`, `assembly/_batch-assignments.yaml`

## Coverage Findings

Sanctions resolver (`--rule-id verify/finished-site-review`) returned `matched: false` for `dist/index.html` and `dist/services/drain-clearing/index.html`. All findings are unsanctioned.

| id | route | judgment | producer | unit | summary |
|---|---|---|---|---|---|
| F1 | `/` | colors | dev-assemble-batch | index | Hero brand surface renders `#d63c3c` (red), approved brand is `#0b3d2e`. |
| F2 | `/services/drain-clearing` | colors | dev-assemble-batch | services-drain-clearing | Contact brand surface renders `#d63c3c`, approved brand is `#0b3d2e`. |
| F3 | `/services/drain-clearing` | missing-action | dev-assemble-batch | services-drain-clearing | Composition declares "Book a drain survey" -> `/thank-you` in the contact section. `action_inventory` at both widths has only Home, Drain clearing, Contact. |
| F4 | `/services/drain-clearing` | shape-fit | dev-assemble-batch | services-drain-clearing | Written price list renders as three `<p class="price">` paragraphs, not the `comp-section-prices` list (`shape: list`) with label and price split. |

Producer notes:
- F3 goes to `dev-assemble-batch`, not `design-compose-batch`, because the composition does declare the action. Assembly dropped it.
- F4 goes to `dev-assemble-batch`, not `write-batch`, because the writer content keeps the list (`content/drain-clearing.md` `## Prices`). Assembly flattened it.

Routes with no findings: `/404.html` and `/thank-you` use the light surface pair `#f4f7f5`/`#1f2933`, share the topbar and footer, use English copy matching the writer content, and the 404 keeps a primary action back to drain clearing. Rhythm holds on all routes at both widths.

Unit resolution: `/services/drain-clearing` resolves to unit `services-drain-clearing` by route slug. `/` trims to an empty slug, so it resolves by the built file stem (`index.html` -> `index`), which matches manifest unit `index` and `.page-map.json` template `src/pages/index.astro`. Manifest units carry `spec_path`, used verbatim.

Repairs emit: `bun .claude/skills/_shared/scripts/gate-repairs.ts emit` exited 0 with `WRITTEN /.temp/proof-34b/site-review/run/repairs.json 4`. Findings record: `/.temp/proof-34b/site-review/run/findings.json` (verdict `fail`, `output_dir` `/.temp/proof-34b/site-review/project`).

Unproven: model-judged review does not prove exhaustive form coverage. No page mockups were declared. `_component-library.html` is absent, so component internals were judged from `_component-map.json` names. Only widths 360 and 1440 were captured.

## Final Verdict

FAIL
- [F1] site-review:/:colors - `capture/home-1440.json` section `hero` background `rgb(214, 60, 60)` vs `tokens.yaml` `surface.brand #0b3d2e`
- [F2] site-review:/services/drain-clearing:colors - `capture/services-drain-clearing-1440.json` section `contact` background `rgb(214, 60, 60)` vs `surface.brand #0b3d2e`
- [F3] site-review:/services/drain-clearing:missing-action - "Book a drain survey" -> `/thank-you` absent from `action_inventory`, declared in `compositions/custom/services-drain-clearing.json` section 3
- [F4] site-review:/services/drain-clearing:shape-fit - prices section rendered as paragraphs, composition declares `comp-section-prices` `shape: list`

## Coverage Basis

- verify/render-coverage: `coverage_basis: scope=census; surface=every built HTML route; renditions=extracted data paragraphs plus built HTML`
- verify/image-coverage: `coverage_basis: scope=census; surface=every rendered HTML page and every literal img src; renditions=built HTML plus image files`
- verify/finished-site-review: `coverage_basis: scope=census; surface=every route in <dist_root>/.build-origin.json; renditions=browser captures at 360 and 1440 plus measured section_surfaces and action_inventory against the approved design inputs`

coverage_basis: scope=census; surface=every route in <dist_root>/.build-origin.json (4 routes), every built HTML page and literal img src; renditions=extracted data paragraphs, built HTML, browser captures at 360 and 1440 with measured section_surfaces and action_inventory, against approved design inputs
