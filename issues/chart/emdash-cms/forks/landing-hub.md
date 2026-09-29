# Landing hub

## Question
Under landing-fleet 1b (one EmDash site per client for all its offers):
Q1. How does the landing blueprint tell a first offer (creates the client's EmDash site through the normal extension) from a later offer (joins the live site), and what does the add-offer path run: repo merge, Builds deploy, entry creation through REST `POST`, crawl compare of the new offer only, publish?
Q2. How are offers kept from clashing in one Astro codebase: per-offer design tokens, components, fonts, CSS, routes, variants and variant manifest?
Q3. What is shared per client and what stays per offer: legal pages, forms.yaml and provider keys, analytics container and conversions, consent, sitemap, the landing domain, ad URLs?

### Carries
- Locks: landing-fleet Taken (1b, 2a, 3a), scope 3a (variants render one entry, headline and CTA from code), runtime-shape Taken (attach after `analytics-apply-execute` for landing), deploy-runtime, content-authority (fix-only `PUT` update mode), verification, editor-access, seo-surfaces, media.
- Operator 2026-09-29, verbatim: "3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash" and "1b | 2a | 3a".

## Findings
- Landing deliverables are per `[project]` inside a named workspace (advertising-landing-page.md:7-8,420-458,491-492,620-621).
- EmDash has no multi-site mode and one site URL per install (reference/configuration.mdx:473-503).
- Entry creation is `POST /_emdash/api/content/{collection}` (api/content/[collection]/index.ts:41-49).
- Under 1b any client Editor edits every offer (auth/src/rbac.ts:21).
- Round 2026-09-29: `slots/landing-hub-merged.md` (A,B,C with rebuttals).
- Extensions are insert-only with one attach point per `extension_points` entry, and contributions merge inputs into target phases (workflow/orchestrator/extension-composition.md:9-22,44-56). A later offer can't skip the blueprint's deploy and analytics phases.
- A blocks field has one `allowedTypes` list per collection field (reference/field-types.mdx:538-576), so a per-offer picker needs a per-offer collection.
- Collections have `hidden` and `group` (themes/seed-files.mdx:199-201).
- Drafts preview through signed `_preview` links (guides/preview.mdx:8-17).
- `admin-design-mini-blueprint` (checked 2026-09-29 at operator request): plans a one-time Direct Mode phase walk, and its own classifier prefers a permanent blueprint for plans reused across projects (skills/admin-design-mini-blueprint/SKILL.md:1-10,38-43, workflow/orchestrator/mini-blueprint-plan.md). Adding an offer recurs for every offer, so it stays in the landing blueprint. The mini-blueprint could not skip the blueprint's deploy phases either, so join mode is still needed. It fits rare one-offs, such as moving an older standalone offer into a client site.

## Taken
Operator 2026-09-29, verbatim: "1 - Leaning toward A, but we already have an /admin-design-mini-blueprint skill. Look it up, can it be used to add to? Can we combine it somehow, so it's an elegant solution. We don't have to use it, I'm just asking. | 2a | 3a |"
- Q1: open. The operator leans 1a and asked about the mini-blueprint (answered in Findings).

Operator 2026-09-29, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?"
- 1a: one client repo, one `[project]` per offer. A first offer creates the client site. A later offer joins it only when the workspace has a hub binding (repo, Worker, domain) that verifies live, never because a receipt is missing. Join-mode inputs reach the blueprint's deploy phases: prep merges the offer folder and keeps the push checkpoint, bringup deploys on the existing Worker through Builds, with no new Worker, Access gate, setup, import or cutover, and go-live verifies the offer path. The EmDash "add to client site" extension attaches after `deployment-bringup`: REST schema and draft entry, signed-preview compare, publish. The receipt records each step and ID for resume, and running offers get a smoke check. Foreclosed: 1b operator answers first or later, 1c export and reimport.
- The operator's note makes joining a landing blueprint feature for static builds too. It doesn't exist today (see fork `landing-multi-offer`), so the EmDash join depends on it.
- 2a: one code folder per offer (`src/offers/<slug>/`, `public/offers/<slug>/`), scoped tokens and fonts, routes `/<slug>` and `/<slug>/v/<variant>`. Each offer is its own EmDash collection with its own block types, SEO enabled, found by the sitemap at request time, all in one sidebar group, and hidden when ended. Foreclosed: 2b shared block types, 2c prefixed types in `pages`.
- 3a: per client: landing domain, EmDash site and login, sitemap, redirects, one GTM and GA4 setup. Per offer: collection, design, variants, offer- and variant-tagged conversions, ad URLs, disclaimer, forms declaration with its own provider-key env name merged into one `forms.yaml`. Privacy and consent shared only when purposes and vendors match. Website and landing offers are two EmDash sites. Analytics apply gains add-without-removing, proven by a probe. Foreclosed: 3b landing inside the website site, 3c GTM per offer.

## Probes
- S1 local. Identity: local dev admin from dev-bypass (token kept in scratchpad, never printed). Version: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro ^7.3.2, wrangler 4.143.1, fixture = EmDash starter-cloudflare with a probe seed (`scratchpad/fixture`). Date 2026-09-29. Cleanup: local dev server and `.wrangler` state deleted at probe end.
  - Per-offer collection `offer_a` with `group` and its own block type applied from seed.
  - `POST /_emdash/api/content/offer_a` with `status: draft`: 200, draft created.
  - A block type not in the field's `allowedTypes`: `VALIDATION_ERROR block type "text_section" is not allowed by this field`, so per-offer block isolation holds.
  - Limit: schema creation for a new offer collection through REST on a live site is proven in S3.
  - Add-offer schema over REST (local): `POST /_emdash/api/schema/block-types` `{slug, label, fields}` (not the seed's `versions` shape) 200. `POST /schema/collections` `{slug, label, urlPattern, group, supports}` 200. `POST /schema/collections/{slug}/fields` for `title` and a `blocks` field with `validation.allowedTypes` 200. A blocks field naming a block type that doesn't exist yet fails `BLOCK_TYPE_NOT_FOUND`, so block types go first. `PUT /schema/collections/{slug}` `{hidden: true}` 200. Draft entry create in the new collection 200. Limit: the same calls on the deployed site are proven in S3.
