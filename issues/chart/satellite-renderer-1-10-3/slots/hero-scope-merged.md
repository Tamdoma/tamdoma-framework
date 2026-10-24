# Hero scope: merged notes (A, B)

Sources: A's own research, B's blind notes `slots/hero-scope-B.md`.

## Shared ground

- Ship only the hero-card part of #366. Keep `source.title` and the existing lede. #366 stays open, in no leaf's sources. (A,B)
- #371's change applies to every `hero-background` placement: the photo becomes one `<img>` in the initial HTML with intrinsic size, sized derivatives, eager load and high fetch priority, keeping the photo gate's alt/decorative choice. No CSS background copy. (A,B)
- The contrast evaluator (`test-audit-satellite-network/scripts/contrast-core.ts` `boundedBackgroundLayers`, `resolvedBackground`) walks only ancestor background colors, stops at the first opaque one, and reports an image or gradient ancestor as unresolved (`CONTRAST_BACKGROUND_UNRESOLVED`, `audit-core.ts` `renderedContrastResult`). A sibling `<img>` is invisible to it. So simply dropping the card over a background photo halts the audit, and dropping it over an `<img>` measures against an unrelated color. (A,B)
- The static carrier check needs exactly one `bg-surface-{base,card,elevated}` and one `text-role-*` class per text element (`_shared/schemas/semantic-carrier-contract.ts`). (A,B)

## Options

O1 (B). Text on the photo. Section with opaque white backing, absolutely positioned `<img>` with `object-fit: cover`, in-flow scrim `rgba(0,0,0,.65)`, heading and muted aliases forced to white on the scrim in both schemes, section carries `bg-surface-elevated` for the carrier check. The evaluator composes 65% black over white, the brightest possible pixel, so white text measures 6.98:1, a lower bound for any photo. Visual treatment homepage only; non-home background routes get the `<img>` but keep today's look. Hero-band copy wrapper loses its card on the photo; split keeps the Explore aside card. Cost: about a dozen CSS rules, a forced-white alias block outside the token model, a surface class whose painted background is overridden (label and paint differ), two treatments for background photos (home and non-home), and a photo darkened by 65% on every site.

O2 (A). Photo above, text below. Every `hero-background` placement renders as a full-width `<img>` banner (sized, `object-fit: cover`, bounded height) as the hero's first child, then the h1 and lede in the normal flow on the page's existing surface with no card. Contrast is the existing token contract, measured truthfully by the existing evaluator; no new alias, colour or surface rule. One treatment for every route and variant: the `text()` card wrapper and the band card around background-photo text go away. Cost: the headline is not set on the photo, so the look is further from the mockups than O1.

## Rejected by both

- Text shadow, weak or gradient scrim (gradient is unresolved in the evaluator, shadow guarantees nothing). (A,B)
- Keeping an opaque text panel (that is the reported defect). (A,B)
- Fifth hero variant, palette work, generated headline copy, audit pixel sampling. (A,B)

## Evidence

- `render-page.ts` `heroModule`: `text()` wraps hero text in `bg-surface-card` when a background photo exists; band has its own card; background selection precedes every variant branch. (A,B)
- `styles.ts`: global `img { height: auto }`, `.hero-plain > .container` direct-child selectors and the split grid collapse would need care with an added wrapper. (B)
- Contrast math: 65% black over white gives 6.98:1 for white text; 4.5:1 for the lede needs at least about 54%, 3:1 for the h1 about 42%. (B, A checked)

## Pitfalls and removal

- R1 sibling image unmeasured: O1 removes it by the white backing plus the computed lower bound, with a weakened-scrim negative that must fail; O2 removes it by never putting text over the image. (B / A)
- R2 forced white leaking into the split aside or dark mode: O1 scopes aliases to the scrim; O2 has no forced colour. (B / A)
- R3 geometry: all four variants at 360px and desktop with long titles, plus a no-photo homepage and a non-home background route. (A,B)
- R4 img attributes do not prove the Lighthouse floor; check on the frozen 1.10.3 output. (A,B)
- R5 check the frozen bundle, not source only. (A,B)

## Where slots differ

- Text on the photo (O1, B) or text beneath it (O2, A).
- Homepage-only visual treatment (B) or one treatment for every background-photo route (A).

## Open question

- B Q2: the shipped look keeps "Home" as the h1 either way; the operator accepts the narrow result since the headline source is off route.
