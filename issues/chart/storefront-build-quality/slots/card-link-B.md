# Card link: Slot B blind notes

2026-10-16. Independent notes, no peer returns read. Repository inspection and external research only. The consumer Clarity report remains intake evidence, not independently reproduced. Skill paths below start at `.claude/skills/`. Times are incremental estimates, not measurements. No recorded model-dollar cost exists for this proposed judgment.

## 1. What should a one-destination card do?

**Pick, reason and cost.** A card used to open one destination has one native primary link with a descriptive accessible name. Its photo, title and ordinary card surface activate that link, without duplicate photo/title/CTA links. Prefer a title link stretched with a pseudo-element for simple teaser cards. Accept a whole-card anchor when its content has no other interactive elements and its accessible name stays concise. The visible CTA can be noninteractive text styled as an affordance, not a second tab stop. Keep keyboard activation, browser link actions and visible focus on the actual link. This is deterministic HTML/CSS behavior, with agent judgment selecting the appropriate pattern. No runtime model calls, no additional model reviewer, and estimated under 0.1 minute extra build time. Authoring/review dollars are unrecorded.

**Rejected options and costs.**
- Mandate a pseudo-element for every card: deterministic, same negligible build/model cost, but overlays interfere with selection and secondary controls. Recommend it as a simple-card pattern, not a universal implementation test.
- Wrap every card in an anchor: deterministic, same cost, but nested links/buttons are invalid and long descriptions can produce verbose link announcements. Accept only the bounded variation above.
- JavaScript container navigation as the default: deterministic code, no model calls, estimated under 0.1 minute build overhead. It adds event/selection/modifier-key logic, can steal secondary clicks, and lacks native link behavior if implemented as a clickable div. Keep a native anchor even when a justified enhancement is needed. Reject JS-only navigation and synthetic `role=link` as the default fix.
- Separate links on photo, title and CTA: deterministic, cheap, but repeats the same destination in keyboard/screen-reader navigation. It fixes dead taps while preserving avoidable interaction noise.

**Evidence, tier, source and date.**
- Operator, read 2026-10-16: `issues/chart/storefront-build-quality/INTAKE.md:67-90` reports dead taps on product/category/course/related-product photos and titles, repaired in the consumer with a stretched link. The scope is destination cards, not every visual card.
- Practitioner: Heydon Pickering, [Inclusive Components: Cards](https://inclusive-components.design/cards/), published 2018-06-04, read 2026-10-16. His accessibility-focused component analysis contrasts concise title links with verbose wrapper labels, pseudo-element overlays with text-selection costs, and JS enhancement with event-handling complexity. It supports native semantics first and a contextual pattern choice.
- Better-than-training: [Bootstrap stretched-link documentation](https://getbootstrap.com/docs/6.0/helpers/stretched-link/), read 2026-10-16, documents the pseudo-element technique, containing-block effects and difficulties with multiple targets. [HTML anchor content model](https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-a-element), same date, forbids nested anchors and interactive descendants. These support a separate secondary-control treatment, not a blanket wrapper.

**Pitfalls and removal.** Scope the overlay to its card so transforms/positioning cannot stretch it across neighboring cards. Give the link the product/course/category title as its name, not repeated “View more.” Avoid an entire price/description/rating becoming its name. Keep meaningful image alternatives without repeating decorative information unnecessarily. Use a visible link focus style, with a card-level focus indication where helpful, without adding a tab stop to the container. Document the overlay's text-selection cost. For text-heavy cards where selection matters, use an alternative native-link arrangement rather than hiding that tradeoff.

**Missing question.** Does “whole card” include selectable descriptions or embedded controls? Recommend “ordinary navigation surface,” with explicitly separate selectable content and controls. This preserves the reported photo/title behavior without forcing every pixel to navigate.

## 2. Where does this belong, and what changes for a second control?

**Pick, reason and cost.** Put the interaction outcome in `design-create-components/kit/contracts.md`, with a small canonical Astro example linked from the build kit. Content-shape extraction carries the existing destination and any secondary actions into the design task. Do not add a mandatory card marker/schema or a checker for a particular class name. A card with wishlist, Add to Cart or variant swatches has one primary navigation link plus separate native controls outside that anchor. Photo/title still reach the primary destination, while control hit areas remain independent. Agent-applied design guidance with deterministic component behavior. No new model call required. Estimated additional design consideration: 0.5–2 minutes per distinct card interaction variant, not per repeated card. Dollars unrecorded.

For such cards, prefer a primary anchor region containing photo/title and sibling controls. A stretched primary link with controls layered above it is acceptable only when hit testing and keyboard review show that both behaviors remain independent. A broad parent click handler that captures Add to Cart is not acceptable. “One link per card” must not mean “one control total.”

**Rejected options and costs.**
- Only patch the ecommerce blueprint: agent-applied, similar authoring cost, but misses course/service/resource cards and leaves the component owner unchanged.
- A global wrapping transform over all card-like markup: deterministic, no model calls, estimated under 0.1 minute per build, but cannot infer whether a testimonial, cart item or location block has one destination. It risks invalid nesting and changed behavior.
- A mandatory new marker contract: deterministic validation, no model calls, similarly cheap. Reject because it creates another declaration whose presence cannot establish tap behavior. Reuse page/component evidence and inspect actual markup.

**Evidence, tier, source and date.** Better-than-training, repository sources read 2026-10-16:
- `design-create-components/kit/contracts.md:76-106` requires ecommerce component coverage, including cross-sell and category-grid, but specifies no photo/title link ownership. The cart-line-item entry shows why card classification cannot imply navigation.
- `design-create-components/subroutines/prep/content-shape-extraction.md:92-115,122` recognizes product-card, category-card, event-card, resource-card and multi-action location/cart shapes. Extend its interpretation of available actions rather than infer one destination from a shape name.
- `dev-build-astro/kit/pattern-page-template.astro:45,86` only references a CardGrid, and `kit/README.md:310` shows a FeatureCard heading example. No dedicated card template or card tap contract was found in the inspected kit. `kit/pattern-button-template.astro:22-27` already distinguishes href navigation from button action. Do not claim an existing card template was inspected when none was found.
- The intake's historical “impeccable native reference” claim could not be confirmed at current paths: case-insensitive searches for whole/entire/clickable cards and card tap/click targets in `_shared/libraries/impeccable-design-contract/` and the skills tree found no matching rule. Its `reference/adapt.native.md:61` mentions a stretched phone layout, not a stretched card link. Keep this as an unconfirmed historical pointer, not the implementation owner.

**Pitfalls and removal.** Keep primary-link and secondary-control focus indicators distinguishable. Confirm wishlist/cart actions do not navigate, and swatch state changes do not accidentally open the product. Do not require clicks on carousel drag handles to navigate. Informational cards without a destination are exempt by purpose, not by a hand-kept URL list. Preserve text selection in areas intentionally raised above an overlay and state that those areas are outside the navigation surface.

**Missing question.** Are multi-destination cards also being redesigned? Recommend no. Preserve their intentional links, require usable photo/title behavior only where those elements clearly represent the primary destination, and record ambiguous intent for design review.

## 3. What should rendered verification prove?

**Pick, reason and cost.** Add a `card-navigation` judgment to finished-site review using the existing capture visit. Deterministic probes record card-region candidates, photo/title bounds, primary-link ownership and hit-test results at visible photo/title points. The agent identifies intended navigation from component/composition evidence and judges failures. A confirmed dead photo/title tap or intercepted secondary control names the producer and follows existing repair rules. No automatic failure based on class names, marker absence or link count alone. Estimate 0.1–0.5 minute extra batched DOM measurements and 0.5–2 minutes incremental review per 10 captured pages, excluding extra scrolling or interaction probes. No model calls for measurement, existing reviewer for judgment, model dollars unrecorded.

Keep first-screen and image observations intact before any focus/scroll experiments. The href gate still proves target existence offline. This judgment proves the local interaction surface and does not duplicate destination resolution.

**Rejected options and costs.**
- Screenshot-only review: model-judged, estimated 0.5–2 minutes per 10 pages and unknown dollars. A screenshot cannot distinguish a dead image from a stretched anchor. Reject as sufficient proof.
- Static “exactly one anchor” gate: deterministic, no model calls, estimated under 0.1 minute per build. It accepts the original small-CTA-only defect and rejects legitimate second destinations. Reject.
- Automatically click every card/control: deterministic actions plus review, estimated 1–5 additional minutes per 10 pages with navigation/reset, unmeasured. It can mutate cart/wishlist state or navigate away from evidence. Reject blanket real interactions. Use isolated targeted interaction tests for unresolved behavior, without purchase/account mutations.

**Evidence, tier, source and date.** Better-than-training, read 2026-10-16:
- `_shared/libraries/finished-site-review/site-capture.ts:165-180` collects link/button labels and hrefs, but no owning card, image/title association or hit result. Its label heuristic is not a full accessible-name computation. Enrich evidence without calling that existing text a proven screen-reader name.
- `_shared/libraries/page-measure.mjs:152-165` already uses `elementFromPoint` for pinned-surface cover checks. This is a reusable browser capability, not an existing card checker. `finished-site-review.md:73-85,89-99,119-136` supports judgments, cited evidence and producer repairs, with nonblocking operator dispositions for unbindable findings.
- [MDN elementFromPoint](https://developer.mozilla.org/en-US/docs/Web/API/Document/elementFromPoint), read 2026-10-16, defines viewport-coordinate topmost-element hit testing. Offscreen points cannot establish coverage. Hit ownership indicates the native target, not proof that JavaScript will permit navigation or that a destination exists.

**Pitfalls and removal.** Sample image/title interior points against the actual topmost hit and its owning anchor, not just `photo.closest('a')`: a stretched link can be a sibling and still cover the photo. Record obstruction separately when consent or another overlay intercepts the hit. Use more than one point when labels wrap or overlays partly cover images, but call this sampled hit evidence rather than every-pixel proof. For controls, confirm hits belong to the separate control and examine focus order. Preserve native keyboard activation and modifier/context-menu behavior in a targeted real component test. A JS cancellation or complex gesture path stays unresolved until behavior is tested.

Offscreen cards and unshown carousel slides are not hit-tested by the initial visit. Record that limitation. Review their DOM structure and inspect a representative instance of each distinct component/control variant through targeted scrolling when needed, after initial capture. Do not advertise a whole-page tap census from viewport-only probes. No new viewport is required by this fork.

**Missing question.** Is exhaustive interaction testing of every carousel state required? Recommend no blanket matrix. Prove each distinct interaction variant with a real rendered case and record which states the build review did not exercise. If a component's behavior varies by data/state, test that variation rather than assuming the first card covers it.

## Implementation proof

On real rendered components, show the original small-CTA-only card is reported, stretched-link and whole-anchor variants expose one concise native link, and a card with a sibling purchase/wishlist control preserves both actions. Include an obstructed photo, keyboard focus, and text-selection behavior. Measure incremental review time and report dollars only if the runner records them. These are required implementation cases, not tests run during this notes round.
