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
