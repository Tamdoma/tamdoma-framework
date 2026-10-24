# Leaf review disagreements, slot B

## F1. Original-photo provenance is still unsupported

`renderer-section-cover/brief.md`, criterion 2, and `design.md`, binding Q3, state that the original photo exists only in the consumer repo. That was not established by B's research. B's earlier Q6 explicitly left availability open, and `section-cover-rebuttal-B.md` already identified this unsupported claim. Keep the same-dimensions controlled reproduction, but describe original-photo availability as unverified. Correct the binding source before copying it verbatim into the contract.

## F2. The exposed-pixel criterion lacks a deliverable fixture

`brief.md`, criterion 1, requires painted background pixels outside the unchanged text card to demonstrate the fix. The current product does not establish such an exposed region: `scripts/render-page.ts`, `bodyWithPhotos`, wraps all section content in a normal full-width `<div class="bg-surface-card">`, and `templates/styles.ts`, `tokensToStylesheet`, gives that carrier an opaque background. The section-photo emission has no padding or inset that exposes its own background around that child. The draft owns only background sizing, positioning and repeat, and explicitly preserves the card.

Resolve how painted background evidence will be obtained before handoff. Either demonstrate an existing unmodified rendered fixture with an exposed region, or explicitly permit a paint-isolation capture that preserves the section geometry while checking the unchanged card separately. Do not require the implementer to change production layout or card opacity to satisfy this criterion. Evidence: `bodyWithPhotos` section opening/closing markup and `tokensToStylesheet` surface rules. Contract rule: `shapes.md`, `## Preflight and validation`, requires every criterion to be fulfillable within ownership. My earlier exposed-pixel recommendation did not establish this precondition.
