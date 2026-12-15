# Intake: shopify-extension

## Scope

The future Shopify extension, opened now by the operator's N7 yes (2026-12-13), with #1011 as its first intake. Scope and split pending the map by fresh A.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1011
- Operator: door message 2026-12-13T08:35:30Z, t4vv (N7 yes)

## Source: Tamdoma/tamdoma-framework#1011

# Feature request: Shopify extension needs a store-operations intake step and a paid order-matrix check before launch (seen on Flexadur)

Source: Tamdoma/tamdoma-framework#1011
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1011

Origin repo: Tamdoma/flexadur

Unverified intake. Feature request from the operator, input to the future Shopify extension chart (same routing as #532 and #571).

## Observation

Flexadur (flexadur.eu, headless Shopify, live 31.10-03.11.2026) was built through the consumer-local `shopify-headless-commerce` blueprint. Two things were missing before launch:

1. No step collected the store's operating facts from the client: shipping rules and carrier rates, parcel and pallet thresholds, pickup and free-delivery zones, manual payment methods (bank transfer, cash on delivery), order confirmation email content per payment method, VAT invoice settings and the behaviour of the local fiscalisation app, the billing profile company name, and terms that match the payment methods.
2. No pre-launch check placed a paid order for each payment method against each delivery method and verified the cart and checkout totals, the confirmation email, the fiscal receipt and the carrier booking.

What followed, 31.10-03.12.2026:

- 16 of 49 non-framework commits were shipping, payment, cart or terms work (count by commit subject keyword).
- Shipping rules changed on 28.11, 29.11, 30.11 and 01.12 because packing facts arrived one at a time.
- Five gaps were found by the client or by real orders, not by verification:
  - a 50-piece add-to-cart cap, which was a Shopify Checkout setting (24.11)
  - a 10 m mat quoted as 3 pallets (28.11)
  - a fiscal app storno receipt with VAT 0% instead of 25% (17.11, corrected 02.12)
  - a wrong cart total after returning from checkout (fixed in `f30565423`)
  - the Shopify bill showing the store name instead of the company name

## Location

- `.claude/workspaces/meta/blueprints/shopify-headless-commerce.md` (consumer-local, Tamdoma/flexadur): Phase 1 Store Setup (line 132) covers catalog, images, one payment gateway, API tokens and optional apps. Phase 12 Pre-Launch Verification (line 154) ends at the checkout redirect.
- `.spec/meta/shopify-headless-commerce/pre-launch-verification.md` (Tamdoma/flexadur): the method line states "no purchase attempted".
- `.spec/meta/shopify-headless-commerce/store-setup-verification.md` section 4: one test purchase, card, test mode, 08.07.2026.
- Framework side: `.claude/extensions/` has no Shopify extension. `.claude/workspaces/website/blueprints/ecommerce-website.md` has no mention of payment methods, order notifications, VAT invoices, billing or carrier rates.

## Reproduction

Run a headless Shopify launch through the blueprint for a store that ships physical goods with a carrier and offers more than one payment method. Frequency: one project observed.

## Expected behavior

Before launch, the workflow asks the client for the store's operating facts in one pass and records them. Before go-live, it runs one paid order per payment method and delivery method and checks totals, confirmation email, fiscal receipt and carrier booking. The `emdash-cms` extension already attaches `go-live-checks` and `client-acceptance` routes to `ecommerce-website` in a similar way.

## Urgency

Low for the framework: no framework code is broken. For a live store the impact is that the client and paying customers find the gaps. Workaround: the operator collects the facts and runs the order matrix by hand.

## Suspected cause

Supported hypothesis: store setup is treated as catalog, gateway and tokens, and verification is scoped to the storefront up to the checkout redirect, so everything that happens inside Shopify after the redirect (rates, payment methods, emails, receipts, carrier booking) has no owner in the workflow.

Whose view: agent and operator.

Files read: the blueprint and the two `.spec` reports named under Location, all in Tamdoma/flexadur. `ecommerce-website.md` and `.claude/extensions/emdash-cms/extension.md` were read from the installed copy at framework release d49e41910, not from the framework source repository.

Not inspected: the chart files `issues/chart/shopify-launch-steps` and `issues/chart/shopify-go-live-email`, so it is unknown whether they already list these steps. That would disprove the gap.

Related reports: Tamdoma/tamdoma-framework#532 (closed, same blueprint, covers handover, sender domain, analytics access), #571 (closed, covers staff notifications and app reply-to), #114 (closed, storefront indexing and Merchant Center). None covers shipping, payment methods, order emails, fiscal receipts or a paid order test. Searched Tamdoma/tamdoma-framework, all states: "shopify order matrix" (limit 5), "store operations intake" (limit 5), own reports since 2026-12-01 (limit 20), plus earlier searches on shipping, bank transfer, order confirmation, test order, VAT invoice, billing and cart total.

## Source: operator door message 2026-12-13 (needs answers, 2026-12-13T08:35:30Z)

n1 - done | n2 - https://tamdoma.ai | n6 - no, make it an option still. We can choose between the two | n3 yes | n4a | n4b | n7 yes |

## Agent findings

- Closed charts shopify-launch-steps (#532) and shopify-go-live-email (#571) defer their Shopify work to this extension chart (mode entry 2026-12-13T08:35:30Z).
- N8 (a Shopify development store with an Admin API token in framework `.env`) and N9 (approval for test orders on that store only) are pending in the session needs sheet; they block only the proofs that need them.
