# Runtime shape

## Question

This round settles the basic shape of an EmDash site: live pages or rebuilt pages, how content moves in, and where the EmDash steps plug into the blueprints. Every later question depends on these answers. Operator input folded in (2026-09-29): transfer must be deterministic to control spend, internal prose (SEO blueprint notes) must stay out, and custom pages get component-shaped fields mapped from Astro components and props.

### 1 · Should pages read EmDash live on every visit, or be rebuilt after each publish, and what caching ships first?

EmDash is built to read content live: the client edits, hits publish, and the next visitor sees it. Rebuilt pages stay static, but publishing then needs a build trigger, queueing, retries and failed-build visibility. Preview can still run as a separate live route (B rebuttal). Build time is unmeasured.

Research: practitioner · Cloudflare Blog team (blog.cloudflare.com/cloudflare-blog-uses-emdash, 2026-08-24), eisenbruch (GH #3143, #3260, #3231), Gohan-mada (#3232), AeroLaunch (2026-09-08), Off Walter (emdash-labs.com, 2026-04-03), all read 2026-09-29 · every live production site is server-rendered, none rebuild on publish; their costs are cold starts (165-346 ms CPU) and database distance · live rendering recommended (A,B,C). Docs deployment/cloudflare.mdx:113-179 · the page cache purges by tag only when each page calls `Astro.cache.set(cacheHint)` and has explicit `routeRules` (C R3), pages with no header are cached about 2 h, editors can get the visitor copy · cache split into 1a vs 1b.

- **1a (recommended, A,C)** Live pages plus the Cloudflare page cache. Every page sets its cache tags and explicit cache rules, checked by the crawl. The Worker is pinned near the database (`placement.mode:"targeted"`, C R2). Faster on low-traffic sites where most visits are cold.
- **1b (B)** Live pages, no page cache and no KV object cache in iteration one. HTML is sent `private, no-store`, including preview and editor responses. Static assets still cache normally. Publish shows on the next request. Page cache is added later, once proven on homepage, chrome, metadata, lists, unpublish and editor responses.
- **1c** Rebuild on publish. Keeps today's static checks and survives a CMS outage, but adds the build trigger, queue, retry and failure path.

Pitfalls: "no cache" must be a sent header, since pages without one get cached anyway; returning browsers can hold a stale page until PR #3528 ships (GH #2883); there is no purge button (GH #2208); static checks that read `dist` HTML need a crawl-based replacement, and the exact list is named in the verification fork.

### 2 · How does content get from the finished static site into EmDash?

The framework already stores each page as ordered sections, one Astro component each, with typed props (kit/contracts.md:9-32, _shared/schemas/section-shape-contract.ts:3-129, 13 roles). Writer notes such as "SEO Principles Applied" and "Handoff Notes" sit below `<!-- METADATA -->` and are already cut out during extraction (write-content/kit/contracts.md:286, content-extraction.md:171, metadata-boundary.json). So `src/data` holds page copy only, plus a known set of internal keys.

Research: better-than-training · EmDash field-types.mdx:530,574-576 (blocks: no reference, json, slug or nested blocks, max 100; repeaters: no Portable Text, no nested repeaters), cli.mdx:82-99 (`emdash seed` writes local SQLite only), cli.mdx:578-640 and guides/site-transfer.mdx:8-10,123,201 (`site export` / `site import --analyze` then `--confirm`, carries content, settings and media bytes into an empty site, resumable, needs an admin token), read 2026-09-29 · B and C independently chose a script, not a model pass, for transfer, and `site import` as the path into the live database (B O2, C). Practitioner Gohan-mada (#3232) lost 57 images in a conversion · rendered-page comparison kept (A,B,C).

- **2a (recommended, A,B,C)** Convert once after the static site passes its checks, with a script:
  1. Each section role maps to one EmDash block type. The fields come from the role's content props. The mapping is a versioned kit table generated from `section-shape-contract.ts`. Only a new, project-specific component needs a model decision, made once and approved at the model checkpoint.
  2. A script reads `src/data` (pages, families, navigation, site chrome, meta) through a fixed allowlist of content fields. Layout and provenance keys never go in: `component`, `sectionId`, `parseStatus`, `shape`, `order`, `background`, image `source`, composition `rationale`, frontmatter, strategy folders and Lens annotations.
  3. The script fills a local EmDash database with local images. The same database is used to crawl and compare every page against the static version.
  4. `emdash site export`, then `site import` into the deployed site, moves content and image files in two digest-checked commands.
  5. Any imported text that does not appear in the static HTML fails the run. That catches internal prose hiding inside an allowed field (A). The run stops for a source fix and never cleans prose by regex or model (B).
- **2b** EmDash-shaped content from extraction onward. Changes the normal build and both batch workers, and needs new extension machinery.

Pitfalls, where the one-to-one component mapping breaks (B,C):
- Repeater rows cannot hold rich text, so FAQ answers, step descriptions and list descriptions become plain text or one block per item.
- Related links, child listings and service-area grids are generated from the page inventory. They stay rendered from menus or queries, not editable blocks.
- Mixed `blocks[]` inside one section flatten into ordered sibling blocks.
- Entry image fields have no alt-text input (GH #2943).
- `site import` needs an empty target and an admin token, so the first admin must exist before import. It also has a 50 MiB upload cap, and users and secrets do not transfer.
- Later framework fixes (apply-change, client-review repairs) assume the old files (separate fork).

### 3 · Where do the EmDash steps plug in, and who creates the first admin?

One extension plugs in at exactly one spot and all its phases run there (phase-actor.ts:412-439). Conversion happens before a deploy and first-boot checks after it. `site import` also needs an admin on the deployed site. The four blueprints share the same deploy block (local-business-website.md:194-228 and equivalents).

Research: better-than-training · extension-verify-gates.test.ts:145-217, extension.schema.yaml (no staged extensions), dev-cf-workers-deploy SKILL.md:143-153, guides/authentication.mdx:23,97-99,303 (passkeys bind to the setup domain; GitHub/Google OAuth can create the first user) · B and C each chose "after deployment-bringup"; A's first map was wrong.

- **3a (recommended, A,B,C)** Plug in after `deployment-bringup` in all four blueprints. The static site deploys to the preview address once, then: design model (checkpoint), build and compare locally, write deploy settings, deploy the EmDash version (checkpoint), agency admin claims setup, `site import`, first-boot checks (checkpoint). Analytics, client review and go-live then run on the EmDash site. Cost: one throwaway static deploy.
- **3b** Two extensions, conversion before deploy and first boot after. No throwaway deploy, but nothing forces the second to follow the first.
- **3c** New "staged extension" support in the framework. Cleanest shape, but new schema, composition and resume rules in this epic.

Sub-choice for 3a, first admin (C R1):
- **3a-i (recommended, C)** The agency admin completes setup on the preview address with GitHub or Google sign-in, which is not domain-bound. They add a passkey after go-live. Needs an OAuth app per site or shared.
- **3a-ii** Setup waits until go-live on the final domain, so content import and client review move after go-live.

Pitfalls: inserted phases load their EmDash route only if the handoff carries `route`; otherwise inject-context.ts:137 fails "phase not found in blueprint" (B,C). Explicit route propagation is enough, which is what the `extension-routing` chart fixes. The redirect extension writes `_redirects` for a static site and is unproven under a live Worker. The setup page is open to the first visitor until claimed.

Reply `1a 2a 3a 3a-i`, or a numbered free-text answer.

### Carries
- Operator 2026-09-29: "satellite websites won't have emdash, so you can cross that immediately."
- Operator 2026-09-29 transfer correction, src/data lock and simplicity constraint: verbatim in `../INTAKE.md`.

## Findings
Challenge check
- Cache (1a vs 1b) is the one open disagreement: A,C say cold starts make no-cache slow on low-traffic sites, B says caching adds stale-page risk before it is proven.
- C argues `site import` makes the throwaway static deploy unnecessary as an image host. 3a still needs it because one extension cannot run at two points.
- B: a TypeScript `string` prop cannot tell plain text, URL or rich text apart, so the mapping must be a declared table, not read from Props types alone. C: the 13 role contracts already declare this. Both agree a novel component needs one approved mapping row.
- A practitioner could argue the content model should be designed during information architecture (2b). The mechanism cannot run it today.

A revision after operator constraint (2026-09-29, simplicity/cost/speed):
- Q1 recommendation moves to 1b plus Worker placement near the database (A,B). Page cache only if a measured cold page is too slow.
- Authority rule proposed: src/data is truth until import; after import EmDash is truth; no sync back. Framework content edits on EmDash sites go through the same mapping script as `emdash content update`. Next fork: content-authority.

- Peer rounds: `../slots/runtime-shape-{B,C}.md`, rebuttals `../slots/runtime-shape-rebuttal-{B,C}.md`, transfer consult `../slots/consult-transfer-{B,C}.md`.
- Presented to the operator as Q1-Q5 on 2026-09-29, with Q4 = sub-choice 3a-i/3a-ii and Q5 = chart split.

## Taken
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
