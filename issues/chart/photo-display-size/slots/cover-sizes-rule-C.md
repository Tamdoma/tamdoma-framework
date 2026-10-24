# Blind notes: cover-sizes-rule, seat C

Inspected on main, 2026-10-24: `.claude/skills/dev-build-astro/libraries/performance-checklist.md` (sections "OptimizedImage Component (Recommended)", "Image Dimensions", "Quick Wins Checklist / Images"), `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`, `.claude/skills/dev-build-astro/SKILL.md` library mapping, `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`, `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (`image-delivery` row and its beside-rules), `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` image measurement, `.claude/skills/_shared/libraries/page-measure.mjs` viewport setting, `.claude/hooks/tests/finished-site-review.test.ts`, and a `sizes` sweep across `.claude/skills`.
Evidence tiers: BT = inspected live code or named file today; unverified report = intake #386 text, not re-measured; model-knowledge = general facts and arithmetic.

## Q1 What rule do the build instructions teach for `sizes` on an `object-cover` image, and where does it live?

### 1. Pick

One rule plus a worked tall-cell example, defined once in `performance-checklist.md` in the "OptimizedImage Component" section, with the Quick Wins "Images" checklist item "Provide `sizes`" changed to point at it. The rule: `sizes` states the painted width in CSS px at each breakpoint, and for `object-fit: cover` the painted width is `max(box width, box height x image aspect)` where image aspect is width/height. The worked example mirrors the incident: a 3:2 photo in a cell 335 px wide with `min-height: clamp(680px, 52vw, 900px)` gets `sizes="max(335px, calc(clamp(680px, 52vw, 900px) * 1.5))"`, reusing the cell's own height expression. The template's usage notes keep a short copy of the rule in place of the current generic `100vw`/`50vw`-only advice, stating that it copies the checklist rule because the template is copied into consumer sites (justification and guard in Q2).

Reason: the checklist is what the image-wiring phases actually load, it already carries every `sizes` example a writer copies, and its Quick Wins item is the checkable surface. A writer fixes this at the moment of writing one attribute; the formula needs only numbers already in front of them (the cell's width, height and the image's aspect from its metadata). No code, no API, no new file. Cost: correct painted `sizes` downloads larger files (the cropped-out side pixels ship too); rewrites the images guidance and one checklist line; existing built sites keep their wrong `sizes` until touched.

### 2. Rejected

- Computed `sizes` inside the OptimizedImage component: the component's props (`src`, optional `width`/`height`, `sizes`, `class`) carry no box height, no `object-fit`, and no per-breakpoint geometry; that geometry lives in the caller's CSS. Adding box-geometry props is `sizes` by another name with an API change rolled into every consumer copy of the kit template. It removes no work from the caller, who still supplies the same numbers.
- Crop-first default (ship a derivative pre-cropped to the slot aspect): a baked crop cannot track a box whose aspect changes across breakpoints, while `object-cover` re-crops live at every size; per-slot crops multiply derived files; framing is already a design decision recorded as image-treatment metadata (aspect ratio, crop gravity) in media-asset integration, and a build default would override it. It saves bytes on cropped-out pixels, which is an optimization, not the correctness defect. The incident was fixed by correcting `sizes` alone.
- Rule living only in the kit template's usage notes: the checklist's own examples also teach raw `<Image>` and `<Picture>` wiring, and its Quick Wins list is what post-build checks run against. A template-only home leaves those paths teaching box-width `sizes`.
- Rule in the checklist with the template notes and kit README examples left as generic `100vw`/`50vw`: writers copy examples, not prose. Unchanged examples are a second, contradicting lesson.

### 3. Evidence

- BT, 2026-10-24, `performance-checklist.md` sections "OptimizedImage Component (Recommended)", "Image Dimensions", "Quick Wins Checklist / Images": every `sizes` example is viewport/box based (`100vw`, `(max-width: 768px) 100vw, 50vw`), the checklist item is only "Provide `sizes` attribute for responsive images", and a grep for `object-cover`/`object-fit` across `dev-build-astro` libraries finds no `sizes` guidance.
- BT, 2026-10-24, `dev-build-astro/SKILL.md`: the `image-prop-wiring` and `media-asset-integration` phases load `performance-checklist.md`, so a rule there reaches the wiring moment; the same phases load no other `sizes` teaching (a sweep of `test-audit-technical-seo` finds no `sizes` guidance at all).
- BT, 2026-10-24, `pattern-optimized-image-template.astro`: props are `sizes?: string` passed through untouched, and usage note 6 teaches only `100vw` and `(max-width: 768px) 100vw, 50vw`. Local srcset candidates are `[400, 800, 1200, imageWidth, imageWidth*2]` capped at the source width, where `imageWidth` is the `width` prop or the source width (this matters in Pitfalls).
- BT, 2026-10-24, `media-asset-integration.md`: `object-fit: cover` is the CSS default treatment applied to built images, so the cover case is the common case, not an edge.
- Unverified report, intake #386: cell ~335 px wide at a 1430 px viewport, painted width ~1100 px, browser picked the 768w candidate at about 0.34 image px per screen px on a 2x display; changing `sizes` to the `max(<cell width>, calc(<cell min-height> * <aspect>))` form loaded the 1920w file and fixed the blur (consumer commit 8b3e1bc2e).
- Model-knowledge: `object-cover` scales the image by `max(box width / image width, box height / image height)`, so painted width equals `max(box width, box height x image aspect)`. `sizes` accepts `max()` and `calc()`, so the rule is expressible in the attribute with the cell's existing CSS values.

### 4. Pitfalls

- Correct `sizes` but no candidate to pick: with a `width` prop set to the box width, the template's candidate list tops out at `max(1200, 2 x box width)` and never offers the 1920 px source, so a painted 1100 px image at DPR 2 still under-fetches. Removal is one element in the template's `localWidths` (always include the source width), or a rule sentence saying the `width` prop for a cover image is its painted width, not its box width. The door should settle which; prose alone may not close the destination "downloads a source wide enough".
- Image aspect unknown when the image is pool-picked: removed in the worked example by deriving aspect in frontmatter from the imported image metadata where the component is per-image, and writing the number directly where the image is fixed.
- The height expression now lives in both the cell's class and the `sizes` attribute and can drift when the design changes: removed by reusing the same CSS value (a custom property or the identical `clamp()` string) and, failing that, by the Q2 checker judging the outcome after build.
- The locked 1920 px intake derivative caps what correct `sizes` can fetch: painted width x DPR above 1920 still undershoots on wide slots. The rule should state this ceiling so writers do not chase it; it is the taken undersized-photo lock, not this fork's to reopen.
- Writers applying the `max()` form to non-cover images and over-fetching: removed by scoping the rule's first sentence to `object-fit: cover` and leaving contained images at box width.

### 5. Not asked by the fork

- CSS background heroes (`background-size: cover`, `image-set()`) have the same painted-width math and no `sizes` attribute. Are they in scope, or is this fork only `<img>`-family elements?
- The EmDash image pattern and the Shopify remote widths in the same template teach `sizes` too. Do they get the pointer in this change, or is the fork scoped to local Astro images?
- Who repairs wrong `sizes` already shipped in consumer sites? Guidance only fixes new wiring; the incident's value came from an audit pass finding it after the fact.

## Q2 Does the finished-site review's image check judge the same painted width?

### 1. Pick

Not today, and the fix is a pointer, not a second statement. The `image-delivery` row in `finished-site-review.md` should name the checklist section from Q1 as the painted-width definition and add only the checker-side application: for a cover image, judge delivered size against the painted width computed from captured fields (`max(rendered_width, rendered_height x natural_width / natural_height)`), not against `rendered_width`. Under-delivery (picked candidate below painted width x capture `dpr` while a larger `srcset` candidate exists) is a finding; the `oversized_pointer` is excused when the picked candidate is within roughly 2x the painted width; a picked candidate that is already the largest available (source or the locked 1920 cap) is not a `sizes` finding.

One definition is kept this way: the checklist states the rule once; the review points to that named section; the kit template keeps its short copy only because the template is copied into consumer sites where later passes edit components without loading the build skill's libraries, and that copy says so. An agreement test in the style the finished-site-review tests already use asserts the writer doc carries the painted-width rule, the template note matches it, and the review doc points at it. Recording fixtures carry the independent expected results: one tall cover cell with box-width `sizes` (must produce an `image-delivery` finding) and one with painted-width `sizes` (must pass). Reason: this is exactly the standing design line's shape (writer states the checker's rule, a kept copy says why and has an agreement test, tests keep independent expectations, a model-judged check tests one acceptable and one unacceptable case and states what stays unproven). Cost: the model judge does one multiplication per cover image from fields already captured; two seeded recording cases to build.

### 2. Rejected

- Restating the formula in the review rubric as its own copy: two statements drift, and there is no reason for a copy here; the judge runs in this repo and can follow the named section. If the door keeps a short copy for judge convenience, the standing line requires it to say why and carry the agreement test.
- Leaving the row as written: "delivered near its rendered size" judged against capture's `rendered_width` is the box width. The incident image (768w picked for a 335 px box) passes that comparison while under-fetching its ~1100 px painted width roughly 3x. The row's accepted-exceptions column even lists "an `object-fit: cover` crop", which today excuses oversized warnings on exactly the images whose delivery needs painted-width judging in both directions.
- A mechanical under-fetch pointer in the capture code now: deferred, not refused. The captured fields (natural and rendered width and height, `dpr`, `srcset`, `sizes`) already contain everything the judgment needs, and the capture is shared by every storefront judgment, so changing it costs fixture churn beyond this fork. If the recording pair shows the judge missing the seeded under-fetch, the smallest next step is one computed pointer plus an `object_fit` field in the same capture map, still defined by the checklist rule.
- Judging blur from the rendered PNGs: capture scale and PNG downscaling make density unreliable to eyeball when the numbers to compute it are already recorded.

### 3. Evidence

- BT, 2026-10-24, `site-capture.ts` image measurement: `rendered_width` and `rendered_height` come from `img.getBoundingClientRect()` (the element box, excluding cover overflow); items record `natural_width`, `natural_height`, `srcset`, `sizes`, `dpr`, `bytes`, and `oversized_pointer: natural_width > 2 * rendered_width`. There is no undersized pointer and no `object-fit` field.
- BT, 2026-10-24, `finished-site-review.md`: the `image-delivery` row asks whether each image is "delivered near its rendered size the way the kit image pattern requires", its beside-rule defines only the over-2x pointer ("a pointer, never a verdict"), and its accepted exceptions include "an `object-fit: cover` crop". Nothing judges under-delivery or painted width.
- BT, 2026-10-24, `finished-site-review.test.ts` and the recording fixtures: the suite already runs the writer/checker agreement shape ("writer docs state the same outcome and variations" doc-presence tests) and asserts seeded capture evidence in the review-unacceptable recording (an `oversized_pointer` image is planted and checked). The Q2 agreement test and recording pair reuse these two existing patterns.
- BT, 2026-10-24, standing design rule in `chart-issues/assets/standing-design.md`: "Writer and checker share one rule definition: a model writer's instructions state the checker's rule, a kept second copy says why and has an agreement test, and tests keep independent expected results."
- BT, 2026-10-24, `page-measure.mjs` `setViewport`: capture sets width and height only, no device scale factor, so captures at 360 and 1440 run at the browser's default `dpr` (recorded per item, likely 1). See Pitfalls for why the ratio form still works.
- Unverified report, intake #386: the numbers behind the seeded unacceptable case (335 px box, ~1100 px painted, 768w picked at DPR 2) and the acceptable case (1920w loaded after the `sizes` fix, 0.86 to 1.18 image px per screen px).

### 4. Pitfalls

- The judge is not told which images are `object-fit: cover` (no captured field): mitigated by aspect mismatch between box and natural size plus the visible crop in the PNG, and this inference is the stated unproven part. If the recording pair exposes it as shaky, capture adds one `object_fit` field from `getComputedStyle` in the same map; nothing else changes.
- Capture `dpr` differs from a visitor's 2x screen: removed by judging the ratio picked candidate / (painted width x capture `dpr`), since a wrong `sizes` under-fetches by the same factor at any `dpr`. The rubric must say ratio, not a fixed candidate width.
- After the Q1 fix, every correct tall-cover delivery trips the box-based `oversized_pointer` (1920 picked against a 335 px box): removed by the pick's excuse rule recomputing the 2x comparison against painted width, so the exception stops being a blanket cover pardon.
- A sparse `srcset` can under-deliver with correct `sizes` (the template candidate gap in Q1): the judge has `srcset` in evidence, and the rubric's split between "larger candidate exists" and "already the largest" keeps the summary honest about which defect it found; both route to the same assembly producer that owns the wiring.
- Below-fold lazy cover images stay `unobserved` at capture and escape judging: already the row's stated rule (unknown is never a pass, never a failure); it belongs in the unproven statement rather than new machinery.

### 5. Not asked by the fork

- Should capture run one DPR 2 pass for images, or is the ratio inference from a DPR 1 capture accepted as the permanent evidence shape for all image-density judgments, including the existing oversized pointer?
- The `oversized_pointer` hardcodes a 2x factor regardless of recorded `dpr`. If painted-width judging lands in the rubric, does the pointer's own 2x stay a box-based first signal forever, or is aligning it a named follow-up with its own recording?
