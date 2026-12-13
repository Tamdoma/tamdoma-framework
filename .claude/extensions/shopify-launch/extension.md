# Shopify Launch

Opt-in extension for a headless Shopify launch. Selecting it inserts one manual checkpoint phase, `shopify-store-facts`, directly after `info-gathering` in `ecommerce-website`, where the store's operating facts are recorded once. At `deployment-go-live` the run then requires the launch matrix and handover checks below before the operator is asked to confirm cutover intent. With no extension selected the phase sequence is unchanged. No Shopify API code, no storefront build, and no new skill: the phases are collected and checked by the main session against the record.

## Store facts

The main session writes one internal record at `/.spec/workspaces/[workspace]/user/shopify-launch/store-operations.md` from the operator's answers, or reviews an existing record instead of asking again. The record names the target store by its `myshopify.com` domain and names the candidate storefront (the `workers.dev` bring-up URL or another candidate URL) and its linked Shopify checkout.

Fields:

- markets and currencies
- delivery methods with rules, carrier and rate source, parcel and pallet thresholds, with packed-unit worked examples from the merchant or carrier
- pickup and free-delivery zones
- payment methods per market, including manual ones, with their customer instructions
- confirmation email content per payment method
- per-variant checkout quantity limits against the largest normal order
- VAT invoice settings and the fiscal app's sale and reversal behaviour
- Shopify billing profile legal entity
- terms matching the payment methods
- storefront integration owner, and whether the storefront has a custom Worker entry or bindings

Each field holds a value, "not offered" in the merchant's words, or "unknown" with an owner. An unknown that feeds shipping, payment, or terms blocks those pages and setup. A change to a field marks its dependent launch-matrix rows stale.

The checkpoint is not approved while any of these is unknown: markets and currencies, delivery methods with rules and rate source, payment methods per market, returns and terms sources, storefront integration owner, and the storefront runtime. A custom Worker entry or bindings stops the run at this checkpoint, before any deployment prep: custom Worker runtime support is unsupported beyond this stop line. Every other field may stay unknown with an owner and is due before the launch matrix starts.

The record references the approved shipping and returns policies already collected at `info-gathering` under `/.spec/shared/business/policies/`, and lists which `legal/<unit_id>.md` files exist for the IA's legal units. A legal unit without its file is written as standard content. The record is never legal copy: approved customer-facing terms are supplied by the operator as `/.spec/shared/business/legal/terms.md` and the other `legal/<unit_id>.md` files where applicable.

Before the first order, the record holds, in the operator's words: who may spend, collect, refund, and reverse on the target store; the controlled customer and staff recipients for the test orders; how sales stay closed to the public; fiscal and carrier isolation; and who owns cleanup and reversals. No order is placed before these are recorded.

## Launch matrix

The matrix runs on the candidate storefront named in the record and its linked Shopify checkout, never on the old site. Rows the candidate cannot exercise stay blocked.

Rows cover every payment x delivery x market pair, including excluded ones. Each row records expected and observed totals per stage, including return-from-checkout and re-entry, and the outcomes for confirmation, staff alert, invoice or fiscal receipt with VAT, reversal VAT matching the sale, booking or expected non-booking, and cleanup. Any outcome still outstanding carries an owner, a due trigger, and closure evidence. Each row takes one verdict: verified on target, excluded with the offer disabled and rechecked, failed, blocked, or simulated.

Orders go through the real storefront and hosted checkout. A row needs dated evidence of successful payment, or of actual manual collection, for its amount and currency. A paid flag alone never counts, and uncollected rows stay blocked. Each executed row links its order number on the target store and its own evidence for payment or collection, notifications, invoice or receipt, booking, and reversal. One piece of evidence clears one row only. An excluded row links the disabled-offer recheck, not an order. Merchant authorization never turns a simulation or another store's transaction into "verified on target".

A row is "verified on target" only when its payment or collection evidence and, where the row includes one, its reversal with VAT are closed. Any other outstanding outcome keeps the row unverified, unless it happens after launch by design, with owner, due trigger, and closure evidence.

Cart and quote checks use the largest normal quantity and the worked packing examples, comparing requested with accepted units and expected with actual shipment counts and rates. Per-variant quantity limits are checked against the largest normal order.

Rows the target store cannot test take merchant-authorized evidence, disable-and-recheck, or stay blocked. Isolation of the fiscal and carrier integrations is checked before the first order. At the launch matrix the main session compares the candidate storefront's shipping, returns, terms, and payment-instruction pages to the record and to the policy and legal files named in `## Store facts`.

The matrix is ready only when every expected row is verified on target or excluded with the offer disabled and rechecked.

## Handover checks

- Sender domain SPF/DKIM and DMARC.
- Client-domain contact.
- Notification language, branding, and links.
- Reply-to per sending app.
- All-order staff alert to the final owner.
- Developer recipients removed.
- Client access to the existing GA4 and GTM.
- Transfer and client plan.
- What keeps sales closed.

The Shopify billing profile is checked once against the approved entity on the final owner account, transfer or not. After a transfer or plan change, rows touching rates, carrier service, billing entity, and recipients are rechecked before sales open. Unresolved mismatches block release.

The cutover question (Action 2 of `deployment-go-live`) is asked only when the current matrix is ready and every pre-cutover handover check passes. The checks that need the client domain or the final owner (links on the real domain, transfer, client plan, billing profile on the final owner account, and the post-transfer rechecks) run after Action 3, and sales stay closed until they pass.

## Exclusions

Off route: storefront build and Flexadur blueprint promotion; consumer scripts and tax assumptions; storefront events (#112, checkout-event-owner) under the existing dated open item; headless search and Merchant Center (#114), reopen evidence a supported deployment exposing a duplicate shop domain or broken notification links; #557 cart-action marker; custom Worker runtime support beyond the stop line; Admin API automation of test orders.
