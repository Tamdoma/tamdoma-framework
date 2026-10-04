# event-owner: merged (A: event-owner-A.md, B: event-owner-B.md), 2026-10-04

Agreed (A,B), no choice needed:
- The referrer-based pixel skip from the Face Med Store workaround is dropped. A referrer says where the shopper came from, not whether the event was sent.
- GA4 cannot dedupe client events itself (only purchase has transaction_id), so "both send, GA4 dedupes" is not available.
- Consent: each sender uses the existing resolved consent contract (us-jurisdiction-default/design.md:5-6, dev-build-astro apply-config.md:185-191). When tracking is not permitted, checkout continues with no event, no stored state and no wait, and nothing is replayed after a later grant (B 5a, A agrees).
- The change lands in the framework generator sources (goal-event-mapping.md:242-268, write-deliverables.md:104-118, client-side-tracking.md.j2, analytics-tracking.md:455-470), and the wrong "analytics.subscribe() in theme.liquid" claim is fixed. GTM import changes stay behind the serializer. No consumer site change here.

### 1 · Who sends begin_checkout?
Shopify staff (community.shopify.dev/t/shoppay-and-checkout-events/1268, 2024-10-29): pixels do not fire on the Shop Pay checkout, no checkout_started there, no ETA. That matches the #112 no-code Shop Pay run.
- **1a (A,B)** Storefront only. One storefront function sends it, and the checkout pixel never does. Cost: starts that skip the storefront (email cart links, abandoned-checkout recovery) are not counted.
- **1b (B)** Pixel only. Needs a real Shop Pay active-session probe first, and Shopify says it does not fire there.
- **1c (A,B)** Both, with a shared attempt key and one dedupe authority before GA4. Needs a proven cross-domain key and likely a server part.
- (A) Server-side from Shopify checkout webhooks via Measurement Protocol (Littledata's approach) was considered. It needs a Worker, an API secret and client-id stitching, so it is larger than the defect. Not offered.

### 2 · What counts as a new start? (B, A agrees)
- **2a** Each deliberate, valid checkout transition (click, keyboard or form submit, after the cart work and checkout URL succeed) is a new start. A failed cart or checkout-URL request is not a start. Double clicks and duplicate handlers while the redirect is pending count once. Coming back and clicking Checkout again counts again, including after a back-forward cache restore.
- **2b** Once per Shopify checkout until it completes. Needs a stable checkout id across tabs and domains.

### 3 · How long may the click wait before redirecting? (A,B)
Simo Ahava, #GTMTips "Use eventTimeout With eventCallback": always bound the wait, because blockers can stop eventCallback from ever firing.
- **3a** Redirect on the first of eventCallback or an independent 800 ms timer, exactly once. No wait when GTM is not loaded or consent blocks the event. The wait starts only after the checkout URL is ready.
- **3b** Same, with a 2,000 ms ceiling.

### 4 · Accelerated buttons and direct links
- **4a (B)** Route every controlled checkout action through the one function. Wallet buttons (Shop Pay, express) are covered only after a real probe shows their supported click event marks checkout start without breaking the wallet. Any path that fails holds the handoff for its own decision.
- **4b (A, relabeled after B rebuttal)** Controlled Checkout and Buy-now buttons go through the function with the 3a wait. A rendered wallet button gets best-effort click tracking with no wait, named in the generated contract as best-effort, so the checkout-start promise is narrowed for wallets. External cart and checkout links are out of scope and named as such.
- **4c (B)** Controlled Checkout and Buy-now only. Wallet buttons and external links excluded. This narrows the intake's "guest and accelerated paths" promise.

### 5 · How does the generator know a Shopify build is headless?
`ecommerce_platform` is shopify|woocommerce|magento|bigcommerce|custom (kit/goals-schema.yaml:155-160).
- **5a (A)** Add `shopify_headless` to the enum. One field, its own hints.
- **5b (B)** Keep `shopify`, add a discovery rule that tells theme from headless before choosing guidance.
- **5c (B)** Add a separate storefront-mode field through schema, analysis, contracts and generation.
