Source shorthand: `E` = inspected EmDash repository, `C` = `E/packages/core/src`, `S` = framework `.claude/skills`.

## Q1. Hundreds of locations

**No operator question, brief rule: paginate collection reads, never construct an all-location IN filter, exhaust sitemap pagination, and verify complete output plus cold-request query counts at the imported site size.**

[D1 limits](https://developers.cloudflare.com/d1/platform/limits/): 100 bound parameters per statement, 1,000 queries per Paid Worker invocation (50 Free), six simultaneous connections, 30-second query duration. Rows are not capped at 100. Tables are unlimited within database storage, 10 GB Paid. A row/string/BLOB is limited to 2 MB. Batching does not remove statement limits.

The old “100-value arrays, no ranges” claim is inaccurate. Repository listing defaults to 50, caps pages at 100, and fetches one extra row to detect continuation (`C/database/repositories/content.ts:798,902–921`). Its indexed-field filters allow 50 total operands and support ranges (`:2949–2974,3044`). Live `getEmDashCollection` is different: omitted limit is unbounded, explicit limits fetch one extra, cursor/offset work, and range operators exist (`C/loader.ts:911–919,1393–1400,1580–1610`). A 100-element live IN filter can exceed D1's 100 binds once status and other parameters are included.

Individual location lookup does not grow with location count. At 500 locations, a 50-item sitemap traversal takes ten collection pages, not 500 entry queries. Menus already resolve references in batches of 50: 500 same-collection references require ten primary lookup statements, with additional queries for unresolved IDs (`C/menus/index.ts:391–419`). D1's adapter also declares a five-branch compound-SELECT ceiling (`E/packages/cloudflare/src/db/d1-dialect.ts:24–29`).

There is no universal failing location count. Unpaginated repository output truncates after 50/100, oversized bind lists fail above 100 total parameters, and total request queries fail above 1,000 on Paid. Use indexed listing filters, bounded pages, and no per-location entry-fetch loop. Keep the already-taken complete, fail-on-partial sitemap rule.

## Q2. Code forms under SSR

**No operator question, brief rule: retain code form blocks, existing provider actions and per-offer env names, merge forms.yaml, and validate rendered forms against live Worker URLs.**

Declaration consumes assembly log entries and merges by action/source, not `dist` (`S/dev-build-astro/subroutines/finalize/forms-declaration.md:51–59`). Form generation takes provider IDs and site URL; SSR still emits the same browser POST action (`S/_shared/subroutines/forms/formspark.md`). Preserve env availability wherever that action is resolved.

`form-integration.md:70–74,141–150` checks rendered actions, declarations and source references. Replace its Pages-preview wording with Worker preview and use the taken SSR crawl for HTML checks. No static HTML build is required. Delivery probing still requires its explicit consent.

The plugin adds forms/submission storage and email/media/network capabilities (`E/packages/plugins/forms/src/index.ts:65–99`). Sandboxing additionally needs LOADER, runner and PluginBridge (EmDash `docs/src/content/docs/deployment/plugin-sandbox.mdx:7–18`). Paid is already taken. These additions do not improve the locked code/provider form model.
