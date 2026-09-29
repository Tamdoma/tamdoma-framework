# Scope edges

## Question
Q1. What EmDash content does the ecommerce blueprint get, given selling stays off EmDash?
Q2. Does every EmDash site get a blog collection even when the IA has none?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Landing pages are in scope as an offer (operator 2026-09-29).
- Ecommerce selling is off route (operator lock).
- Round 2026-09-29: `slots/scope-merged.md` (A,B,C with rebuttals). Q3 added: advertising landing page shape and variants.
- The framework has no shop connection. Products are build-time files (ecommerce-website.md:563-568), tracking and schema key on product IDs (:298,384).
- EmDash's default seed creates `posts` (packages/core/src/seed/default.ts:1-21), so the project seed replaces it and first boot checks the collection list.
- Landing variants differ only in approved headline and CTA slots, tracked by `variant-manifest.json` (advertising-landing-page.md:771-773,1295-1299).
- Cost unit is the deployed site (Worker, D1, R2, cron), not the page. Free accounts fit five EmDash sites. Workers Paid is $5 per account.

## Taken
Operator 2026-09-29, verbatim: "1a - we will add ecommerce addon soon through akrogon, so they will be able to buy through Shopify for example. The product pages and product lists / collections whatever are never gonna be done through EmDash. | 2a | 3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash |"
- 1a: products, product lists and categories never go into EmDash, now or later. Their routes render on request from `src/data`, changed through code and Builds, and a later akrogon ecommerce addon (Shopify or similar) owns them. This is the one recorded exception to "EmDash is truth after import", so product fixes never use the REST update path. EmDash holds every other page, menus and the `site` entry. The kit sitemap lists these build-time routes next to EmDash entries. Foreclosed: 1b split product record, 1c EmDash catalog.
- 2a: a blog collection only when the approved IA has one. The project seed replaces EmDash's default `posts` seed, and first boot checks the collection list. A later blog is an agency change through code and Builds. Foreclosed: 2b empty blog everywhere, 2c blueprint switch.
- 3a: the landing-page extension is offered on request after `analytics-apply-execute`. The main page is one `pages` entry with blocks. Variant routes render that entry and swap in approved headline and CTA from code, so the variant manifest stays true. Forms, pixels and tracking stay in code. Foreclosed: 3b per-variant entries. The operator's note that many offers run at once, all editable, opens fork `landing-fleet`.
