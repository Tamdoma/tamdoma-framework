# photo-as-supplied: A's blind notes (2026-11-23, HEAD cd021adb3d)

## Loop

Who decides a photo's look: the operator (drops photos at the photo gate, or approves a generation plan whose per-site `direction` the agent authors from the operator's words). Recorded: the files themselves (`06-images/pages/<slug>/`), `photos.json` placements, and only for generated photos the plan `direction`. Who can change the look later: the designer, through `site.css`, at create and at every repair. The variety review files `imagery` reasons into the same design request as composition, type and colour, and the designer is told to resolve every reason with CSS and templates only. A pixel-altering CSS function is the one CSS lever that makes two photo sets "read differently", so the loop invites it; no check senses it until the operator does.

## Q1. Pick (a)

Reason: the photo bytes are the record of the operator's choice; the only step that can alter how they look on the page is package CSS. Refusing pixel-altering CSS in the package removes the lever for every site and every repair, whatever the operator said, with no new field to carry. The rule joins the existing declaration walk `checkPackageCssContent` (`_shared/libraries/site-design.ts`), which already parses `site.css`, every `<style>` block and every `style` attribute in chrome and templates; its line goes into `SITE_PACKAGE_RULES`, which the context builder prints to the designer (writer and checker share one rule, 3a). Cost: one more property test in an existing walk, one rule line.

Rejected (b): operator photos carry no recorded instruction; the generation plan `direction` exists only for generated photos and is a prompt the agent authored, not an operator rule. Carrying it means a new spec key (`check-design-instructions.ts` `SITE_KEYS`), a copy of a fact that lives elsewhere (1a), and it still relies on the model obeying prose: the filter in #857 was added by a model told to resolve a reason. Rejected (c): (a) alone removes the lever; (b) adds a copy with no extra guarantee.

Evidence: better-than-training, `site-design.md` `## Inputs`, `rendered-review-verify.md` `## Network variety` step 5, `variety-findings.schema.json`, `checkPackageCssContent`, `photo-gate.md` step 3, read 2026-11-23. No committed package `site.css` uses `filter` or blend modes (rg over `homepage-chain/site-packages`, 0 hits).

## Q2. Pick: refuse `filter` and `mix-blend-mode` and `background-blend-mode` with any value other than `none`, anywhere in package CSS

One right answer: the declaration exists with a non-`none` value. Anywhere, not per selector: a filter on any ancestor (`main`, `section`, `figure`) changes the photo, and the save check cannot know which selectors match photos (the preview is photo-free, photos arrive as `img` placements and as the renderer's `section[data-section][style]` background). Refused legitimate uses: a drop shadow or invert on the logo or an icon through `filter`; the designer draws those in the SVG or uses `box-shadow`. Allowed: `backdrop-filter` (it changes what sits behind a header or menu panel, an overlay effect like a translucent background, not the photo), `opacity`, and overlays (a gradient or tint layer for text over a photo is a contrast tool the carrier and contrast rules already govern). Stated gap: a coloured overlay can still tint a photo; it is a design choice the review model judges, not a script call.

Pitfall: a `filter: url(#id)` in an inline SVG template or an `<svg><filter>` applied by class. Removed by refusing the property wherever it is declared, including `style` attributes, which the walk already covers.

## Q3. Pick: the rule text says what an imagery reason means

The `SITE_PACKAGE_RULES` line states: photos render as supplied; an `imagery` reason is resolved by framing, crop, aspect, size, shape, placement and the surroundings, never by changing photo pixels; when only new photos can resolve it, the route is the photo gate (the same route the home-photo convergence halt already prints). No change to the variety schema or the merge. Cost: one sentence.

## Leaves

One leaf `photos-as-supplied`. No dependency on header-fit-at-save (file overlap in `site-design.ts` only).

## Fixtures

None stale: no committed package uses the refused properties. Proof: a deliberate break (`figure img { filter: grayscale(1) }`) refused, the same in a `style` attribute refused, `filter: none` passing; existing site-design tests stay green.
