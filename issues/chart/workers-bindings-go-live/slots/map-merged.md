# Merged map: workers-bindings-go-live (#540)

Sources: A's own reading, slots/map-B.md, slots/map-C.md. Read 2026-11-04.

## Q1. Does #540 fall under the 2026-10-03 Shopify lock? (agree)

- (A,B,C) The direct callers of dev-cf-workers-deploy are the four blueprints local-business-website, national-brand-website, ecommerce-website and advertising-landing-page, plus emdash-add-offer join mode. No shopify-headless-commerce blueprint or `meta` workspace exists in the framework.
- (B,C) Every framework-shipped Worker already goes live with its bindings. The static runtime renders `main: media-worker.mjs`, ASSETS and, with uploads, R2 and ratelimits (`wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, `uploadWranglerFields`). EmDash renders D1, KV, R2, vars, crons and email through `renderEmdashWranglerConfig`, and `attachEmdashGoLiveConfig` keeps them. The fields dropped in F8 (send_email, arbitrary vars, cron, Durable Object, project main) belong to a Worker shape only the consumer's Shopify blueprint produces.
- (B,C) The intake is stale against the framework: `ProjectDeployConfig` is 4.0.0, not 3.0.0. F17-F19 are consumer drift and consumer blueprint state. F14 (smoke only from bring_up) is by design for framework shapes, and EmDash launch records smoke after live probing.
- O1 (B,C pick): under the lock, no framework leaf. #540 becomes input to the future Shopify extension chart, beside headless-shopify-search, checkout-event-owner and shopify-launch-steps. O2 (rejected by B,C): a generic `custom` runtime with zero framework callers, whose only test case is the Shopify Worker.
- (B) Reopen only with a supported non-Shopify caller, a handoff and a before/after config showing a lost required field.

## Q2. Carried to the extension chart, not decided here (B,C)

- (B,C) Read-merge of the existing `wrangler.jsonc`, adding `routes` with `custom_domain: true` and keeping every other key, then deploying through Workers Builds and verifying the build commit. This is the EmDash go-live shape and the Flexadur hand workaround. Versus API attach via `PUT /accounts/{id}/workers/domains`, whose survival across a later deploy is unproven (C G1, B D4).
- (B,C) Pitfalls: bring_up must never run a local `wrangler deploy` over a Builds-deployed Worker (C P2). The workers_dev policy must come from the existing file or the operator (C P3). JSONC comments (C G2). A smoke writer for adoption must prove the deployed commit and config, not trust a timestamp (B D3).
- (B,C) Any live proof needs a bounded operator grant.

## Where slots differ

None on Q1.
