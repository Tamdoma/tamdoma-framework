# Slot B disagreement-only rebuttal: review-render

2026-10-27. Read the merged notes and the repository source needed to check these claims. No peer notes or fork files read.

## D1. Q1 brand and header identification

**Point:** First link outside the menu identifies the brand, and the first header can substitute when the menu has no containing header.

**Disagreement:** These selectors can measure unrelated content. A utility link before the brand would supply the wrong text and clipping geometry. A page template's header is not necessarily site chrome. Restrict discovery to identifiable site chrome and brand content. Report an unidentifiable target explicitly rather than measuring an arbitrary substitute.

The fixture also disproves my earlier assumption that every brand is a home link. I withdraw that requirement. Its header contains an unlinked logo, so merely changing the anchor selector does not establish brand coverage. Empty `brand_text` can describe a logo-only brand, but `brand_clipped: false` must not imply that the logo was checked when no brand geometry was inspected. The claimed A/B agreement on that implication is incorrect.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `page-measure.mjs::EXPR_PHONE_HEADER` constructs clipping geometry from an anchor's text nodes and excludes direct image nodes. Without that geometry, `clipped` stays false. The committed `homepage-chain/site-packages/site-1/chrome.html` fixture is `<header>{{{logo}}}{{{nav}}}</header>` with site-name text outside the header. `site-design.ts::checkPackageRender` does not guarantee a home-linked brand or a unique site header. These sources establish the identification gap, not a reproduced visual defect.

## D2. Q1 removal of the manual capture-contract version

**Point:** Hashing only `page-measure.mjs` and `satellite-site-capture.ts` completely replaces `CAPTURE_CONTRACT_VERSION` because the capture contract lives in those files.

**Disagreement:** The current version also covers preparation behavior outside those files. Deleting it with only that two-file hash leaves preparation-only contract changes without automatic invalidation. Include the preparation/request-contract implementation in the automatic identity, or retain the version for that remaining surface. I do not require a redundant manual version once the automatic identity covers those inputs.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `prepare-rendered-review.ts`, capture-contract declaration and `requirementsFingerprint`, document version 5 as adding the all-sites fingerprint and peer captures, and version 6 as making that fingerprint unconditional, binding the package hash, and renaming the variety unit. Those changes include preparation/request behavior implemented in that file. Hashing two other files cannot detect a change made solely there.

## D3. Q2 classification by ownership

**Point:** “Words wrong → content/chrome, else design on a package site,” with renderer-owned defects reaching the operator only after the design repair is spent.

**Disagreement:** Non-copy failure does not establish package ownership. A package worker cannot repair the renderer's menu script or a faulty measurement expression. Sending a known renderer or measurement defect through the one package repair wastes the allowance and may encourage CSS workarounds. Require evidence that package markup or CSS owns the defect before assigning `design`. Route a known defect outside that authority to the operator immediately. An unresolved owner should be recorded explicitly, not guessed from whether the words are correct.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `site-package-render.ts::packageMenuHtml` owns the native menu markup and focus-leave/Escape behavior. `page-measure.mjs` owns the selector expressions that can generate false failures independently of package CSS. `design-prep.ts` spends the same-cycle repair by setting `repairs_used: 1` and blocks another repair at `DESIGN_REPAIR_ALLOWANCE`. These ownership boundaries make “else design” broader than the worker's authority.

## D4. Q2 halt before the design/variety merge

**Point:** Keep the content/photo halt first because rerunning after a copy fix eventually writes the same design requests.

**Disagreement:** That introduces a copy-fix prerequisite for unrelated design work and does not meet the question's requirement to reach the variety merge in this verify pass. A valid mixed review currently publishes no design request at all. A future rerun is not preservation of the current pass's actionable repair output.

Validate freshness and required coverage first, merge and publish the available design requests and allowance blocks, then report genuine content/photo blockers. Keep the pass blocked and do not emit a success envelope. This changes the ordering of existing work without adding a worker or another allowance. Distinguish invalid/stale evidence from valid evidence reporting multiple defects.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `verify-rendered-review.ts::mergeReviewFindings` throws `PAGE_CONTENT_REPAIR_REQUIRED` or `PHOTO_REPAIR_REQUIRED`. Its caller invokes it before the variety block and before `mergeVarietyFindings` writes requests. `design-prep.ts` consumes `05-design-system/design-review-request.json` to create the bounded repair. A mixed pass that halts before that write leaves this route without its input.

## Remaining points

Q2 request source value: no disagreement.

Q3 explicitly bounded `<img>` scope, with section-background conversion excluded: no disagreement.

Q3 existing candidate widths: no disagreement.

Other merged points not challenged above: no disagreement.
