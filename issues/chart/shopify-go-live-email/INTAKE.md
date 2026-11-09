# Intake: shopify-go-live-email

## Scope

Headless Shopify go-live email settings reach their owner (#571).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#571
- Operator: door pane t3k 2026-11-08T12:22Z (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#571

# Headless Shopify go-live leaves staff order notifications and app reply-to addresses unset, so a live store can take orders with the owner never notified

Source: Tamdoma/tamdoma-framework#571
URL: https://github.com/Tamdoma/tamdoma-framework/issues/571

Origin repo: Tamdoma/flexadur

Unverified intake. Feature request from the operator.

## Observation

Flexadur (flexadur.eu, headless Shopify store `flexadur-tkp38ukw`) went live on 02-03.11.2026 through the `shopify-headless-commerce` blueprint. On 06.11.2026 the operator noticed that Settings > Notifications > Staff notifications had no recipient for the store owner's order alerts. The owner (tihomir@aqua.ventures) only receives "New order" emails for all orders because the operator added him manually that day. Until then, an order could arrive with nobody at the client told about it.

An audit of the other Shopify email settings the same day found:

- Store contact email (Settings > General): info@flexadur.eu. Correct, set manually after launch.
- Sender email: info@flexadur.eu, domain authentication "Authenticated", DMARC record present (`p=quarantine`). Correct, set manually during launch.
- Customer notifications: Croatian, with the Flexadur logo and brand colour. Links go to shop.flexadur.eu, which redirects to flexadur.eu. Correct.
- CroFisc (fiscal receipt app) receipt emails: reply-to is info@aqua.ventures, the company address. The operator confirmed this is intended. Apps that send their own mail still need their reply-to checked at go-live.
- The developer's own address (castrumstudio@gmail.com) is a staff recipient for all orders, so the developer gets customer personal data for every order until someone removes it.

Also seen in the same admin: Settings > Apps warns that the custom app "Flexadur Headless" is not compatible with market-driven shipping, and that shipping options move to Markets on 1 July 2027. The integration's checkout rates come from a carrier-calculated shipping service registered by that app.

## Location

`shopify-headless-commerce` blueprint (consumer copy at `.claude/workspaces/meta/blueprints/shopify-headless-commerce.md` in Tamdoma/flexadur): Phase 1 (Store Setup), Phase 13 (Deploy and Go-Live) and User Checkpoint 6. Shopify admin: Settings > Notifications (staff and customer), Settings > General, and the settings of apps that send their own mail.

## Reproduction

Run the blueprint to go-live on a new client store. No phase or checkpoint asks for staff notification recipients or app reply-to addresses. Every run.

## Expected behavior

The Shopify go-live covers every email setting a client store needs, as a checked list:

1. Staff notifications: the store owner is a recipient of "New order" for all orders.
2. Store contact email (Settings > General) on the client's domain.
3. Sender email plus domain authentication (SPF/DKIM) and DMARC.
4. Customer notification language and branding (logo, colour).
5. Reply-to addresses in apps that send their own mail (for example CroFisc receipt emails) match the store contact email.
6. Developer addresses removed from staff recipients after launch.

## Urgency

High for any client store: orders can arrive with the owner never notified, and customer replies can go to an outdated address. Workaround: manual check of each setting in Shopify admin. The 1 July 2027 market-driven shipping change is a dated risk for the carrier-calculated rates.

## Suspected cause

The blueprint models go-live as the Workers custom-domain cutover. Phase 1 covers catalog, images, API tokens, payment gateway and apps. Phase 13 and Checkpoint 6 cover domain, HTTPS, canonicals, sitemap and redirects. A search of the consumer blueprint for "notif", "sender", "recipient" and "reply-to" finds nothing.
Whose view: both (operator noticed the missing recipient, agent audited the remaining settings).
Files read: `.claude/workspaces/meta/blueprints/shopify-headless-commerce.md` (consumer copy in Tamdoma/flexadur, framework snapshot 1647e91d). Framework chart `issues/chart/shopify-launch-steps/` (seen via code search only, not read in full) records that this blueprint lives only in consumers and that headless Shopify blueprint work belongs to a future Shopify extension chart.
Not inspected: whether that planned Shopify extension already lists staff notifications or app reply-to addresses.
Related reports: Tamdoma/tamdoma-framework#532 (closed, completed) covers sender-domain authentication, store handover and client analytics access. It does not cover staff notification recipients, store contact email, app reply-to addresses or the market-driven shipping change. Searched Tamdoma/tamdoma-framework, all states: "Shopify notifications" (limit 8), "staff notification" (limit 5), "market-driven shipping" (limit 5), and own reports since 2026-11-04 (limit 20).


## Source: operator door pane t3k 2026-11-08T12:22Z

Check the new pulled issues. Use slot b (codex) consultant, consolidate all of them, find systemic problems together, and then chart it out. Full autopilot mode (signposts autopilot, too). w-framework herdr tab is the watcher so nudge it when you're done. Do all the charts.

## Agent findings

Shared opening map with A/B attribution: issues/chart/ended-child-launches/slots/map-merged.md (section shopify-go-live-email, and Systemic classes).
