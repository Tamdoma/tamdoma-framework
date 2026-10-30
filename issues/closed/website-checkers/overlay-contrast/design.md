# Design: overlay-contrast

## Binding decisions, verbatim

Source: `issues/chart/website-checkers/forks/declared-facts.md`, section Taken (A's picks under autopilot, 2026-10-29, round in door pane wA:pMT: 1a 2a 3a 4a 5a 6a), with Correction 2026-10-29, Correction 2 2026-10-29 and Correction 3 2026-10-29 (no Correction 3 line applies here), each binding over the earlier lines it changes; where lines below conflict, the later correction wins. Applicable here: Q4 (Taken, Correction, Correction 2) and Q6. Other questions belong to sibling leaves of issue website-checkers and are excluded.

- Q4 = 4a: `measure-text-contrast.ts` collector records `position` per layer; an `absolute`, `fixed` or `sticky` box at or before the first opaque layer with no opaque layer inside it → `unresolved` reason "out-of-flow overlay"; `aria-hidden="true"` on the element or an ancestor → `unresolved` reason "aria-hidden: decorative unless reviewed"; no new report state. Reason: false fails leave the gate, real ones go to the existing unresolved review. Rejected: `elementsFromPoint` (A's notes; B RB7, C); pixel sampling; skip-and-count (C) and keep scoring (B) for `aria-hidden`. Dissent: B (RB8) keeps scoring; C (C-7) skip-and-count.
- Q6 = 6a: one issue `website-checkers`, five leaves, no `blocked-by`, each carrying all five sources. Dissent: none (B's "epic" names the same five leaves).
- Q4 (B FC8; C G7; adds): a positioned box's own opaque background counts as backing inside the box, so an opaque header still scores. `aria-hidden` and out-of-flow elements stay in `measured_elements` with state `unresolved`. `test-verify/subroutines/verify/text-contrast-measurement.md` Unresolved handling gains the aria-hidden review: the reviewer records the text as decorative or measures it with pixel evidence and records the result; an unresolved finding is never a measured pass.
- Q4 inside (C-12; adds): "inside the positioned box" means a layer between the text element and the positioned layer in the ancestor walk, the positioned layer included; geometry is not consulted.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: the property is what headless Chromium computes for real CSS, so proof is the existing `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts --self-test`, which serves fixture dists over loopback through the existing Playwright launch (`_shared/libraries/browser-owner` `launchTestBrowser`); new fixture dists sit beside the existing ones. Criterion 1 is the red-first reproduction of #490. No new machinery.

## Leaf architecture

Owned surfaces:

- `.claude/skills/test-verify/scripts/measure-text-contrast.ts`: the in-page collector records each layer's computed `position` (`LayerEvidence` gains it) and whether `aria-hidden="true"` is on the element or an ancestor. `resolveBackground` keeps its image, gradient, pseudo-element and opacity rules first, unchanged; then aria-hidden text resolves to unresolved "aria-hidden: decorative unless reviewed"; then the walk goes from the element up and stops at the first opaque layer, as today; if it reaches an `absolute`, `fixed` or `sticky` layer that is not itself opaque before any opaque layer, the result is unresolved "out-of-flow overlay". "Inside the box" means the layers between the text element and the positioned layer in the ancestor walk, the positioned layer included; geometry is not consulted. No new report state; both kinds count in `measured_elements`.
- Fixture dists for the self-test: absolute, fixed and sticky transparent headers over a dark sibling section on a light body; an absolute header with an opaque background (scored pass) and with a low-contrast pair on it (fail); visible aria-hidden text.
- `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` Unresolved handling.

Changed preconditions and their consumers:

- More results become `unresolved`. Report readers: `text-contrast-measurement.md` (owned text), `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts`. Open for the plan: confirm that spec asserts nothing that changes for an overlay header or aria-hidden text, or update it with the reason.

Exclusions: no paint-order (`elementsFromPoint`) or pixel sampling; no exemption that hides a result; `collectRoutes` in this file unchanged (root-route-spelling owns the other build-origin reader).
