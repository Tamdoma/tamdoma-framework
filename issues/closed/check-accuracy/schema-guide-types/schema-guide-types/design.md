# Design: schema-guide-types

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Schema guide types (#253, settled at the 2026-10-15 map, A,B,C)
Verbatim from INTAKE `## Agent findings`: "`schema-structured-data-guide.md:202` lists MedicalSpa. https://schema.org/MedicalSpa returned 404 (B, 2026-10-15). Remove it with no blanket substitute (B)."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- No checker is repaired, so no producer good case applies. Proof is the guide diff: the type is gone and no other row changes.
- No outside call is made by the leaf.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/test-audit-technical-seo/libraries/schema-structured-data-guide.md`.

Exclusions: the consumer site that already rendered the type (its build was fixed by hand), and any type validation tooling.

Dependencies: none.

Open for the plan: none.
