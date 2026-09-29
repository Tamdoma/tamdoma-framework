# map-C: EmDash CMS extension for website blueprints

Slot C, claude-fable-5-1. All sources read 2026-09-29. Framework paths are relative to `/home/ivan/Work/infra/tamdoma/framework/.claude/` unless they start with `/`. EmDash docs paths are `docs/src/content/docs/...` inside the emdash-cms/emdash repo at commit 3c11cfb (shallow clone, 2026-09-29); the published equivalent is `https://docs.emdashcms.com/<path>/`. GH = https://github.com/emdash-cms/emdash.

## 0. Shape of the territory in five facts

These facts decide most of what follows. Everything else is detail.

1. EmDash is a runtime CMS, not a build-time one. Content lives in D1, pages query it on request, admin is a React app injected at `/_emdash/admin`, and `output: "server"` plus the Cloudflare adapter are required (docs `deployment/cloudflare.mdx`, `coming-from/astro.mdx` "runtime live loader only"). Since 0.42 injected routes carry `prerender: false` so a static-output build no longer fails, but a prerendered page is stale until rebuild and loses preview, drafts and visual editing (GH PR #3281, issue #63 triage).
2. dev-build-astro is a build-time, static-first pipeline. Every page imports exactly one JSON from `src/data/**` (`skills/dev-build-astro/scripts/verify-astro-architecture.js` check #3, `state-machine.json:82-90` `static_first`, `kit/pattern-astro-config-template.mjs:83-84` `output: 'static'`, adapter import commented at 30-33). Sixteen blocking gates in `verification-gates.json` read `dist/` HTML and `src/data` files.
3. The extension mechanism can only insert phases after a baseline phase. `contributions[].subroutines` is validated but never dispatched (`workflow/orchestrator/extension-composition.md:58`, `docs/extensions.md:37-51`, no runtime code reads `contributions` outside `hooks/infrastructure/extension-registry.ts`). The only way an inserted phase gets non-default subroutines is `route:` naming a route declared on the skill. Inserted phases are not found by `skills/_shared/scripts/inject-context.ts:129-140`, which reads the blueprint file, not the derived sequence, so injection fails unless `handoff.route` is set by an operator overlay (`hooks/infrastructure/handoff-resolver.ts:86-95, 394`).
4. The deploy skills are assets-only. `skills/_shared/libraries/cf-workers-deploy/index.ts:5-17, 99-118` renders `{name, compatibility_date, assets, routes, workers_dev}`; `data/project-deploy.schema.json` is `additionalProperties: false` with no bindings; go-live must prove `main_absent` and `assets_binding_absent` (`scripts/deploy-core.ts:1754`, `data/deploy-log.schema.json:21-24`). No `d1_databases`, `r2_buckets`, `wrangler d1`, or `secret put` anywhere in the three deploy skills.
5. EmDash 1.0.1 is one day old as of reading (released 2026-09-28; 0.34 to 1.0.1 was nine minors in five weeks; `emdash@1.0.0` on npm is a deprecated mispublish per `packages/core/CHANGELOG.md`). Production evidence is Cloudflare's own blog on Hyperdrive/MySQL, three small Japanese sites, one 13k-URL directory whose owner did the performance work, and one theme studio (P1 to P5 in section 3).

## 1. Material forks

### K1. Runtime SSR pages vs prerendered pages with rebuild-on-publish

Question: after the extension is approved, do public pages query EmDash per request, or does the build prerender them from EmDash and a publish triggers a rebuild?

- O1 Runtime SSR. `output: "server"`, `cacheCloudflare()` Workers Cache with `cacheHint` tags, `getEmDashEntry` / `getEmDashCollection` in pages. This is EmDash's documented path and the only mode where drafts, preview URLs, the editor toolbar and `entry.edit` click-to-edit work (docs `guides/preview.mdx`, `guides/querying-content.mdx`, `deployment/object-cache.mdx`).
- O2 Prerender plus rebuild. `output: "static"` with the Cloudflare adapter, `getStaticPaths` calling `getEmDashCollection` at build, `@emdash-cms/plugin-webhook-notifier` posts `content:afterSave` to a Workers Builds deploy hook. Keeps every dist-based gate in dev-build-astro and the `static_first` rule. Loses preview, visual editing, instant publish. Requires the build to reach the remote D1 during `astro build`, which is not something a binding gives you on Workers Builds (see fog G1). Hit a bundling bug at 0.17 (GH #1385, closed).
- O3 Hybrid. SSR for `pages` (homepage, custom pages) and prerender for template families. Doubles the verification story and the mental model.

Recommendation: O1. The operator lock is "all content editable in the admin" and the reference for the client is WordPress, where publish is live at once. O2 turns every client edit into a 2 to 5 minute CI build and drops preview and visual editing, which is the part of EmDash that justifies its cost over the existing static pipeline. Accept the consequence: the dist-based gate suite does not apply to SSR routes, so the extension needs its own verify phase that crawls a running preview (`wrangler dev` or `astro preview` with the adapter) instead of `dist/` (see L9). Evidence: `verification-gates.json:41-85` (markdown-leak-dist, h1-meta-content, sitemap-shape, page-map all read dist HTML); docs `deployment/cloudflare.mdx` "Workers Cache" section; GH discussions #1531 and #3143 for SSR cold-start cost, which Workers Cache mitigates.

### K2. Where the extension attaches and whether it converts or replaces the static build

Question: does the extension re-run the build pipeline in "EmDash mode" from scaffold onward, or run the existing static pipeline to completion and then convert the finished site?

- O1 Convert after the static build. Insert phases after the static site is complete and verified. dev-build-emdash derives collections, block types and `seed.json` from `src/data/**`, `.page-bindings.json` and `src/data/shared/*`, then a dev-build-astro route rewrites `astro.config.mjs`, adds `react()`, `src/worker.ts`, `src/live.config.ts`, rewrites pages to query EmDash and render `<Blocks>` through `defineBlockComponents` over the components page assembly already built. The static site is the content-complete source of truth for the seed.
- O2 EmDash mode from scaffold. Attach after `design-system` and have extraction and assembly emit EmDash-shaped output directly. Needs baseline phases (`development-data-extraction-prep`, batch workers `dev-extract-batch` / `dev-assemble-batch`) to behave differently when approved. The mechanism cannot do that: contributions do not dispatch, subroutines may not branch on route (`workflow/skill-shape-contract.md:61`), batch workers ignore routes (`inject-context.ts:157-177`). It would require a second blueprint or unconditional changes to every website blueprint.
- O3 Separate blueprint `local-business-website-emdash`. Clean, but the operator lock says extension, and it forks four blueprints.

Recommendation: O1. It is the only option the mechanism supports today, and it matches the one working precedent, redirect-continuity, which lets the static build finish, writes into the project, then reruns dev-build-astro and test-verify (`extensions/redirect-continuity/extension.yaml:41-72`). Cost: pages are rewritten once more after assembly, and any later `targeted/apply-change` on a converted site must know the pages now query EmDash (fog G4).

Attach point per blueprint. Only one `extension_points` entry per `after_phase` is allowed and `after development-page-assembly` already holds redirect-continuity (`hooks/tests/extension-verify-gates.test.ts:165-174`, `workspaces/website/blueprints/local-business-website.md:247-253`). Attach after `seo-validation` in local, national and ecommerce (the static site is fully verified, deployment-prep is next, L11 on the deploy skill lands before it). In `workspaces/landing-pages/blueprints/advertising-landing-page.md` there is no `extension_points` block and the pre-deploy phase is `pre-deploy-validation` (L146), so it needs its own entry. `technical-seo-fix` changes an existing site and is out of scope for iteration one.

### K3. How the deploy phases learn the site is now an EmDash Worker

Question: `deployment-prep`, `deployment-bringup` and `deployment-go-live` are baseline phases running dev-cf-workers-deploy with assets-only expectations. How do they deploy a Worker with `main`, D1, R2, cron and secrets?

- O1 Config-driven mode in dev-cf-workers-deploy. Add a `worker.runtime: static-assets | emdash` field to `data/project-deploy.schema.json` (bump to v5), render `main`, `compatibility_flags: ["nodejs_compat"]`, `d1_databases`, `r2_buckets`, `triggers.crons`, `images`, and relax `main_absent` / `assets_binding_absent` proofs when runtime is `emdash`. dev-build-emdash writes those fields into `.spec/workspaces/<ws>/infrastructure/deploy.yaml` before `deployment-prep`. No handoff or route change; the baseline phases read config they already read (`skills/dev-cf-workers-deploy/SKILL.md:21-118` prep inputs include `project_config_path`).
- O2 Inserted deploy phases owned by dev-build-emdash (`wrangler d1 create`, `r2 bucket create`, `wrangler deploy`) and leave baseline deploy phases to deploy nothing. Not possible: baseline phases still run and their prep check rejects `main` (`deploy-core.ts` `forbiddenRoutingKeys` around 559, and 547-556 for the only allowed `main`, the review wrapper).
- O3 Contribute inputs to `deployment-prep` via `contributions[].inputs`. Documented (`extension-composition.md:43-56`) but no code merges them; it depends on the orchestrator applying them by hand.

Recommendation: O1. It removes the whole class of "conditional deploy behaviour" by making the wrangler shape a function of project config. Evidence: `skills/_shared/libraries/cf-workers-deploy/index.ts:99-118`; `deploy-core.ts:1531` (`wrangler deploy --config`), `:1754`; docs `deployment/cloudflare.mdx` wrangler.jsonc shape; `templates/marketing-cloudflare/wrangler.jsonc`. Provisioning: `wrangler deploy` provisions a named D1 and R2 on first deploy when the config carries `database_name` / `bucket_name` without ids (docs `deployment/database.mdx:72-122`, `deployment/cloudflare.mdx` "first deploy"), which fits the Workers Builds flow the skill already drives. Prove it (X3).

### K4. Content model granularity for "every page editable"

Question: how do compositions and writer sections become EmDash collections?

- O1 `pages` collection with one `blocks` field; one block type per section component in `_component-map.json`; template families (services, locations, team, blog) become typed collections with `urlPattern`; site chrome goes to site settings, menus and widget areas. Mirrors `templates/marketing-cloudflare/seed/seed.json` (`pages` with `content: blocks`, `src/pages/index.astro` using `getEmDashEntry("pages","home")` and `defineBlockComponents`).
- O2 One `portableText` body per page. Simplest seed, weakest editing UX, throws away the section structure the whole pipeline produced.
- O3 One collection per page archetype with a fixed field per section. Strongest per-field UX, but every new page type is a schema change and the `blocks` field already gives per-section forms.

Recommendation: O1. Composition-data-v1 already is `sections[sectionId] = {component, blocks[]}` (`skills/dev-build-astro/kit/contracts.md:9-32`), so the mapping to EmDash block types is one-to-one and `defineBlockComponents` reuses the assembled components. Constraints to design around: block items may not contain `reference`, `json`, `slug` or nested `blocks`; repeater subfields may not be `portableText`, `reference`, `file` or nested repeaters; at most 100 blocks per field (docs `reference/field-types.mdx:495-630`, `guides/blocks.mdx`). Section field text that page assembly renders through `md()` maps to `portableText` via `markdownToPortableText` from `emdash/client` (`packages/core/src/client/portable-text.ts:179`). Homepage is a `pages` entry with `admin.quickCreate: false`; there is no singleton type (GH discussion #2631, open).

### K5. Site chrome and shared datasets

Question: `src/data/shared/{navigation,site-chrome,meta-lookup}.json` and `team-directory.json` are baked by the prepass (`subroutines/prep/shared-data-prepass.md:31-37, 193-230`). Do they move into EmDash?

- O1 Move them: navigation to EmDash menus (`getMenu("primary")`, URLs resolved by `urlPattern`), header/footer/logo/contact to site settings plus a widget area, meta to per-entry SEO fields with `getSeoMeta`. Everything a client would ask to change is in the admin.
- O2 Keep them baked. Nav and footer stay code-owned; violates the "all content editable" lock the first time a client renames a nav item.

Recommendation: O1, with one exception: `meta-lookup.json` route metadata becomes per-entry SEO (collection `supports: ["seo"]`), and the nav-closure gate in `verification-gates.json:95-103` is replaced by a menu-closure check in the SSR verify (L9). Evidence: docs `guides/menus.mdx`, `guides/widgets.mdx`, `guides/site-settings.mdx`, `guides/seo.mdx:127-183`.

### K6. How "subroutines that load only when approved" is actually built

Question: the operator lock asks for EmDash subroutines in dev-build-astro and dev-build-emdash that load only when the extension is approved.

- O1 New named routes on dev-build-astro (for example `emdash-integrate: [phases/emdash-project-convert, phases/emdash-page-rewrite]`) that only inserted extension phases name via `route:`. Approval equals selection, selection equals insertion, insertion equals the route. Nothing else loads them. Same for dev-build-emdash, whose routes are all "EmDash" by definition.
- O2 `contributions[].subroutines` on baseline phases. Does nothing at runtime (`extension-composition.md:58`).
- O3 `variants[].when: subroutines:` input gating. Dead: a handoff has no `subroutines` field (`handoff-resolver.ts:924-925`; `learnings/LESSONS.md` 2026-09-14 item).

Recommendation: O1, plus a framework fix so inserted phases resolve their route without an operator overlay (L1). Without L1, every EmDash phase would fail at injection with "phase not found in blueprint" (`inject-context.ts:132-138`). Evidence: `skills/dev-build-astro/SKILL.md:333-357` routes, `skills/meta-update-skill-subroutines/SKILL.md:293-302` (adds the subroutine and the table but not the `routes:` entry, so the route edit is manual).

### K7. Editor authentication for the client

- O1 Passkeys (default) with the agency running the setup wizard as first Admin and inviting the client as Editor via copied invite link. No email plugin, no extra Cloudflare product. Passkeys need HTTPS, which the custom domain provides.
- O2 Cloudflare Access with `access({teamDomain, roleMapping})`. Replaces login entirely, protects `/_emdash/*`, needs a Zero Trust app per client site and Access seats.
- O3 Google OAuth `authProviders: [google()]`. Needs a Google OAuth client per site or a shared one with every site's callback URL.

Recommendation: O1 for iteration one, exposed as a checkpoint question because some clients will demand Google. Evidence: docs `guides/authentication.mdx` (roles 10 to 50, 7-day invites, magic link needs email plugin), `packages/cloudflare/src/auth/cloudflare-access.ts`.

### K8. Media: where the site's images live after conversion

- O1 Upload to R2 at conversion time through the seed (`$media` references) so image fields are real media entries editable in the admin.
- O2 Keep images in `public/` and reference them by URL string in block fields. Editable only by replacing the string, not the file; `<Image>` and transformations do not apply.

Recommendation: O1, but the exact path from local files to R2 at first boot is fog (G2): the seed `$media` shape and GH issue #3606 "seed `$media` has no local path" (open, 2026-09-28) suggest the seed cannot carry bytes; the fallback is `emdash media upload` via CLI after bring-up, then patching media ids into content through the REST API. Also note an image field stores the whole `MediaValue` JSON, not an id (GH discussion #3593), and entry image fields have no alt or caption inputs (GH #2943).

### K9. Verification of the converted site

- O1 New SSR verify in test-verify: crawl `wrangler dev --remote`-less local preview (miniflare D1 seeded) for h1/meta, markdown leaks, nav closure, 404, sitemap shape, then compare rendered HTML of each route to the static build's `dist/` HTML (normalised) so conversion is proven lossless.
- O2 Skip dist comparison and trust the seed. Silent content loss is the top practitioner-reported failure (P1: 57 images missing after import).

Recommendation: O1. The static `dist/` is available at attach time and is the strongest oracle you will ever have for the conversion. Evidence: `verification-gates.json`, `skills/test-verify/SKILL.md:70-77` routes pattern.

### K10. Sitemap, robots and redirects ownership

EmDash serves `/sitemap.xml` (index plus `/sitemap-{collection}.xml`), `/robots.txt` disallowing `/_emdash/`, and auto 301s on slug change with a redirects admin (docs `guides/seo.mdx:127-183`). The framework has `@astrojs/sitemap` plus the byte-exact `sitemap-finalizer.cjs` pair that the deploy prep check requires (`deploy-core.ts:96-101`, `verify-astro-architecture.js` check #26), `public/robots.txt` from page-assembly-finalize (`page-assembly-finalize.md:138-151`), and `public/_redirects` from redirect-continuity.

- O1 Let EmDash own sitemap and robots after conversion; remove the finalizer pair and relax the prep check when `runtime: emdash`. Keep `public/_redirects` for legacy URL continuity (Workers static assets honour `_redirects`; whether it is honoured when a `main` Worker serves the route first must be proven, X8).
- O2 Keep the framework sitemap by overriding EmDash's injected route with own route files. Doubles the SEO surface for no gain.

Recommendation: O1. Known EmDash sitemap bugs to watch: homepage route omitted (GH #3426, open), Astro `base` path breakage (#2482, open).

## 2. Questions an experienced practitioner would ask

Q1. Whose Cloudflare account and D1 does the client's content live in? The deploy registry is per agency account (`.spec/shared/infrastructure/deploy-accounts.yaml`, `skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml`). If the client leaves, the export path is `emdash site export` or `wrangler d1 export` (docs `guides/backups.mdx`: the JSON backup cannot restore).
Q2. What is the cold-start experience for a low-traffic local business site? First request per isolate is 165 to 346 ms CPU (GH discussions #3143, #3260, issue #3313) and low-traffic sites see it on most requests. Does the plan pin `placement.region` near the D1 primary (GH discussion #1531) and rely on Workers Cache for anonymous traffic?
Q3. When the client edits schema in the admin (adds a field), what happens to the code? Schema lives in the DB; "deploying a changed seed does nothing" (docs `deployment/schema-evolution.mdx`). Who runs `emdash export-seed` back into the repo, and does `targeted/apply-change` regenerate `emdash-env.d.ts` with `emdash types --url`?
Q4. Who upgrades EmDash and runs core migrations? Default `migrations.runtime: "auto"` migrates on first request after deploy; `manual` needs `emdash migrate` with `CLOUDFLARE_API_TOKEN` (docs `deployment/core-migrations.mdx:14-100`). Which does the agency accept across dozens of client sites?
Q5. Does the framework's forms declaration (`finalize/forms-declaration`) survive, or do forms move to `@emdash-cms/plugin-forms`, which is sandboxed and therefore needs Workers Paid and the `LOADER` binding (`templates/marketing-cloudflare/wrangler.jsonc` comment, docs `deployment/plugin-sandbox.mdx`)?
Q6. What is the cost floor per site? Free plan runs the core (D1 500 MB, 10 DBs per account on free: with 10 client sites per account that cap binds). Workers Paid only for sandboxed plugins. Images transformations 5,000 free per month. KV object cache is optional and its write cost bit one practitioner (GH discussion #3231).
Q7. Does analytics injection (`analytics/apply-config` writes `Analytics.astro` into layouts) and CSP still work once the editor toolbar injects inline script? Toolbar needs a CSP hash or `middleware.outer` nonce (docs `reference/configuration.mdx:168, 682`).
Q8. How does the client edit a template page (a service, a location) versus a custom page? Template families become collections with `urlPattern`; the page assembly `_section-map.ts` becomes block components. Is the location dataset (`src/data/locations/<slug>.ts`) content or code?
Q9. What happens to the Svelte islands? EmDash requires `react()`; Astro supports both renderers with `include` filters, but the kit pins `@astrojs/svelte 9.0.1` and no React (`kit/pattern-package.json`).
Q10. Which Astro version? Kit pins astro 7.3.3, EmDash peer is `>=6.0.0-beta.0`; practitioners run 7.2 and 7.3.1 (GH #3313, #2883). Node: kit says `>=22.12.0`, EmDash needs `>=22.16`.
Q11. Is visual editing (`entry.edit` spreads) in scope for the components, or only admin editing? It is the feature that makes "editable" tangible for a client, and it is a per-component change.
Q12. How is the first Admin created safely? The setup wizard is open to whoever hits `/_emdash/admin/setup` first after boot; bring-up on `workers.dev` must be followed at once by the wizard, or the Worker must be gated until then.
Q13. What is the rollback story for content? Drafts and revisions per collection (`supports: ["drafts","revisions"]`), D1 Time Travel for the database.
Q14. Does the seed carry the writer's markdown faithfully into Portable Text (headings, lists, links, bold)? `markdownToPortableText` exists but its coverage of the composition-data-v1 `md()` fields is unproven (G3).
Q15. Do we accept that EmDash's 1.0 was released the day before this map and that `emdash@1.0.0` is a mispublish? Pin `1.0.1` and `@emdash-cms/cloudflare@1.0.1` exactly.

## 3. Pitfalls

Framework mechanism:

P1. Inserted extension phases fail context injection. `inject-context.ts:129-140` resolves the route from the blueprint file and halts with "phase not found" for any inserted phase unless `handoff.route` is set, which only an operator overlay sets (`handoff-resolver.ts:86-95, 394`). Every existing extension phase has this latent defect; redirect-continuity phases run `default` routes today (`redirect-rebuild` resolves `phases/whole-skill-default`, which requires `output_path`, `project_name`, `site_url`). There is no inject-context test with an inserted phase (`hooks/tests/inject-context.test.ts`).
P2. `contributions[].subroutines` and phase-level `subroutines:` in extension.yaml do nothing. The schema lacks phase `subroutines` and `repairs_with`; `coercePhase` drops unknown keys (`extension-registry.ts:288-302`); `extension-composition.md:58`. `fixture-extension-proof/extension.md:64-72` claims otherwise and is wrong. An EmDash extension written by copying redirect-continuity would silently run the wrong subroutines.
P3. Contributed inputs are documented as merged (`extension-composition.md:43-56`) but no code merges them. Any EmDash input a baseline phase needs must come from config files the phase already reads (K3 O1), not from contributions.
P4. `meta-update-skill-subroutines` does not add the new id to `routes:` (`SKILL.md:293-302`); `inject-context.ts:178-183` fails on an undeclared route. Route edits are manual and must be checked with `bun run skills:scan`.
P5. `meta-create-extension` points at a nonexistent test file (`SKILL.md:115, 146`, `write-definition.md:63` name `bun .claude/hooks/tests/test-extension-verify-gates.ts`; the real file is `hooks/tests/extension-verify-gates.test.ts`).
P6. One `extension_points` entry per `after_phase` and `extension_ids` order is phase order (`extension-verify-gates.test.ts:165-174`, `workspaces/_template.md:142`). Attaching after `development-page-assembly` means appending to redirect-continuity's list and running after its six phases.
P7. Every contribution `target_phase` must exist in every attaching blueprint (`extension-verify-gates.test.ts:273-285`). Phase names differ: `deployment-intake` and `site-client-review` exist only in local; landing has `pre-deploy-validation`. Avoid contributions entirely (K3 O1 makes this moot).
P8. `enter-blueprint --at` computes the index against baseline phases before selections are written (`phase-actor.ts:362-378`, `admin-select-blueprint/SKILL.md:107`). Latent for now; the EmDash attach point is late, so it only bites blueprints with `entry_phases` after it.
P9. Phase Contracts coverage for extensions is internal only (`write-definition.md:53`); the boundary "static dist plus src/data in, seed.json plus converted project out" is not machine-checked. `bun run contracts:verify` is a blocking gate in meta-update-skill-subroutines (`SKILL.md:237-254`).
P10. Extension coupling to `invokes_blueprint` is out of scope for `blueprint-call.md:55`; keep EmDash phases plain skill phases.

dev-build-astro and gates:

P11. `verify-astro-architecture.js --strict` check #3 ("each static page imports exactly one page-specific JSON from src/data") and check #5 (no literal text) fail on converted pages by design. The `architecture-compliance` gate (`verification-gates.json:32-40`) must not run on a converted site, or must learn a `runtime: emdash` profile.
P12. `composition-coverage`, `page-map`, `data-granularity` gates (`verification-gates.json:14-31, 77-85`) read `src/data` and `.page-map.json`. After conversion `src/data/pages/*.json` should be deleted or archived so nothing imports stale copy; the gates must be scoped to the static phase only.
P13. The deploy prep check requires the byte-exact sitemap finalizer pair and a build script invoking `astro build` (`deploy-core.ts:96-101`, `SKILL.md:234`). EmDash owns the sitemap (K10); the check must be conditional on runtime.
P14. The media rule forbids https image URLs and requires local files under `public/` (`whole-skill-default.md:631-683`). EmDash serves media from `/_emdash/api/media/file` or an R2 `publicUrl`. The rule is a static-phase rule and must not be applied to converted components.
P15. Kit config sets `trailingSlash: 'never'` and `build.format: 'file'` (`pattern-astro-config-template.mjs:88, 96-111`). EmDash `urlPattern` routing and slug-change redirects have an open trailing-slash bug (GH #3437). Choose one convention and prove the 301 shape (X9).
P16. Middleware: the kit ships a session-cookie middleware only when `auth_required` (`whole-skill-default.md:1310-1332`); EmDash injects its own middleware (`emdash/middleware`) and the 0.39 middleware closure was 4.9 MB (GH #3313). Two middlewares must be sequenced, and `middleware.outer` is the hook for CSP nonces.
P17. Islands are Svelte-only per skill rules (`whole-skill-default.md:1041-1078`, `SKILL.md:461`), and EmDash requires `@astrojs/react` (peer dep; the integration warns without `react()`). Two renderers need `include` globs or a documented exception; GH #3603 reports `react()` breaking TS inline scripts in dev.

Deploy:

P18. go-live proves `main_absent` and `assets_binding_absent` (`deploy-core.ts:1754`); prep rejects `main` (`forbiddenRoutingKeys` ~559). An EmDash Worker always has `main: ./src/worker.ts`. Without the schema and proof changes in L11, deployment halts at prep.
P19. The wrangler runner passes only `PATH`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and asserts version 4.54.0 (`scripts/libraries/wrangler-runner.ts:16-29, 96`; `data/wrangler-version.txt`). `wrangler secret put EMDASH_ENCRYPTION_KEY` must run through that runner with the secret from an env var, never persisted (`SKILL.md:251-252`).
P20. Workers Builds sets only `SITE` as a build variable (`cf-rest.ts:187-199`). `EMDASH_SITE_URL` is required for non-loopback setup (`SITE_URL_REQUIRED`, docs `reference/configuration.mdx` `siteUrl`) and must be a Worker var, not a build var. Bring-up on `workers.dev` and go-live on the custom domain have different site URLs; the value must change at cutover.
P21. `EMDASH_ENCRYPTION_KEY` is required at runtime since 0.39 for secret settings (CHANGELOG 0.39.0). Missing it fails at first request, not at build.
P22. Preview deployments need separate D1 and R2 (`--env preview --update-config`, docs `deployment/cloudflare.mdx`). The framework's review-deploy mode wraps assets in a review Worker (`deploy-core.ts:547-556`); for EmDash a review deploy shares the production D1 unless an env is configured.
P23. Cron trigger `* * * * *` is required for scheduled publishing (docs `deployment/cloudflare.mdx`); Cloudflare's blog reported scheduled posts not working before 0.19 (blog.cloudflare.com/cloudflare-blog-uses-emdash, 2026-08-24). Verify with `wrangler tail` (X7).
P24. Cloudflare Pages is unsupported for EmDash; the one Pages attempt looped and was abandoned (drunk.support post, 2026-04-04). The framework's `dev-cf-pages-deploy` is Workers static assets despite its name and is out of scope.
P25. D1 free tier caps 10 databases per account (developers.cloudflare.com/d1/platform/limits). An agency account hosting client sites hits it at the tenth EmDash site.

EmDash content and caching:

P26. No singleton collection (GH discussion #2631). The homepage is a `pages` entry by convention with `admin.quickCreate: false` (0.42); a client can still create a second "home" entry. Community plugin `origin-emdash-uniq` enforces uniqueness via site middleware.
P27. Slugs cannot be renamed, type changes need migration, deleted fields drop columns and one practitioner found deleted fields persisting (docs `concepts/content-model.mdx`; aerolaunch.app post, 2026-09-08). Block type names in the seed are permanent.
P28. Blocks: no `reference` inside a block, no nested blocks, 100 max; breaking block schema changes create an inactive version requiring `migrateBlocks` (docs `guides/blocks.mdx`). Section components that reference other entries (related services, team members) need a `reference` field on the page entry, not on the block.
P29. `where` supports equality and array-OR only; a non-range object silently drops the filter and arrays over 100 values return nothing on D1 (GH #3256, #3593). Location or service filters used by page assembly must be expressed in seed structure, not queries.
P30. Returning visitors get stale pages after a content-only publish because of build-time Last-Modified and no ETag (GH #2883, fix PR #3528 pending at 1.0.1). Workers Cache also caches the anonymous variant for logged-in editors for up to 2 h (docs `deployment/cloudflare.mdx` Workers Cache caveats). No programmatic purge endpoint (GH #2435) and no admin purge button (GH #2208).
P31. Setup wizard and welcome dialog are not white-labeled even with `admin.logo` (GH #3599, open 2026-09-29); tab title static (GH #3476). Admin path `/_emdash/admin` is fixed.
P32. Seed applies once, before the setup wizard, on first request; a wrong seed on first boot means dropping the D1 and starting over (docs `themes/seed-files.mdx`, `deployment/schema-evolution.mdx`). Validate with `emdash seed --validate` before deploy (X5).
P33. WXR and similar imports resolved media by the wrong key and shipped a site with 57 missing images unnoticed (GH discussion #3232). The conversion in K9 must diff rendered output against `dist/`.
P34. Deprecated auth dependencies warn at install (GH #3550); `emdash@1.0.0` is a mispublish; the README still says beta while the blog says stable. Pin exact versions.
P35. Byline and id-list queries table-scan on D1 (GH #2616, #3186); one practitioner cut 1.25 billion row reads per day with their own indexes. Local business sites will not hit this, national brand sites with hundreds of locations might.

## 4. Proposed split into issues and leaves

Destination is the directory the leaf changes. Dependencies listed are the only true ones; everything else can run in parallel.

Epic: `emdash-cms-extension`

Chart-level (framework mechanism, must land first because every later leaf's phases depend on them):

- L1 `hooks/inject-context-inserted-phases` — destination `skills/_shared/scripts/inject-context.ts`, `hooks/tests/inject-context.test.ts`. Resolve the route from the derived sequence (same source as `hooks/infrastructure/handoff-route.ts:23-38`) so inserted extension phases find their `route:`. Add a test with an inserted phase. Fixes P1 for every extension. Also align `workflow/skill-shape-contract.md:164` with `inject-context.ts:131` on `handoff.route` precedence.
- L2 `schemas/extension-phase-fields` — destination `schemas/extension.schema.yaml`, `hooks/infrastructure/extension-registry.ts`, `docs/extensions.md`, `extensions/fixture-extension-proof/extension.md`. Either add `repairs_with` to the phase block or delete it from the docs; either remove the undeclared `subroutines:` keys from the three extension manifests or reject unknown keys; correct the fixture doc claim (P2). Record in `learnings/LESSONS.md`.
- L3 `meta-create-extension/test-path` — destination `skills/meta-create-extension/`. Fix the nonexistent test command (P5). Trivial, independent.

dev-cf-workers-deploy (must land before any deploy of a converted site, independent of L4 to L9):

- L11 `dev-cf-workers-deploy/emdash-worker-runtime` — destination `skills/dev-cf-workers-deploy/{data/project-deploy.schema.json, scripts/deploy-core.ts, data/deploy-log.schema.json}`, `skills/_shared/libraries/cf-workers-deploy/index.ts`, `package.json` `test:cf-workers-deploy`. Add `worker.runtime: static-assets | emdash` (schema v5). For `emdash`: render `main`, `compatibility_flags`, `d1_databases`, `r2_buckets`, `triggers.crons`, optional `images`; allow `main` in prep; replace `main_absent` proof with `runtime_matches_config`; make the sitemap finalizer prep check conditional; set Worker vars `EMDASH_SITE_URL` per stage; run `wrangler secret put EMDASH_ENCRYPTION_KEY` through the runner from an env var. Depends on X1 to X4, X7 proofs. Depends on nothing in the framework.
- L12 `dev-cf-workers-setup/emdash-readiness` — destination `skills/dev-cf-workers-setup/`. Doctor checks for D1 database count against the plan cap (P25) and for the encryption-key env var presence. Depends on L11's config fields.

dev-build-emdash (new skill):

- L4 `dev-build-emdash/skill-scaffold` — destination `skills/dev-build-emdash/` via meta-create-skill (`kit/quickref.md`, `scripts/.gitkeep`, `targeted/apply-change`, `docs:` entries for emdash and @emdash-cms/cloudflare with `version_source`, `cli_tools: [wrangler, emdash]`). Routes: `model`, `seed`, `verify-boot`, `targeted`. Depends on nothing (skill must exist before the extension manifest passes sufficiency, `skills/meta-create-extension/subroutines/validation/sufficiency-analysis.md:22-28`).
- L5 `dev-build-emdash/content-model` — subroutine `phases/content-model`. Input: `_component-map.json`, compositions, `.page-bindings.json`, IA. Output: `/.spec/workspaces/<ws>/deliverables/development/<project>/emdash-model.yaml` (collections, fields, block types, menus, widget areas, SEO support flags) with the K4 constraints enforced (P28) and a HALT for sections whose fields cannot be expressed. Depends on L4.
- L6 `dev-build-emdash/seed-emit` — subroutine `phases/seed-emit`. Reads `emdash-model.yaml` and `src/data/**`, writes `website/seed/seed.json` plus `package.json#emdash.seed`, converting `md()` fields with `markdownToPortableText` and emitting `$media` references. Runs `emdash seed --validate`. Depends on L5, X5, G2, G3.
- L7 `dev-build-emdash/admin-branding` — part of `phases/seed-emit` or its own `phases/admin-config`: writes `admin: {logo, siteName, footerLabel, favicon}` from `/.spec/shared/business/` and site settings (title, tagline, logo, social, SEO defaults) into the seed `settings`. Depends on L4; can be folded into L6.
- L8 `dev-build-emdash/first-boot-verify` — subroutine `verify/first-boot`. After bring-up: confirm seed applied (REST `GET /_emdash/api/content/pages` with `X-EmDash-Request: 1`), confirm migrations status (`emdash migrate --check`), confirm cron fired (`wrangler tail`), then hand the setup wizard URL to the operator at a checkpoint. Depends on L4, L11, X6, X7.

dev-build-astro (conditional routes):

- L9 `dev-build-astro/emdash-integrate-route` — destination `skills/dev-build-astro/{SKILL.md routes, subroutines/phases/emdash-project-convert.md, subroutines/phases/emdash-page-rewrite.md, kit/pattern-emdash-*.template}` via meta-update-skill-subroutines plus the manual `routes:` edit (P4). `emdash-project-convert`: add `emdash@1.0.1`, `@emdash-cms/cloudflare@1.0.1`, `@astrojs/cloudflare`, `@astrojs/react`, `react`, `react-dom`; rewrite `astro.config.mjs` to `output: "server"`, `adapter: cloudflare()`, `integrations: [react(), svelte(), emdash({database: d1(...), storage: r2(...), admin: {...}, siteUrl})]` with renderer `include` globs; write `src/worker.ts`, `src/live.config.ts`; remove the sitemap finalizer pair and `public/robots.txt`; raise Node engine to 22.16. `emdash-page-rewrite`: for each `.page-bindings.json` route, replace the JSON import with `getEmDashEntry` / `getEmDashCollection`, wrap section components in `defineBlockComponents`, add `entry.edit` spreads, `EmDashHead`, `Astro.cache.set(cacheHint)`; menus and site settings replace `src/data/shared`. Delete `src/data/pages/**` after rewrite. Run `emdash types` for `emdash-env.d.ts`. Depends on L1 (route resolution), L5 (model), L6 (seed shape for ids and slugs).
- L10 `test-verify/emdash-ssr-route` — destination `skills/test-verify/{SKILL.md routes, subroutines/verify/emdash-render.md}`, `skills/dev-build-astro/verification-gates.json` (scope static-only gates by phase). Boot local preview with seeded miniflare D1 (`wrangler dev` or `astro dev` with platform proxy), crawl every route from `.page-map.json`, run h1/meta, markdown-leak, 404, menu-closure, and diff normalised HTML against the archived static `dist/` (K9). Depends on L9, G5.

Extension definition and blueprints:

- L13 `extensions/emdash-cms/definition` — destination `extensions/emdash-cms/{extension.yaml, extension.md}` via meta-create-extension. Phases in order: `emdash-content-model` (dev-build-emdash, route `model`, checkpoint true so the operator approves collections and block types), `emdash-seed-emit` (dev-build-emdash, route `seed`), `emdash-project-convert` (dev-build-astro, route `emdash-integrate`), `emdash-render-verify` (test-verify, route `emdash-ssr`, `repairs_with` if L2 adds it), `emdash-deploy-config` (dev-build-emdash, route `deploy-config`: writes `worker.runtime: emdash` and bindings into `deploy.yaml`, K3 O1). `contributions: []`. Post-deploy phase `emdash-first-boot` cannot attach after `deployment-bringup` from the same extension because one extension attaches at one point; see G6. Depends on L4, L9, L10, L2 (if `repairs_with` is used).
- L14 `blueprints/emdash-extension-points` — destination `workspaces/website/blueprints/{local-business-website.md, national-brand-website.md, ecommerce-website.md}`, `workspaces/landing-pages/blueprints/advertising-landing-page.md` (new `extension_points` block), each `## Phase Contracts` table, `extensions/README.md:30-36`. Attach `after_phase: seo-validation` (local, national, ecommerce) and `after_phase: pre-deploy-validation` (landing). Run `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` and `bun run framework:verify`. Depends on L13.
- L15 `admin-select-blueprint/emdash-offer-copy` — destination `skills/admin-select-blueprint/SKILL.md:101-106` only if the offer needs a cost line ("adds D1, R2, a Worker with `main`, React"); otherwise no change. Independent, optional.

Documentation and lessons (last):

- L16 `docs/emdash-runbook` — destination `docs/extensions.md` (worked example replacing the fixture claim), `learnings/LESSONS.md` entries for P1, P2, P4. Depends on L1, L2.

Dependency graph, minimal: L1 → L9 → L10 → L13 → L14. L4 → L5 → L6 → L9. L11 → L8. L2 → L13 (only for `repairs_with`). All others parallel.

Out of iteration one: ecommerce (`ecommerce-website.md` still gets the offer, but Shopify or cart blocks are not modeled), `technical-seo-fix` retrofits of live sites, multi-site tenancy, sandboxed plugins (Workers Paid), Cloudflare Access.

## 5. Fog

G1. Build-time database access for prerender (only matters if K1 flips to O2). Whether `@astrojs/cloudflare` platform proxy can reach the remote D1 during `astro build` on Workers Builds (remote bindings) is unverified; the docs only show runtime queries.
G2. Getting local image bytes into R2 at first boot. The seed `$media` mechanism (docs `themes/seed-files.mdx`) versus GH #3606 "seed `$media` has no local path" (open). The fallback is `emdash media upload` post-boot plus REST patching, which makes first boot a two-step operation. Cannot state the leaf precisely until X10 is run against a real project.
G3. Markdown to Portable Text fidelity for composition-data-v1 fields rendered through `md()`. `markdownToPortableText` (`packages/core/src/client/portable-text.ts:179`) coverage of headings, nested lists, links with titles and inline HTML is unknown; the exact list of section fields that carry markdown is only known per project.
G4. Post-conversion `targeted/apply-change`. Once pages query EmDash, the existing targeted routes (`targeted/apply-change`, `targeted/missing-fields`, `targeted/failing-checks`) assume `src/data` JSON. Whether they need an EmDash-aware variant or are simply out of scope after conversion is not decidable until L9 exists.
G5. Local preview for verify. Which command boots a seeded local D1 with the adapter reliably in the test-verify lane (`wrangler dev` with `.wrangler/state`, or `astro dev` with `getPlatformProxy`), and whether the seed applies on the first local request the same way it does on Workers, is unproven.
G6. Post-deploy phases. The setup wizard, first-boot verify and client invite happen after `deployment-bringup`, but one extension attaches at exactly one `after_phase` (`extension.schema.yaml`, `extension-verify-gates.test.ts:165-174`). Either the extension attaches after `deployment-bringup` and the pre-deploy work moves into ordinary phases (contradicts K2), or a second extension `emdash-first-boot` attaches later (allowed: nesting is forbidden, sequencing is not), or `deployment-bringup` gains a config-driven post-deploy step in dev-cf-workers-deploy. Needs a decision after L11 exists.
G7. `_redirects` and `_headers` behaviour when a `main` Worker serves the request. Workers static assets honour both files for asset routes; with `run_worker_first` or an SSR route it is the Worker that answers. The redirect-continuity extension and the analytics `security.headers` copy both rely on these files.
G8. EmDash release churn. 1.0.1 shipped 2026-09-28 with a "breaking only in majors" promise; whether the admin white-label gaps (GH #3599), the stale-page bug (GH #2883 / PR #3528) and the sitemap homepage bug (GH #3426) land in 1.0.x affects which pitfalls stay in the runbook.
G9. National brand sites with many locations. Query limits (100-value arrays, no ranges, P29, P35) may force locations into a different shape than local business sites. Not decidable from one blueprint.

## 6. External operations a leaf must prove by a real call

Run each against a throwaway Cloudflare account or the registered agency account with a disposable worker name, wrangler 4.54.0 as pinned by the deploy skill, before the leaf that depends on it is marked done.

X1. `npm create emdash@latest -- --yes --platform cloudflare --template marketing` in a scratch dir: confirms scaffold shape, installed versions (`emdash@1.0.1`, `@emdash-cms/cloudflare@1.0.1`, `@astrojs/cloudflare`, `@astrojs/react`), Node engine. (L4, L9)
X2. `wrangler d1 create <name>` and `wrangler r2 bucket create <name>` with the runner's env (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` only): confirms the token scopes the deploy registry holds are sufficient for D1 and R2. (L11)
X3. `astro build && wrangler deploy --config wrangler.jsonc` with `database_name` / `bucket_name` and no ids, then read back `.wrangler/deploy/config.json` and the D1 list: confirms first-deploy auto-provisioning and the auto-added `IMAGES` binding. Repeat through Workers Builds (GitHub-connected) to confirm the same provisioning happens in CI. (L11)
X4. `emdash secrets generate` then `wrangler secret put EMDASH_ENCRYPTION_KEY` through `wrangler-runner.ts`, and setting `EMDASH_SITE_URL` as a Worker var, then a first request that reaches the setup wizard without `SITE_URL_REQUIRED`. (L11, L8)
X5. `emdash seed --validate` against a seed produced from a real framework project's `src/data/**`, including `$media` and `markdownToPortableText` output, then first boot and `GET /_emdash/api/content/pages` with `Authorization: Bearer` and `X-EmDash-Request: 1` returning the seeded entries. (L6, G2, G3)
X6. `emdash migrate --status` and `emdash migrate --check --wrangler-config wrangler.jsonc` with exit codes recorded (0 to 4, 130 per docs `reference/cli.mdx`). (L8, Q4)
X7. `wrangler tail` after deploy showing the scheduled handler firing on the `* * * * *` cron, then scheduling an entry and observing publish. (L8, P23)
X8. Deploy with `public/_redirects` and `public/_headers` present under an EmDash Worker and curl a redirected legacy URL and a header-bearing page. (G7, L11)
X9. Change an entry slug in the admin, curl the old URL, record the 301 target and trailing-slash form. (P15)
X10. `emdash media upload` of a local file to a deployed site, then `emdash content update` referencing the returned media id in an image field, then render. (G2)
X11. `emdash types --url <site>` after boot, confirm `emdash-env.d.ts` is generated for the Cloudflare adapter build (fixed 0.42, GH #3517). (L9)
X12. `wrangler deploy --env preview --update-config` creating a separate D1 and R2, to decide whether the review-deploy mode can use it. (P22)
X13. Boot the converted site locally (`wrangler dev` with seeded local D1, or `astro dev` with platform proxy) and crawl one route, to pick the verify lane command. (L10, G5)
X14. With `admin: {logo, siteName, footerLabel, favicon}` set, screenshot the login page, the setup wizard and the dashboard to record exactly which surfaces are white-labeled at 1.0.1 (GH #3599). (L7)
