# Font variables

## Question
Q1: How does the font delivery check read `font-family: var(--x)`?
- A bounded resolver: resolve custom properties declared in the scanned CSS, handle nested fallbacks, `!important` and CSS-wide keywords, and report any unsupported form by name. Its supported scope and inheritance are defined against real generated mockups first (A,C, B conditional).
- Browser-computed families through the shared browser library, which already reads computed styles (`_shared/libraries/page-measure.mjs`) (B).

### Carries
- Locks: [mockup-delivery bundle](../../mockup-delivery/forks/bundle.md), the font-delivery note and its stale-note halt.

## Findings
- `_shared/scripts/check-font-delivery.ts:43` captures `var(--font-body)` as a family, `:87-96` splits on commas without reading functions, so nested fallbacks also break (B), and `:151-155` halts with FONT_NOTE_STALE (A,B,C). Reproduced in scratch 2026-10-15: a literal family exits 0, a var() family exits 1 (A).
- Style blocks and inline declarations are scanned separately (`:98-102`), so one global property table would lose scope and inheritance (B rebuttal R3).
- The check runs as a plain file script at mockup finalize (`design-create-mockup/subroutines/finalize/variant-assembler.md:192`) with no browser, so the browser option adds a browser run there (A).
- Skipping var() hides a font that is declared but never loaded (A,B,C).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md) R1, where B withdrew the browser option.

1. Bounded declaration resolver in `check-font-delivery.ts`, still a file check (A,B). For each file it collects every declaration of each custom property across style blocks and inline styles, and checks the union of their families. No cascade, state or viewport model is needed, and a family declared anywhere but never delivered still halts (A).
2. Nested `var()` fallbacks resolve recursively. A `var()` naming a property the file never declares halts with its own code naming the property (A,B).
3. The note, local-file, license and provider checks stay unchanged (`:105`, `:114`, `:129`, `:146`, `:158`), and generic-only or empty font scope still passes (`:188`) (B).
4. Good cases are the recorded variants in `.claude/workflow/scripts/recordings/variant-count-proofs/cases/` (`mini-blueprint/plan/variant-01-first-batch.html:66`, `variant-03-counter-and-trade.html:67`, `one-design/plan/variant-01-dark-editorial.html:56`). Fallback and scope variations are labelled synthetic (B).
5. Rejected: browser-computed families (B withdrew). `page-measure.mjs` reads only `document.fonts` (:69), finalize runs no browser (`variant-assembler.md:192`), and a snapshot misses families used only in other states. Also rejected: skipping `var()` (A,B,C).

Dissent: none open.

2026-10-17 correction to item 2, A's under autopilot after [B's leaf review](../slots/leaf-review-B.md) F3 and F4 (A,B): an undeclared property reached through `var()` falls back as CSS does. The new named failure applies only when resolution ends with no usable family: no declaration and no fallback. A delivered fallback behind an absent primary variable passes. The new code propagates through the finalize and publish instructions that list the font delivery HALT literals (`variant-assembler.md:195`, `dev-lens-connector/subroutines/connectors/publish.md:79`), which this leaf owns.
