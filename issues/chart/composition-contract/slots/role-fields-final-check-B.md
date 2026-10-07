# role-fields final check B

Checked framework HEAD `09f8b8047c826a5cc98d1d02b925427b3afcc062`. Findings below answer Ask B (a)–(d). No implementation changes or tests were run.

## F1. “Only service heroes” is stronger than the recorded answer and prematurely settles the open point (d)

`slots/role-fields-final-shape.md:4` rejects eyebrows “everywhere” and endorses a small service H1. Line 20 turns that into a complete decorative-label ban with a service-only exception. That is A's interpretation, not the operator's stated scope. Record it as such rather than attributing the entire prohibition to the operator. Restraint can be an agent judgment about repeated, unnecessary labels without becoming another universal style rule. The standing function/form decision explicitly assigns form to the agent (`forks/shape-acceptance.md:20`).

Line 25 remains a real choice, but line 20's single exception already forbids its broader option. Leave the exception's page scope unsettled until that choice is recorded. HEAD fixes canonical H1 sources for service, location, solution and industry, not their visual size (`.claude/skills/write-content/kit/contracts.md:254-256`). Nothing there forces service-only styling or one shared visual pattern.

## F2. The standard supports this subtitle treatment, not a mandatory wrapper or a size-based tag rule (a)

`slots/role-fields-final-shape.md:7,17` makes `p` inside `hgroup` sound compulsory. WHATWG permits that grouping for related subtitle/tagline content. Its content model allows one heading surrounded by paragraphs. It does not require every hero to use `hgroup`, and font size does not decide whether text is a heading. A persuasive subtitle can be a large paragraph. An actual subsection heading can be H2, but should not become H2 merely to obtain a large font. Preserve those semantics without an exact-wrapper HALT. [HTML Standard, hgroup](https://html.spec.whatwg.org/multipage/sections.html#the-hgroup-element).

The current framework hero fixture explicitly renders `eyebrow` as a paragraph and `heading` as H1 (`.claude/skills/dev-build-emdash/test/fixture/src/components/comp-hero.astro:17-19`). Changing data bindings alone cannot convert that rendering. The selected approved component must actually render the bound canonical title as H1 and the persuasive subtitle with the intended semantics. This fixture is evidence of a current assumption, not proof of the consumer's production component.

## F3. Small H1 needs contrast/resize checks, and paragraph markup does not control Google's title choice (a)

The new treatment at `slots/role-fields-final-shape.md:16-19` needs functional verification of the visible H1, including its heading semantics and legibility. “Eyebrow position” must not imply decorative treatment that hides the real heading. Small text normally needs 4.5:1 contrast. The 3:1 allowance depends on actual large-text size/weight, not an H1 tag. Text must also remain usable at 200% enlargement. [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [W3C resize guidance](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html).

Google explicitly considers the main visual title and other large prominent text, alongside heading elements. My inference: a large persuasive paragraph may become the search-result title instead of the small keyword H1. Using `p` does not prevent that. Keep the page's title and prominent copy clearly about the same page. This is a title-selection risk, not evidence of an automatic ranking penalty for small H1 text. [Google title-link documentation](https://developers.google.com/search/docs/appearance/title-link).

## F4. Removing writer eyebrows leaves incompatible canonical contracts and verification fixtures (b)

The shape names prep, templates and the composition validator (`slots/role-fields-final-shape.md:11,20`) but omits these necessary surfaces:

- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md:18-29,75` requires a writer-owned eyebrow. `service-area-grid.md:19-26,75,92` requires it in the Props contract, includes it in the example and treats its absence as a framing failure. Update the relevant component contract and rendering together with the producer. Otherwise the chosen output fails Props fit or renders a blank slot.
- `.claude/docs/canonical-data-sources.md:52-54` still describes eyebrow-bearing canonical framing.
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:72-101` independently requires an eyebrow. Revise its required-field cases alongside the actual validator. Keep the distinction between required content and forbidden literal overrides: removing an eyebrow requirement does not authorize literal framing to replace the unit-spec binding.
- `.claude/skills/_shared/schemas/section-shape-contract.ts:119,125-129` and its Markdown mirror (`section-shape-contract.md:53-55,65`) still describe eyebrow props, ownership and required fields. Update the semantic ownership/projection text as well as requiredness. Do not globally outlaw a prop named `eyebrow`: line 19 permits actual component names, and that prop may now render the writer's H1.
- The downstream requirement consumers need the same change: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:134-142`, `subroutines/finalize/coverage.md:70-78`, and `.claude/hooks/tests/scan-section-shape-alignment.test.ts:101-105`. The EmDash generator derives required flags from the role schema (`scripts/generate-emdash-block-map.ts:137-148`); its shipped `kit/emdash/block-map.json:363-375` still marks eyebrow, heading and subheadline required.

Replace the old requirement with the already-taken approved-slot checks. Do not delete input parsing, declared-role checks or unrelated required fields with it (`forks/shape-acceptance.md:20-23`).

## F5. Amending craft-floor alone leaves two explicit bans and a misleading routing signal (b)

`.claude/skills/_shared/libraries/impeccable-design-contract/reference/degraded/finish-reviewer.md:30` repeats the eyebrow/kicker refusal and says approved-composition fidelity cannot authorize it. `reference/degraded/documenter.md:27` independently prohibits canonizing those devices into DESIGN.md. Both must recognize the semantic small-H1 treatment, or the reviewer rejects it and the documenter records it as a defect despite the new craft-floor exception.

`reference/routing.md:23` also routes eyebrow detector hits toward `quieter`/`typeset`. A hit needs interpretation against the approved semantic use rather than an automatic instruction to remove the H1. The referenced `.claude/skills/impeccable/scripts/detect.mjs` is absent from this HEAD, so this check does not claim to have inspected or validated that external detector.

## F6. The H1 purity gate still confuses prop names with rendered heading semantics (b)

The proposed binding at `slots/role-fields-final-shape.md:19` must reach the purity check, not just extraction. `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:175,182-193,221-230` treats `eyebrow` as a label and `heading`/`headingLine1` as H1 candidates.

For example, an approved component could bind `eyebrow="Plumbing"` to the actual H1 and `heading="Plumbing — fixed fast"` to the large paragraph. Today's predicate reports H1 duplication even though the actual H1 is the bare canonical title. Check the bound H1's semantic value instead, preserving canonical-title hygiene without restricting approved prop names. Update its documentation/fixtures too: `.claude/docs/validation.md:59` states the same name-based assumption. The rendered check already taken at `forks/shape-acceptance.md:22` must verify those semantic bindings, not merely that both strings occur somewhere.

## F7. Writer ownership needs an explicit precedence revision and a defined source for the persuasive line (c)

The “never composition props” rule at `slots/role-fields-final-shape.md:18` revises a delivered decision. `issues/closed/template-family-hero/hero-subheadline/design.md:14-16` retained composition-owned eyebrow and uniform composition overrides, explicitly holding B's writer-only subheadline boundary. Live `.claude/skills/dev-build-astro/kit/contracts.md:330` and `subroutines/phases/content-extraction.md:202-211` still let props overwrite parsed copy before validation. Record the operator-driven revision and update the merge contract for the two writer-owned semantic values. A stale design literal must not replace a missing writer line or silently override another page's copy.

Also revise `.claude/skills/design-create-compositions/subroutines/build/page-composition.md:124-125`, which copies H1 wording into literal `headingLine1`/`headingLine2` props. Preserve the approved split treatment while sourcing words per page. Define which writer unit supplies the persuasive line and what happens to the remaining hero prose. The existing service writer already produces an emotional hook and a value proposition (`.claude/skills/write-content/subroutines/units/service-page.md:184-198`); the closed hero projection selected the first post-H1 paragraph (`hero-subheadline/design.md:6`). “New writer copy” alone does not resolve that mapping.

Removing framing eyebrows does not itself contradict canonical ownership. The closed framing decisions require unit-spec projection and reject literal escapes, not a permanent three-field vocabulary (`issues/closed/website-build-contracts/compositions-rules/brief.md:10`; `issues/closed/website-build-contracts/astro-prep-and-extraction/design.md:6`). Keep that ownership for remaining framing content. The global hero-required-field decision is also a deliberate revision of `issues/closed/website-verify-gates/slot-and-hero-fields/brief.md:10-12`, not an unrelated cleanup.

Finally, define how the new pattern is approved for existing designs. The round's lock says approved designs are not changed merely to fit the contract (`slots/role-fields-brief.md:16`), while the new operator direction changes hero treatment and removes shown labels. Record the authorized design revision rather than silently deleting source copy or blanking an existing approved slot.
