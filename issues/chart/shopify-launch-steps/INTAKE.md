# Intake: shopify-launch-steps

## Scope

#532's missing launch steps reach the owner of the consumer-local shopify-headless-commerce blueprint, consistent with the operator's 2026-10-03 decision that headless Shopify blueprint work belongs to a future Shopify extension chart.

Merged map chart 8; lock issues/chart/headless-shopify-search/forks/delivery-owner.md Answer.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#532
- Operator: door pane wA:pMT 2026-11-02T18:26:29Z

## Source: Tamdoma/tamdoma-framework#532

# shopify-headless-commerce blueprint lacks store handover, sender-domain auth and client analytics access steps

Source: Tamdoma/tamdoma-framework#532
URL: https://github.com/Tamdoma/tamdoma-framework/issues/532

Origin repo: Tamdoma/flexadur

Unverified intake.

## Observation

During the Flexadur go-live (02.11.2026) the operator found three launch steps that every headless Shopify launch needs and that appear nowhere in the `shopify-headless-commerce` blueprint:

1. Shopify sender-domain authentication: set Settings > Notifications > Sender email to an address on the client domain, the client clicks Shopify's verification mail, then the DKIM/SPF DNS records Shopify shows are added. Without it, store mail goes out from a shopifyemail.com address.
2. Store handover: transfer ownership of the client transfer store from the Partner Dashboard, the client buys the Shopify plan, the storefront password is removed. This is the moment the shop actually opens.
3. Client access to the GA4 property and GTM container created in Phase 11 (admin access for the client's Google account).

Partial coverage exists outside the blueprint text: in this project, Phase 12 (pre-launch verification) wrote a Cutover Delta List into its report that includes sender SPF/DKIM (item 10) and storefront password removal (item 3). That list is project output, not a blueprint requirement. Ownership transfer, the plan purchase and client analytics access appear nowhere, so the operator tracked them in `issues/open/site-launch-checklist.md` (Tamdoma/flexadur).

## Location

`.claude/workspaces/meta/blueprints/shopify-headless-commerce.md`: Phase 1 (Store Setup), Phase 13 (Deploy and Go-Live, line 156) and its checkpoint (User Checkpoints item 6).

## Reproduction

Run the blueprint to Phase 13 on a new (greenfield) client transfer store. Nothing in any phase or checkpoint prompts for the three steps above. Every run.

## Expected behavior

The blueprint itself (Phase 13 or a new final manual phase) lists these steps, ordered after the domain cutover, with the store transfer and password removal last.

## Urgency

Medium. The shop can go live with store mail from shopifyemail.com, or the operator can lose track of when the shop actually opens. Workaround: track the steps manually in project issues.

## Suspected cause

The blueprint models go-live as the Workers custom-domain cutover only. Phase 13's description and checkpoint 6 cover custom domain, HTTPS, canonicals, sitemap and (when migrating) 301 redirects. Phase 1 covers catalog, images, payment gateway, API tokens and apps, but not mail sender setup or ownership handover. A grep of the blueprint for "sender", "transfer", "password" and "access" finds only customer-migration login and API access.
Whose view: both.
Files read: `.claude/workspaces/meta/blueprints/shopify-headless-commerce.md` (consumer copy, framework snapshot of 1647e91d), `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runGoLive`).
Not inspected: other commerce blueprints that might already cover these steps.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "shopify-headless-commerce go-live" and "store transfer password", limit 10; own reports since 2026-10-31, limit 30).

## Source: operator door pane wA:pMT 2026-11-02T18:26:29Z

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity. Use slot b consultant (codex), slot c consultant (pi) and slot d consultant (agy). Use autopilot mode."

## Agent findings

Shared opening map (blind maps A, B, C, D merged with attribution, one rebuttal per peer): issues/chart/fixture-clock/slots/map-merged.md, with map-B.md, map-C.md, map-D.md, rebuttal-B.md, rebuttal-C.md, rebuttal-D.md beside it.
