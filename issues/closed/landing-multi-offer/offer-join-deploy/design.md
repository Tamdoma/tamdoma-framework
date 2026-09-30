# Design: offer-join-deploy

## Binding decisions, verbatim

### landing-multi-offer

Operator 2026-09-29, verbatim: " 1a | 2a | 3a | 4a |"
- 1a: offers are walked one after another in the client's landing workspace and repo. The blueprint declares an `offer_slug` binding, passed as the project on every handoff. Re-entry uses the existing blueprint entry, and the finished offer's receipt and evidence paths are saved first. Each walk answers the extension offer again. Foreclosed: 1b workspace per offer, 1c mini-blueprint per offer.
- 2a: join is a landing blueprint feature, with or without EmDash. Offer folder `src/offers/<slug>/`, routes `/<slug>` and `/<slug>/v/<variant>` reserved before assembly. One `deploy.yaml`: prep keeps the push checkpoint, bringup waits for Builds on the existing Worker, go-live checks new paths without cutover. One forms declaration per offer with its own env name. Analytics reuses the shared GTM and GA4 base and adds only offer-slug-named tags and triggers limited to the offer's paths, with a before/after container read and a browser check on an existing and the new offer. New gate: for every existing route, HTML with asset names normalized plus the contents of every loaded asset match the live commit's build, and only declared additions may differ. Foreclosed: 2b full-file diff, 2c no proof.
- 3a: standalone landing projects stay as they are. Moving one in is a client-requested one-off, a mini-blueprint fit. Foreclosed: 3b mass move.
- 4a: static multi-offer is its own issue that ships first. The EmDash "add to client site" extension depends on it and adds REST schema and entry creation, preview compare and publish. Foreclosed: 4b inside the EmDash epic.

### landing-hub

Operator 2026-09-29, verbatim: "1 - Leaning toward A, but we already have an /admin-design-mini-blueprint skill. Look it up, can it be used to add to? Can we combine it somehow, so it's an elegant solution. We don't have to use it, I'm just asking. | 2a | 3a |"
- Q1: open. The operator leans 1a and asked about the mini-blueprint (answered in Findings).

Operator 2026-09-29, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?"
- 1a: one client repo, one `[project]` per offer. A first offer creates the client site. A later offer joins it only when the workspace has a hub binding (repo, Worker, domain) that verifies live, never because a receipt is missing. Join-mode inputs reach the blueprint's deploy phases: prep merges the offer folder and keeps the push checkpoint, bringup deploys on the existing Worker through Builds, with no new Worker, Access gate, setup, import or cutover, and go-live verifies the offer path. The EmDash "add to client site" extension attaches after `deployment-bringup`: REST schema and draft entry, signed-preview compare, publish. The receipt records each step and ID for resume, and running offers get a smoke check. Foreclosed: 1b operator answers first or later, 1c export and reimport.
- The operator's note makes joining a landing blueprint feature for static builds too. It doesn't exist today (see fork `landing-multi-offer`), so the EmDash join depends on it.
- 2a: one code folder per offer (`src/offers/<slug>/`, `public/offers/<slug>/`), scoped tokens and fonts, routes `/<slug>` and `/<slug>/v/<variant>`. Each offer is its own EmDash collection with its own block types, SEO enabled, found by the sitemap at request time, all in one sidebar group, and hidden when ended. Foreclosed: 2b shared block types, 2c prefixed types in `pages`.
- 3a: per client: landing domain, EmDash site and login, sitemap, redirects, one GTM and GA4 setup. Per offer: collection, design, variants, offer- and variant-tagged conversions, ad URLs, disclaimer, forms declaration with its own provider-key env name merged into one `forms.yaml`. Privacy and consent shared only when purposes and vendors match. Website and landing offers are two EmDash sites. Analytics apply gains add-without-removing, proven by a probe. Foreclosed: 3b landing inside the website site, 3c GTM per offer.

### landing-fleet

Operator 2026-09-29, verbatim: "1b | 2a | 3a"
- 1b: one EmDash site per client holds all of that client's EmDash landing offers, on one landing domain, each offer at `/{offer-slug}`. The client has one login. Accepted costs: one client repo instead of one per offer, namespaced offer design tokens and components, and an add-offer path that adds an offer to a live site without touching running offers. Details go to fork `landing-hub`. Foreclosed: 1a site per offer, 1c subdomain per offer.
- 2a: Workers Paid on every account that hosts EmDash sites, next to Images Paid. A human-only operator prerequisite per account, checked at the bringup preflight. Foreclosed: 2b free accounts.
- 3a: an ended offer is unpublished, its path redirects through the chosen redirect paths (EmDash for on-site, the Worker table for off-site) or returns 410, legal pages stay reachable, data stays. Deletion is a separate agency retention decision. Foreclosed: 3b teardown, 3c live "offer ended" page.

### scope

Operator 2026-09-29, verbatim: "1a - we will add ecommerce addon soon through akrogon, so they will be able to buy through Shopify for example. The product pages and product lists / collections whatever are never gonna be done through EmDash. | 2a | 3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash |"
- 1a: products, product lists and categories never go into EmDash, now or later. Their routes render on request from `src/data`, changed through code and Builds, and a later akrogon ecommerce addon (Shopify or similar) owns them. This is the one recorded exception to "EmDash is truth after import", so product fixes never use the REST update path. EmDash holds every other page, menus and the `site` entry. The kit sitemap lists these build-time routes next to EmDash entries. Foreclosed: 1b split product record, 1c EmDash catalog.
- 2a: a blog collection only when the approved IA has one. The project seed replaces EmDash's default `posts` seed, and first boot checks the collection list. A later blog is an agency change through code and Builds. Foreclosed: 2b empty blog everywhere, 2c blueprint switch.
- 3a: the landing-page extension is offered on request after `analytics-apply-execute`. The main page is one `pages` entry with blocks. Variant routes render that entry and swap in approved headline and CTA from code, so the variant manifest stays true. Forms, pixels and tracking stay in code. Foreclosed: 3b per-variant entries. The operator's note that many offers run at once, all editable, opens fork `landing-fleet`.

### Probe rules and brief rules
From CHART.md "Brief rules from fog":
- Forms: stay on Formspark through `forms.yaml`, unchanged. Nothing reads `dist`, and the action carries the form ID. `form-integration` runs its browser check on the Worker preview URL, and a test submission needs per-run consent.
Applied here: offers stay on the same provider and one `forms.yaml`. Each offer's action carries its own form ID at build time, taken from the offer's intake artifact through `_shared/subroutines/forms/formspark.md`. Nothing reads an env value at request time. The only schema change is the per-offer provider-key env name that landing-hub 3a requires, kept as a declared name. (A,B,C)

Proof lines this leaf relies on (deploy-runtime Probes, S4):
  - Build 2 (`e6aa0ff`, empty commit, `BUN_VERSION=1.4.2`) built and deployed with no local wrangler call. The same push carried `routes: [{pattern: "emdash-probe.tamdoma.ai", custom_domain: true}]` and `EMDASH_SITE_URL` switched to the domain. Cloudflare created the DNS records and certificate. `/` served 200 and `/_emdash/admin` redirected to login. The build token had enough permission to attach the custom domain.

(deploy-runtime Probes, S2):
  - `wrangler deploy`: "Uploaded emdash-probe", "Deployed emdash-probe triggers", version `e4566850`. `GET /workers/scripts/emdash-probe/deployments` shows it replacing the placeholder version `769b5c53`.

(deploy-runtime Probes, S5): (A,B,C)
  - Reads that returned 200: `GET /accounts/{id}/storage/kv/namespaces`, `GET /zones?name=tamdoma.ai`, `GET /zones/{zone}/email/sending/subdomains` (lists `sendemail.tamdoma.ai`, enabled), `GET /workers/scripts/{name}/settings` (bindings, placement, vars), `GET /workers/scripts/{name}/schedules`, `GET /workers/scripts/{name}/deployments`, `GET /d1/database/{id}` (`file_size`, `num_tables`), `GET /workers/domains`, `GET /workers/scripts` (Worker `tag` for Builds and Access). (A,B)
  - Builds API on Worker tag `1168104d…`: `GET /builds/workers/{tag}/triggers` 200 (one trigger), `GET /builds/workers/{tag}/builds` 200, `GET` and `PATCH /builds/triggers/{uuid}/environment_variables` `{"BUN_VERSION":{"value":"1.4.2","is_secret":false}}` 200 (same value written back), `POST /builds/triggers/{uuid}/builds` `{"branch":"main"}` started a build, and `GET /builds/builds/{uuid}` polled to `stopped` / `success` in about 48 s. (A,B,C)
Applied here: S5 does not show a build record carrying a commit sha, so join bring_up cannot match a build to the pushed sha. It uses the recorded `prep_at` and candidate sha instead, and states the limit in its evidence (brief criterion 9). (A,B,C)

(landing-hub Probes, S8): (A,B,C)
  - Rule for L2: join prep reads the production branch head this way when a hub has no recorded `live_commit_sha`, and records it. (A,B,C)
  - Limits: the sha is the branch head. The call does not prove that the head is the deployed version. (A,B,C)

### Excluded binding decisions
- landing-multi-offer 1a: the binding and receipts are owned by `offer-walk-binding`. This leaf reads the bound slug.
- landing-multi-offer 2a analytics sentence and landing-hub 3a "one GTM and GA4 setup", "offer- and variant-tagged conversions" and "Analytics apply gains add-without-removing": owned by `offer-analytics-join`.
- landing-multi-offer 4a, landing-hub 1a EmDash extension sentence and 2a EmDash collection sentence, landing-hub 3a "EmDash site and login" and "Website and landing offers are two EmDash sites": owned by `emdash-offer-join`.
- landing-fleet 2a: Workers Paid preflight for EmDash accounts, owned by `emdash-deploy-profile`. A static join adds no EmDash deploy.
- landing-fleet 3a: offer end. No leaf in the approved split owns it (reported to the chart owner).
- landing-hub 2a "hidden when ended": part of offer end, same gap.
- scope 1a, 2a: products and blog in EmDash. No landing join surface.
- scope 3a EmDash sentences (main page as one `pages` entry, variant routes from one entry): owned by `emdash-offer-join`. This leaf keeps its "many offers run at once" note through the gate.
- runtime-shape: EmDash runtime and launch attach point. Join prep and bring_up stay runtime-agnostic and never write `wrangler.jsonc`.
- deploy-runtime Taken: `runtime: static|emdash`, owned by `emdash-deploy-profile`. Join mode reads whatever runtime the hub records and changes none of it.
- content-model, content-authority, verification, editor-access, seo-surfaces, media, admin-branding, operations: EmDash content, access, SEO, media, admin and operations. No static join surface.
- Deploy probe rules for L4 (KV, SESSION, `EMDASH_SITE_URL`, `BUN_VERSION`, `d1 export`) and go-live rules for L8 (OAuth callback, workers.dev 404, DoH): the join changes no Builds variable, binding or domain. The hub domain already resolves, so the NXDOMAIN pitfall does not arise.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: the hub check and bring_up use the real registry token in the real run. Unit tests stub `cf-rest` and GitHub responses, which tests the parsing, not auth.
- Server-side authorization on every non-public path: the landing site has no non-public path. Tokens stay server-side in the deploy scripts.
- State changes as real backend mutations: the real run pushes a real commit and waits for a real Builds deployment.
- No hardcoded secrets: tokens come from env names in the registry. Form IDs are public and come from each offer's intake artifact named in `offers.yaml`. (A,B,C)
- No vanity tests: each gate test changes one real byte class (CSS rule, layout, asset name, `srcset` image, JavaScript-loaded file, route, sitemap URL, form entry) and asserts the verdict. (A,B)
- Negative and edge cases: each hub-check part failing, domain attached to another Worker, recorded hub failing, missing offer form intake artifact, forbidden calls in join bring_up and go-live, Builds timeout, moved branch head, hub with no `live_commit_sha`, renamed asset with same bytes, slug and route collisions, same vendor for different purposes. (A,B,C)
- User-visible flow: the served offer routes. The real join (criterion 13) fetches every offer route on the domain and keeps the evidence files. The browser check of forms stays with the existing `form-integration` check. (A,B,C)
- Cheapest sufficient test: `bun:test` with `createFixture` and `installLiveBringUpStubs` for mode, calls and gate logic. The one real join proves what stubs cannot: that a push deploys through Builds on the existing Worker and running offers keep serving.
- Chain trigger: `offers.yaml` (written by `dev-build-astro` in this leaf) is read by the gate and by `offer-analytics-join` and `emdash-offer-join`. Deploy evidence is read by `emdash-offer-join`. The Cloudflare deployments response in tests is replayed from the real join's recorded response with its date and capture command, re-recorded when the call changes.
- Slow-run repair scope: the real join may fix bugs in this leaf's code only, each with a fail-first test in `deploy-core.test.ts`. Final proof is the real join at the final commit.
- Writer and checker share one rule: the reserved routes, folders, sitemap URLs and form entries are written once in `offers.yaml`. `dev-build-astro` writes to them and the gate reads the same file as its declared additions. The form env name rule is one exported function used by forms-declaration and reservation. The offer's intake artifact path is written once in `offers.yaml` and read by page assembly, forms-declaration and join prep. (A,B,C)
- Agent-owned work: the push checkpoint is an existing operator checkpoint in the blueprint, not a leaf prerequisite. The real join runs on the agency test account that already exists. The operator writes each offer's form ID intake artifact when the form is created, as today. (A,C)
- Secrets in `.env`: every token is read from the client `.env` by name. Scripts print names, never values. (A,C)

## Leaf architecture

### Owned surfaces
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/hub-check.ts` (new): `runHubCheck(config: ProjectDeployConfig, account: DeployAccount, client: CfRestClient, github: GithubRestClient): Promise<HubCheckResult>` and `deployModeFor(config: ProjectDeployConfig | null, hubCheck: HubCheckResult | null): 'create' | 'join'` (throws `HUB_CHECK_FAILED`). (A,B)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (new): `buildAtCommit(repoRoot, sha): Promise<string>` (worktree dist path), `captureSite(source: { distDir: string } | { baseUrl: string; routes: string[] }): Promise<SiteCapture>`, `compareSites(live: SiteCapture, candidate: SiteCapture, declared: DeclaredAdditions): GateResult`. `captureSite` drives headless Chromium through `@playwright/test` (1.63.0, `package.json:142`) and records responses at network level. (A,B)
- `captureSite` loads the browser library with `await import('@playwright/test')`, as `dev-build-astro/scripts/verify-variant-parity.ts:30` does, because the browser policy scan (`hooks/infrastructure/default-browser-policy.ts`) rejects a static import under `scripts/`. (A)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`: new `listDeployments(scriptName)` for `GET /accounts/{id}/workers/scripts/{name}/deployments` and `listWorkerDomains()` for `GET /accounts/{id}/workers/domains`. The hub check matches each recorded domain's `hostname` to the recorded Worker through the `service` field that `attachCustomDomain` already sends (`cf-rest.ts:296-306`). (A,B)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts`: `GithubRestClient` gains `getBranchHead(owner, name, branch): Promise<string>` for `GET /repos/{owner}/{repo}/branches/{branch}`, returning `commit.sha`. (A,B,C)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: `runPrep` (l.1161), `runBringUp` (l.1519) and `runGoLive` (l.1789) branch once on `deployModeFor`. Join branches are separate functions `runJoinPrep`, `runJoinBringUp`, `runJoinGoLive`. `projectConfigFromPrep` and `wranglerConfigFromProject` are not called in join. Create go-live writes `go_live.completed_at` and `live_commit_sha` after `assertReadyCustomDomain` (l.1911), taking the review-off `commit_sha` (l.1750) when review-off ran. (A,B,C)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`: optional `offer_slug` on prep, bring_up and go_live.
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`: `live_commit_sha` (string) and `live_commit_at` (ISO time), written by create bring_up, create go-live, join prep (branch-head read only) and join bring_up. `go_live.completed_at` (ISO time), written by create and join go-live. `scripts/libraries/contracts.ts` owned regions include them. (A,B,C)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`: join shapes for prep (hub check path, gate result path, offer slug, candidate sha, `prep_at`, branch-head read when used), bring_up (deployment id, `prep_at`, candidate sha, route statuses, correlation limit) and go_live (route statuses). (A,B,C)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`: `offer_slug` input and the join rule.
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` (new) and its script `.claude/skills/dev-build-astro/scripts/reserve-offer.ts`. The `data-extraction-prep` route in `SKILL.md` (l.336-339) lists it after `phases/environment-check` and before `prep/shared-data-prepass`. (A,B)
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md`: with `offer_slug` bound, its outputs (`subroutines/prep/shared-data-prepass.md:29-44`) go to `src/offers/<slug>/data/`, and `src/data/shared/` is read-only. (A,B)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`: with `offer_slug` bound, every batch's output and read paths point at `src/offers/<slug>/data/`. (A,B)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`, `phases/component-build.md`, `phases/font-setup.md`, `phases/content-extraction.md`, `finalize/page-assembly-finalize.md`: offer path rules when `offer_slug` is bound. Unbound runs keep today's paths. Page assembly passes the offer's `form_id`, `source_ref`, `thank_you_path` and each page's `variant` into `_shared/subroutines/forms/formspark.md`, and places per-offer privacy and consent when vendors or purposes differ. (A,B,C)
- `.claude/skills/_shared/subroutines/forms/formspark.md`: optional `variant` input. When present, `_redirect` (Step 3) appends `&variant=<variant>`. Without it, output is unchanged. (A,B)
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`: `key_env`, offer `source`, `thank_you_path` and `source_ref`, merge keeps other offers, and `offers.yaml` `form_entries` updated with the keys written. (A,B,C)
- `.claude/skills/_shared/schemas/forms-config.md`: optional `key_env` (string, `^[A-Z][A-Z0-9_]*$`).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: offer routes in "Pages Required" and the development phases, join behavior in `deployment-prep`, `deployment-bringup` and `deployment-go-live`, and the prep checkpoint step (l.816) names the offer's form intake artifact in place of the `FORM_ACCESS_KEY` env confirm. (A,C)
- Tests: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, fixtures under `.claude/skills/dev-build-astro/test/offer-reservation/` and `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/`.

### Interfaces
`offers.yaml` (`offers-v1`): (A,B,C)
```yaml
$schema: offers-v1
offers:
  - slug: offer-b
    reserved_at: "2026-10-01T09:00:00Z"
    folders: [src/offers/offer-b/, public/offers/offer-b/]
    routes: [/offer-b, /offer-b/v/a, /offer-b/v/b, /offer-b/disclaimer, /offer-b/thank-you]
    sitemap_urls: [/offer-b, /offer-b/v/a, /offer-b/v/b, /offer-b/disclaimer]
    form_entries: [offer-b-lead]
    forms_key_env: FORM_ACCESS_KEY_OFFER_B
    forms_source_ref: /.spec/shared/business/integrations/offers/offer-b/form-access-key.txt
```
`sitemap_urls` is written by reservation. `form_entries` holds the `forms.yaml` entry keys, written by `finalize/forms-declaration`. (A,B)
`DeclaredAdditions = { routes: string[]; folders: string[]; sitemapUrls: string[]; formEntries: string[] }`, read from the new offer's `offers.yaml` entry keys `routes`, `folders`, `sitemap_urls` and `form_entries`. (A,B)

`GateResult = { pass: boolean; routesCompared: number; notBuilt: string[]; diffs: Array<{ route: string; kind: 'html' | 'asset' | 'missing' | 'undeclared'; detail: string }> }`, written to `unchanged-output.json` next to the prep evidence. (A,B)

Capture: `captureSite` serves the build on a local port (or takes the base URL) and loads each route in headless Chromium at 390 px and 1440 px wide. It records the URL and sha256 of every response the page loads, including `srcset` choices, fonts and files fetched by scripts. Normalization: each reference to a loaded URL in the HTML is replaced by `sha256:<digest of the response bytes>`. Nothing else is normalized. Limit: a `srcset` candidate that neither width selects is not loaded, so it is not compared. (A,B)

Live commit: the gate's live commit is `deploy.yaml` `live_commit_sha`. Create bring_up, create go-live and join bring_up record it. When a hub has none, join prep reads the production branch head through GitHub and records it (landing-hub S8). The S8 limit applies: the head is not proven to be the deployed version. Join prep never asks for a bring_up rerun. (A,B,C)

Deploy correlation: join prep records the candidate `HEAD` sha and `prep_at`. Join bring_up requires the branch head to equal that sha and a deployment with `created_on` after `prep_at`. No proven read ties a deployment to a commit, so a manual deploy or rollback after `prep_at` is not detected. The bring_up evidence records this limit. (A,B,C)

### Exclusions
- No new public deploy action. Join is a mode of prep, bring_up and go_live.
- No Builds API trigger, build-status or build-variable call in join. Existing create-mode calls are unchanged.
- No env value read at build or request time for forms. `key_env` stays a declared name. (A,B,C)
- No offer end, unpublish or redirect work.
- No analytics or EmDash changes. The thank-you tracking that reads `variant` is owned by `offer-analytics-join`. (A,B)
- Existing standalone projects are not moved (landing-multi-offer 3a).
- No `issues/` paths.

### Dependencies
- `offer-walk-binding`: the bound `offer_slug` and per-offer `[project]` paths.

## Operator inputs for criterion 13 (2026-09-30)

- Test hub: GitHub repo `Tamdoma/offer-test-hub` (private), Worker `offer-test-hub`, custom domain `offer-test-hub.tamdoma.ai` in zone `tamdoma.ai`, production branch `main`, account TAMDOMA (tokens `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN` in the root `.env`).
- Formspark form IDs (public): `offer-a` is `xRuzB3IVL`, `offer-b` is `twkw2eee6`. The seat writes each ID alone into `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt` in the test workspace.
- The seat creates the test workspace and a minimal one-offer site for `offer-a` through this leaf's create flow (not a full blueprint run), deploys it live, then joins `offer-b`. Creating the repo, Worker and domain above and pushing to `Tamdoma/offer-test-hub` are approved, including the offer-two push at the join checkpoint.
