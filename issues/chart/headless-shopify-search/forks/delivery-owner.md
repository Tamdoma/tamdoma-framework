# Delivery owner

## Question
Q1: Who delivers the headless Shopify storefront exclusion and Merchant Center guidance: the consumer repo, a new bounded framework guide or template, or the later akrogon ecommerce addon?

### Carries
- Lock (issues/chart/emdash-cms/CHART.md:38): ecommerce selling and product routes belong to a later akrogon shop addon.
- No named artifact exists in the framework (INTAKE Agent findings).
- Split: operator 2026-10-01 "1a, 2a", one chart per seed.

## Findings
See INTAKE.md Agent findings.

### Research 2026-10-03 (A, single slot)
- better-than-training · framework tree, `grep -rli shopify .claude` and `ls .claude/workspaces/*/blueprints/` (read 2026-10-03) · no framework blueprint, skill or doc builds a headless Shopify store. Shopify appears only in `arch-create-analytics-config` (platform enum, checkout pixel spec). `ecommerce-website.md` has no Shopify path. Changed: a framework guide would have no caller.
- better-than-training · `gh api` on MDConsultingNY repos (read 2026-10-03) · `shopify-scripts/` exists only in `MDConsultingNY/see-beyond`. Its `theme-redirect.liquid` already carries `<meta name="robots" content="noindex">` (commit 6957c0ea7, 2026-09-30). Its `SHOPIFY-GOOGLE-MERCHANT-SETUP.md` is a consumer-local Merchant guide.
- better-than-training · `MDConsultingNY/face-med-store` `.claude/workspaces/meta/blueprints/shopify-headless-commerce.md`, `shopify-integration.md` and `website/blueprints/shopify-simple-store.md` (read 2026-10-03) · headless Shopify blueprints exist only consumer-side, promoted locally ("promoted to website workspace", 2026-08-10). None has a storefront noindex or Merchant Center step. Changed: the build path that recreates the defect lives with the consumers and the planned addon, not the framework.
- better-than-training · `/home/ivan/Work/infra/akrogon/issues` grep for ecommerce or Shopify (2026-10-03) · no addon chart exists yet. Changed: holding for the addon means #114 waits on work with no chart.

## Answer
Operator 2026-10-03, verbatim: "this is not something we can do right now, we should actually create a full chart for the extension That integrates Shopify stores, am I correct? So let's not do anything about it for now. Just close this issue and let's move on."

- No framework leaf. A future Shopify integration extension gets its own full chart, and this INTAKE.md is input to it.
- Tamdoma/tamdoma-framework#114 closed on GitHub 2026-10-03 as not planned, with a comment pointing here.
