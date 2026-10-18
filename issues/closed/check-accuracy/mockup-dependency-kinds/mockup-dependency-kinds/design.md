# Design: mockup-dependency-kinds

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Mockup dependency kinds (#271, no fork, A,B)
Verbatim from [merged](../../../../chart/check-accuracy/slots/forks-merged.md): "classify by element, attribute and relation before mapping. The same classification drives import rewriting and closure (`mockup-import.ts:46`, `:53`) (B). A parser or a contextual reader is an implementation choice (B). `node-html-parser` is already a dependency (A)."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded generated variants in `.claude/workflow/scripts/recordings/variant-count-proofs/cases/` (`one-design/plan/variant-01-dark-editorial.html` and `mini-blueprint/plan/variant-03-counter-and-trade.html` carry page links), run through selection and import.
- Synthetic, labelled: `href="./"`, a canonical link, a form action, an existing extensionless resource (passes) and deleted (fails), and a symlink escape.
- Proof calls the real selection and import entry points on temporary copies, extending existing tests of those callers. `mockup-dependencies.ts` has no tests of its own.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/_shared/scripts/mockup-dependencies.ts` (reference extraction and the file check) and `.claude/workflow/scripts/lib/mockup-import.ts` (rewriting).

Literal interfaces: the refusal text `<path> is <status> under <root>` and its statuses `UNRESOLVED` and `ESCAPE`.

States and their consumers: the dependency set. Consumers: `select-mockup.ts` (`mockupDependencyFiles`), `active-set.ts`, `check-refine-freshness.ts`, `check-review-evidence.ts`, `stage-publish-set.ts`, `mockup-import.ts`. Open for the plan: confirm none relies on navigation targets being in the set.

Exclusions: route and anchor validation of navigation targets (gate-anchors-labels at its own boundary), and mockup-delivery's bundle policy.

Dependencies: none.
