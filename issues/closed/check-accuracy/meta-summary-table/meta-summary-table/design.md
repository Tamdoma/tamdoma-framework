# Design: meta-summary-table

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Meta summary table (#243, settled at the 2026-10-15 map, A,B,C)
Verbatim from INTAKE `## Agent findings`: "splitMarkdownRow in `meta-mapping.js:8-10` splits escaped pipes. parsePageMappingTables (`:31-58`) adds rows from detail blocks, and backticked routes are not normalized (C). The summary table owns page membership and detail blocks only enrich (B,C)."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded seo-planning outputs `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-{local,national,ecommerce}/output/meta-mapping.md`, each a summary table plus per-page detail blocks, recorded with `meta.json` and `session.json`.
- Synthetic, labelled: an escaped pipe in a title and a backticked route, as variations of a recorded mapping.
- Proof calls the real parser through `meta-plan-summary.js`, extending its existing tests.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (`splitMarkdownRow`, `parsePageMappingTables`, `normalizeRouteKey`) and its tests. Consumer: `.claude/skills/test-verify/scripts/meta-plan-summary.js`.

Literal interfaces: the summary table columns and the detail block fields `url`, `title tag`, `meta description`, `target keyword`.

States and their consumers: plan rows keyed by normalized route. Consumers: `meta-plan-summary.js` and every other importer of `meta-mapping.js`. Open for the plan: list the importers and confirm none relies on detail-only rows.

Exclusions: everything outside meta-mapping parsing.

Dependencies: none.
