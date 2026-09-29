# Map A: EmDash CMS extension (2026-09-29)

Sources: A-research-notes.md in this folder (EmDash docs HEAD 3c11cfb / 1.0.1, practitioner S1-S17), framework inspection below.

## Framework facts that shape everything
- Extensions are insert-or-skip phase splices after `after_phase` (.claude/workflow/orchestrator/extension-composition.md:13-25; phase-actor.ts composeEffectivePhases 412-439). No conditionals in v1 (.claude/docs/extensions.md:53-63).
- Contributed subroutines are validated but never dispatched (.claude/docs/extensions.md:37-45); contributed inputs are never merged in code (handoff-resolver.ts:564-571). So "emdash subroutines load only when approved" = extension phases calling dev-build-astro / dev-build-emdash with explicit emdash routes.
- inject-context.ts:122-140 resolves route from argv, handoff.route, blueprint file only; extension phases need handoff.route set.
- Build is static: kit/pattern-astro-config-template.mjs:84 `output:'static'`, adapter commented 30-33. Deploy go-live halts `REVIEW_MODE_ACTIVE` on `main`/`assets.binding`/`run_worker_first` (deploy-core.ts:1650-1669). No D1/R2/KV anywhere. Pinned wrangler 4.54.0 (emdash needs >=4.99).
- Content lives in `src/data/shared/{navigation,site-chrome,meta-lookup}.json`, `src/data/pages/<routeKey>.json`, `src/data/<family>/<slug>` + Content Collections (dev-build-astro content-extraction.md:103-155).
- dev-build-astro SKILL.md 493/500 lines (scan-skill-shape.ts:130).
- Website blueprints: local-business, national-brand, ecommerce (all have extension_points), advertising-landing-page (none). Precedent: redirect-continuity extension (rebuild phase via dev-build-astro).
- Security headers/analytics CSP ship as `public/_headers` (dev-cf-workers-deploy SKILL.md:197-229), which covers static assets, not Worker-rendered responses.

## Material forks
F1 Rendering model. EmDash needs output:"server"; prerendered pages miss edits until rebuild (docs concepts/architecture).
- a (rec) SSR all content routes + cacheCloudflare edge cache with tag purge on publish, toolbar:"client". Edits live without rebuild.
- b Prerender at build from EmDash, rebuild+deploy on publish (deploy hook). Keeps static gates; adds CI rebuild loop, D1 build-time access unverified (U1).
- c Hybrid: SSR only EmDash-managed routes. Same as a in practice since all content is managed.

F2 Page content model. Framework pages are composition maps (ordered comp-* sections).
- a (rec) One `pages` collection with a `blocks` field; blockTypes = component library sections; composition map seeds order. Matches EmDash marketing template. Editor can reorder/add sections (design risk).
- b Fixed per-page field schemas (one collection per custom page type). No singletons -> collection explosion, "+New" trap (S4 #2631).
- c Blocks, but locked order (editor edits fields only) enforced by plugin/middleware. Not supported natively.
Sub-questions: families (services, locations, industries) -> collections with urlPattern + references; nav -> menus; footer -> widget areas vs one-entry `site` collection; site-chrome/logo -> site settings (fixed keys) + custom `site` collection for phone/address/hours (settings strips unknown keys #2450).

F3 Singleton guard. Homepage and global settings have no singleton type.
- a (rec) Slug-keyed entries (`pages/home`, `site/default`) + native plugin/middleware that blocks second entries and hides "+New". 
- b Accept risk, document for editors.

F4 Pipeline placement. Where conversion happens.
- a (rec) Build baseline static site as today, then extension phases after development-forms-declaration: dev-build-emdash derives schema + seed from extracted JSON; dev-build-astro emdash route rewires pages/components to query EmDash and switches to server output. Mirrors redirect-continuity. Baseline stays untouched when declined.
- b Extraction writes EmDash directly (changes baseline phases; impossible under insert-or-skip without baseline edits).

F5 Downstream verification of an SSR site. render-verify, seo-validation, test-verify rendered slices, sitemap-finalizer, page-map, lens review, analytics, redirects all read static dist HTML.
- a (rec) Emdash route produces a rendered snapshot: build, run locally (wrangler dev / astro preview) against seeded local D1, crawl every IA route into the same dist-shaped HTML tree the gates already read. Gates unchanged.
- b Teach each gate an SSR mode (many skills touched).

F6 Seeding and source of truth.
- a (rec) Initial content via generated `.emdash/seed.json` (applies once at first bootstrap) plus media uploaded to R2; after go-live D1 is the source of truth and framework content writes go through EmDash CLI/REST.
- b Seed via remote `emdash content create` after deploy (creates revisions; S9 found seed-created entries missing revisions on 0.1.0 - needs probe on 1.0.1).
Pitfall: seed `$media` rejects local paths (#3606); framework images are local.

F7 Post-launch framework edits. technical-seo-fix (apply-change), site-annotations, missing-fields, redirect-continuity, seo-fix-call edit src/data JSON; with EmDash those edits are ignored or clobber client edits.
- a (rec) In scope: emdash-aware targeted route writes through EmDash API; JSON is build-time only.
- b Off route for iteration 1, blueprints halt when EmDash is active.

F8 Environments and domain. site_url write-once; passkeys bind to origin (#1643); setup takeover window on fresh deploy (#2929, #744, #3384). Framework reviews on workers.dev before go-live.
- a (rec) One Worker + one D1 + one R2 per site; setup locked by middleware (or Access) until go-live on final domain; admin claim happens on the final domain.
- b Separate review and prod D1s; content copied at go-live (export fails with FTS5 #2055).

F9 Admin auth and claim.
- a Passkeys, agency claims admin on final domain (human device step = human-only prerequisite per site), invites client Editor.
- b Cloudflare Access (exclusive in prod; agency Zero Trust team, client added as Access user).
- c GitHub/Google OAuth.
Email for invites/magic links needs cloudflareEmail + send_email binding or custom provider (#2933).

F10 Admin branding. admin {logo, siteName, footerLabel, favicon} only; no colors; setup wizard/tab title still "EmDash" (#3599, #3476).
- a (rec) logo/favicon/siteName = client business, footerLabel = partner agency ("Managed by <partner>") from partner.yaml.
- b partner agency logo everywhere.
Need operator: "agency that we are building this for" = partner or client?

F11 Deploy. dev-cf-workers-deploy go-live forbids SSR Worker; needs D1/R2 create, secrets (EMDASH_ENCRYPTION_KEY, EMDASH_PREVIEW_SECRET), cron trigger, migrations, wrangler >=4.99.
- a (rec) emdash routes/variant on dev-cf-workers-deploy (prep/bring-up/go-live) gated by extension phase.
- b dev-build-emdash owns provisioning + deploy (duplicates deploy invariants).

F12 Blueprint coverage. local, national, ecommerce, landing.
- a (rec) local + national + ecommerce (non-commerce content only; product/category pages stay static/Shopify?), landing deferred.
- b all four (landing needs extension_points + version bump).

F13 Blog. Framework has no blog unit; EmDash is blog-first.
- a Add posts collection + index/post templates only when IA has a blog/resource section.
- b Always add a blog.

F14 Headers/CSP/sitemap/redirects under SSR. `_headers` misses Worker responses; @astrojs/sitemap only lists prerendered pages; EmDash has own sitemap (omits homepage #3426) and redirects admin; toolbar inline script needs CSP hash.
- a (rec) Middleware emits security headers; EmDash sitemap + homepage fix; `_redirects` kept for migration redirects, EmDash redirects for editor slug changes. Needs probe on _redirects precedence with a Worker.

F15 Images. Framework uses local optimized images; EmDash media is R2 + Images binding (Free 5,000 transforms/mo, error 9422); media served max-age=0 (#3159).
- a (rec) Upload all design images to R2 media library, deliver via EmDash Image with cache rule on /_emdash/api/media and /_image.

F16 Plan and account. Sandboxed plugins need Workers Paid; templates run on Free without LOADER.
- a (rec) No sandboxed plugins; native plugins only; Free plan viable. Which Cloudflare account hosts per-client D1/R2 (agency vs client)?

## Practitioner questions
- Who edits, how many editors, what roles? Four fixed roles only.
- Will clients break the design by adding blocks? Guardrails?
- What happens to content when the framework redeploys code? (seed applies once; schema changes need CLI migrations)
- Backup/restore story? (JSON backups have no restore; D1 Time Travel)
- Cost per client per month (KV cache writes S5, Images transforms)?
- How do we evolve schema later when a new section type is added?

## Pitfalls
P1 setup takeover window (#2929). P2 site_url/passkey origin write-once (#1643). P3 seed applies once, never deletes fields (#442). P4 no singletons (#2450, #2631). P5 settings strip custom keys. P6 media max-age=0 LCP (#3159). P7 Images Free cap 9422. P8 KV cache write cost (S5). P9 D1 export fails FTS5 (#2055). P10 email:deliver no-op (#2933). P11 `_headers` not on Worker responses. P12 sitemap omits homepage (#3426) and framework sitemap integration static-only. P13 cached pages shared with editors unless toolbar:"client". P14 wrangler pin 4.54 < 4.99. P15 dev-build-astro 7 lines headroom. P16 React + Svelte coexist; #3603 react() breaks TS inline scripts in dev. P17 prefixDefaultLocale admin 404. P18 cold isolate CPU (S5). P19 field `required` immutable, deleted collection slug stuck (#3178, #3497). P20 blocks cannot hold references or nested blocks. P21 R2 publicUrl exposes backups/. P22 inject-context needs handoff.route for extension phases. P23 extension.md Coverage table blocking.

## Proposed split (epic emdash-cms)
1. emdash-content-model (dev-build-emdash skill: schema derivation + seed from extracted data + media upload). 
2. astro-emdash-wiring (dev-build-astro emdash routes: server output, adapter, live.config, pages query EmDash, singleton guard, middleware headers, admin branding).
3. emdash-verify-snapshot (rendered snapshot so downstream gates run unchanged).
4. emdash-deploy (dev-cf-workers-deploy emdash variant: bindings, secrets, migrations, cron, setup lock, go-live).
5. emdash-extension (extension.yaml/.md, extension_points in blueprints, Phase Contracts) - blocked by 1,2,3,4 (verify gates require routes exist).
6. emdash-post-launch (targeted edits through EmDash API) - independent of 5, blocked by 1.
Only true deps: 2 needs 1's schema contract; 5 needs routes from 1-4.

## Fog
- Exact downstream gate list reading dist HTML (needs a sweep).
- Forms-declaration under SSR.
- Lens client review integration with a live admin.

## Operation probes needed
`npm create emdash@latest --platform cloudflare`, `emdash seed --validate`, remote `emdash content create`, `emdash media upload`, `emdash schema create/add-field`, `wrangler d1 create`, `wrangler r2 bucket create`, `wrangler deploy` with D1/R2/cron, `emdash migrate --check`, setup lock middleware on a throwaway Worker. Identity: CLOUDFLARE_API_TOKEN (Workers, D1, R2 edit), CLOUDFLARE_ACCOUNT_ID, EMDASH_TOKEN.
