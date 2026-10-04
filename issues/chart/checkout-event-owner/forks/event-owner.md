# begin_checkout owner

## Question
Q1: Who sends begin_checkout on headless Shopify builds: the storefront on Checkout click, the checkout pixel, or both with a stable dedupe key, and how long may the redirect wait?

### Carries
- MPA only (issues/closed/astro-mpa-default/astro-mpa-generation/design.md:6).
- GTM import serializer (issues/closed/gtm-container-import/gtm-import-boundary/design.md:7).
- Fail-closed consent (issues/closed/consent-jurisdiction-path/us-jurisdiction-default/design.md:5).
- Split: operator 2026-10-01 "1a, 2a", one chart per seed.

## Findings
See INTAKE.md Agent findings.

## Findings (round 1, 2026-10-04)
Full rounds: slots/event-owner-A.md, slots/event-owner-B.md, merged slots/event-owner-merged.md, rebuttal slots/event-owner-rebuttal-B.md.
- better-than-training · Shopify staff, community.shopify.dev/t/shoppay-and-checkout-events/1268 (2024-10-29, read 2026-10-04): pixels do not fire on the Shop Pay checkout and there is no checkout_started there, no ETA. checkout_completed fires on the thank-you page. Changed: pixel-only ownership (1b) cannot cover the #112 path.
- better-than-training · shopify.dev web-pixels-api checkout_started (read 2026-10-04): fires on every checkout entry on Checkout Extensibility shops. No Shop Pay notes.
- practitioner · Littledata help (read 2026-10-04): infers begin_checkout server-side from "checkout created" webhooks. Accelerated checkouts may lack checkout steps. Changed: server-side considered and not offered, larger than the defect.
- practitioner · Simo Ahava, #GTMTips "Use eventTimeout With eventCallback" (read 2026-10-04): always bound eventCallback with eventTimeout because blockers can stop the callback. Changed: 3a uses an independent timer.
- practitioner · Weltpixel, Dan Giura (2026-05-07): Shop Pay bypasses storefront JS. Recommends server-side forwarding with a stored client id.
- (B) better-than-training · Shopify accelerated checkout "Track clicks" docs: supported outer elements for click tracking, no promise that a click starts checkout or that analytics survives navigation. Changed: wallet tracking is labeled best-effort in 4b.
- (A) The #112 missing path (active Shop session, no code) starts from the storefront Checkout button, so a storefront owner covers it without wallet-button work.
- B rebuttal: start must be a valid transition, not any click (applied to 2a). 4b must be named best-effort (applied).

## Operator 2026-10-04 (after round 1)
Verbatim: "Is this a real issue until we have the actual shopify integration? If not, just save the findings and then we'll chart out the shopify extension later on."
Answer given: no. The framework has no Shopify storefront or checkout code. The failing code lives in the consumer site and is already worked around there. The framework's only part is generic, model-written hints. Round 1 is unanswered and its findings and merged options (slots/event-owner-*.md) are kept as input for the Shopify extension chart.
