# Design: extracted-entries

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Extracted entries (#288, no fork, B, A adopts)
Verbatim from [merged](../../../../chart/check-accuracy/slots/forks-merged.md): "many symptoms are already guarded on main (`check-extracted-entries.js:626`, `:629`, `extracted-entries-regressions.test.ts:37`, `:62`, `:87`), so reproduce on the affected landing inputs first. Secondary units are checked against their own extraction contract, not skipped and not halted (`coverage.md:59`, `:61`) (B, correcting A's skip). Components resolve through D1, writer units through D2 and field roles through D3. Markdown values are compared as rendered copy and link relations (A,B)."

Shared owners consumed: D1 component loader (component-loader), D2 writer inventory (gate-anchors-labels), D3 content roles (coverage-roles).

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded composition spine stage 6 extraction and stage 2 composition (`.claude/hooks/tests/fixtures/composition-spine/recordings/`), which must keep passing.
- Landing case (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F12): the writer copy is real, `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/` (a recorded `write-draft-landing-copy` run, `happy/meta.json:44`). Every artifact built from it (composition, images, component map, extracted entries, secondary legal pages, Markdown FAQ and consent links, notes and a bridge line) is labelled synthetic, run from a project root with the map in a deliverables folder. It is a synthetic reproduction of the reported mechanism, not a real landing extraction.
- Planted defects are synthetic. Proof extends `dev-build-astro/test/check-extracted-entries/` through its runner `verify-check-extracted-entries-fixtures.ts` and `extracted-entries-regressions.test.ts`.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (secondary units, component root, `collectValues`, Markdown comparison) and its fixtures.

Literal interfaces: findings `unresolved-ref`, `unbound-unit`, `blank-shown`, `props-misfit`, `props-unavailable`, and `INVALID_INPUT`. The coverage subroutine `dev-build-astro/subroutines/finalize/coverage.md`.

States and their consumers: the finding count. Consumer: finalize coverage, which saves `src/data/_approved/` only at zero.

Exclusions: the shared loader, inventory and roles themselves (their owner leaves).

Dependencies: component-loader, gate-anchors-labels and coverage-roles.

Open for the plan: which of the six reported symptoms still reproduce on main, shown on the synthetic landing reproduction before any change.
