# Design: motion-probe-scroll

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Motion probe scroll (#272, no fork, A,B)
Verbatim from [merged](../../../../chart/check-accuracy/slots/forks-merged.md): "explicit `behavior: \"instant\"` on the three probe calls, keeping the bounded settle for the control's own effect."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: `.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan/variant-01-first-batch.html`, a recorded generated variant with `scroll-behavior` and a `<details>` control.
- Synthetic, labelled: a nested smooth scroll container and an inert button.
- Proof runs the product's own positioning expressions and effect judgment in headless Chromium through the existing Playwright spec and fixture server in `.claude/skills/test-audit-design-impeccable/test/motion-probe/`, with trace on for that spec. The leaf exports the three positioning expressions from `motion-probe.mjs` so the spec evaluates them without copying them. The spec's wheel observer is not proof of this fix (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F8).
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` (the three positioning calls and their export), its Playwright spec `test/motion-probe/motion-probe.spec.ts`, and that spec's trace setting (`test/motion-probe/playwright.config.ts:35` sets it off).

States and their consumers: the probe record. Consumers: the motion judgment (`motion-probe-judgment` tests and the audit report).

Exclusions: page CSS, animation policy, `playback-probe.mjs`.

Dependencies: none.

Open for the plan: none.
