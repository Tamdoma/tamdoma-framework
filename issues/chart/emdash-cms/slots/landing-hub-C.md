Slot C.

### 1 · First offer vs later offer, and the add-offer path

Deliverables are per `[project]` in the named `landing-pages` workspace (advertising-landing-page.md:6-8). Extensions attach by `after_phase` and `selected_extension_ids` (orchestrator/extension-composition.md:15-22). A seed applies once (deployment/cloudflare.mdx:107). Entries are created with `POST /_emdash/api/content/{collection}` (rest-api.mdx:82, api/content/[collection]/index.ts:41-46), and block types have schema routes (rest-api.mdx:140-145).

- **1a (recommended)** One client repo at `landing-pages/[client]/`, one project per offer. The extension's first phase reads the repo's EmDash receipt (site URL, entry map, import receipt). No receipt means first offer: the normal extension. A receipt means later offer: the same extension skips bringup, setup and import. The add-offer path is: build the offer statically under its path, client review as today, merge and Builds deploy of templates only, the conversion script's create mode `POST`s the one `pages` entry and any new block type, crawl compare of that offer's routes against its static build, publish, sitemap and served-page check. Running offers are never read or written, and the receipt gains the entry ID.
- **1b** The operator answers first or later at a checkpoint. A human step for a fact the receipt holds.
- **1c** Export, add and reimport. Import is once, and it overwrites client edits on running offers.

Pitfalls: `migrateBlocks` touches stored blocks of every entry (guides/blocks.mdx:178), so a later offer adds block types and never edits existing ones. Create is a new verb next to content-authority's `PUT`, a probe with the same token and evidence.

### 2 · Offer isolation in one Astro codebase

Design system, components and the variant manifest are per project (advertising-landing-page.md:488-492,618-621,766-773).

- **2a (recommended)** One folder per offer: `src/offers/[offer]/` holds its components, `tokens.css` scoped under `[data-offer="slug"]` on the page root, and its font load in the offer layout. Routes are `src/pages/[offer]/index.astro` and `[offer]/v/[variant].astro`, both rendering the offer's entry. Shared code is the kit only: block renderer, middleware, sitemap, worker. No global stylesheet beyond the reset.
- **2b** One client design system with offer themes. It breaks the per-project design deliverable and the compare.
- **2c** Hashed CSS modules only. Tokens and fonts leak through `:root`.

Pitfall: the block renderer picks the component set from the entry's path, so a `hero` block type is shared while its rendering is per offer. Fonts load in the offer layout so the font gate still passes per route (verification-gates.md:379-385).

### 3 · Shared per client vs per offer

- **3a (recommended)** Per client: landing domain, EmDash site and login, legal pages, consent, redirects, sitemap, one GTM container, one forms provider key in `forms.yaml`. Per offer: entry, tokens and components, variants, conversion events, ad URLs at `/{offer}` and `/{offer}/v/a`. A client with a website and landing offers gets two EmDash sites on two domains, because one install has one site URL (reference/configuration.mdx:475-503). Editors are invited to both.
- **3b** Landing offers inside the website's EmDash site. One login, but the website sitemap and audit carry ad pages, and two blueprints share one repo.
- **3c** Per-offer forms keys and containers. Keys multiply.

Pitfalls: analytics apply writes a per-project desired state (arch-create-analytics-config/SKILL.md:129), so apply on the shared container must add the offer's tags without removing others, a probe. The consent gate (advertising-landing-page.md:1216) reruns per offer. An offer-specific disclaimer lives in the offer entry, not the shared legal pages.
