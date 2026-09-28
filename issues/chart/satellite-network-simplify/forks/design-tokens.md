# Design tokens

## Question

### Q9 · Tokens come from a script over the persona seed (all agree). Should that script also guarantee non-text contrast (buttons, focus rings, borders at 3:1), which widens the closed role set DCC-SAT-001 names?

### Carries
- process-shape Q2 taken: renderer, no anonymizer.
- DCC-SAT-001 (satellite-network.md:161); closed role set semantic-carrier-contract.ts:7,9; contrast-core.ts:98-119,201-214.
- #59 old consumer token files.

## Findings
Full round: slots/quality-A.md, quality-B.md, quality-fable.md, quality-merged.md, quality-rebuttal-B.md.
Research: primary docs · W3C WCAG 2.2 Understanding Contrast (Minimum) and Non-text Contrast (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html, https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html, read 2026-09-25) · text 4.5:1, large text 3:1, UI components, states and focus indicators 3:1 against adjacent colors.
- Agreed (all): a versioned plan script generates tokens from the frozen persona seed and solves every closed pair with margin; tested for repeatability and adverse seeds; tokens before images. Rendered checks stay on final bytes: computed colors, schemes, mobile/desktop, hover/focus states.
- Renderer contract (F, B D6): opaque carriers isolate text from images and gradients; text and ancestor opacity are prohibited separately; unresolved stays failure (contrast-core.ts:225-242).
- Non-text contrast (F): unchecked today; template already carries accent, onAccent, accentHover, border (pattern-tokens-template.yaml:133-139).
- Point fix (B F8, verified by A): isLargeText uses px where WCAG uses pt (contrast-core.ts:217-218): 18px / 14px bold instead of 24px / ~18.7px, so normal text passes at 3:1 (:284). Boundary tests.
- #59 (B D1): legacy only, selected by recorded contract; the reported tint hero must pass parsing, carrier admission and rendered contrast; a superset parse alone (F) does not close it. New tokens stay strict.
- Carrier classes (F): renderer emits literal carrier classes, decided in the renderer leaf.

## Taken
- Q9 (2026-09-26, operator "9a"): the token script also guarantees non-text contrast: accent vs surface 3:1, onAccent vs accent 4.5:1, accentHover vs surface 3:1, border vs surface 3:1. DCC-SAT-001's closed role set widens by these pairs. Rendered checks on final bytes stay. Reason: recommended, removes an unchecked defect class cheaply.
