# Owner of #532's launch steps

## Question

Q1: Who delivers #532's three launch steps (Shopify sender-domain auth, store handover, client GA4/GTM access): a framework leaf, or the future Shopify extension chart?

### Carries

- Lock: issues/chart/headless-shopify-search/forks/delivery-owner.md Answer (operator 2026-10-03): no framework leaf for headless Shopify blueprints; a future Shopify integration extension gets its own full chart.
- Precedent: issues/chart/checkout-event-owner/CHART.md, held 2026-10-04 for the extension and closed on GitHub 2026-10-25 as not a framework defect with operator yes.
- Split: issues/chart/fixture-clock/forks/split.md Taken; merged map chart 8 (issues/chart/fixture-clock/slots/map-merged.md).

## Findings

Research 2026-11-03 (A, single slot; consultants dropped 2026-11-02T23:42Z):

- better-than-training · `ls .claude/workspaces/*/blueprints/` and `git log -- .claude/workspaces/meta/blueprints/shopify-headless-commerce.md` in the framework (2026-11-03) · no framework blueprint named shopify-headless-commerce exists and the path has no history; there is no `meta` workspace. The blueprint #532 names lives only in the consumer (Tamdoma/flexadur). Changed: a framework leaf would edit nothing #532 runs.
- better-than-training · `.claude/workspaces/website/blueprints/ecommerce-website.md:645` (2026-11-03) · the framework ecommerce blueprint already has the operator create missing GTM/GA4 resources "in the client's Google account", so client analytics access is not a framework gap. Changed: rejects map D's general analytics-access leaf.
- better-than-training · #532 Observation items 1 and 2 · sender email under Shopify Settings > Notifications and Partner Dashboard store transfer are Shopify-only steps. Changed: no platform-neutral framework surface owns them.
- better-than-training · `grep -li shopify` over framework and akrogon `issues/chart/*/CHART.md` (2026-11-03) · no Shopify extension chart exists; headless-shopify-search (Closed 2026-10-03) and checkout-event-owner (Closed 2026-10-25) both route their findings to it. Changed: #532 is the third input to that future chart.

## Options

- 1a: No framework leaf. #532's intake becomes input to the future Shopify extension chart, beside the two earlier ones. #532 is closed on GitHub as not planned with a comment pointing here, after operator yes (same as checkout-event-owner).
- 1b: Propose the Shopify extension chart now. Rejected: the operator said "not now" on 2026-10-03, and this chart can end without it, so the autopilot new-chart condition does not hold.
- 1c: Framework leaves for general sender auth and client analytics access (map D). Rejected: sender auth and store transfer are Shopify-only, and the framework blueprint already uses client-owned analytics accounts.

## Taken

A's pick (autopilot) 2026-11-03: 1a. Reason: follows the operator's 2026-10-03 lock and the checkout-event-owner precedent, and adds no code for a blueprint the framework does not ship. Rejected: 1b, 1c (above). Standing dissent: D wanted framework analytics/cutover leaves (map chart 8); no consultant is live to restate it.

Waiting: closing Tamdoma/tamdoma-framework#532 as not planned is neither delivered nor duplicate, so it needs operator yes. On yes, A runs `akrogon close Tamdoma/tamdoma-framework#532 --by "not a framework defect; input to the future Shopify extension chart (issues/chart/shopify-launch-steps)"` and appends `Closed <date>`.
