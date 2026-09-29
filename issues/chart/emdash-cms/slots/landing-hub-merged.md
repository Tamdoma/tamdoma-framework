This round settles how one client EmDash site holds many landing offers (landing-fleet 1b): how a later offer joins without touching running ones, how offers stay apart in one codebase, and what is shared per client. Paths under `.claude/`, the EmDash clone or `forks/`, read 2026-09-29.

### 1 · How does a later offer join the client's live site?

Landing deliverables are per `[project]` in a named workspace (advertising-landing-page.md:6-9). Extensions can only insert phases, never remove blueprint phases (workflow/orchestrator/extension-composition.md:9), so a later offer still runs the blueprint's deploy, analytics and go-live phases (blueprint:149-175, B). A seed and `site import` run once per site (deployment/cloudflare.mdx:107, C). Entries are created with `POST /_emdash/api/content/{collection}` (api/content/[collection]/index.ts:41-49), and drafts can be viewed through signed preview links (guides/preview.mdx:8-17, B).

Research: better-than-training · sources above, deployment/schema-evolution.mdx:14-21 (a changed seed doesn't migrate a live schema, B), guides/blocks.mdx:178 (`migrateBlocks` for incompatible block changes, C) · both peers use one client repo and a receipt that decides first or later. B adds that the deploy and analytics phases need a join mode too.

- **1a (recommended, A; B,C on the binding and steps)** One client repo at `landing-pages/[client]/`, one `[project]` per offer. The landing blueprint offers two EmDash extensions, and the offer shows the one that fits:
  - **EmDash, new client site**: the first offer. The normal extension, attached after `analytics-apply-execute`.
  - **EmDash, add to client site**: a later offer, shown when the workspace has a hub binding (repo, Worker, domain) and the live site answers `SETUP_COMPLETE`. A missing receipt alone never counts as "first", so a lost file can't re-bootstrap a live site (B).
  - Join-mode inputs reach the blueprint's own deploy phases (B). `deployment-prep` merges the offer's folder into the client repo and keeps the operator push checkpoint. `deployment-bringup` deploys it through Builds on the existing Worker. There's no new Worker, Access gate, setup, import or domain cutover (C).
  - The add-offer extension attaches after `deployment-bringup`. It creates the offer's schema and a draft entry through REST, compares the signed preview against the approved static build, and publishes. Analytics apply and go-live then find the offer live on the client domain. Go-live in join mode only verifies the offer path (B,C).
  - The receipt records each finished step and new ID, so an interrupted run resumes instead of duplicating (B). Running offers are never written, and they get a smoke check after the deploy (B).
- **1b** The operator answers "first or later" at a checkpoint. That's a human step for a fact the receipt already holds (C).
- **1c** Export, add and reimport. Import runs once, and it would overwrite client edits on running offers (C).

Pitfalls: create is a new verb next to content-authority's `PUT` and needs its own probe. A later offer only adds schema. EmDash allows compatible edits to a block type but needs a new version and a migration for incompatible ones (themes/seed-files.mdx:148, guides/blocks.mdx:178), so additive-only keeps running offers out of it (B,C). Two extension ids is the smallest fit for insert-only extensions, not a new mechanism (extension-composition.md:9-22).

### 2 · How do offers stay apart in one codebase?

Each offer has its own design system, components and variant manifest (advertising-landing-page.md:488-492,618-621,766-773). A blocks field lists its allowed block types, and every entry in that collection sees the same list (reference/field-types.mdx:538-576).

- **2a (recommended, A; B,C on folders)** One folder per offer, `src/offers/<slug>/`, with its components, scoped tokens, fonts and manifest. Assets go in `public/offers/<slug>/`. Routes `/<slug>` and `/<slug>/v/<variant>` render the offer's entry (B,C). Each offer is its own EmDash collection with its own block types, so the client sees "Summer Sale" in the sidebar and only that offer's sections in its picker. Adding an offer is additive: new collection, new block types, nothing existing changes (A).
- **2b (C)** Offers are entries in one `pages` collection with shared block types like `hero`, and rendering is picked per offer by path. The picker stays small, but a shared type's fields must fit every offer, and a later offer needing a new field changes a type other offers use.
- **2c (B)** Entries in `pages` with offer-prefixed block types. Clean schemas, but every offer's sections show in every offer's picker.

Pitfalls under 2a (C):
- Each offer collection is a routable collection. The add-offer path enables SEO on it, and the kit sitemap finds collections at request time instead of listing them in code, so a new offer lands in the sitemap and its purge tags.
- Ended offers are set `hidden` (off the sidebar, still reachable by URL and API), and all offers share one sidebar `group` (themes/seed-files.mdx:199-201).

Also: CSS variables, keyframes and font names are namespaced and scoped under the offer's root element, with no global stylesheet beyond the reset (B,C). The comparison checks the new offer's HTML narrowly plus tokens and assets, not byte equality (B).

### 3 · What is shared per client, and what stays per offer?

Research: better-than-training · reference/configuration.mdx:475-503 (one site URL per install), arch-create-analytics-config/SKILL.md:129 and subroutines/apply/execute-api-sequence.md:90-135 (apply writes a per-project desired state and reuses exact names, B,C), dev-build-astro/subroutines/finalize/forms-declaration.md:51-59 (B).

- **3a (recommended, A,B,C on the core)**
  - Per client: landing domain, EmDash site and login, sitemap, redirects, one GTM and GA4 setup.
  - Per offer: its collection, design, variants, conversion events tagged with offer and variant, ad URLs, its disclaimer inside the offer, and its forms declaration with its own provider-key env name, merged into one `forms.yaml` without dropping other offers (B).
  - Privacy policy and consent are shared only when purposes and vendors are identical, and otherwise per offer (B).
  - A client with a website and landing offers gets two EmDash sites on two domains, because one install has one site URL (B,C).
- **3b** Landing offers live inside the website's EmDash site. One login, but the website's sitemap and audits carry ad pages, and two blueprints share one repo (C).
- **3c** A GTM container per offer. Containers multiply, and cross-offer reporting splits (C).

Pitfalls: analytics apply on a shared container must add an offer's tags without removing or reusing another offer's, which today's apply doesn't guarantee (B,C). It needs a join-aware apply and a probe. Ad URLs must be final before analytics planning (B).

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check
- 2a: C accepted collection-per-offer and added its sitemap and sidebar pitfalls. B didn't object.
- 1a changed after the rebuttals: a second extension id attached after `deployment-bringup`, with join-mode inputs on the deploy phases. Extensions can't remove blueprint phases, the operator push checkpoint must stay first, and the offer must exist before analytics and go-live check it. The final check found no remaining defect (B) and fixed the attach point (C).
- 1a is bigger than one extension. Deploy and analytics both gain a join mode. That's the cost of landing-fleet 1b.
- Rebuttals (`landing-hub-rebuttal-{B,C}.md`) corrected: explicit binding plus live setup state (B), block-type edit facts (B), the phase order gap (B), forms keys per offer (B), SEO and sitemap discovery for offer collections, hidden and grouped ended offers (C).
