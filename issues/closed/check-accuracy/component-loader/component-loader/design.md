# Design: component-loader

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Component loader (#276 and shared owner D1, no fork, A,B)
Verbatim from [merged](../../../../chart/check-accuracy/slots/forks-merged.md): "the D1 loader reads by component state. Inline or needs-creation means no file read, while `matched` with an empty, directory or missing file is a named finding (B, correcting A's \"empty is always props-unavailable\")." Shared owner D1: "one state- and root-aware loader for #276 and #288 (`check-candidate-bindings.js:274`, `check-extracted-entries.js:508`), resolving from the project root."

Component root (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F9, replacing A's earlier map-folder reading): a nonempty `astroComponent` is relative to the component root its caller binds. The producer has two bases: `<project>/src/components` normally, and `<project>/src/offers/<slug>/components` for an offer-scoped build (`component-build.md:60`, `:71`, `:174`) (A,B: [B final check](../../../../chart/check-accuracy/slots/leaf-final-B.md) F9). A `matched` entry must reference the built component (`design-create-components/kit/contracts.md:232`), the build writes `src/components/[category]/[ComponentName].astro` (`dev-build-astro/subroutines/phases/component-build.md:152`), and the map examples use both the flat (`contracts.md:172`) and category-relative (`:406`) forms, both under either root. The loader takes the root from its caller. Gate 12 receives it, including the offer root when `offer_slug` is bound, as an explicit argument from `design-create-compositions/subroutines/finalize/composition-validator.md` (`:302`, `:320`) instead of the map's folder. A `matched` entry with no bound root is a named finding, never a guess. The extracted-entries leaf wires its own caller.

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded design-create-components output `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json` (`meta.json`: captured 2026-10-07, revision ccfe9dff), whose unbuilt entries carry `astroComponent: ""`.
- Synthetic, labelled: an inline entry, a `matched` entry resolving to a built file in each supported form (flat and category-relative) under each base (shared and offer), a `matched` entry that is empty, a directory or missing, and a `matched` entry with no bound root.
- Proof runs the real Gate 12 checker, extending `.claude/hooks/tests/composition-spine.test.ts` and the checker's action fixtures.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: Gate 12's component root argument and its caller lines in `composition-validator.md`, and a shared loader for component Props used by `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` and `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (both callers switched), and `verify-composition-coverage.js` where it reads the same path.

Literal interfaces: the component map entry `status` and `astroComponent` (`design-create-components/kit/contracts.md`), the finding `props-unavailable`.

States and their consumers: per entry, no file, Props, or a named finding. Consumers: `candidate-binding.js` Props checks (`loadComponentProps` consumers) and the extracted-entries Props pass.

Exclusions: the extracted-entries component root (extracted-entries passes it), `rendering-checks.js`.

Dependencies: none. The extracted-entries leaf depends on this one.

Open for the plan: where the shared loader lives so both skills import it without a cross-skill relative path.
