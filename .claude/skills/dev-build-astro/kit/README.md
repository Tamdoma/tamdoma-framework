# Astro Development Templates

**Source:** D4 fix from 2024-12-18-astro-development-review.md

This directory contains template files for dev-build-astro skill. Templates ensure consistent, safe project setup without using interactive scaffolding commands.

## Why Templates Instead of Scaffolding

**NEVER use these commands:**
- `npm create astro@latest` - Creates nested project with random name
- `npm init astro` - Same issue
- `npx astro add tailwind` - Interactive, modifies files unexpectedly

**ALWAYS use templates:**
- Read template file with `Read` tool
- Adapt variables/placeholders as needed
- Write to project with `Write` tool

## Template Files

### astro-baseline.mjs

**Purpose:** Single version source for the skill: the tested Astro 7.3.3 baseline (`ASTRO_BASELINE` named export).

**Usage:**
1. Read this file to resolve exact dependency versions and `engines.node`
2. Never substitute installed or latest versions for these values

**When to use:** Setup phase, docs lookups (`version_source: file:`), and any migration that bumps dependencies

### pattern-package.json

**Purpose:** `package.json` template pinned to the `ASTRO_BASELINE` versions (no `^`/`~` ranges, no `latest`)

**Usage:**
1. Read this file
2. Replace `[project-name]` with the actual project name
3. Write to `./package.json` (project root)

**When to use:** Setup phase, once per project; migration engine bumps existing projects to these versions

### astro-config-template.mjs

**Purpose:** Astro configuration file for production builds

**Usage:**
1. Read this file
2. Replace `[PROJECT_NAME]` with actual project name
3. Write to `./astro.config.mjs` (project root)

**When to use:** Setup phase, once per project

### sitemap-finalizer.cjs

**Purpose:** Consumer-local post-build sitemap authority used by the Astro config hook.

**Usage:** Copy `pattern-sitemap-finalizer.cjs` byte-unchanged to `./sitemap-finalizer.cjs` beside `astro.config.mjs`. Do not adapt it; architecture Check 26 enforces exact kit parity and contract version `1.0.0`.

**When to use:** Setup phase and the named sitemap-finalizer migration step.

### site-url.cjs

**Purpose:** Consumer-local site URL resolver called by the Astro config `site:` field. Returns the first non-empty of `process.env.SITE`, `process.env.CF_PAGES_URL`, or `SITE` from loaded env files; throws `SITE_URL_MISSING` when none resolve.

**Usage:** Copy `pattern-site-url.cjs` byte-unchanged to `./site-url.cjs` beside `astro.config.mjs`. Do not adapt it; the architecture site-URL check enforces exact kit parity.

**When to use:** Setup phase and the named site-URL migration step.

### page-url.ts

**Purpose:** Shared canonical, og:url, and twitter:url derivation via `pageUrl`.

**Usage:** Copy `pattern-page-url.ts` byte-unchanged to `./src/scripts/page-url.ts`. Do not adapt it; layouts import it per the layout template.

**When to use:** Setup phase, once per project.

### component-template.astro

**Purpose:** Reusable .astro component structure

**Usage:**
1. Read this file
2. Replace `[COMPONENT_NAME]` with actual name
3. Replace `[PROPS_INTERFACE]` with TypeScript props
4. Replace `[COMPONENT_CONTENT]` with actual markup
5. Write to `./src/components/[ComponentName].astro`

**When to use:** Components phase, for each UI component

### layout-template.astro

**Purpose:** Page layout that mounts the component map's `mount: "layout"` components once, with slots for content

**Usage:**
1. Read this file
2. Replace `[LAYOUT_NAME]` with actual name (e.g., "BaseLayout")
3. Replace `[HEAD_CONTENT]` with meta tags, scripts
4. Replace `[BODY_CONTENT]` with header, footer, nav
5. Write to `./src/layouts/[LayoutName].astro`

**When to use:** Layouts phase, typically 1-3 layouts per project

### asset-base.js

**Purpose:** Prefix-safe URL construction for assets emitted by browser JavaScript.

**Usage:** Copy `pattern-asset-base.js` to `./src/scripts/asset-base.js`. Pass site-root-relative paths without a leading slash to `assetUrl(path)`; do not derive a prefix inside individual components.

**When to use:** Every generated component or runtime module that assigns a local asset URL from JavaScript.

### section-content.ts

**Purpose:** Single normalization pass for derived page data: `normalizePage(data)` returns the `{slug, route, pageType, sections: {<consumer-id>: {…typed props…}}}` envelope with every section entry normalized, so components read typed props (`items`, `stats`, `heading`, `body`, …) directly.

**Usage:** Copy `section-content.ts` to `./src/utils/section-content.ts`. Page files run imported page data through `normalizePage` once and read `page.sections[<consumer-id>]` typed props; never hand-roll alternate entry shapes.

**When to use:** Every page file or component that reads a structured section entry's typed props, item text, or link fields.

### markdown-guard.ts

**Purpose:** `inlineMarkdown(input)` guard for `mdInline()`: returns `marked.parseInline(input)` for inline markdown and throws naming the input when `marked.lexer` reads a block token (blockquote, list, heading, code, table, hr).

**Usage:** Copy `pattern-markdown-guard.ts` byte-unchanged to `./src/utils/markdown-guard.ts`; `src/utils/markdown.ts` `mdInline()` routes through it. Do not adapt it; the architecture check enforces exact kit parity.

**When to use:** Setup phase, once per project.

### page-template.astro

**Purpose:** Route page structure

**Usage:**
1. Read this file
2. Replace `[PAGE_TITLE]` with page title
3. Replace `[LAYOUT_IMPORT]` with correct layout path
4. Replace `[PAGE_CONTENT]` with page-specific content
5. Write to `./src/pages/[route].astro`

**When to use:** Components phase, for each page route

### optimized-image-template.astro

**Purpose:** Image wrapper with sensible defaults for performance

**Features:**
- Local: wraps Astro `<Image>` with automatic srcset width candidates
- Requires ImageMetadata for local sources (enforces dimensions, prevents CLS)
- Remote: accepts an absolute URL with explicit width/height; Shopify CDN
  URLs (cdn.shopify.com or /cdn/shop/ paths) emit `?width=` srcset
  candidates, other hosts emit the URL unchanged. No build-time downloads.
- Default lazy loading for below-fold images
- `priority` prop for LCP images (eager + fetchpriority="high")
- Built-in `decoding="async"`

**Usage:**
1. Read this file
2. Write to `./src/components/shared/OptimizedImage.astro`

**Examples:**
```astro
import OptimizedImage from './OptimizedImage.astro';
import heroImage from '../assets/hero.jpg';
import teamPhoto from '../assets/team.jpg';

<!-- LCP image -->
<OptimizedImage src={heroImage} alt="Hero" priority sizes="100vw" />

<!-- Lazy-loaded image (default) -->
<OptimizedImage src={teamPhoto} alt="Team photo" />

<!-- Remote Shopify CDN image (srcset via ?width= candidates) -->
<OptimizedImage
  src="https://cdn.shopify.com/shop/files/product.jpg?v=1"
  alt="Product"
  width={800}
  height={800}
  sizes="(max-width: 768px) 100vw, 50vw"
/>
```

### button-template.astro

**Purpose:** Accessible button component with semantic color tokens

**Features:**
- Uses `brand.accent` and `brand.on-accent` for guaranteed contrast (≥4.5:1)
- Three variants: primary, secondary, ghost
- Three sizes: sm, md, lg
- Polymorphic: renders as `<a>` when `href` provided
- Focus ring with 3:1 contrast

**Required CSS tokens:**
```css
--color-brand-accent: #0d9488;
--color-brand-accent-hover: #0f766e;
--color-brand-accent-active: #115e59;
--color-brand-on-accent: #ffffff;
--color-brand-tint: #ccfbf1;
```

**Usage:**
1. Read this file
2. Rename component as needed
3. Write to `./src/components/Button.astro`

**Examples:**
```astro
<Button>Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="ghost" href="/about">Ghost Link</Button>
<Button size="lg" disabled>Disabled Large</Button>
```

### env.development / env.example

**Purpose:** Environment-specific site URL configuration

The astro config template uses `loadEnv()` plus platform env vars to resolve `Astro.site` across local development, Cloudflare staging, and production go-live.

| File | Committed? | Purpose |
|------|-----------|---------|
| `.env` | **No** | Secret-holding overrides; no longer receives SITE |
| `.env.production` | Yes | `SITE=<site_url>` written by the build from the handoff |
| `.env.development` | Yes | `SITE=http://localhost:4321` for local dev |
| `.env.example` | Yes | Reference template that explains the full URL strategy |
| `.env.local` | **No** | Local overrides that may contain secrets |

**Build commands per environment:**
- `astro dev` - loads `.env.development` for localhost
- `astro build` on Cloudflare - resolves `CF_PAGES_URL` for preview builds or `SITE` from the dashboard for production
- `astro build` locally - resolves `SITE` from `.env.production`; halts `SITE_URL_MISSING` when no source resolves

**Usage:**
1. Read `kit/pattern-env.development` and `kit/pattern-env.example`
2. Write `.env.development` and `.env.example` to the project root
3. Use `kit/pattern-gitignore` as the env section of the project's `.gitignore` (it also carries the gate-report ignore line)

**Commit policy:** Only URL-only env files are safe to commit. `.env.development` and `.env.example` must not contain secrets.

### Multi-Environment URL Strategy

The config template resolves the site URL in this order:

| Tier | Owner | Source | Purpose |
|------|-------|--------|---------|
| 1 | Platform dashboard | `process.env.SITE` | Explicit override, especially for production go-live |
| 2 | Cloudflare Pages | `process.env.CF_PAGES_URL` | Zero-config staging previews on Cloudflare |
| 3 | Project file | `SITE` from `.env.production` or `.env.development` | Build-provided site URL or localhost for `astro dev` |
| - | `site-url.cjs` | No source resolves | Build halts with `SITE_URL_MISSING` |

**Workflow:**
1. Local dev - `.env.development` provides `http://localhost:4321`
2. Staging on Cloudflare - `CF_PAGES_URL` resolves automatically for preview builds
3. Production go-live - the build writes `.env.production` with `SITE=<site_url>` from the handoff, or set `SITE=https://yourdomain.com` in the hosting dashboard

Workers Builds production bring-up sets `SITE=https://<canonical-host>` on the production build trigger before the first production build. `SITE` is public build-time URL configuration, not a secret.

`CF_PAGES_URL` is Cloudflare-only auto-detection, not a generic staging mechanism. On Vercel and Netlify, set `SITE` in the platform dashboard directly.

### island-component-template.tsx

**Purpose:** React island component for interactive elements

**Usage:**
1. Read this file
2. Replace `[COMPONENT_NAME]` with actual name
3. Replace `[PROPS_INTERFACE]` with TypeScript props
4. Replace `[COMPONENT_JSX]` with React JSX
5. Write to `./src/components/islands/[ComponentName].tsx`

**When to use:** Islands phase, only for components requiring client-side JS

**Client directive:** Use `client:visible` (lazy) unless interactivity is critical, then `client:load`

## Template Adaptation Process

```
1. Read template:
   Read .claude/skills/dev-build-astro/kit/pattern-[template].astro

2. Identify placeholders:
   - [BRACKETED_VALUES] require replacement
   - Comments indicate where to customize

3. Apply project context:
   - Project name
   - Design system tokens
   - Content from writing phase
   - Wireframe structure

4. Write to project:
   Write ./[path]/[filename].[ext]
```

## File Path Resolution

Templates reference relative to skill directory:
```
/.claude/skills/dev-build-astro/kit/
```

Output files go to project root:
```
./astro.config.mjs     (project root)
./src/components/      (components)
./src/layouts/         (layouts)
./src/pages/           (pages)
```

## Heading Level Pattern

Components that render headings should accept a `headingLevel` prop:

```astro
interface Props {
  title: string;
  headingLevel?: 'h2' | 'h3' | 'h4';
}
```

This ensures:
- Pages control the heading outline
- No skipped heading levels (h2 → h4)
- Components are reusable at different depths

**Usage:**
```astro
<!-- Top-level section -->
<FeatureSection title="Features" headingLevel="h2" />

<!-- Nested in another section -->
<FeatureCard title="Card Title" headingLevel="h3" />

<!-- Footer columns -->
<FooterColumn title="Company" headingLevel="h3" />
```

## Validation

After writing files from templates:
1. Verify no `[PLACEHOLDER]` text remains
2. Check TypeScript/JSX syntax with build
3. Validate imports resolve correctly

## EmDash Kit

Patterns and pure modules for EmDash-backed projects (EmDash on Cloudflare Workers). One entry per file under `kit/emdash/` plus the three EmDash scripts. Consumer paths below are relative to the project root. See `libraries/emdash-runtime-guide.md` for when each piece is used.

### emdash/pattern-package.emdash.json

**Purpose:** EmDash dependency block, every pin exact, derived from `EMDASH_BASELINE` plus `astro` from `ASTRO_BASELINE`; `@astrojs/sitemap` is absent (the kit sitemap route owns /sitemap.xml).

**Usage:** Copy to `./package.json` and merge into the project's dependencies/devDependencies.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-emdash-astro-config.mjs

**Purpose:** EmDash Astro config: `output: 'server'` on Cloudflare Workers, edge route caching via the kit cache provider (`src/emdash/cache-provider.ts`, registered under the name `cloudflare`) and `routeRules`, the `emdash()` integration (d1, r2, github auth, cloudflare email, admin branding); no `@astrojs/sitemap`, no sitemap finalizer.

**Usage:** Copy to `./astro.config.mjs`; fill `[EMAIL_FROM]`, `[SITE_NAME]`, `[LOGO_PATH]`, `[FAVICON_PATH]`, `[FOOTER_LABEL]` and add one `routeRules` entry per routable collection URL pattern. [SITE_NAME] fills both the sender name (cloudflareEmail from.name) and the admin siteName.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-live-config.ts

**Purpose:** Live collections config: one `_emdash` live collection via `emdashLoader()`; without it every EmDash loader throws at boot.

**Usage:** Copy byte-unchanged to `./src/live.config.ts`.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-emdash-worker.ts

**Purpose:** Cloudflare Worker entry as a `WorkerEntrypoint` class: kit redirect table checked before the EmDash handler (file-like sources, off-site targets, 410s), `PluginBridge` re-exported; `scheduled` awaits `ctx.exports.default.sweep(cron)` and `sweep` runs EmDash's own `createScheduledHandler()` unchanged through a collecting `waitUntil`, so the sweep reaches the cached pages a direct scheduled invocation cannot; the response wrapper is the one owner of security headers and preview noindex, setting the merged map from `security-headers.json` on every path outside `/_emdash`, the compiled CSP (an upstream CSP on `/_emdash` is kept, the site CSP set there only when the response has none), and `X-Robots-Tag: noindex` on non-canonical hosts.

**Usage:** Copy byte-unchanged to `./src/worker.ts`; reads the conversion-written `./src/emdash/worker-redirects.json`, `./src/emdash/security-headers.json` and `./src/emdash/canonical-host.json`.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-emdash-middleware.ts

**Purpose:** Response middleware: sets `Cache-Control: public, max-age=3600` on image responses under `/_emdash/api/media/file/` and `/_image`, and `Cache-Control: no-store` on 404s. It does not merge security headers; the Worker wrapper owns those.

**Usage:** Copy byte-unchanged to `./src/middleware.ts`.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-emdash-layout.astro

**Purpose:** Base layout: renders the route-resolved `SeoMeta` (canonical, og:url, twitter:url only when `seo.canonical` is set), each `application/ld+json` block captured for the current route, header/footer chrome; never imports EmDash head/body components and never touches the route cache.

**Usage:** Copy to `./src/layouts/BaseLayout.astro`; write-profile inlines the route map into `JSON_LD_BY_ROUTE`, looked up by `Astro.url.pathname` — a route with no entry emits no JSON-LD.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-emdash-sections.astro

**Purpose:** Blocks renderer: maps each stored block's `_type` through the generated `src/emdash/block-registry.ts` with `blockToSectionProps(block)`; renders `hero` through the registry's `"hero"` entry; throws on an unmapped block type.

**Usage:** Copy byte-unchanged to `./src/components/Sections.astro`.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-emdash-image.astro

**Purpose:** Image wrapper over EmDash `<Image>` (`emdash/ui`): stored `ImageValue` (never a media ID), required alt, paired width/height, `priority` for the hero only; unwraps the adapter's `/_image` delivery `src` to its `href` so core transforms it once.

**Usage:** Copy byte-unchanged to `./src/components/EmDashImage.astro`.

**When to use:** EmDash conversion setup, once per project.

### emdash/pattern-emdash-home-route.astro

**Purpose:** Home route `src/pages/index.astro`: loads the recorded home entry, site entry, both menus and settings, tags every cache hint in frontmatter, hands props to the layout.

**Usage:** Copy to `./src/pages/index.astro`; fill `NAV_PANELS` from the source navigation spec.

**When to use:** EmDash conversion, once per project.

### emdash/pattern-emdash-entry-route.astro

**Purpose:** Collection entry route: loads one entry by slug, 404s when missing or when it is the recorded home entry, renders blocks through the registry.

**Usage:** Copy once per routable collection to `./src/pages/<prefix>/[slug].astro` (one level deep as `./src/pages/[slug].astro` when the URL pattern is `/{slug}`, dropping one `../`); fill `[COLLECTION]` and `NAV_PANELS`.

**When to use:** EmDash conversion, once per routable collection.

### emdash/pattern-emdash-rest-route.astro

**Purpose:** Rest route handler for rule-built conversions (sites whose families serve through root `src/pages/[...<param>].astro` files): splits the request path into literal parent and last segment, tries that parent's recorded candidate collections from `route-collections.json` in order with `getEmDashEntry` until one returns an entry, 404s on no hit or the recorded home entry, and renders blocks through the registry.

**Usage:** Copy once to `./src/pages/[...route].astro` on a rule-built conversion; it replaces the per-family entry-route copies and the root `[slug].astro`. Bound non-storefront rest files are removed; a bound storefront rest file stays beside it with `prerender = true`.

**When to use:** EmDash conversion of a rule-built site, once per project.

### emdash/pattern-emdash-offer-route.astro

**Purpose:** Offer route: renders one offer entry resolved through `entryIds.offers[toSchemaSlug(slug)]`.

**Usage:** Copy once per offer to `./src/pages/<offer-slug>.astro`; fill `[OFFER_SLUG]` and `NAV_PANELS`.

**When to use:** EmDash conversion, once per offer.

### emdash/pattern-emdash-offer-variant-route.astro

**Purpose:** Offer-variant route: same offer entry with the approved headline/CTA from `src/offers/<offer-slug>/variants`; unknown variant names 404.

**Usage:** Copy once per offer to `./src/pages/<offer-slug>/v/[variant].astro`; fill `[OFFER_SLUG]` and `NAV_PANELS`.

**When to use:** EmDash conversion, once per offer that carries variants.

### emdash/pattern-emdash-404.astro

**Purpose:** Real-404 page: keeps site chrome, `robots: noindex`, no canonical/og:url/twitter:url.

**Usage:** Copy to `./src/pages/404.astro`; fill `NAV_PANELS`.

**When to use:** EmDash conversion, once per project.

### emdash/pattern-emdash-sitemap-route.ts

**Purpose:** `/sitemap.xml` route: one flat urlset of every published indexable entry of every routable SEO collection plus static code routes, cursor-paged via `getDb()`, tagged with every walked collection's cache hint.

**Usage:** Copy byte-unchanged to `./src/pages/sitemap.xml.ts`; reads `entry-ids.json`, `route-collections.json` and `static-routes.json`.

**When to use:** EmDash conversion, once per project.

### emdash/pattern-emdash-sitemap-collection-route.ts

**Purpose:** Claims `/sitemap-<collection>.xml` and returns 404 so EmDash's per-collection sitemap index is overridden; the kit owns one flat `/sitemap.xml`.

**Usage:** Copy byte-unchanged to `./src/pages/sitemap-[collection].xml.ts`.

**When to use:** EmDash conversion, once per project.

### emdash/cache-provider.ts

**Purpose:** Cache provider registered under the name `cloudflare`: wraps the stock `@astrojs/cloudflare` provider, keeps its `setHeaders`, and on a purge Cloudflare refuses without throwing writes exactly one structured `console.error` with the purged tags and the result's errors; never retries, and a rejecting purge passes through unchanged.

**Usage:** Copy byte-unchanged to `./src/emdash/cache-provider.ts`.

**When to use:** EmDash conversion, once per project.

### emdash/adapters.ts

**Purpose:** EmDash-to-kit contract adapters (`menuToNavigation`, `siteEntryToChrome`, `blockToSectionProps`, `heroFromEntry`): rebuild the static `src/data` shapes kit components take, translate snake_case fields to camelCase props, fold `<field>_alt` siblings into image alt, emit media `src` as the `/_image` delivery URL `/_image?href=<file route>&w=1920&f=webp`.

**Usage:** Copy byte-unchanged to `./src/emdash/adapters.ts`.

**When to use:** EmDash conversion, once per project.

### emdash/site-settings.ts

**Purpose:** Site-settings loader `loadSiteSettings(keys)`: one `getSiteSetting(key)` call per key, returns values plus the `emdash:settings` cache hint; never calls the batch readers.

**Usage:** Copy byte-unchanged to `./src/emdash/site-settings.ts`; routes call `loadSiteSettings([...keys])` and tag the hint.

**When to use:** EmDash conversion, once per project.

### emdash/sitemap-builder.ts

**Purpose:** Pure sitemap assembly: `buildSitemapUrls` (drops drafts/noindex, maps the home ID to `/`, throws `SITEMAP_PARTIAL_WALK` on a short walk), `sitemapCacheHint`, `renderUrlset`.

**Usage:** Copy byte-unchanged to `./src/emdash/sitemap-builder.ts`; consumed by the sitemap route.

**When to use:** EmDash conversion, once per project.

### emdash/schema-slug.ts

**Purpose:** `toSchemaSlug(slug)`: the single URL-slug to schema-slug rule (hyphens become underscores, `^[a-z][a-z0-9_]*$` or `SCHEMA_SLUG_INVALID`).

**Usage:** Copy byte-unchanged to `./src/emdash/schema-slug.ts`.

**When to use:** EmDash conversion, once per project.

### emdash/worker-redirects.ts

**Purpose:** `matchWorkerRedirect(url, table)`: exact source match on the normalized path, query string carried to the destination, 301/302/410.

**Usage:** Copy byte-unchanged to `./src/emdash/worker-redirects.ts`; consumed by the worker pattern.

**When to use:** EmDash conversion, once per project.

### emdash/local-dev.ts

**Purpose:** Local dev runner: pure `renderLocalWranglerConfig({localId, port})` (deployed binding names, local-only resources, `EMDASH_SITE_URL` = local origin) plus effectful `startLocalEmDash` that writes `.emdash/wrangler.local.jsonc` and runs `astro dev` against it.

**Usage:** Copy byte-unchanged to `./src/emdash/local-dev.ts`.

**When to use:** EmDash conversion, once per project; `startLocalEmDash` runs for local dev sessions.

### emdash/block-map.json

**Purpose:** Generated role-to-blockType map: one row per section-shape role (`{ role, blockType, pageFields, fields }`); the conversion reads it to build EmDash block types and page fields.

**Usage:** Regenerate with `scripts/generate-emdash-block-map.ts`; never hand-edit (`--check` enforces parity).

**When to use:** Conversion schema step; regenerated only when the section-shape contract changes.

### emdash/labels/en.json and labels/hr.json

**Purpose:** Flat slug-to-label catalogs the conversion reads for block/field labels, English and Croatian.

**Usage:** Read by the conversion when emitting collection and block-type labels.

**When to use:** Conversion schema step, once per project.

### scripts/generate-emdash-block-map.ts

**Purpose:** Writes `kit/emdash/block-map.json` from `SECTION_SHAPE_VOCABULARY` (sole source), one row per role.

**Usage:** `bun .claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts` to write; `--check` exits non-zero when the committed map drifts.

**When to use:** Regenerate after any section-shape contract change; `--check` in verification.

### scripts/verify-emdash-seed.ts

**Purpose:** Seed-shape checker (`checkSeed`, `checkSelectOptions`) over EmDash seed files.

**Usage:** `bun .claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts <seed.json> --mode setup|fill [--registry <block-registry.ts>]`; exits 1 listing `CODE: detail` per issue.

**When to use:** After generating a setup or fill seed, before applying it.

### scripts/verify-emdash-queries.ts

**Purpose:** Static cache/query checker over an EmDash site's `src/**` (.ts and .astro frontmatter).

**Usage:** `bun .claude/skills/dev-build-astro/scripts/verify-emdash-queries.ts <project-path>`; exits 1 listing `CODE:file:line` per finding.

**When to use:** After writing project routes, before build.

## Existing-site canonical repair

`verify-sitemap.js` finds `SITEMAP_ORIGIN_MISSING` or `SITEMAP_ORIGIN_MALFORMED` on projects built before the canonical URL contract landed: no `dist/.build-origin.json` record was written, so the gate cannot derive the canonical URL each page and `<loc>` must carry. To repair an existing site:

1. Copy `pattern-page-url.ts` byte-unchanged to `./src/scripts/page-url.ts`
2. Move the canonical, `og:url`, and `twitter:url` head tags onto it: the layout derives each tag once through `pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)` and emits them only for indexable routes, matching `pattern-layout-template.astro`
3. Install the `build-origin` integration: copy `pattern-build-origin.cjs` byte-unchanged to `./build-origin.cjs` beside `astro.config.mjs`, then bind it through the `createRequire` block (`const buildOrigin = require('./build-origin.cjs');`) and list `buildOrigin` in `integrations`, matching `pattern-astro-config-template.mjs`. When a build finishes this integration writes the build record the framework's dist-bound verification gates read; a project with no `.build-published.json` is refused `GATE_DIST_ROOT_FOREIGN_BUILD` until the integration is installed and the project rebuilds
4. Rebuild and rerun `bun .claude/skills/dev-build-astro/scripts/verify-sitemap.js <project-path> --dist-root <dist-root>`; the integration writes `.build-origin.json` inside the built root and `.build-published.json` in the project root as `{"site", "base", "format", "trailing_slash", "built_root", "build_id", "built_at", "routes", "csp"}`
