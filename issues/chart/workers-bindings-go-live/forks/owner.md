# Owner of #540's bound-Worker go-live

## Question

1. Who delivers #540: 1a (rec) no framework leaf, input to the future Shopify extension chart under the operator's 2026-10-03 lock; 1b a generic framework `custom` runtime in dev-cf-workers-deploy; 1c a framework leaf narrowed to a non-Shopify defect inside #540.

### Carries

- Lock: issues/chart/headless-shopify-search/forks/delivery-owner.md Answer (operator words 2026-10-03): no framework leaf for headless Shopify blueprints; a future Shopify integration extension gets its own full chart.
- Precedent: issues/chart/shopify-launch-steps/forks/owner.md 1a (2026-11-03, #532 closed with operator yes).
- Signposts (forks/signposts.md, Taken): 5a, 6a.

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md (RB1-RB3), slots/map-rebuttal-C.md (none).

- (A,B,C) The callers of dev-cf-workers-deploy are local-business-website, national-brand-website, ecommerce-website, advertising-landing-page and emdash-add-offer join mode. No shopify-headless-commerce blueprint or `meta` workspace exists in the framework. Inspected 2026-11-04.
- (B,C) The declared framework profiles keep their own fields at go-live: the static runtime keeps `main: media-worker.mjs`, ASSETS and the upload R2 and ratelimits (`wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, `uploadWranglerFields`), and EmDash regenerates its D1, KV, R2, vars, crons and email from `renderEmdashWranglerConfig` in `attachEmdashGoLiveConfig`. No supported non-Shopify binding-loss reproduction was found (B RB1 wording).
- (B,C) The intake is stale against the framework: `ProjectDeployConfig` is 4.0.0. F17-F19 are consumer drift and consumer blueprint state. F14 holds by design for framework shapes.

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. No framework leaf. #540 is input to the future Shopify extension chart, beside headless-shopify-search, checkout-event-owner and shopify-launch-steps. Reason: the operator lock covers it, because the fix would model a Worker shape that only the consumer's Shopify blueprint produces. Rejected 1b: a runtime with zero framework callers whose only test case is the locked blueprint. Rejected 1c: no non-Shopify defect found. Reopen only with a supported non-Shopify caller and a before/after config showing a lost required field (B).
- Carried to that chart and undecided here: read-merge of an existing `wrangler.jsonc` versus API attach via `PUT /accounts/{id}/workers/domains`, whose survival across a later deploy is unproven (C G1, B D4); an adoption or smoke-only flow must not overwrite an independently deployed production Worker with a local deploy (C P2 as narrowed by B RB3); the workers_dev policy comes from the existing file or the operator (C P3); JSONC comments (C G2); an adoption smoke writer must prove the deployed commit and config (B D3). Any live proof needs a bounded operator grant.
- GitHub: #540 is neither delivered nor a duplicate, so the door does not close it unasked. Following the #532 precedent, it closes as not planned with a pointer only after operator yes.
