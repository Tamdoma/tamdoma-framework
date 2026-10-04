# event-owner: A's independent round, 2026-10-04

### 1 · Who sends begin_checkout on a headless Shopify build?
Evidence: Shopify staff (Liam-Shopify, Egan_Cheung, community.shopify.dev/t/shoppay-and-checkout-events/1268, 2024-10-29, read 2026-10-04): pixels do not fire on the Shop Pay checkout, no checkout_started from Shop Pay, no ETA. checkout_completed still fires on the thank-you page. Matches #112 (no-code Shop Pay run: no count). Littledata (help.littledata.io, read 2026-10-04) infers begin_checkout server-side from "checkout created" webhooks and notes accelerated checkouts may lack checkout steps. Weltpixel (Dan Giura, 2026-05-07) recommends server-side forwarding with a stored client id.
- 1a (A, recommended) Storefront only. Every storefront control that sends the shopper to checkout (cart Checkout, Buy now, a rendered Shop Pay button) pushes begin_checkout. The checkout pixel never sends begin_checkout. No dedupe needed because there is one sender. Cost: entries that skip the storefront (cart permalinks in emails, abandoned-checkout recovery links) are not counted.
- 1b Both, pixel suppressed by referrer (the Face Med Store workaround). Cost: referrer depends on Referrer-Policy and redirect hops (shop.app), so double counts or gaps come back silently.
- 1c Server-side from Shopify checkout webhooks via GA4 Measurement Protocol. Cost: a Worker, an API secret, client_id stitching through cart attributes. Shop Pay with an active session may not create a checkout record before the order (Littledata: may lack steps). Larger than the defect.
- Pitfall: GA4 has no event-level dedupe for client events (only transaction_id for purchase), so "both with a dedupe key" is not available in GA4 itself. 1a removes the need.

### 2 · How long may the Checkout click wait before redirecting?
Evidence: MPA lock (astro-mpa-generation/design.md:6): the click leaves the page. Simo Ahava, #GTMTips "Use eventTimeout With eventCallback" (simoahava.com, read 2026-10-04): always pair eventCallback with eventTimeout, because blockers (Firefox tracking protection) can stop eventCallback ever firing. Workaround used 800 ms.
- 2a (A, recommended) Push with eventCallback plus eventTimeout 800 ms, navigate on whichever comes first, and navigate at once when GTM is not loaded. Worst-case delay 800 ms only when tags are slow or blocked.
- 2b Push and navigate immediately, relying on GA4 keepalive transport. Cost: a push queued before GTM finishes loading, or a tag still firing, is lost on unload.

### 3 · How does the generator know a build is headless Shopify?
Evidence: `ecommerce_platform` enum is shopify|woocommerce|magento|bigcommerce|custom (`.claude/skills/arch-create-analytics-config/kit/goals-schema.yaml:155-160`). Hints say analytics.subscribe() runs "in theme.liquid" (`libraries/goal-event-mapping.md:242-268`, `.claude/docs/analytics-tracking.md:455-470`), which is wrong: it runs in the Customer Events custom pixel.
- 3a (A, recommended) Add `shopify_headless` to the enum. Its hints: storefront owns begin_checkout (1a) with the 2a push, the custom pixel owns checkout-page events (checkout_completed → purchase and later steps) and never sends begin_checkout. Fix the theme.liquid claim for `shopify`.
- 3b A separate `storefront: headless|theme` field. Cost: a second field that only matters for one platform.

Consent (lock: fail-closed, us-jurisdiction-default/design.md:5): the storefront push goes through the same GTM consent defaults as every other storefront event. No new consent path. eventCallback still runs when consent blocks tags, and eventTimeout covers the rest.
