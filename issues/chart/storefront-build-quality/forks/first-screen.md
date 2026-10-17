# First screen

## Question
Does the first-screen check hard-fail or report, and at which viewport?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- (B,C) [map-merged](../slots/map-merged.md)
- better-than-training · code at 4eb9edec6, read 2026-10-16 · `arch-create-ia/libraries/product-page-guide.md:34-42,55-63` already asks for an always-visible price and a sticky mobile Add to Cart; finished-site review captures every route at 360x800 and 1440 (`site-capture.ts:26`, `page-measure.mjs:667`), an agent judges an open checklist (`finished-site-review.md:73-85`), and a finding naming a batch producer fails the step (`:121-122`) before seo-validation and deploy · placed the check inside that review instead of a new script (A,B; C after rebuttal) [merged](../slots/first-screen-merged.md) F1-F3
- practitioner · Nielsen Norman Group "The Fold Manifesto" (nngroup.com, read 2026-10-16) · what shows first changes discovery, and the fold position varies by device · the requirement names price and a way to buy, not a pixel layout (B) [merged](../slots/first-screen-merged.md) F6
- better-than-training · shopify.dev theme requirements, read 2026-10-16 · the platform requires the buy functions, not their placement (C) [merged](../slots/first-screen-merged.md) F6
- Rebuttals: [B](../slots/first-screen-rebuttal-B.md), [C](../slots/first-screen-rebuttal-C.md); C withdrew markers and moved on consent and the guide; D1 and D3 stay split.

## Taken
2026-10-16, operator: "1a | 2a |"

1. 1a: finished-site review gains a `product-first-screen` judgment. The existing capture adds the measured positions of visible prices and actions to each route's measured file, in the same visit as the screenshot. The review agent identifies the price and the buy action and judges whether both sit in the first screen. A confirmed defect names its batch producer and fails the step for repair before deploy; operator-only findings keep their existing non-blocking disposition (`finished-site-review.md:119-136`). Model-judged on measured evidence, no new reviewer. Reason: the valid variations below need judgment to identify the elements, and label matching breaks across languages and themes. Foreclosed: 1b script identification with the agent only on ambiguous cases; the marker contract (C, withdrawn at rebuttal).
2. 2a: the existing 360x800 capture (`site-capture.ts:26`, `page-measure.mjs:667`) is the measurement; no new size and no new capture. Every product page is already captured and reviewed. Findings say "below 800 CSS px", not a handset claim. Reason: narrower and shorter than the reported 390x844, so it is the stricter test at no added capture cost. Foreclosed: 2b an added 390x844 capture.
   - Binding (A,B,C): valid variations stated beside the judgment: a sticky buy bar visible at load, price shown only in that bar, a "Choose options" step when the product needs a choice before Add to Cart, pre-order or sold-out states shown clearly, a taller gallery when title and price still fit. Never shorten titles, hide required options or hide the consent banner to fit.
   - Binding (A,B,C): when a dismissible consent banner covers the buy action, the dismissed state is the blocking measurement and the first-visit coverage is its own named finding the review accepts or sends back; an undismissable overlay, or a buy action still covered after dismissal, is a defect for repair.
   - Binding (A,B,C): a missing or failed capture is incomplete evidence, never a pass and never a layout failure.
   - Binding (A,B,C): `arch-create-ia/libraries/product-page-guide.md` owns the outcome, reworded the way the finding is worded (price and a way to buy visible on the first phone screen), with the valid variations; no blueprint height budget and no marker contract.
   - Binding: the leaf records the measured added review time on a real build.
   - Carried to [remote images](remote-images.md) and [card link](card-link.md): a rendered check reuses this capture visit with its own measurement; the href gate stays offline and model-free (B,C).

## Proofs
- Real finished-site review recording sessions, 2026-10-08, the operator's local Claude Code login (the identity storefront-judgments' re-recording uses). `SITE_REVIEW_CASE=acceptable bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts`, then the same with `SITE_REVIEW_CASE=unacceptable`, at revision 573bfde28 ran `claude -p` with the parent launch on claude-sonnet-5-5 medium and the test-verify child on its claude-opus-5-5 medium pin, Claude Code 2.1.293, on the shared consumer `.temp/proof-34b/consumer-site-review`. Result: acceptable 03:49:45 to 03:56:27 UTC, unacceptable 03:31:51 to 03:40:40 UTC, recorded in `.claude/hooks/tests/fixtures/finished-site-review/recordings/review-{acceptable,unacceptable}/meta.json` with handoff, captures and transcripts. Current CLI: the 2026-10-16 headless call in [agent-latitude pilot](../../agent-latitude/forks/pilot.md) ran Claude Code 2.1.300 on the same login. Cleanup: none needed, the recordings are committed fixtures. Limits: recorded before this chart's judgments and storefront pages; model cost not recorded.
