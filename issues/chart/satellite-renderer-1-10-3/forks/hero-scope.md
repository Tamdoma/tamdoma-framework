# Hero scope

## Question

Q1. Which part of #366 ships in 1.10.3, and how does the hero read when a background photo exists?

Q2. Is the narrow result (the h1 stays `source.title`, "Home" on the homepage) accepted?

### Carries

- 1.10.3 is one new frozen version; frozen versions are never edited.
- Off route: headline source, hub grid, path modules, styled nav, palettes, mockup steering. #366 stays open and in no leaf's sources.
- Related: [leaf-shape](leaf-shape.md).

## Findings

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `heroModule`: h1 is `source.title`, lede is `metaDescription`, `text()` wraps hero text in `bg-surface-card` when a `hero-background` photo exists, and the band variant has its own card. (A,B)
- No render input carries an approved homepage headline. (A,B)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` `boundedBackgroundLayers` and `resolvedBackground`: the evaluator walks ancestor background colors, stops at the first opaque one and reports an image or gradient ancestor as unresolved, which `audit-core.ts` `renderedContrastResult` halts as `CONTRAST_BACKGROUND_UNRESOLVED`. A sibling `<img>` is invisible to it. (A,B)
- `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`: each text element needs exactly one `bg-surface-{base,card,elevated}` and one `text-role-*` class. (A,B)
- Contrast math: white text over 65% black composited on white is 6.98:1, the lowest possible over any photo; the lede needs at least about 54% and the h1 about 42%. (B, checked by A)
- Exchange: `slots/hero-scope-B.md`, `slots/hero-scope-merged.md`, `slots/hero-scope-rebuttal-B.md`.

## Taken

A's pick under autopilot, 2026-10-23: 1a and 2a.

- Q1 (1a): every `hero-background` placement renders the photo as one `<img>` (#371's sized, eager, high-priority image) covering a section with an opaque white backing, under an in-flow scrim `rgba(0,0,0,.65)` that holds the h1 and lede; the heading and muted aliases are white inside the scrim in every scheme; the text keeps its existing role classes and its nearest surface class satisfies the carrier check. The `text()` card wrapper and the band card around background-photo text are removed. The split variant keeps its Explore aside as its own card with its own scheme-resolved aliases. No gradient, pseudo-element overlay, opacity, blend or filter in the hero. Variants without a background photo are unchanged.
- Reason: it delivers the look #366 reports missing (headline on the photo) and the existing evaluator measures a conservative lower bound without an audit change; one treatment for every route deletes the card path instead of keeping two.
- Binding avoidance: a weakened scrim or a non-white hero foreground must fail the contrast check (negative), the forced white stays scoped to the scrim, and all four variants are checked at 360px and desktop with a long title.
- Q2 (2a): "Home" stays until an approved headline source exists; #366 stays open.
- Rejected: 1b photo banner with text beneath (A's first view; does not put the headline on the photo); text shadow or gradient scrim (unmeasured or unresolved); keeping a panel (the defect); new variant, palette, generated headline, audit pixel sampling.
- Standing dissent (B): the on-photo treatment should apply to the homepage only, with non-home background routes keeping today's card over the new `<img>`. Not taken: two treatments keep the card path alive for no reported need.
