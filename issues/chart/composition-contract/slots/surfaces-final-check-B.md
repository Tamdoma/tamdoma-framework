# Surfaces final check B

Checked against HEAD `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Only disagreements and missing mechanisms follow. Ask B (a) is covered by F1, (b) by F2, (c) by F4, and (d) by F3 and F5–F8.

## F1. Required three-name readers remain outside S1's listed edits

The parent design-system instruction still requires `base/card/elevated` at `.claude/skills/design-create-design-system/SKILL.md:257`, and the color-system validation repeats that requirement at `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md:74`, outside S1's cited 55–64 slice. Both must change, otherwise the agent is still instructed to manufacture the three backgrounds.

The build also requires a complete closed foreground map at `.claude/skills/dev-build-astro/libraries/tailwind-integration.md:54`, emits three utilities and five inherited foreground bindings at `:74–87`, and provides the same fixed implementation in `libraries/tailwind-integration-reference.md:94–115`. Include the token-to-CSS binding mechanism in the replacement, rather than just permitting new names in composition JSON. A new background name must produce working CSS with its actual foreground bindings.

Declared-pair checking must also replace the unrelated universal accent constraints. `.claude/skills/design-create-design-system/libraries/tailwind-colors.md:145` requires accent contrast on every mapped surface, and `:151–153` requires accent-on-white and white-on-accent regardless of whether the approved design uses either pair. The color-system instruction repeats that requirement at `subroutines/tokens/color-system.md:53,78`. Leaving these rules invites unnecessary recoloring even after the three-name restriction is removed.

## F2. Satellite generation is distinct, but its token boundary is shared

S6 cannot be implemented by leaving the satellite carrier rule alone and replacing the website verifier without separating their boundary. The website verifier imports the satellite parser at `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts:11`; that parser requires exactly the three surface keys and five foreground roles at `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:98–119`. The generator imports the same parser and shared role constants at `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts:16–33`, then invokes the website verifier to stamp its output at `:354–361`. Satellite finalization invokes it too at `subroutines/finalize/satellite-tokens.md:40`.

Keep the satellite schema and carrier behavior intact while giving the website its own permissive token boundary. Numeric contrast helpers can remain shared. Preserve acceptance and stamps for unchanged legacy tokens: the current digest covers theme, primitive colors and semantic colors at `scripts/verify-token-contrast.ts:30–36`, and mismatched stamps fail at `:54–59`. Versioned renderers do not isolate these shared source calls.

## F3. S2/S7 omit inheritance and confuse token keys with existing class values

An existing section may omit `background` or use an empty string to inherit the body, as specified at `.claude/skills/design-create-components/kit/contracts.md:462`. Composition also treats the field as optional at `.claude/skills/design-create-compositions/kit/contracts.md:72,80`. S2 offers only a named background or component ownership. Preserve inheritance as a valid state, or S7's no-migration promise is false.

Existing compositions store `bg-surface-base`, whereas the token key is `base` at `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml:142–145`. Define the read boundary that preserves existing class values and resolves new token names to their emitted CSS. Simply treating old class strings as declared token names will fail. Also make component ownership distinguishable from a legitimate background named `component`, which S1's unrestricted naming currently permits. These are functional distinctions, not a demand for a script color registry.

## F4. S4 lacks complete review inputs and a review owner

There is an existing mockup path. HOME receives its canonical source, and CUSTOM pages can receive definitive page mockups at `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md:55–72`. However, that mechanism explicitly excludes template and SECONDARY pages and CUSTOM pages without a definitive mockup. Template composition's mockup input is always null at `.claude/skills/design-create-compositions/subroutines/build/template-composition.md:56`. Therefore comparing every page to “the approved mockup” needs an authority rule for pages without their own mockup.

The component library already owns component internals, while the page mockup owns composition outside that boundary, at `.claude/skills/_shared/libraries/html-artifact-fidelity.md:5`. Do not instruct the reviewer to restore component-internal colors from a conflicting page mockup. Supply the approved page/design source and selected component variant applicable to each surface.

The current worker cannot freely fetch missing sources: `.claude/skills/dev-assemble-batch/SKILL.md:55,67` restricts reads to work-item paths, and `:63` takes the no-fidelity path without a source. Finalization's input table has no approved mockup/library review input at `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:76–83`. Its page bindings record build/data/template sources, not approved design sources, at `subroutines/phases/page-assembly.md:387`. Name the existing build-review owner, when it compares rendered pages, and how the relevant approved artifacts reach it. This needs agent context and rendered evidence, not deterministic color matching.

## F5. “Actual painted background” needs more than the three collector upgrades named

The collector returns the first ancestor with any nonzero background alpha, excludes the document root, and defaults to white at `.claude/skills/_shared/libraries/page-measure.mjs:62–64`. It then calculates luminance from foreground/background RGB without compositing their alpha at `:75–79`. Removing the leaf filter, cap and missing font size does not fix translucent layers, root backgrounds, images or pseudo-element scrims.

The satellite evaluator is not a ready-made general painted-background solution either. It explicitly returns unresolved evidence for images/gradients and ancestor opacity at `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:226–249`. The website collector must resolve the layers it actually supports and identify other painted cases honestly. Otherwise the new check can report a passing ratio for colors the user never sees.

## F6. Unresolved contrast needs a completion rule, and pixel measurement is valid

S5 leaves unresolved evidence “for the agent” without saying how the check finishes. An unresolved ratio cannot become a measured pass because the agent thinks it looks readable. The existing evaluator preserves unresolved findings at `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:253–270`. Require the agent to obtain numeric evidence for the actual painted pair or repair the rendering and rerun the measurement. Keep unresolved coverage distinguishable from passed coverage.

The research statement at `slots/surfaces-final-shape.md:11` is too broad. W3C's [G18 test procedure](https://www.w3.org/WAI/WCAG22/Techniques/general/G18#tests) explicitly measures letter luminance and background pixels next to the letter before calculating the ratio. Numeric measurement from rendered pixels is allowed. Judging contrast by eye is the insufficient method. This matters when the computed solid-color path cannot resolve a photo or gradient.

## F7. The rendered census has no execution or repair boundary yet

Name where the contrast check runs on the completed build and what supplies its page inventory. Page assembly alone is incomplete: finalization creates a 404 after the workers at `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md:101–119` and emits form-error/thank-you pages at `:199–210`. Those built pages also need contrast coverage, alongside SECONDARY pages, rather than only custom/template assignment rows.

Failures on generated pages need a repair owner. Existing render verification explicitly cannot derive a batch repair unit for a finalize-written 404 at `.claude/skills/test-verify/subroutines/verify/render-coverage.md:62–64`. Reusing that repair lane without addressing generated routes would find defects it cannot dispatch. Keep the single contrast function, but bind its execution and repair to the actual producer.

## F8. Token-pair verification must not retain the universal 4.5 threshold

The current token parser calls contrast validation before stamping at `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:119`; validation rejects every foreground role below 4.5 at `:207–211`, including heading-only pairs. Merely changing the surface keys to arbitrary names retains that restriction and can reject an approved large-text pair before the rendered check sees its font size.

For website pairs, use their recorded text application or defer size-dependent acceptance to rendered measurements. The existing large-text helper uses actual size and weight at `contrast-core.ts:217–219`. Also correct the blanket “Interactive elements: 3:1” instruction at `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md:62`: ordinary link/button text still follows the text threshold. [W3C G18](https://www.w3.org/WAI/WCAG22/Techniques/general/G18#description) defines the ordinary/large text distinction, not an interactive-text exemption.
