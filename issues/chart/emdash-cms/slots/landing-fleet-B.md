Paths: `E` = supplied EmDash clone, `S` = `.claude/skills/`. Prices checked 2026-09-29.

### Q1. Site boundary

**O1, recommended for iteration one:** one EmDash site per offer project. Each owns its repo, Worker, D1, R2, cron, admin and hostname. All offers remain editable. This preserves project deliverables and deployment (`advertising-landing-page.md:149–175,454–458`) and deploy identity (`S/dev-cf-workers-deploy/scripts/deploy-core.ts:330–356`). Each offer retains its forms, legal pages, analytics and one CMS entry feeding code-defined variants (scope Taken).

Per offer, budget five human checkpoints: OAuth-app creation, admin claim, agency editor acceptance, domain/cutover approval, client onboarding with two passkeys and one published edit. Thus 3/10/30 offers mean 15/50/150 checkpoint instances, not a time estimate. Access gate creation/removal and import are automated per site. Sender-domain onboarding and Images Paid activation occur once per account. Multiple logins and repeated maintenance are the main downside (editor-access Taken).

**O2:** one site per client, one canonical hostname, `/offers/{slug}` paths. One pages entry per offer, namespaced legal/variant routes, offer-specific form and analytics configuration in code. All client Editors can edit all offers (`E/packages/auth/src/rbac.ts:21`), so never pool different clients.

This needs a new add-offer workflow: review the new project's static output, deploy additive templates/config, upload media and POST draft entries, compare, then publish. Record created IDs for safe retries. Do not replay site import or pretend the fix-only update mode creates offers (`E/packages/core/src/astro/routes/api/content/[collection]/index.ts:41–49`). Existing offers must remain live throughout.

Multiple hostnames are possible at [Cloudflare](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), but not automatic independent EmDash sites: canonical URL/passkeys remain site-wide (`E/docs/src/content/docs/reference/configuration.mdx:473–503`). Prefer paths over custom host routing. Shared deployments and analytics isolation add work absent from O1.

### Q2. Plan, cost and retirement

**O3, recommended:** Workers Paid for fleet accounts, plus the already-required Images Paid. Assuming one account and O1:

| Offers | Workers/D1/R2/cron each | Monthly Workers base | Base allocated/offer |
|---|---:|---:|---:|
| 3 | 3 | $5 | $1.67 |
| 10 | 10 | $5 | $0.50 |
| 30 | 30 | $5 | $0.17 |

These are not total bills. Across A paid accounts, base is $5A ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)). Free allows five crons and ten D1 databases; Paid allows 250 and 50,000. Limits also include 100 custom domains/zone and one million R2 buckets/account ([Workers](https://developers.cloudflare.com/workers/platform/limits/), [D1](https://developers.cloudflare.com/d1/platform/limits/), [R2](https://developers.cloudflare.com/r2/platform/limits/)). Three sites fitting quotas does not prove Free CPU suffices.

Add measured [D1](https://developers.cloudflare.com/d1/platform/pricing/), [R2](https://developers.cloudflare.com/r2/pricing/) and [Images](https://developers.cloudflare.com/images/pricing/) usage, domains, email and form-provider costs. [Access](https://www.cloudflare.com/plans/zero-trust-services/) is free through 50 users, not 50 offers; [limits](https://developers.cloudflare.com/cloudflare-one/account-limits/) include 500 apps/50 service tokens. Temporary gates consume capacity only until removed.

**O4, retirement:** stop ads, unpublish, remove scheduled publication, preserve data, and verify every variant plus sitemap/cache invalidation. Redirect only to a relevant replacement; otherwise serve an expired-offer response. Keep legal pages where needed. Deletion is a separate retention decision. Unpublishing does not remove cron or storage charges (`E/docs/src/content/docs/reference/rest-api.mdx:349`).
