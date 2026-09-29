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

**Purpose:** Page layout with slots for content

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

**Purpose:** Single reader for `{shape, content}` section blocks (`sectionParts` / `sectionBody` / `sectionProse` / `itemText` / `firstLink`).

**Usage:** Copy `section-content.ts` to `./src/utils/section-content.ts`. Page files and components read section entries only through its helpers; never hand-parse `block.items`, `block.intro`, or `entry.body`.

**When to use:** Every page file or component that reads a structured section entry's `blocks[]`, item text, or link fields.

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
- Wraps Astro `<Image>` component
- Requires ImageMetadata (enforces dimensions, prevents CLS)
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
| `.env` | **No** | `SITE=<site_url>` written by the build from the handoff |
| `.env.development` | Yes | `SITE=http://localhost:4321` for local dev |
| `.env.example` | Yes | Reference template that explains the full URL strategy |
| `.env.local` | **No** | Local overrides that may contain secrets |

**Build commands per environment:**
- `astro dev` - loads `.env.development` for localhost
- `astro build` on Cloudflare - resolves `CF_PAGES_URL` for preview builds or `SITE` from the dashboard for production
- `astro build` locally - resolves `SITE` from `.env`; halts `SITE_URL_MISSING` when no source resolves

**Usage:**
1. Read `kit/pattern-env.development` and `kit/pattern-env.example`
2. Write `.env.development` and `.env.example` to the project root
3. Use `kit/pattern-gitignore` as the env section of the project's `.gitignore`

**Commit policy:** Only URL-only env files are safe to commit. `.env.development` and `.env.example` must not contain secrets.

### Multi-Environment URL Strategy

The config template resolves the site URL in this order:

| Tier | Owner | Source | Purpose |
|------|-------|--------|---------|
| 1 | Platform dashboard | `process.env.SITE` | Explicit override, especially for production go-live |
| 2 | Cloudflare Pages | `process.env.CF_PAGES_URL` | Zero-config staging previews on Cloudflare |
| 3 | Project file | `SITE` from `.env` or `.env.development` | Build-provided site URL or localhost for `astro dev` |
| - | `site-url.cjs` | No source resolves | Build halts with `SITE_URL_MISSING` |

**Workflow:**
1. Local dev - `.env.development` provides `http://localhost:4321`
2. Staging on Cloudflare - `CF_PAGES_URL` resolves automatically for preview builds
3. Production go-live - the build writes `.env` with `SITE=<site_url>` from the handoff, or set `SITE=https://yourdomain.com` in the hosting dashboard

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

## Existing-site canonical repair

`verify-sitemap.js` finds `SITEMAP_ORIGIN_MISSING` or `SITEMAP_ORIGIN_MALFORMED` on projects built before the canonical URL contract landed: no `dist/.build-origin.json` record was written, so the gate cannot derive the canonical URL each page and `<loc>` must carry. To repair an existing site:

1. Copy `pattern-page-url.ts` byte-unchanged to `./src/scripts/page-url.ts`
2. Move the canonical, `og:url`, and `twitter:url` head tags onto it: the layout derives each tag once through `pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)` and emits them only for indexable routes, matching `pattern-layout-template.astro`
3. Install the `build-origin` integration: copy `pattern-build-origin.cjs` byte-unchanged to `./build-origin.cjs` beside `astro.config.mjs`, then add `import buildOrigin from './build-origin.cjs'` and list `buildOrigin` in `integrations`, matching `pattern-astro-config-template.mjs`
4. Rebuild and rerun `bun .claude/skills/dev-build-astro/scripts/verify-sitemap.js <project-path>`; the integration writes `dist/.build-origin.json` as `{"site", "base"}`
