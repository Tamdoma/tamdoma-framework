This round settles who emits begin_checkout, what counts as a new start, and how generated headless Shopify guidance handles navigation and consent. It does not settle rollout or the evidence fork. The reported workaround is useful evidence, but it does not prove that every accelerated entry path is covered.

Practitioner grounding: Julius Fedorovicius and Rick Beijen's [Analytics Mania Shopify implementation guide](https://www.analyticsmania.com/post/how-to-install-google-analytics-4-on.shopify/) describes separate storefront and checkout-pixel surfaces and sandbox limitations. Simo Ahava, an analytics developer and former Senior Data Advocate at Reaktor, [explains callback navigation safeguards](https://www.simoahava.com/gtm-tips/use-eventtimeout-eventcallback/). Their guidance supports explicit surface ownership and bounded navigation, but neither proves a shared dedupe bridge for this headless build. Shopify's primary docs determine the actual supported interfaces. All sources below were read 2026-10-04.

### 1 · Who should send begin_checkout on headless Shopify builds?

A storefront transition can precede the checkout page that failed to report in the active-Shop-session reproduction. A checkout pixel can see entries that bypass the storefront. Neither fact establishes that both should send to GA4 without coordination.

Research: operator · `issues/chart/checkout-event-owner/INTAKE.md:18-49`, especially the active-Shop-session run and workaround. Better-than-training · [Shopify checkout_started](https://shopify.dev/docs/api/web-pixels-api/standard-events/checkout_started): Checkout Extensibility emits on each checkout entry. This makes pixel-only ownership and repeated-entry semantics explicit choices rather than assumed guarantees.

- **1a (recommended)** The storefront owns begin_checkout for all supported headless checkout transitions, and the checkout pixel never sends this event for that generated integration. Keep its other events. This removes cross-surface duplication, at the cost of no coverage for starts that genuinely bypass the storefront.
- **1b** The checkout pixel alone owns it. Keep Shopify's checkout semantics, but require a successful active-Shop-session probe before handoff because this is the path reported missing.
- **1c** Both surfaces participate, but only one emission is accepted per shared attempt key. This can cover bypass entries, at the cost of a proven cross-surface key transport and an explicit dedupe owner before either sends to GA4. A GA4 parameter alone is not the mechanism.

Pitfalls avoided: 1a removes referrer-based suppression entirely. For 1b/1c, the door's real-call probe must establish the selected mechanism on guest and active-Shop-session paths before handoff. Account access and scoped approval are operator-owned prerequisites, pending. No option claims exactly-once GA4 delivery under blockers or network failure.

### 2 · Does returning to checkout count as another start?

A double click during the same redirect differs from returning from Shopify and choosing Checkout again. Defining this now prevents a session-wide flag from suppressing legitimate later starts.

Research: better-than-training · [Shopify checkout_started](https://shopify.dev/docs/api/web-pixels-api/standard-events/checkout_started), which distinguishes repeated entries on Checkout Extensibility; [Google begin_checkout](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#begin_checkout), which defines starting checkout. Neither dictates this framework's attempt lifetime.

- **2a (recommended)** Count each deliberate, valid checkout transition as a new attempt. Coalesce duplicate handlers and double clicks while navigation is pending. A later deliberate retry after returning is new, including on bfcache restoration.
- **2b** Count only once per logical Shopify checkout. Suppress later re-entry until that checkout completes or is replaced. This requires a stable checkout identity and a lifecycle that works across tabs and domains.

Pitfalls avoided: the chosen lifetime becomes part of the generated contract, including failed URL resolution, return navigation, repeat clicks and a changed cart. Neither a permanent session flag nor Shopify's event ID is silently treated as a checkout identity.

### 3 · What mechanism should prevent duplicate emissions?

Referrer host describes a previous page, not whether an event was emitted. Storefront storage and checkout-pixel storage must not be assumed to share a domain or a transaction.

Research: operator · `INTAKE.md:49,60` describes the referrer workaround without binding it. Better-than-training · [Shopify browser API](https://shopify.dev/docs/api/web-pixels-api/standard-api/browser) exposes asynchronous top-frame storage; [checkout_started](https://shopify.dev/docs/api/web-pixels-api/standard-events/checkout_started) exposes a nullable checkout token. These docs do not prove a shared headless dedupe bridge.

- **3a (recommended with 1a/2a)** One storefront transition function owns an in-flight attempt handle and the sole emission. Every controlled entry point calls it. Release the handle on pre-navigation failure and reset it on return. No cross-domain dedupe key is needed.
- **3b** For dual ownership or once-per-checkout counting, require an opaque shared attempt/checkout handle and a single dedupe authority before GA4 emission. Prove key availability, propagation, read/write races, expiry and blocked-storage behavior before choosing the bridge. This adds work and may require a server component outside the current generator-only scope.

Pitfalls avoided: 3a removes competing publishers. 3b remains unready until the door records a real reversible bridge probe and the operator settles its destination and ownership. Never send raw cart URLs, cart secret keys, customer identifiers or emails as dedupe parameters. Do not suppress a pixel event merely because a referrer names the storefront.

### 4 · How long may a controlled checkout redirect wait?

Only start the analytics wait after the checkout destination and required cart work succeed. A callback indicates tag processing, not confirmed GA4 ingestion.

Research: operator · `INTAKE.md:49` reports an 800 ms bound. Practitioner · [Simo Ahava](https://www.simoahava.com/gtm-tips/use-eventtimeout-eventcallback/) explains stalled tags and unloaded GTM. Better-than-training · `issues/closed/astro-mpa-default/astro-mpa-generation/design.md:6` locks MPA navigation; [Shopify cart checkoutUrl](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart/manage) supplies the checkout destination when the buyer is ready.

- **4a (recommended)** Redirect on the first callback or an independent 800 ms timer. Include GTM eventTimeout as well. Redirect exactly once. Skip the analytics wait when consent disallows the event or tracking is unavailable.
- **4b** Use the same safeguards with a 2,000 ms ceiling. This allows more tag-processing time but adds up to two seconds of checkout delay.

Pitfalls avoided: the independent timer works even when GTM never loads. The materialized behavior check covers stalled/multiple callbacks, absent GTM and an unchanged checkout destination. Wallet actions that cannot safely be delayed are handled explicitly in question 6, not intercepted blindly.

### 5 · How should consent affect checkout tracking?

Preserve the existing jurisdiction and configured-consent rules. “Fail closed” does not mean every GA4 configuration must gain a new banner or that valid no-opt-in configurations become denied.

Research: better-than-training · `issues/closed/consent-jurisdiction-path/us-jurisdiction-default/design.md:5-6` preserves jurisdiction handling and conditions the deny-in-doubt rule on Clarity/ad tags. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md:185-191` defines the existing modes. [Shopify pixel privacy](https://shopify.dev/docs/api/web-pixels-api/pixel-privacy) governs pixel permissions separately.

- **5a (recommended)** Use the existing resolved consent contract on each emitting surface. When tracking is not permitted, continue checkout without an event, analytics dedupe persistence or delay. Do not replay the denied attempt after a later grant.
- **5b** Preserve the same fail-closed gate, but allow a later authorized event only through an explicitly defined, still-active checkout lifecycle. This requires rules for timing, expiry and Shopify's own event delivery so two replay mechanisms cannot compete.

Pitfalls avoided: the generated contract names which permission permits the event and how storefront state maps to Shopify pixel permissions. Unknown consent never becomes granted. Tests cover deny, grant, revoke and a valid configured no-opt-in mode. Checkout remains available regardless of consent.

### 6 · What happens to accelerated buttons and direct checkout links?

The cart Checkout button is only one route. Include Shop Pay with and without a code, product/cart express buttons, Buy it now, keyboard/form submission, storefront links to /cart, and externally opened cart/checkout links. A /cart visit alone is not a checkout start.

Research: better-than-training · [Shopify accelerated checkout](https://shopify.dev/docs/storefronts/themes/pricing-payments/accelerated-checkout) documents closed shadow DOM and supported outer wallet elements for click tracking. It does not promise that delaying a composed click safely delays wallet checkout. Operator · `INTAKE.md:20-32` shows why an active Shop session matters.

- **6a (recommended)** Preserve accelerated purchases. Route controlled checkout actions through the selected owner and map every bypass explicitly. Use supported wallet integration events only after proving they represent checkout initiation and preserve wallet activation. If a path cannot meet the selected ownership contract, hold handoff for that path's integration decision rather than claim coverage.
- **6b** Generate a storefront-only contract for controlled Checkout/Buy-it-now transitions and explicitly exclude uncontrollable express and external direct-link paths. This narrows the intake's “across guest and accelerated paths” promise and needs an operator scope change.

Pitfalls avoided: the door probes actual enabled entry points under a scoped operator grant before handoff. DOM scraping and a generic document click listener are not accepted as proof of wallet coverage. Neither option silently removes Shop Pay or rewrites opaque Shopify checkout URLs.

### 7 · Where should the binding contract live in the framework?

The output template currently has placeholders, and its generation instructions point to generic Shopify hints that incorrectly place analytics.subscribe in theme.liquid. The framework owns these generator sources, not Face Med Store's deployed implementation.

Research: better-than-training · `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md:104-118`; `kit/templates/client-side-tracking.md.j2:24-28,44-56`; `libraries/goal-event-mapping.md:242-268`; `.claude/docs/analytics-tracking.md:455-470`; `kit/goals-schema.yaml:157-159`. The schema names Shopify but cannot distinguish headless from theme-based Shopify.

- **7a (recommended)** Put the owner, attempt lifecycle, consent, navigation bound and path map in the Shopify guidance in goal-event-mapping.md. Require write-deliverables.md to carry that contract into the template's platform/ecommerce sections and checklist. Correct the contradictory docs. Keep ecommerce_platform: shopify, with an explicit theme-versus-headless discovery rule before selecting guidance. Update Astro apply-config only where it consumes this contract. Keep GTM import changes behind the existing serializer.
- **7b** Add an explicit Shopify storefront-mode field to the schema and propagate it through requirement analysis, contracts and generation. This makes the distinction machine-readable but expands the input contract and needs a defined default for existing callers.

Pitfalls avoided: a generated fixture must contain the selected ownership and consent contract and separate storefront JavaScript from Shopify Admin custom-pixel code. No consumer deployment or migration is folded into this fork, and no hand-authored GTM import envelope bypasses `write-deliverables.md:99-102`.

Reply `1a 2a 3a 4a 5a 6a 7a`, or numbered free text. Other combinations need a consistent owner and attempt lifetime.

Challenge check
The main challenge to storefront-only ownership is a real start that bypasses it. The main challenge to dual ownership is proving a common key and dedupe authority before either surface emits, including storage denial and multi-tab races. Shopify's repeated-entry semantics also challenge a blanket “once per checkout” promise. The 800 ms ceiling is the reported workaround's tradeoff, not a delivery guarantee. No recommendation establishes that begin_checkout must exceed purchase in weekly totals. Live grants and probes remain pending, and the evidence/rollout fork stays open.
