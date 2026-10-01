# Intake: checkout-event-owner

## Scope
Generated headless Shopify tracking names one begin_checkout owner that fires once per real checkout start across guest and accelerated paths, with existing consent behavior. One standalone issue, completion owner for #112.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#112
- Operator: 2026-10-01 chart-issues note and split answer "1a, 2a"

## Source: Tamdoma/tamdoma-framework#112
# GA4 begin_checkout undercounts on headless Astro + Shopify builds when Shop Pay is on

Source: Tamdoma/tamdoma-framework#112
URL: https://github.com/Tamdoma/tamdoma-framework/issues/112

Unverified intake.

## Observation
On Face Med Store (Astro storefront, Shopify checkout, GTM loaded from a checkout custom pixel), GA4 records fewer `begin_checkout` events than `purchase` events.

- ISO week 39 (2026-09-21 to 2026-09-27): 88 `begin_checkout` against 121 `purchase`.
- Shopify shows 128 web checkouts in that week, so `purchase` reached 95% and `begin_checkout` 69%.
- 84 of the 128 checkouts were Shop Pay.
- GA4 Realtime test on 2026-09-30, one run each: the `begin_checkout` count went from no row to 2 after a guest checkout, to 3 after a Shop Pay checkout where a code was emailed, and stayed at 3 after a Shop Pay checkout in a browser with an active Shop session (no code asked).

The reporter runs other sites on the same Astro + Shopify setup and expects the same there. Those sites have not been checked.

## Location
- Skill `arch-create-analytics-config`, generated deliverable `client-side-tracking.md`, section "Begin Checkout (`begin_checkout`)". In the Face Med Store copy (`.spec/workspaces/website/deliverables/architecture/analytics-config/face-med-store/client-side-tracking.md`, lines 259 to 281) the event is sent only from the checkout custom pixel, inside `analytics.subscribe('checkout_started', ...)`.
- The checkout custom pixel built from that spec (Shopify Admin → Settings → Customer events), which loads `gtm.js` inside Shopify's pixel sandbox.

## Reproduction
Reported as reproduced once per case on Face Med Store, watching `begin_checkout` in GA4 Realtime (counts are property-wide, last 30 minutes):

1. Guest run in an Incognito window: add a product, click Checkout, wait two minutes. The count rises.
2. Shop Pay run in a browser with an active Shop session, where Shop Pay does not ask for a code: click Checkout, wait two minutes. The count does not rise.
3. A Shop Pay run where a code is emailed does raise the count, so it does not show the problem.

Weekly check: compare `begin_checkout` and `purchase` event counts for a full week in GA4 (Reports → Engagement → Events).

Frequency across other builds: Not provided.

## Expected behavior
`begin_checkout` is at or above `purchase` for any full week, on a build generated from the standard analytics setup, with Shop Pay enabled.

## Urgency
The GA4 checkout funnel is wrong on the affected build: about a third of checkout starts were missing in the measured week, which skews checkout conversion rate and any audience or report built on `begin_checkout`. `purchase` and revenue are not affected.

Known workaround, applied on Face Med Store on 2026-09-30 (commit `ce2bd300e` in that repository): the storefront pushes `begin_checkout` on the Checkout button click and waits for GTM's `eventCallback` (800 ms at most) before redirecting, and the pixel skips its own `begin_checkout` push when the checkout referrer is the storefront host. After the change, one guest run plus one no-code Shop Pay run raised the Realtime count from 3 to 5. A full-week confirmation is not yet available; it is due on or after 2026-10-08.

## Source: operator 2026-10-01
Let's chart everything that we need to chart. Use slot B conusltant (exists).

Split answer: "1a, 2a" (six charts, one per seed, the satellite size defect as a leaf under #115, browser-core-path first).

## Agent findings
- (A,B) The framework has no Shopify storefront or checkout code. The Face Med Store section was model-written from generic hints (`.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md:104-118`, `libraries/goal-event-mapping.md:242-268`).
- (A) `goal-event-mapping.md:246` and `.claude/docs/analytics-tracking.md:455-470` say `analytics.subscribe()` runs "in theme.liquid". That API runs in the Customer Events custom pixel sandbox. `ecommerce_platform` has no headless value (`kit/goals-schema.yaml:155-160`).
- (B) A weekly `begin_checkout >= purchase` inequality is not a sound contract. Evidence is one Realtime run per case. The full-week check is due 2026-10-08.
- Locks (A,B): GTM import serializer (`issues/closed/gtm-container-import/gtm-import-boundary/design.md:7`, `issues/closed/landing-multi-offer/offer-analytics-join/design.md:27`). (A) MPA only, so a storefront push must hold the redirect (`issues/closed/astro-mpa-default/astro-mpa-generation/design.md:6`). (B) Fail-closed consent (`issues/closed/consent-jurisdiction-path/us-jurisdiction-default/design.md:5`). (B rebuttal) The lead-trigger referrer decision does not bind checkout dedupe. Referrer reliability is an open checkout concern.

Territory map: chart/browser-core-path/slots/map-A.md, map-B.md, map-merged.md, map-rebuttal-B.md (all six seeds).
