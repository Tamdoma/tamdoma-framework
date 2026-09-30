# Design: emdash-launch

## Binding decisions, verbatim

### runtime-shape
Operator 2026-09-29, verbatim: "I agree with your input on keeping src/data as the source of truth."
Meaning: `src/data` is the source of truth until import. Writer skills write `src/data` from then on, and old markdown is not synced. After import, EmDash is the source of truth, and nothing syncs back. One mapping script serves import and any later framework edit.

Operator 2026-09-29, verbatim: "1a - we need the optimum for users right away. Make sure we're using the EmDash way of doing this. | 2a | 3a - this needs to be fast and performant | 4a | 5a"
- 1a: live pages with EmDash's own Cloudflare cache (`cacheCloudflare()`, explicit `routeRules`, `Astro.cache.set(cacheHint)` on every page) and Worker placement near D1. Reason: best visitor speed from day one. Foreclosed: 1b no cache (B), 1c rebuild on publish.
- 2a: convert the verified static site with a deterministic script. Component roles map to EmDash block types, fields come from a fixed allowlist, content is filled locally and compared, then `emdash site export` / `site import`. Foreclosed: 2b EmDash-shaped extraction.
- 3a: one extension attached after `deployment-bringup` in all four blueprints. Reason: must be fast and performant. Foreclosed: 3b two extensions, 3c staged-extension mechanism.
- 4a: the agency admin completes setup on the preview address with GitHub or Google sign-in, then adds a passkey after go-live. Foreclosed: setup delayed to go-live.
- 5a: the `extension-routing` chart ships first, then this chart.

Revision, operator 2026-09-29, verbatim: "1a (02)", answering the attach-point round (`../slots/attach-point-merged.md`, rebuttals `../slots/attach-point-rebuttal-{B,C}.md`).
- 3a revised: the extension attaches after client review, before go-live. That is after `site-client-review` in local-business and after `analytics-apply-execute` in ecommerce, national-brand and advertising-landing-page. Client review, Lens and review repairs stay static and write `src/data`. The extension then deploys the EmDash profile to the same workers.dev Worker, the agency admin claims setup behind a verified access gate, `site import` runs once, first-boot checks and an editor-acceptance checkpoint (sign in, edit, publish, check the page) run, and go-live attaches the domain once to the EmDash site. SEO audit, fixes and indexing run on EmDash. Reason: review stays on the static site the operator set up, and one production launch ships the final runtime. Foreclosed: O3 attach after bringup (B's first choice), O1 attach after `url-indexing`.
- 4a stands: GitHub or Google first admin on workers.dev, passkeys after go-live.

### editor-access
Operator 2026-09-29, verbatim: "1a | 2a | 3a | q1 - no | 4a |"
- 1a: a temporary Cloudflare Access application on the whole Worker (`destination: {type: worker}`), allowing the agency admin's email plus one service token. It's created and read back before the EmDash deploy, and proven by anonymous redirects on a public page, `/_emdash/admin/setup` and `POST /_emdash/api/setup/admin`. The admin claims setup through it. `site import` sends the service token through `EMDASH_HEADERS` with the admin's `EMDASH_TOKEN`. After the import receipt verifies, the app, policy and service token are deleted, and an anonymous setup `POST` must return `SETUP_COMPLETE`. The deploy token needs Access apps, policies and service-token write, checked at preflight. `cf-rest.ts` gains the Access calls. The transfer token is read from env by the import script and never enters model context (site-transfer.mdx:536). Foreclosed: 1b gate removed after setup, 1c worker-entry guard.
- 2a: one GitHub OAuth app per site in the agency's GitHub organization, used only by the agency admin, with workers.dev and domain callbacks. It's created at an operator checkpoint because GitHub has no API for it. Secrets are set with `wrangler secret put` from env. Foreclosed: 2b client-owned app, 2c one shared app (10-callback cap).
- 3a: `cloudflareEmail()` with an agency sender domain, onboarded once per agency. After go-live, clients get email invites and register two passkeys on the domain. Email gives magic links and recovery. Whether Email Sending works on the agency plan is a probe. Foreclosed: 3b copied links.
- Q1 no: clients get Editor. Admin stays with the agency. Logo, site name, favicon, social and default SEO settings stay agency-managed. Templates read `site` by fixed ID.
- 4a: the agency runs acceptance on workers.dev before go-live: block edit, add or reorder, image and menu change, hidden draft, publish with warm-page refresh, revert, and a throwaway Editor refused a settings write. After go-live the client accepts the invite, registers two passkeys and publishes one edit. Evidence: identity, role, entry, revision, served page. Foreclosed: 4b client acceptance on workers.dev.

Operator 2026-09-29, verbatim: "n3 - we'll use sendemail.mdconsultingny.com for the first agency (there will be multiple, so we'll have to do it on a per project basis, keep that in mind. This should be put into the .env.example file as a template, in case that the client for that particular agency will need a CMS. Put it into the process in some of the phases or subphases as well)." and "you can also add those into the .env.example and follow the naming conventions and add comments for the new section."
- 3a revised: the sender domain is per agency, not one for the framework. The first agency uses `sendemail.mdconsultingny.com`. The domain comes from an env variable named per registry account (`<LABEL>_EMAIL_SENDER_DOMAIN`), templated in the framework `.env.example` with comments. When a blueprint accepts the EmDash extension, its preflight halts with instructions if the variable is empty or the domain isn't an accepted sender on the site's account. The launch sets `cloudflareEmail({ from })` from it, then activates the plugin under Extensions and selects it under Settings > Email (deployment/cloudflare.mdx, Email). Whether that activation has an API is a probe.

Operator 2026-09-29, verbatim: "n8 - yes"
- 1a refined: the agency admin email allowed through the Access gate is per agency, from the env variable `<LABEL>_EMDASH_ADMIN_EMAIL`.

Operator 2026-09-29, verbatim: "I'll use tamdoma account for testing. It's hello@tamdoma.ai | e4 - I'm gonna be using tamdoma.ai (my domain) for testing. So the email will be sendemail.tamdoma.ai"
- Probe identity: the Tamdoma Cloudflare account, admin email `hello@tamdoma.ai`, sender domain `sendemail.tamdoma.ai` (onboarded and verified by the operator). The first agency's production sender stays `sendemail.mdconsultingny.com`.

### deploy-runtime
Operator 2026-09-29, verbatim: "2a | 3a" and "1a (02)". Q1 was answered after the operator asked for the deploy skill's name (`dev-cf-workers-deploy`).
- 1a: `dev-cf-workers-deploy` gains `runtime: static|emdash` in the project deploy config. `static` is the default and is unchanged. `emdash` renders the Worker entry, bindings, cron, placement and `EMDASH_SITE_URL`, sets secrets from environment variables named in the accounts registry, replaces `main_absent` with an entry-file proof, and inspects `.wrangler/deploy/config.json` on every step. Pitfalls recorded in the merge also carry: exact wrangler 4.125.x run from the project, compressed size limit, five cron triggers per free account, Builds trigger audit, slow first response, 10 D1 per free account. The extension's deploy is a bringup rerun on the existing workers.dev Worker with `runtime: emdash`. It adds no new public deploy action (attach-point rebuttal B). Foreclosed: 1b separate EmDash deploy skill.
- 2a: moot under the revised attach point. Client review runs on the static site, so Lens never wraps EmDash pages. The extension turns the static review wrapper off before converting (attach-point B), and the kit's `src/worker.ts` has one variant.
- 3a: one permanent Worker, D1 and R2. Content is imported once, after client review. At go-live `EMDASH_SITE_URL` and Astro `site` change to the real domain, the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Evidence records the deployed `EMDASH_SITE_URL`. The OAuth callback list includes both addresses. Custom-domain attach keeps Worker variables. Rollback keeps D1 and R2 under an explicit recovery policy because a static rollback serves stale content (attach-point B). Branch previews are off or isolated. Foreclosed: 3b separate preview and production stacks.

### verification
Partial answer, operator 2026-09-29, verbatim: "1 - how fast will that be for a 100 page website? | 2a"
- 2a taken: output gates rerun on the crawl (`dist-emdash/` in place of `dist`). `script-execution` runs against the running local site. `sitemap-shape` gains a per-collection rule. `motion-coverage` reruns. `architecture-compliance`, `composition-coverage` and `mockup-prefix` keep their static pass. First-boot checks 1-6 as in the merge, and checks 2-3 rerun on the real domain after go-live. Foreclosed: 2b `architecture-compliance` with EmDash rules (B).
- Q1 held on speed. A's estimate for 100 pages is unmeasured. The timing becomes a measured probe before handoff.

Taken, operator 2026-09-29, verbatim: "ok, 1a", after A's unmeasured estimate of 5-10 minutes of script time for 100 pages with no model spend, and a 10-minute threshold to switch to `astro build` plus `wrangler dev`.
- 1a: the conversion script writes one EmDash seed file (collections, fields, menus, `site` entry, content, `$media` images). `emdash seed --validate` must pass. `astro dev` plus `GET /_emdash/api/setup/dev-bypass?token=1` fills the local site and returns the export token. A crawl of every `.page-map.json` route, sitemap routes, redirects and one unknown URL goes into `dist-emdash/`. Narrow normalization only. An equality set, and text checked in both directions. `site export` runs from the verified local site. Probes before handoff: whether `$media` reads local images (fallback: local REST upload), and the timed full run on a real 100-page site, where more than 10 minutes means switching to `astro build` plus `wrangler dev`. Foreclosed: 1b data-only compare, 1c screenshot-only diff, `emdash seed --database`.
- 2a: as recorded under Partial answer.

Operator 2026-09-29, verbatim: "n10 - no test sites, we're gonna see how it works in real production, then seed issues later on"
- 1a revised: no timed test run on a sample site before handoff. The first production conversion records its run time in evidence, and a run over 10 minutes becomes a new seed issue. The external-operation probes still run before handoff on a throwaway two-page fixture that is deleted afterwards, because each named call needs one real run.

First-boot checks "as in the merge", verbatim from `slots/verification-merged.md`:
First-boot checks on the deployed workers.dev site, in order (B,C):
1. The import receipt is verified and its digests recorded. Warnings are empty or approved. Relationships, media and revisions are checked by meaning, not just counts.
2. Crawl the deployed site and run the same comparison and gates. This catches values read back from the database, such as booleans as 0/1 and empty dates.
3. Cache: every public page sends an explicit cache header and its tag header, and a page without one fails. Which header carries tags is a probe.
4. Warm the cache first: fetch a real entry page and the listings that show it. Then save a draft and check anonymous visitors still see the published text on those same pages. Then publish through the content-authority path, check those same pages refresh, and revert. A cold throwaway page would pass even with broken purging (B).
5. Field fixtures round-trip locally and on the deployed site: true and false, an omitted date, Unicode, multi-line paragraphs, tables, nested lists and links. Real pages may contain none of these (B).
6. Admin sign-in, media upload, and the scheduled task firing in `wrangler tail`.
After go-live, steps 2 and 3 rerun on the real domain (B).

### seo-surfaces
Operator 2026-09-29, verbatim: "1a | 2a | 3a | 4a |"
- 1a: one kit route owns `/sitemap.xml` as a flat URL list. It has the homepage at `/` by recorded entry ID, and every published, indexable page and family entry at its rendered URL, through the same resolver as page routing. It pages through all entries and fails on a partial listing. It excludes drafts, trash, `site`, noindex and non-canonical URLs. The kit also claims `sitemap-[collection].xml`. The sitemap carries the tags of every listed collection, including empty ones, and a warm sitemap must refresh after publish, noindex and delete. EmDash keeps robots.txt. The finalizer and `@astrojs/sitemap` leave the `emdash` profile config. url-indexing is unchanged and fetches fresh after go-live. The seed leaves Settings > General Site URL empty, a first-boot check proves it, and go-live checks the sitemap and robots.txt show the real domain. Foreclosed: 1b EmDash sitemaps, 1c static finalizer.
- 2a: redirect-continuity's approved map goes into the seed's `redirects` section. File-like sources (`/\.\w{1,10}$/`) and off-site targets go into one data table checked first in the kit's `worker.ts`. Conversion fails on loops, chains and duplicate sources. Every approved old URL is checked on the deployed site. Later rules use the same split: REST redirects API or the Worker table through Builds. One kit `src/middleware.ts` sets the security headers prep writes to `_headers` today, and EmDash's admin CSP and baseline headers stay. Foreclosed: 2b all in EmDash, 2c all in the Worker.
- 3a: SEO is enabled explicitly on routable collections. Editors change title, description and OG image. Canonical and "hide from search engines" are agency-only by convention, and the post-go-live SEO audit flags entries whose canonical differs from their URL or that are hidden. The layout renders `<title>` from resolved SEO, and the framework JSON-LD graph stays without EmDash's generic script. Foreclosed: 3b editor-owned canonical and noindex, 3c SEO off.
- 4a: `toolbar: false` is set explicitly. The first-boot cache check fetches a page signed in as an editor and confirms the anonymous cached copy is unchanged. The public CSP is unchanged. Foreclosed: 4b client toolbar.

### content-authority
Operator 2026-09-29, verbatim: "1a |"
- 1a: the runtime-shape 2a conversion script gains one update mode. Import records a `src/data` page to entry ID map. Each fix goes to the owner of the broken thing: a stored value goes to EmDash, a generator goes to code. When the fix plan is prepared, each content fix is recorded as entry ID, revision token, field path by block `_key`, old value and new value, and is approved at the existing plan checkpoint. At apply time the script writes through REST `PUT /_emdash/api/content/{collection}/{id}` (`data` or `seo`) with the recorded token. A conflict, held lock or pending client draft sends that item back for review, and a fresh token is never fetched to push past it. It publishes with the revision returned by the write, reads through `.../compare`, and proves each fix on a fresh fetch of the served page. Evidence for content fixes is entry ID, revision and a served-page check, and `affected_files` stays for file changes. The same path serves later direct `write-content` apply-change, `targeted/missing-fields` and `targeted/apply-site-annotations` requests on a launched site. Menus, settings and media use their own APIs, each probed separately. The leaf uses an admin-created bearer token held in an env var. Reason: one scripted path, no model spend, and client edits are never overwritten. Foreclosed: 1b manual dashboard tasks, 1c edit `src/data` and push.

### admin-branding
Operator 2026-09-29, verbatim: "1a | 2a |"
- 1a: `admin.siteName` is the business name, and `admin.logo` and `admin.favicon` point at the kit's `public/images/brand/` files. `admin.footerLabel` is the confirmed agency name, set once for the framework. The extension asks for a missing logo or favicon before writing the config. The light-background logo is used, with a contrast check and a browser check for an SVG favicon. The welcome pop-up's "EmDash" text is accepted. Foreclosed: 1b agency brand, 1c no credit.
- 2a: EmDash's own language resolution (cookie, then browser language, then English). The conversion writes collection, block and field labels in the client's working language. Dropdown options are readable values unless a probe proves value-and-label pairs show labels in the admin. `updateCheck: false`. Labels are checked in the dropdown, the selected value and list views before the client guide is written. Foreclosed: 2b Croatian catalog, 2c forced locale.

Operator 2026-09-29, verbatim: "n7 - yes, ok", answering the footer text "Built by MD Consulting".
- 1a refined: `admin.footerLabel` is per agency, since there are several agencies. It comes from the agency env variable `<LABEL>_EMDASH_FOOTER_LABEL`, for the first agency "Built by MD Consulting".

### scope
Operator 2026-09-29, verbatim: "1a - we will add ecommerce addon soon through akrogon, so they will be able to buy through Shopify for example. The product pages and product lists / collections whatever are never gonna be done through EmDash. | 2a | 3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash |"
- 1a: products, product lists and categories never go into EmDash, now or later. Their routes render on request from `src/data`, changed through code and Builds, and a later akrogon ecommerce addon (Shopify or similar) owns them. This is the one recorded exception to "EmDash is truth after import", so product fixes never use the REST update path. EmDash holds every other page, menus and the `site` entry. The kit sitemap lists these build-time routes next to EmDash entries. Foreclosed: 1b split product record, 1c EmDash catalog.
- 2a: a blog collection only when the approved IA has one. The project seed replaces EmDash's default `posts` seed, and first boot checks the collection list. A later blog is an agency change through code and Builds. Foreclosed: 2b empty blog everywhere, 2c blueprint switch.
- 3a: the landing-page extension is offered on request after `analytics-apply-execute`. The main page is one `pages` entry with blocks. Variant routes render that entry and swap in approved headline and CTA from code, so the variant manifest stays true. Forms, pixels and tracking stay in code. Foreclosed: 3b per-variant entries. The operator's note that many offers run at once, all editable, opens fork `landing-fleet`.

### media
Operator 2026-09-29, verbatim: "q1 - pay.", after A clarified that resizing covers every content image in EmDash, including imported ones, from launch.
- 1a, 2a, 3a as recorded under Partial answer.
- Q1 pay: Cloudflare Images Paid is turned on for every account that hosts EmDash sites. This is a human-only prerequisite owned by the operator, once per account, and the bringup preflight checks it before the EmDash deploy. Foreclosed: free plan with monitoring.

Partial answer 2a, verbatim: "2a: EmDash `Image` with the `IMAGES` binding, dimensions, `sizes`, hero priority and lazy loading. A kit middleware rule sets `public, max-age=3600` on image responses, with no `stale-while-revalidate`. The comparison proves original digests, alt, rendered dimensions, crop and a per-image size budget. Foreclosed: 2b purge on replace, 2c pre-made sizes or originals."

### landing-hub
Operator 2026-09-29, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?"
- 1a: one client repo, one `[project]` per offer. A first offer creates the client site. A later offer joins it only when the workspace has a hub binding (repo, Worker, domain) that verifies live, never because a receipt is missing. Join-mode inputs reach the blueprint's deploy phases: prep merges the offer folder and keeps the push checkpoint, bringup deploys on the existing Worker through Builds, with no new Worker, Access gate, setup, import or cutover, and go-live verifies the offer path. The EmDash "add to client site" extension attaches after `deployment-bringup`: REST schema and draft entry, signed-preview compare, publish. The receipt records each step and ID for resume, and running offers get a smoke check. Foreclosed: 1b operator answers first or later, 1c export and reimport.

### Probe rules bound here, verbatim
- editor-access S4: "Rule for L8: the domain's callback URI is added to the OAuth app before `EMDASH_SITE_URL` switches, and go-live signs in once on the domain."
- editor-access S6: "Setup through the gate: the browser context sent the service token as `extraHTTPHeaders`, and CDP `WebAuthn.addVirtualAuthenticator` (ctap2, internal, resident key, user verified) acted as the passkey. `GET /setup/status` 200 `step: start`, `POST /_emdash/api/setup` 200 `seedComplete: true`, `POST /setup/admin` `{email, name}` 200 with options, `navigator.credentials.create`, `POST /_emdash/api/setup/admin/verify` `{credential}` 200 role 50. The path is `/setup/admin/verify`, and `/setup/admin-verify` returns 404."
- editor-access S6: "`admin/verify` does not sign in. `POST /_emdash/api/auth/passkey/options` `{}` then `navigator.credentials.get` then `POST /_emdash/api/auth/passkey/verify` `{credential}` 200 created the session, and `GET /auth/me` 200 role 50."
- editor-access S6: "Rule for L8: the agency admin's setup claim is agent-owned: gate, headless browser with the service token and a virtual passkey, setup, passkey sign-in, token creation. The token has scope `admin`. No operator step remains in the claim."
- editor-access S7: "With `cloudflareEmail` as the only `email:deliver` provider, EmDash selected it automatically on a fresh site (`plugins/hooks.ts:1550`, rule 3 "only one active provider → auto-select"). No admin selection was made, and the invite tried to send through it. The one-time "Settings > Email" operator step is not needed with one provider."
- editor-access S7: "When a provider is selected, `POST /_emdash/api/auth/invite` sends the email and returns no `inviteUrl` (`astro/routes/api/auth/invite/index.ts:59-70`). The body accepts only `{email, role}`. No API creates a user without email, so an agent cannot complete an Editor invite without reading that inbox."
- editor-access S7: "Rule for L8: agency acceptance creates no throwaway Editor. Editor checks (role 40, credentials, 403 on a settings write, signed-in page equals anonymous page, one revision by that user) run in `client-acceptance` on the client's real invite. Editor refusal of settings and tokens is proven by the local REST run below."
- deploy-runtime S3: "Rule for L4: the deploy profile sets `EMDASH_SITE_URL` to the workers.dev address before setup, and L8 switches it to the domain at go-live."
- deploy-runtime S4: "With `routes` set, the workers.dev address returns 404 (wrangler turns `workers_dev` off when routes exist and it is unset). Rule for L8: go-live expects this, or sets `workers_dev: true` if preview access is wanted."
- deploy-runtime S4: "Pitfall: polling the domain before it exists caches NXDOMAIN locally for the zone SOA minimum (1800 s on tamdoma.ai), in both systemd-resolved and Chrome. Go-live checks resolve through `cloudflare-dns.com` DoH or pin the IP with `curl --resolve`, and never poll before the deploy that creates the domain."
- deploy-runtime S5: "`send_email` binding: a Worker built with the `cloudflareEmail` plugin but deployed with `send_email: []` answered `POST /_emdash/api/auth/invite` with 500 `INVITE_CREATE_ERROR`. The tail shows `send_email binding "EMAIL" not found`. EmDash does not fall back to an invite link."
- deploy-runtime S5: "The sender check reads `GET /zones/{zone}/email/sending/subdomains` on the sender domain's zone. `runtime: emdash` always declares `send_email: [{name: "EMAIL"}]` when the kit configures `cloudflareEmail`."
- seo-surfaces S3: "Rule for L6: every `Astro.cache.set(...)` runs in route frontmatter under `src/pages/`. Routes fetch the menu, site settings and every shared entry they render (with `...WithCacheHint` loaders), set all hints there, and pass the data to layouts as props. Components never call `Astro.cache.set`. L8 acceptance edits a menu item and a site setting and requires cached pages that show them to change within 10 s."
- seo-surfaces S4: "Rule for L6: the kit's settings loader reads each needed key with `getSiteSetting(key)`, sets the hint `{tags: ["emdash:settings"]}` from one kit constant, and never calls `getSiteSettings()` or `getSiteSettingsWithCacheHint()`. The kit check fails any route, layout or component that calls them. L8 acceptance keeps the settings edit within 10 s as the proof."
- seo-surfaces S4: "Rule for L8 first-boot check 3: visitors never see `Cache-Tag`, and public pages send `cache-control: no-cache` while the edge still caches them. The check reads `cf-cache-status` (MISS, then HIT) on the deployed site, and reads tags only from `wrangler dev --local` responses."
- content-model S3: "Rule for L6 and L7 (hardens the S1 readable-values rule): select and multiSelect options in any seed or schema write are a plain string array. The kit's seed check fails on any non-string option before seed apply, and the conversion's verification reads `GET /_emdash/api/manifest` as admin and requires every collection slug from the seed to be present."
- verification S3: "Rule for L6 and L7: the seed used at setup has no redirects and no content. Redirects travel only in the site package."
- verification S3: "Rule for L7: always analyze with `--map-principal` to the target admin, and require `principal_unmapped` absent, 0 blockers, then `--confirm` on that exact digest, with the receipt stored as evidence (`verification: verified`, `receiptDigestValid: true`)."
- verification S5: "Rule for L7 and L8: `--map-principal` goes only on the analyze call, and confirm takes only `--plan <digest> --confirm`. The import script reads both principal IDs itself."
- verification S3: "`published_at` keeps the first publish time (20:45:59Z). Only `updated_at` moves on republish, so evidence uses `updated_at` or the revision row."

How the probe rules change the Taken text above: editor-access S6 replaces the operator setup claim in editor-access 1a and the GitHub first admin in runtime-shape 4a. The agency admin's GitHub sign-in moves to go-live (editor-access S4). editor-access S7 removes the plugin activation and Settings > Email step from editor-access 3a revised, and moves the throwaway Editor of editor-access 4a to `client-acceptance`. seo-surfaces S4 replaces the settings loader in the seo-surfaces S3 rule.

## Excluded binding decisions
- content-model 1a to 3a: the block, collection and repeater model is built by L6 and L7. Only the manifest probe rule above applies here.
- operations (all): backup, health runs and upgrade belong to L11, L12 and L13.
- landing-fleet (all): fleet shape belongs to the `landing-multi-offer` issue and L10.
- landing-multi-offer (all): offer walking and join mode belong to L1 to L3.
- landing-hub 2a, 3a: per-offer folders, collections and analytics belong to L2, L3 and L10. Only 1a applies, as the guard that a later offer never reruns this launch.
- media 1a, 3a: image conversion and size limits belong to L7. Only 2a applies, as a first-boot check.
- seo-surfaces 2a: redirects and headers belong to L6 and L7. Check 2's crawl covers the approved old URLs through L7's compare.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: the live launch uses the real Access gate, a real passkey ceremony (CDP virtual authenticator in headless Chromium) and a real `EMDASH_TOKEN`. Unit tests replay responses recorded from that run. `client-acceptance.test.ts` signs in through a real local invite.
- Server-side authorization: the gate covers the whole Worker until import verifies. After that, EmDash's own RBAC holds. The Editor's 403 on settings and API tokens is proven by `client-acceptance.test.ts` on a real local EmDash.
- Real backend mutations: gate, setup, token creation, import, publish, menu and setting edits, and invites are real calls, each read back.
- No hardcoded secrets: every credential is an env name read through `secret-env`. The agent writes `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY` into the client `.env` and never prints them. The setup-claim browser runs with trace off, because a trace stores request headers and response bodies that hold the service token and the new token. The label check signs out at its end, so the session cookie in its trace is dead.
- No vanity tests: each test targets one named failure from the criteria.
- Negative and edge cases: missing env names, sender not accepted, missing brand files, a second launch on an EmDash site, ungated Worker, setup already started, token scope other than `admin`, token in output, extra users, missing collection slug, unverified receipt, leftover gate, `cache-control` or HIT missing, visible `Cache-Tag`, draft leaking, slow purge, fixture round-trip loss, missing cron, system resolver use, early polling, wrong host in sitemap or robots, workers.dev state, second admin after GitHub sign-in, Editor not refused, fewer than two credentials, disabled Editor still signed in.
- User-visible flow: the launch is the flow. Criterion 8 runs it end to end, with Playwright for the setup claim (screenshots, trace off) and the label check (trace on). Criterion 7 runs the client's invite flow on a local EmDash.
- Cheapest test: guards and verifiers use recorded responses and a local HTTP server, and client acceptance uses a local EmDash. The live launch stays because only it proves gate, setup, import, purge on deployed pages and the domain switch.
- Chain trigger: this leaf consumes L4 (deploy), L5 (gate), L7 (conversion, import, entry map, crawl) and L9 (content writes). Their real code runs in the live launch. Recorded outputs from that run feed criteria 4 to 6, with date, deployed version and capture command, re-recorded when an outside call changes.
- Slow or live run: repair scope is in-branch fixes to L4, L5, L7 or L9 code only when no locked decision changes, no feature is added and no acceptance rule changes, each with a fail-first test in the owning code's tests. Final proof is the criterion 8 evidence at the final commit. Stand-ins never count.
- Writer and checker share one rule: the first-boot, go-live and client acceptance rules live in `verify-first-boot.ts`, `verify-go-live.ts` and `verify-client-acceptance.ts`. The phase subroutines call them and do not restate them.
- Agent-owned work: the launch is agent-run. The product needs people at three points, none inside criterion 8. The operator creates the per-site GitHub OAuth app at the preflight checkpoint, because GitHub has no API for it. The operator signs in once with GitHub on the domain in `go-live-checks` (editor-access S4 rule). The client accepts the email invite in `client-acceptance`, because no API creates a user without email (editor-access S7). The fixture OAuth app is a human-only prerequisite.
- Secrets in the consumer repo `.env`: per-site names live in the client repo `.env`, per-agency names in the framework `.env`.

## Leaf architecture

### Owned surfaces
- `.claude/extensions/emdash-cms/extension.yaml` and `extension.md`. Phase list, in order:

```yaml
id: emdash-cms
version: "1.0.0"
activation_mode: insert-or-skip
nesting: forbidden
phases:
  - {name: emdash-launch-preflight, skill: dev-build-emdash, route: launch-preflight, checkpoint: true}
  - {name: emdash-convert, skill: dev-build-emdash, route: convert, checkpoint: false}
  - {name: emdash-gate-open, skill: dev-build-emdash, route: gate-open, checkpoint: false}
  - {name: emdash-deploy-prep, skill: dev-cf-workers-deploy, route: prep, scope: prep, checkpoint: true, inputs: {deploy_action: prep, runtime: emdash}}
  - {name: emdash-deploy, skill: dev-cf-workers-deploy, route: bring-up, scope: bring_up, checkpoint: false, inputs: {deploy_action: bring_up, runtime: emdash}}
  - {name: emdash-setup-claim, skill: dev-build-emdash, route: setup-claim, checkpoint: false}
  - {name: emdash-import, skill: dev-build-emdash, route: launch-import, checkpoint: false}
  - {name: emdash-gate-close, skill: dev-build-emdash, route: gate-close, checkpoint: false}
  - {name: emdash-first-boot, skill: dev-build-emdash, route: first-boot, checkpoint: true}
  - {name: emdash-acceptance, skill: dev-build-emdash, route: acceptance, checkpoint: true}
  - {name: emdash-go-live-ready, skill: dev-build-emdash, route: go-live-ready, checkpoint: true}
contributions: []
```

- Blueprints: `extension_points` entries and prose in `.claude/workspaces/website/blueprints/local-business-website.md` (after `site-client-review`), `ecommerce-website.md` and `national-brand-website.md` (after `analytics-apply-execute`), and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (new block, after `analytics-apply-execute`).
- `dev-build-emdash/SKILL.md` route entries and subroutines `subroutines/launch/{launch-preflight,gate-open,setup-claim,launch-import,gate-close,first-boot,acceptance,go-live-ready,go-live-checks,client-acceptance}.md`. The route is `launch-import` because L7 owns `import`.
- Scripts under `.claude/skills/dev-build-emdash/scripts/`:
  - `launch-core.ts`: `runLaunchPreflight`, `openLaunchGate`, `claimSetup`, `runLaunchImport`, `closeLaunchGate`.
  - `setup-claim.playwright.ts`: headless Chromium with the service token in `extraHTTPHeaders` and a CDP virtual authenticator (ctap2, internal, resident key, user verified). In order: `GET /_emdash/api/setup/status`, `POST /_emdash/api/setup` with `includeContent: false`, `POST /_emdash/api/setup/admin` `{email, name}`, `navigator.credentials.create`, `POST /_emdash/api/setup/admin/verify`, `POST /_emdash/api/auth/passkey/options`, `navigator.credentials.get`, `POST /_emdash/api/auth/passkey/verify`, `GET /_emdash/api/auth/me`, `POST /_emdash/api/admin/api-tokens` `{name, scopes: ["admin"]}`, and CDP `WebAuthn.getCredentials`. It writes `EMDASH_TOKEN` and `EMDASH_ADMIN_PASSKEY` to the client `.env`. Trace off, screenshots on.
  - `admin-session.ts`: `openAdminSession(siteUrl: string): Promise<BrowserContext>` restores `EMDASH_ADMIN_PASSKEY` with CDP `WebAuthn.addCredential`, setting `signCount` to the saved count plus 1000 because the server refuses a counter at or below its stored one (editor-access S8), and signs in with the passkey calls above. (A) The first-boot signed-in fetch and the label check use it.
  - `verify-first-boot.ts`: the six checks, plus the collection list, no site URL value in `GET /_emdash/api/settings`, Lens widget absent (`probeReviewWidget(url, "absent")` from `dev-cf-workers-deploy/scripts/deploy-core.ts`), image `public, max-age=3600`, and the admin-signed-in fetch.
  - `run-acceptance.ts`: REST as the admin with `EMDASH_TOKEN`: block edit, add or reorder, image change (`POST /_emdash/api/media`, then the entry `PUT`), hidden draft, publish with warm-page refresh, revert, and the menu-item and site-setting edits through L9's `writeMenuItem` and `writeSiteSetting`, each followed by `proveServedPage` on a page that was `HIT`. It reverts every change.
  - `acceptance-labels.playwright.ts`: the admin-branding 2a label check in the dropdown, selected value and list views, with screenshots and trace on. It signs out at the end.
  - `verify-go-live.ts`: DoH or `--resolve`, no early polling, workers.dev state, sitemap and robots host (reusing `verifyDeployedSitemap` from `deploy-core.ts`), `EMDASH_SITE_URL` evidence, anonymous admin redirect, bearer manifest 200, media 200, purge on the domain through L9, and after the operator's GitHub sign-in one role-50 user with a `github` OAuth account.
  - `verify-client-acceptance.ts`: `sendClientInvite(email: string, siteUrl: string)` through `POST /_emdash/api/auth/invite` `{email, role: 40}`, and the verifier: role 40 and two or more `credentials` from `GET /_emdash/api/admin/users/{id}`, a revision with that user's `authorId` from `GET .../revisions`, and the served page.
- Tests: `.claude/skills/dev-build-emdash/test/{launch-preflight,launch-sequence,first-boot,go-live-checks,client-acceptance}.test.ts`, new cases in `.claude/hooks/tests/extension-selection-flow.test.ts`, and the `test:emdash-launch` script in `package.json`.
- Evidence: `.spec/workspaces/<workspace>/deliverables/development/emdash-launch/<project>/` holds `preflight.json`, `gate.json`, `setup-claim.json`, `first-boot.json`, `acceptance.json`, `go-live-checks.json` and `client-acceptance.json`. The import receipt stays where L7's import script writes it.

### Phase behavior
- `launch-preflight` checks env names, the accepted sender, brand files, that deploy.yaml is not yet `runtime: emdash`, and L4's EmDash preflight. It sets deploy.yaml `review.mode: off` so the static review wrapper is off before `convert`. At the checkpoint it prints the workers.dev callback so the operator creates the GitHub OAuth app and fills `EMDASH_OAUTH_GITHUB_*` in the client `.env`, and it states the verified-email requirement.
- `convert` is L7's route.
- `gate-open` runs before the prep push, because a Builds push deploys. It uses L5's create and read-back and proves the three anonymous 302s on the static Worker.
- `setup-claim` re-proves the gate, then runs `setup-claim.playwright.ts`.
- `launch-import` checks the users list and the manifest, then runs L7's import script with `EMDASH_HEADERS` built from the service token.
- `gate-close` uses L5's delete and list, then proves `SETUP_COMPLETE` and the login redirect.
- `first-boot` runs `verify-first-boot.ts`. Check 1 resolves every ID in `src/emdash/entry-ids.json` on the deployed site. Check 2 is L7's cold crawl of the whole site, so a production launch is the at-size proof (CHART fog rule), and its approved redirect sources cover both EmDash redirects and the Worker table. After check 2, `form-integration` runs its browser check on the Worker preview URL (CHART fog rule). Check 4 uses L9's `applyContentFix`, `publishRevision` and `proveServedPage`. The seo-surfaces 4a signed-in fetch uses `openAdminSession`.
- `acceptance` runs `run-acceptance.ts` and `acceptance-labels.playwright.ts`. It creates no Editor.
- `go-live-ready` asks the operator to confirm the domain callback is on the OAuth app. Then the baseline `deployment-go-live` switches the site (L4).
- `go-live-checks` (on demand, right after go-live): the operator signs in once with GitHub at `https://<domain>/_emdash/admin`, then `verify-go-live.ts` and checks 2 and 3 run on the domain.
- `client-acceptance` (on demand): the agent sends the invite with `sendClientInvite`. The client accepts it from their inbox, registers two passkeys on the domain and publishes one edit. Then `verify-client-acceptance.ts` runs.

### Interfaces consumed
Each owning leaf accepts these in its own brief or design.
- L4 `emdash-deploy-profile`:
  - `runPrep` and `runBringUp` accept `runtime: emdash` as a phase input and rerun on the Worker recorded in deploy.yaml.
  - EmDash prep honors `review.mode: off` and emits no Lens wrapper (deploy-runtime 2a).
  - The EmDash deploy sets `EMDASH_OAUTH_GITHUB_CLIENT_ID` and `EMDASH_OAUTH_GITHUB_CLIENT_SECRET` from the client `.env` with `wrangler secret put`.
  - `runtime: emdash` declares `send_email: [{name: "EMAIL"}]` (deploy-runtime S5 rule).
  - An exported EmDash preflight function (Workers Paid, Images Paid, token permissions).
  - Go-live switches `EMDASH_SITE_URL` and Astro `site` to the domain and records the deployed `EMDASH_SITE_URL` in go-live evidence.
  - deploy.yaml has a `workers_dev` field (unset by default) and the cron schedule.
- L5 `emdash-access-gate`: create, read back, delete and list functions for the Access app, policies and service token on a Worker destination, in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`. Create returns the service token secret in memory only.
- L6 `emdash-kit` (accepted in its design): the GitHub provider, `updateCheck: false`, `admin.footerLabel` and the `cloudflareEmail` slot in the config, `cache-control: no-cache` public pages cached at the edge, the media `public, max-age=3600` middleware rule, and the settings loader that makes the 10 s settings edit hold.
- L7 `emdash-conversion` (accepted in its design): the `convert` and `import` routes, the import script with target URL, `EMDASH_HEADERS` and its receipt, `entry-ids.json`, the entry map, the seed collection slug list, crawl-compare and gates with a base URL and resolve pin, field fixtures, the local EmDash fixture, and the setup seed with no content, redirects or menus.
- L9 `emdash-content-fixes` (accepted in its brief): `applyContentFix`, `publishRevision`, `proveServedPage`, `writeMenuItem` and `writeSiteSetting` from `.claude/skills/dev-build-emdash/scripts/content-update.ts`.

### Interfaces offered
- To L9: criterion 8 is the deployed proof of lock handling, pending client draft and cache purge for L9's functions.
- To L7: `launch-preflight` turns the static review wrapper off before `convert`. `launch-import` runs L7's import against the deployed site with `EMDASH_TOKEN` and `EMDASH_HEADERS`. First boot resolves every `entry-ids.json` ID on the deployed site, which is the live proof of entry IDs kept across import.

### Exclusions
- No new public deploy action. Deploys are L4's prep and bringup reruns.
- No email provider selection. The single `email:deliver` provider selects itself (editor-access S7).
- No throwaway Editor on the deployed site (editor-access S7 rule).
- No client guide. admin-branding 2a's label check runs here, but no leaf writes the guide.
- A later landing offer on an EmDash site never runs this extension (landing-hub 1a). Preflight halts and points to L10.

### Dependencies (blocked-by)
- `emdash-deploy-profile` (L4): the EmDash deploy, preflight, `send_email` binding and go-live switch.
- `emdash-access-gate` (L5): gate calls.
- `emdash-conversion` (L7): skill folder, conversion, import, entry map, crawl and local fixture.
- `emdash-content-fixes` (L9): first-boot check 4 publishes through the content-authority path, and acceptance's menu and setting edits use L9's functions. This is a real code prerequisite, added beyond the approved split.
