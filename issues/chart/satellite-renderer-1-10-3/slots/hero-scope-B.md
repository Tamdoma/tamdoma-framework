# Hero scope: blind notes, Slot B

## Pick, reason and cost

D1. Ship only the photo-backed homepage hero part of #366 in 1.10.3. Apply it when the homepage (`source.urlPath === '/'`) has a `hero-background` photo, across all four existing assignments: `hero-lede`, `hero-split`, `hero-plain`, `hero-band`. Keep the existing h1 source, existing lede rules and assignment IDs. A homepage without that placement keeps its existing treatment. Do not turn a `hero-image` into a background. #366 remains open and is absent from leaf sources. Cost: “Home” remains until approved headline input exists, and the broader mockups remain unsupported.

D2. Use one photo treatment around the existing variant content, with no text card on the photo. Illustrative DOM contract, not required literal serialization:

```html
<section class="hero hero-band hero-photo-backed bg-surface-elevated">
  <img class="hero-backdrop" src="…" srcset="…" sizes="100vw"
       width="…" height="…" loading="eager" fetchpriority="high" alt="…">
  <div class="hero-scrim">
    <div class="container">
      <div class="hero-band-copy">
        <h1 class="text-role-heading">Home</h1>
        <p class="lede text-role-muted">Existing description</p>
      </div>
    </div>
  </div>
</section>
```

The section spans the available page width. It establishes a local stacking context and an opaque white backing. Its image is absolutely positioned at inset 0, width/height 100%, `object-fit: cover`, centered, beneath the scrim. Override the global `img { height: auto }` for this class. The real, in-flow scrim wrapper spans the section, uses `background-color: rgba(0,0,0,.65)`, and carries padding and a responsive minimum height, proposed `clamp(24rem, 55vw, 40rem)` with `box-sizing: border-box`. Content can grow taller. Remove outer photo-hero padding so no image area sits outside the scrim. Use no CSS background image, gradient, pseudo-element overlay, element opacity, blend or filter. The photo section has square edges. Constrain copy width, proposed 42rem, and size its h1 responsively, proposed `clamp(2.5rem, 6vw, 5rem)`, without fixed heights or text clipping. These numeric choices are a proposed visual contract, not evidence that a mockup has been reproduced.

For photo-backed heroes only, set heading and muted foreground aliases on the scrim to opaque white. Keep the existing semantic role classes. The explicit white backing is scheme-independent and beneath the photo, not a visible white text box. The scrim remains equally dark in both schemes. Cost: fixed photo contrast treatment replaces profile surface styling in this bounded area.

D3. Preserve variant structure inside that treatment. `hero-lede` keeps title plus lede. `hero-plain` keeps title only and its existing inline-photo layout. `hero-split` keeps title/lede, the two-column layout and the Explore aside, with the existing one-column phone breakpoint. The aside remains a separately backed card, using its own scheme-resolved aliases. `hero-band` keeps its copy inset, but the photo-backed branch replaces its `hero-band-card bg-surface-card` with a transparent copy wrapper. All title/lede wrappers over the photo lose their card surface. No global change to `.hero-band-card`, `.bg-surface-card` or non-photo heroes. Cost: band distinction becomes spacing rather than an opaque card. Updating selectors to account for the added wrapper is necessary, especially `.hero-plain > .container`.

D4. Share the actual background image element and derivative data with #371. That fix replaces CSS backgrounds for every existing `hero-background` placement, including non-home routes, while the homepage visual treatment above stays scoped to the homepage. Emit the image in initial HTML with sized derivatives, intrinsic dimensions, responsive candidates, eager loading and high fetch priority. Preserve the photo gate's decorative/alt decision and source provenance. Do not emit a second background copy or preload a different candidate. Cost: hero markup and photo asset changes must integrate before freezing the single new 1.10.3 version. Leave frozen versions untouched.

## Rejected options

O1. Drop the card and rely on photo choice, text shadow or a weak gradient. None guarantees readable normal-size lede text over arbitrary photos. The current evaluator also rejects encountered gradients.

O2. Keep an opaque text panel because the audit already understands it. This preserves the boxed title defect that this scoped change is meant to remove.

O3. Add a fifth hero variant, a new palette or a universal mockup layout. That adds assignment and input work without fixing the four currently assigned variants. It exceeds the carried scope.

O4. Change “Home” to generated marketing copy, or treat this as completing #366. The approved headline source and other requested modules are explicitly off route.

O5. Rewrite the audit for pixel sampling or generally permit unresolved image backgrounds. A bounded black-scrim/white-text contract has a conservative proof using the current evaluator. Broad image analysis adds work and failure cases this change does not require.

## Evidence, tier, source and date

F1. Direct code, inspected 2026-10-23: `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `heroModule`, renders four variants, uses `source.title`, uses `metaDescription` except on not-found pages, wraps background-backed text in a card, and gives band its own card. Background selection currently precedes all variant branches. `photoImg` preserves alt/decorative behavior but lacks responsive candidates and fetch priority.

F2. Direct code, inspected 2026-10-23: `.claude/skills/dev-render-satellite/templates/styles.ts` contains the global image height rule, direct-child plain-hero layout selectors, split-grid phone collapse and profile card background/border/shadow rule. A wrapper-only markup change would break some existing layout selectors.

F3. Direct code, inspected 2026-10-23: `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`, `boundedBackgroundLayers` and `evaluateTextStyleEvidence`, compose ancestor background colors, reject encountered images/gradients and non-unit opacity, and stop at an opaque color. The evaluator requires 4.5:1 for normal text and 3:1 for large text. `schemePasses` covers every declared scheme. The static carrier validator requires the existing closed surface and text role vocabulary.

F4. Direct code, inspected 2026-10-23: audit `audit-core.ts`, `liveContrastEvidence`, invokes `blepsis extract_text_style_evidence`. Its evidence model contains ancestor backgrounds, not proof of sibling-image pixels. Merely switching to an absolutely positioned img therefore must not be treated as proof that photo contrast passes.

F5. Derived mathematical evidence, calculated 2026-10-23: white text over 65% black composited onto pure white yields 6.9776:1. Every ordinary photo RGB channel is at most white, so that composition is the brightest possible background and the lowest contrast for opaque white text. With the proposed white section backing, ancestor-color evidence computes that conservative bound even though the sibling photo is not measured. This is a lower-bound check, not a claim to measure actual photo pixels. Do not rely on an arbitrary scheme background, which could produce an optimistic result.

F6. Carried authority and unverified report, 2026-10-23: intake Scope limits #366 to the hero change. Intake #371 reports performance 82, LCP 5 seconds and a 672,249-byte source photo. The carries require img plus sized derivatives and one new frozen release. Those measurements were not reproduced in this consultation.

## Pitfalls and what removes them

R1. A transparent wrapper over a sibling image can appear to pass against an unrelated body background. Remove that uncertainty with the explicit opaque white section backing, actual ancestor scrim, opaque white text and computed 6.98:1 lower bound. Verify this bound from final emitted CSS in both schemes. Negative controls with a weakened scrim or dark foreground must fail. Keep general unresolved-background failures intact.

R2. Dark-mode fixes can overwrite hero white, or hero white can leak into Explore. Scope photo aliases to the scrim and let the aside's surface reset its own aliases through #367's scheme-aware implementation. Verify heading, lede and aside links in light and dark, including dark-only output.

R3. Photo markup can regress module geometry or mobile fit. Exercise all four homepage variants with bright and dark photos at 360px and desktop, including long titles and a split aside. Check image coverage, growing content, copy/card separation and horizontal overflow. Also check a no-photo homepage and a non-home hero-background route.

R4. Early img discovery alone does not establish #371's performance fix. Check final frozen HTML and selected derivative, then run the existing Lighthouse audit on representative output. Preserve the existing performance floor. Do not infer a passing score from img attributes.

R5. Source tests can pass while release output differs. Validate the integrated frozen 1.10.3 bundle, not an edited 1.10.2 or only the live source.

## Additional question

Q2. Does the operator accept this deliberately limited visual result: the existing title, possibly “Home”, in large white text over a darkened photo, with Explore still present for split heroes and no reproduction of the rest of the picked mockup? The scope locks authorize that narrower result, but recording its exact appearance avoids implying that the broader design request ships here.
