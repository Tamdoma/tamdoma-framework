# Design: font-variables

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Font variables (Q1: how does the font delivery check read `font-family: var(--x)`?)
Verbatim from [font-variables](../../../../chart/check-accuracy/forks/font-variables.md) `## Taken`:

1. Bounded declaration resolver in `check-font-delivery.ts`, still a file check (A,B). For each file it collects every declaration of each custom property across style blocks and inline styles, and checks the union of their families. No cascade, state or viewport model is needed, and a family declared anywhere but never delivered still halts (A).
2. Nested `var()` fallbacks resolve recursively. A `var()` naming a property the file never declares halts with its own code naming the property (A,B).
3. The note, local-file, license and provider checks stay unchanged (`:105`, `:114`, `:129`, `:146`, `:158`), and generic-only or empty font scope still passes (`:188`) (B).
4. Good cases are the recorded variants in `.claude/workflow/scripts/recordings/variant-count-proofs/cases/` (`mini-blueprint/plan/variant-01-first-batch.html:66`, `variant-03-counter-and-trade.html:67`, `one-design/plan/variant-01-dark-editorial.html:56`). Fallback and scope variations are labelled synthetic (B).
5. Rejected: browser-computed families (B withdrew). `page-measure.mjs` reads only `document.fonts` (:69), finalize runs no browser (`variant-assembler.md:192`), and a snapshot misses families used only in other states. Also rejected: skipping `var()` (A,B,C).

Dissent: none open.

2026-10-17 correction to item 2 (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F3, F4), recorded in the fork: an undeclared property reached through `var()` falls back as CSS does. The new named failure applies only when resolution ends with no usable family. A delivered fallback behind an absent primary variable passes. The new code propagates through the finalize and publish instructions that list the font delivery HALT literals, which this leaf owns.

Locks carried: the [mockup-delivery bundle](../../../../chart/mockup-delivery/forks/bundle.md) decision, the font-delivery note and its stale-note halt.

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good cases: the recorded variants named in decision item 4, each with its `evidence.json` naming the `claude -p` sessions and revision.
- Synthetic, labelled: nested fallback, inline override, an undeclared property with a delivered fallback (passes), the same reference with no fallback (fails), and a stale family in an inactive declaration.
- Proof runs the real script, extending its self-test cases under `.claude/skills/_shared/scripts/fixtures/font-delivery/`.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/_shared/scripts/check-font-delivery.ts` (family extraction and the new resolver) and its fixtures, plus the HALT literal lists in `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` (`:195`) and `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` (`:79`) (A,B: F4).

Literal interfaces: the HALT literals `FONT_INPUT_MISSING`, `FONT_NOTE_STALE` and the new unresolved-property code, which this leaf adds to both instruction lists.

States and their consumers: the family set per file. Consumer: the note comparison in the same script. Callers that read its exit and HALT lines: `variant-assembler.md` step 6.6, `whole-skill-mockup-refine.md`, `dev-lens-connector/subroutines/connectors/publish.md`. Open for the plan: whether `whole-skill-mockup-refine.md` names the codes and needs the same line.

Exclusions: font delivery acceptance itself, and browser measurement.

Dependencies: none.
