# Slot B leaf-contract disagreements

Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f0d9e228-d63f-49a2-a83b-c775903f196c/scratchpad/draft/satellite-page-fit/`. Evidence read 2026-10-21. Source review only, no browser run.

## LR1: A done-criterion names a test file

**Target:** `satellite-viewport-fit/brief.md`, Done-criteria 5: “the `test/record-expectations.ts` default run passes for every shipped version and source drift”.

**Replace that clause with:** “Every shipped renderer reproduces its recorded output and passes closure/import verification, and current source reproduces the new frozen renderer's recorded output.” Keep the version-number and byte-preservation requirements. Put the recorder command in design/validation, not in the done-criterion.

**Evidence:** task instruction, `issues/chart/satellite-page-fit/slots/leaf-review-brief-B.md`, Check, prohibits naming test files in done-criteria. Better-than-training, `.claude/skills/dev-render-satellite/test/record-expectations.ts::{main,verifyVersion,verifySourceDrift}` provides the existing verification machinery. Read 2026-10-21.

## LR2: The table/photo clause does not exercise photo insertion

**Target:** `satellite-viewport-fit/brief.md`, Done-criteria 3: “for a body holding a table and an inline photo, concatenating `parseBodyBlocks` block HTML still equals `markdownBodyToHtml`.”

**Replace that clause with:** “On a page with both a markdown table and a placed inline photo, the complete table remains inside its scroll wrapper, the photo remains outside the table and wrapper at its requested block position, and the page has no horizontal overflow at either viewport.”

**Add to design's validation guidance:** “Retain the markdown/block HTML parity check separately. Exercise actual inline insertion through `renderPage` with a `PlacedPhoto` targeting the block before or after the table.”

**Reason:** Both functions in the current clause accept only markdown, not placed-photo input. Their equality cannot prove that `bodyWithPhotos` preserves the wrapper or inserts the figure correctly. It also writes an internal equality assertion into a done-criterion, contrary to this review brief.

**Evidence:** better-than-training, `.claude/skills/dev-render-satellite/scripts/render-page.ts::{markdownBodyToHtml,parseBodyBlocks,bodyWithPhotos,renderPage}` and `.claude/skills/dev-render-satellite/templates/context.ts::{PlacedPhoto,PageContext}`. `renderPage` selects `bodyWithPhotos` when this page has placed photos, which then inserts figures around parsed blocks. Task instruction, leaf-review brief Check. Read 2026-10-21.

## LR3: Unloaded photo boxes are insufficient proof of displayed-photo geometry

**Target:** `satellite-viewport-fit/design.md`, Leaf architecture: “Photo boxes size from the emitted `width`/`height` attributes, so no image server is needed”. Also `brief.md`, Done-criteria 1, which does not require successful image loading.

**Replace the design sentence with:** “Use valid deterministic image bytes with intrinsic dimensions 1600x900 and a valid logo. A data URL or fulfilled image request can keep the existing setContent setup without an image server. Measure after successful decoding, scrolling lazy inline photos into view first. Compare the logo against the same successfully loaded asset on base.”

**Add to criterion 1:** “The photos have successfully loaded and decoded before their displayed geometry is measured.” Apply the same loaded-asset condition to criterion 4's logo comparison.

**Reason:** The existing geometry fixture references root-relative image URLs under setContent and does not provide image bytes. Width/height attributes establish a useful pre-load box, but an image failure can produce alternate rendering. A passing empty/broken-image measurement does not establish the loaded-photo outcome. This change needs no new runner or server.

**Evidence:** better-than-training, `.claude/skills/dev-render-satellite/test/variant-geometry.test.ts::{fixtureCtx,htmlFor,runMatrix}` uses `/assets/logo.svg` and setContent. `.claude/skills/dev-render-satellite/scripts/render-page.ts::{photoImg,headerModule}` emits image sources and photo dimensions but does not load resources. Practitioner, primary source, [MDN img, alt and image loading errors](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img), describes alternate text/broken-image rendering on loading failure. Read 2026-10-21.
