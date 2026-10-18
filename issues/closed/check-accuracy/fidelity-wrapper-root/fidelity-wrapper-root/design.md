# Design: fidelity-wrapper-root

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Fidelity wrapper root (#287, no fork, A,B)
Verbatim from [merged](../../../../chart/check-accuracy/slots/forks-merged.md): "compare the descendant carrying the declared `data-section` inside the `comp-*` wrapper, for both tag and class. A missing or ambiguous root fails."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded design-create-components library `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-library.html` (8 `comp-wrapper` wrappers, `meta.json` captured 2026-10-07), with the built components the plan derives from it.
- The existing fidelity recording `.claude/hooks/tests/fixtures/internal-gate-function/recordings/fidelity/` (no wrappers) keeps its result.
- Synthetic, labelled: changed built tag, removed class, zero or two descendants matching the declared root value, and a nested block with its own different `data-section` value (passes) (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F11).
- Proof runs the real verifier, extending `.claude/hooks/tests/internal-gate-function.test.ts`.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (library component extraction and the library authority comparison).

Literal interfaces: the contract wrapper `<div id="comp-..." class="comp-wrapper">` around `<section data-section="...">` (`design-create-components/kit/contracts.md`).

States and their consumers: the library tag and class per component. Consumer: the library authority comparison and its errors and findings in the gate report.

Exclusions: the component contract itself, Props checks.

Dependencies: none.

Open for the plan: whether the built component pair for the recorded library exists or is produced in the test from the recorded library.
