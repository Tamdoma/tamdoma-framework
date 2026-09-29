# EmDash territory map, independent slot B

Research date: 2026-09-29. All file references are relative to `/home/ivan/Work/infra/tamdoma/framework`. All URLs below were read on that date. No other slot's map was read. Research only. No implementation, provider mutation, or operation-proof probe was performed.

## Grounding and source quality

Read the intake, `docs/reference-index.md`, relevant skills/workflow area indexes, and the lessons index. Inspected extension selection, composition, schema, registry, all three existing extension definitions, website/landing-page/satellite blueprint fronts, Astro contracts and batch workers, the three deploy skills, and skill authoring conventions. The EmDash docs index was reviewed, and all 91 English documentation source pages were fetched and scanned from upstream, with focused reading of the relevant guides. Context7 resolved `/emdash-cms/emdash` and returned configuration/deployment examples. Some web-rendered pages failed to fetch, so their primary GitHub source or GitHub API issue bodies were inspected instead. Source URLs on `main` are moving references, not a pinned release contract.

Practitioner synthesis: **Off Walter / Erie Automation** describes a real April 3 Workers deployment and its create-then-publish mistake. That is stronger deployment evidence than a launch announcement, but its manual SQLite-to-D1 recipe and blanket paid-plan claim must not be copied into a September 1.0 implementation without rechecking. **Quang Nguyen / OC WEBFIRM** describes a working plugin and migration experiments, explicitly not a paying-client deployment. His cautious editorial-UX conclusions concern pre-1.0 builds. **Studio Bananas Group** now reports specific white-label gaps on 1.0.1. These sources support a real editor acceptance test and a real Cloudflare probe, not either an unsupported rejection of EmDash or an assumption that “1.0” proves this integration.

- [Off Walter deployment report](https://www.emdash-labs.com/blog/deploying-emdash-to-cloudflare-what-we-learned)
- [Quang Nguyen's evaluation](https://emdashkit.dev/blog/six-weeks-evaluating-emdash-production/)
- [Studio Bananas Group, issue 3599](https://github.com/emdash-cms/emdash/issues/3599)
- [Matt Kane's 1.0 announcement, September 28](https://emdashcms.com/blog/emdash-1-0)
- [Full docs index](https://docs.emdashcms.com/llms.txt)

The operator locks stand: EmDash, Astro frontend, opt-in framework extension, `dev-build-emdash`, approval-only EmDash routines, all content editable, supported admin branding, no commerce implementation, and an epic. The questions below concern delivery choices within those locks.

## Material forks

### F1. Which build families must the first epic actually enable?

- **O1 (recommended):** Honor “ALL” literally: local business, national brand, ecommerce's non-commerce content, advertising landing pages, and satellite-network sites. Keep transaction/catalog ownership outside EmDash. Give satellites an explicit integration leaf because their renderer is different.
- **O2:** Operator explicitly narrows iteration one to the ordinary Astro website and landing-page build families, with satellites held for a later epic. This changes the supplied lock and cannot be silently assumed.

Evidence: `.claude/workspaces/website/blueprints/local-business-website.md:125`, `national-brand-website.md:121`, `ecommerce-website.md:121`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:91`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md:40`. The last uses `dev-render-satellite` and `dev-cf-pages-deploy`, not the ordinary Astro build chain. Ecommerce already includes cart/account/product work (`ecommerce-website.md:633`), so “all content” versus externally owned product data needs an explicit boundary. Technical SEO fixes maintain existing sites, not greenfield site builds. Pitch outputs are presentations despite being deployed as web assets. Do not include those two merely because they call development/deploy skills.

### F2. How does approval select executable EmDash routines?

- **O1 (recommended starting design):** Use extension-owned phases with explicit EmDash routes on `dev-build-emdash` and `dev-build-astro`. A selected extension alone inserts those phases. If this can achieve the complete outcome as a bounded conversion pass, it uses the current mechanism without changing dispatch semantics.
- **O2:** Extend composition with a narrowly specified, validated route contribution for selected extensions. Use it where EmDash must replace a baseline static extraction, assembly, verification, or deploy route. Reject conflicting selections and derive the result on resume.

Evidence: `.claude/docs/extensions.md:37`, `.claude/workflow/orchestrator/extension-composition.md:49`, `.claude/schemas/extension.schema.yaml:95`. Contributions currently merge inputs and validate subroutine names, but do not execute contributed routines. Static `route: emdash` on a baseline phase would load them even when declined. `.claude/skills/dev-build-astro/SKILL.md:333` and `:413` make routes executable contracts. Neither “add a subroutines contribution” nor “teach the agent to notice the flag” fulfills the lock. F3 and F4 decide whether O1 is sufficient. If not, choose O2 openly instead of disguising it as a manifest edit.

### F3. When does CMS modeling and conversion occur in the blueprint?

- **O1 (recommended):** Make the offer at blueprint selection. Settle the model before extraction/assembly, with CMS population and verification after the necessary content artifacts exist. Choose the actual phase placement after F2, including how multiple lifecycle points are represented.
- **O2:** Complete the ordinary static build, then run a self-contained CMS conversion and verification block before deployment. Simpler insertion, but rewrites static data bindings and repeats some build verification.

Evidence: `.claude/skills/admin-select-blueprint/SKILL.md:100` already offers declared extensions. `.claude/skills/admin-select-extensions/SKILL.md:64` refuses selection changes after the attachment boundary. Composition inserts a manifest's complete ordered phase block after one named boundary (`extension-composition.md:17`). There is no documented multi-stage extension lifecycle primitive. Local-business extraction and assembly are split prep/batch/finalize stages (`local-business-website.md:125`); attaching merely after page assembly must account for finalization, forms emission, redirect continuity, and render verification afterward. Do not present adding several disconnected phases as something the existing manifest already does.

### F4. How are CMS sites hosted and deployed?

- **O1 (recommended):** One Astro server-rendered Worker per site, with EmDash admin/API in the same application, D1 and private R2. Add a CMS-specific runtime deployment path that preserves account setup, source-build evidence, review, and domain cutover behavior.
- **O2:** Separate EmDash backend and Astro frontend deployments. This adds authentication, preview, cache, and deployment coordination and needs evidence of the exact supported integration.

Evidence: [Cloudflare deployment](https://docs.emdashcms.com/deployment/cloudflare/) documents server output and runtime bindings. Current `.claude/skills/dev-cf-workers-deploy/SKILL.md:163` is static-assets deployment. Its Lens wrapper delegates to `env.ASSETS.fetch` (`kit/lens-review-worker.mjs:31`), and go-live requires a static-only config (`SKILL.md:245`). `.claude/skills/dev-cf-pages-deploy/SKILL.md:122` also means Workers static assets despite its historical name. Keeping those behaviors unchanged for a CMS Worker would remove or bypass its runtime. A CMS-aware path must retain the Astro/EmDash handler while turning Lens off.

### F5. Does “all content editable” include changing page composition?

- **O1 (recommended):** All copy, images/alt text, links, repeated items, shared content, menus, metadata, and existing content types are editable through meaningful fields. Approved Astro layouts/component structure remain code-owned. Explicitly define page creation permissions in F6.
- **O2:** Editors can also add/remove/reorder supported typed blocks and select approved layouts. This requires block renderer coverage and new composition/fidelity rules.

Evidence: [Page layouts](https://docs.emdashcms.com/guides/page-layouts/) distinguishes template selection from block composition. [Blocks](https://docs.emdashcms.com/guides/blocks/) supports ordered typed/versioned blocks. Framework `.claude/skills/dev-build-astro/kit/contracts.md:9` and `subroutines/phases/page-assembly.md:125` bind content to approved compositions. “Editable” must not be implemented as one unvalidated JSON textarea. The field reference documents no nested repeaters and no references/JSON/nested blocks inside block definitions, so arbitrary framework `blocks[]` cannot simply be copied into EmDash's different block model. [Field types](https://docs.emdashcms.com/reference/field-types/).

### F6. What can editors create, rename, and delete without a code deployment?

- **O1 (recommended):** Editors create entries within approved template families, while special pages such as `/` retain explicit identity and routes. Slug changes and deletion have an agreed redirect/navigation policy. Custom layouts require code changes.
- **O2:** Restrict iteration one to editing the seeded page inventory and existing entries. This is smaller but must be stated because a generic CMS normally implies content creation.

Evidence: `dev-build-astro/subroutines/phases/whole-skill-default.md:159` requires dedicated CUSTOM page files and forbids collapsing them into a generic slug route. [Menus](https://docs.emdashcms.com/guides/menus/) resolves references using collection URL patterns. [Preview](https://docs.emdashcms.com/guides/preview/) has a material ID-versus-slug distinction: the admin preview endpoint substitutes database IDs, not a separate slug. A homepage and nested custom routes need deliberate preview routing, not only a working blog example. Existing `redirect-continuity/extension.yaml:41` emits static `_redirects`, which must be checked against runtime routing before claiming continuity.

### F7. What becomes authoritative after the site is handed over?

- **O1 (recommended):** D1 is the live content authority after initial import. Writer JSON is seed/provenance only. Repeat builds preserve client edits. Schema changes use explicit migrations or supported live schema operations, with reviewed conflict handling.
- **O2:** Repository content stays authoritative, with deliberate one-way synchronization into EmDash. This requires an explicit conflict policy and risks overwriting admin edits.

Evidence: [Schema evolution](https://docs.emdashcms.com/deployment/schema-evolution/) says redeploying a changed seed does not update an existing database. Core migrations, seed/bootstrap, and content-model changes are separate operations. `dev-build-astro/kit/contracts.md:25` currently treats route JSON as the stored content shape. The CMS extension must define the new boundary, including later targeted edits and Lens annotations, rather than retaining two writable authorities.

### F8. How is initial content and local media populated safely?

- **O1 (recommended):** Use declarative schema/bootstrap plus explicit local-file media uploads and supported content lifecycle operations, recording stable source-to-entry/media identities. Re-running setup must detect prior work and preserve edited content.
- **O2:** Publish seed media to a controlled HTTPS staging origin and use a fully declarative seed import. This adds temporary hosting and cleanup.

Evidence: [jimtyrro, issue 3606](https://github.com/emdash-cms/emdash/issues/3606) reports 1.0.1 seed `$media` rejecting localhost and leaving fields unset. The documented CLI supports local uploads. [CLI reference](https://docs.emdashcms.com/reference/cli/) distinguishes create and publish commands. The initial fixture must include local agency/client images, relations, menus, and a homepage, not only text or Unsplash URLs. O1 avoids weakening the SSRF boundary.

### F9. What editor access and recovery experience ships?

- **O1 (recommended):** Client-owned admin, named editor accounts with limited roles, passkeys, and configured transactional email for invitations and recovery. Bootstrap on the intended stable hostname, and verify access there before handoff.
- **O2:** Client identity provider through Cloudflare Access, with explicit role mappings, provisioning, and recovery ownership.

Evidence: [Authentication](https://docs.emdashcms.com/guides/authentication/) and [Email setup](https://docs.emdashcms.com/guides/email/). Native passkey creation needs the designated human's authenticator. Cloudflare email setup requires an accepted sender domain. Account selection already belongs to `dev-cf-workers-setup/SKILL.md:37`, but that does not establish CMS user ownership. Record the human owner and prerequisite before opening a consumer implementation leaf. Credentials must be inventoried, not discovered halfway through deployment.

### F10. How much admin white-labeling is the acceptance requirement?

- **O1 (recommended):** Use supported `admin.logo`, `siteName`, `footerLabel`, and `favicon`, verifying the login page and dashboard. Record upstream setup/welcome gaps without maintaining a private admin fork.
- **O2:** Require consistent branding during setup and first-login welcome too. This needs an upstream fix/version verified to contain it, or an explicitly owned patch and its maintenance cost.

Evidence: [Configuration](https://docs.emdashcms.com/reference/configuration/) exposes those settings separately from public-site branding. [Studio Bananas Group issue 3599](https://github.com/emdash-cms/emdash/issues/3599), open when read, reports login/sidebar/footer working on 1.0.1 but setup and first-login welcome still showing EmDash. The operator's “if supported” lock is already sufficient to include the supported settings. The open fork is whether the two gaps block delivery.

### F11. What publication freshness and preview behavior is promised?

- **O1 (recommended initially):** Runtime content reads, with a stated publish-to-public freshness test and no optional shared full-page cache until correctness is proven. Keep drafts and editor responses private.
- **O2:** Enable object and/or page caches immediately, with explicit invalidation, staleness budget, and logged-in-editor acceptance tests.

Evidence: [Object cache](https://docs.emdashcms.com/deployment/object-cache/) is distinct from full-page caching. The Cloudflare guide warns that Workers Cache may serve anonymous cached pages to logged-in editors and heuristically cache responses without explicit headers. [Configuration](https://docs.emdashcms.com/reference/configuration/) provides toolbar modes. Verify preview tokens, edit mode, publish/unpublish, shared chrome changes, and ordinary anonymous responses under the chosen cache policy. Do not make publishing depend on a hidden site rebuild unless the operator selects that tradeoff.

### F12. Who owns schema changes, updates, backups, and recovery after launch?

- **O1 (recommended):** Agency owns reviewed code/schema changes and a tested recovery procedure. Client owns editorial updates. Use an exact tested package set, restore-capable database backups plus media and runtime keys, and separate preview resources.
- **O2:** Client's technical team receives that ownership and the proven procedure. The same recovery evidence remains required, but responsibility and credentials change.

Evidence: [Backups](https://docs.emdashcms.com/guides/backups/) explicitly says JSON exports cannot restore a site. [Updates](https://docs.emdashcms.com/deployment/updating/) separates package rollback from database recovery. [Core migrations](https://docs.emdashcms.com/deployment/core-migrations/) exposes target fingerprints and migration locking. Do not add a general maintenance platform in this epic. Deliver the minimal operational contract needed to own the CMS being introduced.

## Practitioner questions

- **Q1:** Can the client's actual editor change the homepage hero, service FAQ, staff photo, navigation label, footer contact details, and SEO title without touching code or raw JSON? Can a new editor understand the fields?
- **Q2:** After that edit, can we redeploy, resume an interrupted build, or apply a Lens correction without reverting their work?
- **Q3:** Can they add a new service/location entry, preview it at its actual URL, publish it, and remove it without stale menus, sitemap entries, or broken internal links?
- **Q4:** How does the agency recover if the only passkey is lost or the email sender is unavailable? Who holds the encryption key and account access?
- **Q5:** Is the expected satellite model one independent CMS/database per site, or shared editorial administration? The latter is not implied by this extension and changes isolation and account routing. [Upstream discussion 139](https://github.com/emdash-cms/emdash/discussions/139) includes MattieTK and Matt Kane explaining why their disposable Durable Object demo is not a ready multisite architecture.
- **Q6:** What content volume, publishing frequency, languages, and image sizes must the first proof represent? A five-page English brochure does not establish large-network or translated-route behavior.

## Pitfalls tied to inspected evidence

- **R1:** Validation is not execution. Existing fixture prose even describes appended subroutines, while the current composition contract says route selection governs execution. Test actual injected context for selected, declined, removed-before-attach, and resumed cases. Sources: `fixture-extension-proof/extension.md:64`, `extension-composition.md:58`.
- **R2:** Static-only verification can both reject valid SSR output and miss runtime failures. `dev-build-astro/subroutines/phases/build-verify.md:137` expects generated HTML for every route; `scripts/verify-page-map.js:34` enumerates HTML paths. Add CMS runtime coverage without weakening baseline static checks.
- **R3:** A CMS query alone does not make content editable. Navigation, shared chrome, derived related-page links, image references, and SEO may remain frozen in JSON. `subroutines/phases/page-assembly.md:145` imports generated route projections, and `prep/shared-data-prepass.md` owns shared data. Require a complete source-to-CMS-to-render census.
- **R4:** Batch workers do not inherit arbitrary new parent instructions. `dev-extract-batch/SKILL.md:13` maps `page` to static extraction; `dev-assemble-batch/SKILL.md:24` maps it to static assembly. Their work contracts forbid ad hoc preload. Route/unit mappings, declared reads, and injected libraries must match the selected integration.
- **R5:** React for the admin conflicts with a literal “Svelte-only” interpretation. Keep public islands Svelte while allowing EmDash's required React runtime. `dev-build-astro/SKILL.md:461`; [existing-project guide](https://docs.emdashcms.com/existing-project/). [Issue 3603](https://github.com/emdash-cms/emdash/issues/3603) reports dev-only TypeScript script transform breakage with React on Astro 7.2.0. It is a reproduction target, not proof that the repo's 7.3.3 baseline fails.
- **R6:** The local Node minimum is weaker than EmDash's documented prerequisite: `kit/astro-baseline.mjs` has `>=22.12.0`, while the existing-project guide requires 22.16+. Set the CMS consumer requirement without an unrelated global baseline rewrite.
- **R7:** Framework section `blocks[]`, EmDash typed blocks, and Portable Text are three different contracts. Repeatable section-library content is copied when inserted, not globally linked. [Sections guide](https://docs.emdashcms.com/guides/sections/) recommends widget areas for shared values.
- **R8:** Media can appear correct while image transforms are absent, and exposing the entire R2 bucket can expose backup archives. Inspect generated Worker bindings and verify actual image output and protected prefixes. [Cloudflare deployment](https://docs.emdashcms.com/deployment/cloudflare/), [storage](https://docs.emdashcms.com/deployment/storage/).
- **R9:** Missing Cron wiring breaks scheduled publishing/maintenance. Missing email wiring breaks invitations/recovery. Neither is proved by a homepage returning 200. [Content lifecycle](https://docs.emdashcms.com/reference/content-lifecycle/), [email](https://docs.emdashcms.com/guides/email/).
- **R10:** Seed reapplication and raw SQL shortcuts risk content loss. Use supported schema/content APIs and preserve client changes. [Schema evolution](https://docs.emdashcms.com/deployment/schema-evolution/), [issue 709](https://github.com/emdash-cms/emdash/issues/709), a closed historical report of handcrafted collection tables breaking admin filtering.
- **R11:** Extension order matters around redirects and strategy. All registry definitions were inspected: strategy attaches after info gathering, redirects after assembly, fixture is test-only. Explicitly test CMS with both production extensions. Do not copy their literal `website` paths into the landing-page or satellite workspace.
- **R12:** Context7 can mix current docs with older demo instructions. Its response included automatic migrations from a demo alongside deployment-managed migration examples. Pin versions and choose one actual deployment policy. The 1.0 upgrade guide removes earlier `emdash dev` and auth-secret instructions. [Upgrade guide](https://docs.emdashcms.com/upgrade-to-v1/).

## Proposed epic split by destination

One epic in the registered framework repository. These are independently checkable leaves, not a forced serial chain. Consumer output belongs to skills, not to unsolicited edits in client repos.

| Leaf | Destination and outcome | True dependencies |
|---|---|---|
| L1 | Extension dispatch contract, only if F2 requires it: schemas, composition/resolver/injection path, selected/declined/resume tests. Otherwise omit this leaf. | Settled F2/F3 |
| L2 | New `.claude/skills/dev-build-emdash/`: content model, seed/import identities, media population, admin branding, schema evolution contracts, focused fixtures. Follow `meta-create-skill`, two-segment `emdash/*` routines, route/context/input declarations. | Settled content/ownership forks |
| L3 | Astro CMS routines and batch contracts: live content to typed props, full-content mapping, custom/template routes, shared data, preview, frontend verification and conditional loading. | L2's frozen model/artifact contract; L1 if chosen |
| L4 | `dev-cf-workers-setup` and `dev-cf-workers-deploy`: runtime resources, secrets, Cron/email readiness, source-build deploy, CMS-safe Lens review/go-live, restore proof. | Settled runtime contract; only final smoke requires L2/L3 |
| L5 | Satellite renderer and `dev-cf-pages-deploy` integration, if literal ALL stands: per-site runtime/model/account ownership and unchanged non-CMS path. | F1/Q5 settlement; shared L2/L4 contracts, not their complete implementation |
| L6 | Extension manifest and every eligible blueprint: attach placement, offers, exact target names, phase coverage, coexistence with strategy/redirect extensions. | Referenced skill/routes exist from L2/L3/L4/L5 and L1 if needed |
| L7 | End-to-end acceptance fixture and handoff evidence: homepage plus every supported content shape, real edit/publish/preview/media flow, rerun preservation, recovery, and declined-selection regression. | Integrated L2-L6 |

L2 and L4 can start independently once interface choices are settled. L3 and L5 can develop against frozen fixtures. Do not serialize them merely because they touch a shared skill manifest. Contracts come before extension authoring: `meta-create-extension/SKILL.md:140` routes missing skills and routines to their owning meta skills instead of silently creating them. `meta-update-skill-subroutines/SKILL.md:167` requires explicit inputs, outputs, verification, and context targets. Run relevant skill/dependency generation and contract checks at integration, with baseline failures recorded rather than calling unrelated failures fixed.

## Fog needing focused inspection or measurement

- **G1:** The actual satellite renderer's content/component contract has not been traced far enough to specify the smallest Astro SSR adaptation. The blueprint proves it is a separate family. A promise to support it needs a destination-specific map before a leaf brief.
- **G2:** Representative real composition shapes have not been mapped through EmDash field restrictions. Determine whether typed fields/references suffice or a narrowly scoped custom editor is necessary. A generic JSON editor is not an acceptable implicit answer.
- **G3:** Exact integration of EmDash middleware, existing CSP/analytics/consent/forms, Lens annotation writes, and runtime redirect precedence needs a built fixture. Public/admin layout separation and authenticated responses are the key seams.
- **G4:** Full-content SEO coverage includes titles, social metadata, schema graphs, canonical URLs, and runtime sitemap updates. Inspect the existing SEO producer/consumer boundary before deciding which values are stored versus derived from CMS facts.
- **G5:** No real target account, CMS instance, package lock, or client content inventory was supplied to this peer. Cost/limits, first-admin bootstrap, exact API permissions, provider availability, and release-specific issue reproduction remain unproven. No confirmed production-scale 1.0 practitioner history was found in the reviewed sources.

## External operations requiring real-call proof before leaf handoff

This is a proof inventory, not a claim of execution. The map ran only public documentation/GitHub/Context7 reads. Do not count those as provider deployment evidence. Use the exact project-installed versions, intended identity and target account, smallest disposable resources, and verified cleanup. Record date/version, command or method/path, non-secret identity reference, observed result, cleanup, and limits. A dry run proves only its documented validation property.

- **A1, package/runtime:** Install the chosen compatible EmDash, Cloudflare adapter, React/admin dependencies into a throwaway project with recorded manifest/lock. Run its actual dev/build/preview path on the required Node version. Probe Svelte/public scripts, admin login, and built runtime, not only a compiler check. Prove exact flags before writing them into the skill.
- **A2, Cloudflare provisioning:** Under the future leaf identity, prove D1/R2 creation and deletion, secret installation, required Images/Cron bindings, and the chosen account plan. Candidate documented commands include `wrangler d1 create`, `wrangler r2 bucket create`, `wrangler secret put`, and `wrangler deploy`. Validate the generated adapter config as well as authored config. Reuse the deploy registry's token-env indirection.
- **A3, migrations:** Build the migration artifact, then prove `emdash migrate --status --json`, selected migration mode, target identity/fingerprint handling, and `--check` on disposable D1. Prove interrupted-run behavior if the leaf promises recovery. This is separate from content-model evolution.
- **A4, CMS lifecycle:** Prove intended CLI/API authentication, schema creation, media upload, content create/update/publish/unpublish, menus/settings, preview and cleanup. Candidate CLI operations are documented under [CLI](https://docs.emdashcms.com/reference/cli/). Use `EMDASH_URL` and `EMDASH_TOKEN` rather than secrets in process arguments. If the leaf uses REST or MCP instead, prove those exact methods/tools, not only equivalent CLI behavior.
- **A5, editor access:** Designated owner completes first-admin authentication at the intended hostname. Prove invitation and recovery mail using the chosen sender/provider. Cloudflare Email Sending onboarding and sender acceptance are explicit prerequisites if selected. Cloudflare Access additionally requires the real team domain/audience and role mapping.
- **A6, publish behavior:** On the deployed disposable site, edit homepage/shared chrome/type entry/image in admin, save draft, preview, publish, unpublish, and exercise scheduled publication. Probe anonymous/editor responses, expired or mismatched preview tokens, cache policy, URLs and assets. Restore the test edits afterward.
- **A7, deploy/cutover:** Prove the actual source-build API/CLI path, review-on/off behavior, custom-domain route path and cleanup on a disposable hostname. A static-assets smoke does not prove the SSR deployment. Preserve existing deploy evidence contracts.
- **A8, recovery:** Prove D1 export/import into an empty recovery database or chosen Time Travel recovery, media copy/restore, encryption-key recovery, and matching-code redeployment on a throwaway target. JSON export alone does not satisfy this. Cleanup includes backup artifacts and all test resources.

Credential inventory for the eventual consumer leaf: configured Cloudflare token environment name and account ID, GitHub token variable if the selected source-build provisioning path needs it, `EMDASH_URL`, `EMDASH_TOKEN`, `EMDASH_ENCRYPTION_KEY`, and conditional email/Access/R2-backup credentials. Names from third-party providers must come from the chosen provider contract. Check presence without printing values. Do not invent a universal token or reuse another site's database/media resources for preview.

The highest-impact first round is F1-F4: confirm the build families, executable opt-in mechanism, lifecycle placement, and SSR deployment ownership. Those answers reshape the remaining map.
