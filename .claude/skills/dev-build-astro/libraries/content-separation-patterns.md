# Content Separation Patterns

## Core Principle

**Content is NEVER inline in components or pages.**

All textual content, links, images, and data are stored in JSON files. Components receive content via props only.

## File Structure

```
src/
├── data/                    # Page content as JSON/TS
│   ├── pages/              # Simple single pages
│   │   ├── home.json       # Home page content
│   │   └── about.json      # About page content
│   ├── services/           # Family data: one file per member
│   │   ├── _types.ts       # Shared types
│   │   ├── _registry.ts    # Slug list + loader via import.meta.glob
│   │   ├── plumbing-repair.ts
│   │   └── drain-cleaning.ts
│   └── shared/             # Shared content
│       ├── navigation.json # Nav links
│       └── footer.json     # Footer content
├── components/             # Presentation only
│   ├── Header.astro
│   ├── HeroSection.astro
│   └── Footer.astro
└── pages/                  # Composition only
    ├── index.astro
    └── about.astro
```

**IMPORTANT: Data Granularity Rules**
- One content file per output page route.
- For dynamic route families (members at their IA routes), one file per slug in a folder.
- NEVER create "template-level" aggregated bundles like `services.json` or `pages.json`.
- NEVER create `index.ts` that re-exports all per-page modules (this re-creates a central bundle).

## JSON Data Structure

### Page Content File

**src/data/home.json:**
```json
{
  "meta": {
    "title": "Home | Acme Corp",
    "description": "Welcome to Acme Corp - Building the future"
  },
  "hero": {
    "headline": "Welcome to Acme Corp",
    "subheadline": "Building the future, one product at a time.",
    "cta": {
      "text": "Get Started",
      "href": "/contact"
    },
    "backgroundImage": "/media/photos/hero-bg.jpg"
  },
  "features": [
    {
      "icon": "rocket",
      "title": "Fast",
      "description": "Lightning-fast performance"
    },
    {
      "icon": "shield",
      "title": "Secure",
      "description": "Enterprise-grade security"
    },
    {
      "icon": "heart",
      "title": "Reliable",
      "description": "99.9% uptime guarantee"
    }
  ],
  "testimonials": [
    {
      "quote": "Acme transformed our business.",
      "author": "Jane Doe",
      "role": "CEO, TechCorp",
      "avatar": "/media/photos/avatars/jane.jpg"
    }
  ],
  "cta": {
    "headline": "Ready to get started?",
    "description": "Join thousands of satisfied customers.",
    "button": {
      "text": "Contact Us",
      "href": "/contact"
    }
  }
}
```

### Shared Content

**src/data/shared/navigation.json:**

When `_navigation-spec.json` is available from compositions, navigation is hierarchical:
```json
{
  "logo": {
    "src": "/media/brand/logo.svg",
    "alt": "Acme Corp"
  },
  "desktop": {
    "items": [
      { "label": "Home", "href": "/", "type": "link" },
      { "label": "About", "href": "/about/", "type": "link" },
      {
        "label": "Services", "href": "/services/", "type": "dropdown",
        "groups": [
          {
            "header": "Residential",
            "headerClickable": false,
            "items": [
              { "label": "Plumbing", "href": "/plumbing/" },
              { "label": "Electrical", "href": "/electrical/" }
            ]
          },
          {
            "header": "Commercial",
            "headerClickable": false,
            "items": [
              { "label": "HVAC", "href": "/hvac/" }
            ]
          }
        ]
      },
      { "label": "Contact", "href": "/contact/", "type": "link" }
    ]
  },
  "mobile": {
    "strategy": "accordion",
    "items": "inherit"
  },
  "footer": {
    "columns": [
      {
        "heading": "Services",
        "links": [
          { "label": "Plumbing", "href": "/plumbing/" },
          { "label": "Electrical", "href": "/electrical/" }
        ]
      },
      {
        "heading": "Company",
        "links": [
          { "label": "About", "href": "/about/" },
          { "label": "Contact", "href": "/contact/" }
        ]
      }
    ]
  },
  "cta": {
    "text": "Get Started",
    "href": "/contact/"
  }
}
```

Fallback (flat) when no `_navigation-spec.json` is available:
```json
{
  "logo": {
    "src": "/media/brand/logo.svg",
    "alt": "Acme Corp"
  },
  "links": [
    { "text": "Home", "href": "/" },
    { "text": "About", "href": "/about" },
    { "text": "Services", "href": "/services" },
    { "text": "Contact", "href": "/contact" }
  ],
  "cta": {
    "text": "Get Started",
    "href": "/contact"
  }
}
```

### Canonical Projection Outputs

Canonical `dataSource` composition sections produce shared datasets from `_navigation-spec.json` during `phases/content-extraction` Step 2.6. They are not writer content and are scoped separately from page-local section data.

| Projection | Source field | Output file | Output shape |
|---|---|---|---|
| `county-grouped-cities` | County-parent `desktop.items[].groups[]`, or county-labeled `footer.columns[]` | `src/data/shared/county-grouped-cities.json` | County groups with city link items, typed against the consuming component Props |
| `flat-link-list` | Extension point only | Not emitted in production | Fixture-only second shape |
| `category-grouped-services` | Extension point only | Not emitted in production | Reserved for a future service-category consumer |

## Component Pattern

Components receive ALL content via props:

**src/components/HeroSection.astro:**
```astro
---
interface Props {
  headline: string;
  subheadline?: string;
  cta?: {
    text: string;
    href: string;
  };
  backgroundImage?: string;
}

const { headline, subheadline, cta, backgroundImage } = Astro.props;
---

<section
  class="hero min-h-screen flex items-center justify-center"
  style={backgroundImage ? `background-image: url(${backgroundImage})` : ''}
>
  <div class="container mx-auto px-4 text-center">
    <h1 class="text-5xl font-bold mb-4">{headline}</h1>
    {subheadline && <p class="text-xl mb-8">{subheadline}</p>}
    {cta && (
      <a href={cta.href} class="btn btn-primary">
        {cta.text}
      </a>
    )}
  </div>
</section>
```

## Page Pattern

Pages import components and data, then compose:

**src/pages/index.astro:**
```astro
---
import Layout from '../layouts/Layout.astro';
import HeroSection from '../components/HeroSection.astro';
import FeaturesGrid from '../components/FeaturesGrid.astro';
import Testimonials from '../components/Testimonials.astro';
import CallToAction from '../components/CallToAction.astro';

// Import page data
import homeData from '../data/home.json';
---

<Layout title={homeData.meta.title} description={homeData.meta.description}>
  <HeroSection {...homeData.hero} />
  <FeaturesGrid items={homeData.features} />
  <Testimonials items={homeData.testimonials} />
  <CallToAction {...homeData.cta} />
</Layout>
```

## Rules

### DO
- Store all content in `src/data/*.json`
- Use TypeScript interfaces for props
- Spread props: `{...data.section}`
- Import JSON at page level
- Pass data down to components

### DON'T
- Hardcode text in components
- Hardcode text in pages
- Import JSON in components (except shared)
- Mix content with presentation

## Benefits

1. **Easy content updates** - Edit JSON, not components
2. **Content reuse** - Same data in multiple places
3. **Type safety** - Props validated at build
4. **CMS-ready** - Replace JSON with API calls
5. **Translation-ready** - Swap JSON files for i18n

## Advanced: Dynamic Imports with import.meta.glob

For dynamic routes, use `import.meta.glob()` to create a module map that loads exactly one file per page:

**src/data/services/_registry.ts:**
```typescript
const modules = import.meta.glob('./*.ts');

export function listServiceSlugs(): string[] {
  return Object.keys(modules)
    .filter((p) => !p.endsWith('/_types.ts') && !p.endsWith('/_registry.ts'))
    .map((p) => p.replace('./', '').replace(/\.ts$/, ''))
    .sort();
}

export async function loadServiceBySlug(slug: string) {
  const key = `./${slug}.ts`;
  const loader = modules[key];
  if (!loader) throw new Error(`Unknown service slug: ${slug}`);
  const mod = await loader();
  return mod.default;
}
```

**Usage in the family's root rest route file (`src/pages/[...service].astro`):**
```astro
---
import { loadServiceBySlug } from '../data/services/_registry';

export function getStaticPaths() {
  // Resolved members at their writer-manifest routes (page-assembly Named Template Types step 2).
  const members = [
    { unit_id: 'plumbing-repair', route: '/plumbing-repair' },
    { unit_id: 'drain-cleaning', route: '/drain-cleaning' },
  ];
  return members.map(({ unit_id, route }) => ({
    params: { service: route.replace(/^\/+|\/+$/g, '') },
    props: { unit_id },
  }));
}

const { unit_id } = Astro.props;
const data = await loadServiceBySlug(unit_id);
---
```

This keeps data split per page and prevents accidental "import everything" bundles.

### Field Completeness Rule (MANDATORY)

Every field defined in a data file (JSON or TypeScript) MUST be rendered by the consuming page. No silent omissions.

**Metadata exclusions:** The following keys are not render-eligible and should be excluded from completeness checks: `meta`, `seo`, `slug`, `title`, `route`, `pageType`, `type`, `rawSections`, `relatedServices`.

**Verification:** After page assembly, enumerate all top-level keys and `sections.*` sub-keys from each data file, subtract metadata keys, and confirm each remaining key appears in the corresponding page's component props or template.

**Nested section bags:** The completeness rule extends to `sections` objects inside data files. When a composition system declares N sections for a page, every section key must resolve to non-null data at build time. An empty or missing section key that silently renders nothing is a completeness violation — treat it the same as a missing top-level field. For `sections` escape-hatch keys, iterate and match by shape as a constrained fallback — do not rely on key-name alias chains.

**Enforcement:** `verify-composition-coverage.js` enforces this in strict mode (zero orphan keys per page). In non-strict mode, orphan keys produce warnings with percentage diagnostics.

### Composition-Data Vocabulary Contract (MANDATORY)

When a project uses composition-driven template pages (dynamic routes with `_compositions.ts` or composition JSON), a **canonical section-to-data-key mapping** must be the single source of truth for data access. Both the page template and the data files consume this mapping. Ad-hoc per-case key lookups in templates are prohibited.

**Contract rules:**

1. **Single source of truth.** Create a `_section-map.ts` module that maps each composition section type to its data accessor. The template imports this map; the data files use the same keys.
2. **No ad-hoc switch/case.** Templates must not use per-case switch statements or fallback chains to look up section data. One map, one lookup.
3. **Canonical key derivation.** Section data keys ARE the metadata section identifiers from wireframes — kebab-case IDs used directly (e.g., `"hero"`, `"service-intro"`, `"faq"`). No heuristic derivation from heading text is needed.
4. **Vocabulary manifest.** When `_vocabulary-manifest.json` exists in the composition output (emitted by the composition validator), use its canonical keys as the authoritative vocabulary. Data files and templates must match these keys exactly.
5. **Nested block structure.** Each section entry contains a `blocks[]` array of content units. Section container components render these blocks as child subcomponents. The data structure supports: `data.sections[sectionId].blocks[]` (CUSTOM) or `data[sectionId].blocks[]` (TEMPLATE).

**Anti-patterns:**

- `Record<string, T>` as the data bag type. This defeats type checking — any key is accepted, so mismatches compile without error. Use discriminated union types or explicit per-category interfaces instead:
  ```typescript
  // BAD: any key accepted, mismatches invisible
  sections: Record<string, ServiceSection>

  // GOOD: only declared keys accepted, mismatches caught at compile time
  interface ServicePageSections {
    hero: HeroSectionData;
    services: ServicesListData;
    faq?: FaqSectionData;  // optional = conditional
  }
  ```

- `as any` casts in template data access. This is a signal that the type contract is broken — the template can't prove the data exists, so it casts away the type system. Fix the type contract instead:
  ```typescript
  // BAD: broken type contract, silent null at runtime
  const heroData = (data.sections as any).hero;

  // GOOD: typed accessor from section map
  import { getSectionData } from '../data/_section-map';
  const heroData = getSectionData(data, 'hero');
  ```

### HTML Content in Data Fields

Data fields that contain markdown or HTML require special handling:

| Field pattern | Contains | Rendering |
|---|---|---|
| `title`, `label`, `name`, `buttonText` | Plain text | `{prop}` |
| `body`, `description`, `text`, `content`, `answer` | Markdown (links, bold, lists) | `set:html={mdInline(prop)}` or `set:html={md(prop)}` |
| `paragraphs[]` | Array of markdown strings | `.map(p => <p set:html={mdInline(p)} />)` |

**Rule:** When adding a new field to a data file, decide at creation time whether it's plain text or markdown. Document this in the data file's TypeScript interface with a JSDoc comment:
```typescript
interface ServiceData {
  title: string;           // Plain text — render with {title}
  /** Markdown — render with set:html={md(body)} */
  body: string;
  /** Markdown — render with set:html={mdInline(p)} */
  paragraphs: string[];
}
```

## Overflow Rendering Pattern

This section owns the detailed overflow and content area class declarations consumed by component/page assembly.

When a section's content is too large to fit gracefully, the overflow goes into a **subsection** below. Subsections are distinct visual regions -- not merged blobs, not unrelated blocks.

- **Every section can have a subsection.** This is expected, designed-for behavior -- not an edge case.
- **Subsections generally use a surface distinct from the parent.** A neighboring declared background or a related transitional color keeps the subsection visually separate; an identical surface can read as an undifferentiated blob.
- **Parent decorative boundaries stay visible.** Do not hide bottom rules/bars when a subsection follows. The boundary marks where the section ends and the subsection begins.
- **OverflowContent is the standard subsection component.** Its `variant` prop controls the subsection background; prefer a variant visually distinct from the parent section's background.
- **Map-driven overflow styling:** When the component map includes a `contentArea.overflow` specification for a component, use those exact classes for the subsection wrapper, container, and content. The component skill owns the visual treatment; the dev skill owns the trigger decision (whether content actually overflows). When `contentArea.overflow` is absent, apply the neighboring-surface guidance above.
- **Overflow threshold:** When `contentArea.maxParagraphs` is set, count paragraphs in the content source. If count exceeds `maxParagraphs`, apply overflow treatment. If not set, use visual judgment (existing behavior).
- **Multi-strategy overflow resolution:** The `contentArea.overflowStrategies` array lists available strategies in priority order. The composition map may override with `section.overflowStrategy`. Resolution order:
  1. If composition section has `overflowStrategy`: use that specific strategy
  2. Else if component has `overflowStrategies`: use `overflowStrategies[0]` (default)
  3. Else: use `"subsection"` (legacy default)
  Available strategies: `"subsection"` (new visual block with `overflow` classes), `"accordion"` (collapsible `<details>` regions), `"readmore"` (truncate with JS toggle).
- **Watch for:** a subsection sharing the same background as its parent with no visible boundary between them reads as an undifferentiated blob.

- **Overflow trigger precedence:**
  1. `section.overflow === false` -> forced off (no overflow regardless of content length)
  2. `section.overflow === true` -> forced on (always overflow regardless of content length)
  3. `contentArea.maxParagraphs != null && paragraphCount > maxParagraphs` -> threshold exceeded
  4. Otherwise -> no overflow

- **Overflow Implementation Pattern:**

  Before splitting, detect content shape:
  - **Prose paragraphs**: Content is markdown text. Split by `\n\n+` boundaries (default path below).
  - **Structured items**: Content is sourced from an array of objects with `title`/`heading` + `description`/`body` fields (e.g., FAQ items, feature lists, category entries). Split by item index, not paragraph boundaries. When `maxParagraphs` is set, interpret the threshold as max visible items (e.g., `maxParagraphs: 6` -> show first 6 items inline, overflow the rest).

  For prose content: split source markdown at paragraph boundaries **before** rendering. Never split post-render HTML -- violates Prohibition 6. Partition arrays of content units (preserving all content), then render each partition through `md()`.

  ```astro
  ---
  // 1. Read threshold + overflow config from component map
  const maxParagraphs = componentMap[componentName]?.contentArea?.maxParagraphs;
  const overflowConfig = componentMap[componentName]?.contentArea?.overflow;
  const strategies = componentMap[componentName]?.contentArea?.overflowStrategies ?? ['subsection'];

  // 2. Fallback classes when component map has no overflow config (neighboring-surface guidance)
  const wrapperCls = overflowConfig?.wrapperClasses ?? 'bg-surface-card py-16';
  const containerCls = overflowConfig?.containerClasses ?? 'max-w-6xl mx-auto px-6';
  const contentCls = overflowConfig?.contentClasses ?? 'prose prose-lg max-w-3xl text-role-body';

  // 3. Read composition overrides (takes precedence per trigger matrix above)
  const forceOverflow = section.overflow; // true | false | undefined
  const strategyOverride = section.overflowStrategy; // string | undefined

  // 4. Split source markdown at paragraph boundaries BEFORE rendering
  const allParagraphs = rawMarkdown.split(/\n\n+/);

  const shouldOverflow =
    forceOverflow === true ||
    (forceOverflow !== false &&
      maxParagraphs != null &&
      allParagraphs.length > maxParagraphs);

  // 5. Partition content units (preserves ALL content -- no truncation)
  //    When forced on (forceOverflow === true) and no threshold set,
  //    split at midpoint so overflow subsection is guaranteed non-empty.
  const splitIndex = shouldOverflow
    ? (maxParagraphs ?? Math.ceil(allParagraphs.length / 2))
    : allParagraphs.length;
  const mainParagraphs = allParagraphs.slice(0, splitIndex);
  const overflowParagraphs = allParagraphs.slice(splitIndex);

  // 6. Resolve strategy: composition override > component default > "subsection"
  const strategy = strategyOverride ?? strategies[0] ?? 'subsection';

  // Section background is three-state: omitted/"" inherits (no class),
  // "<name>" emits bg-surface-<name>, component_owned emits nothing.
  const sectionCls = typeof section.background === 'string' && section.background
    ? `bg-surface-${section.background.replace(/^bg-surface-/, '')}`
    : '';

  // 7. Render each partition through md() separately
  const mainHtml = md(mainParagraphs.join('\n\n'));
  const overflowHtml = overflowParagraphs.length
    ? md(overflowParagraphs.join('\n\n'))
    : '';
  ---

  <!-- 8. Main section renders mainHtml + inline overflow strategies -->
  <section class={`${sectionCls} text-role-body`}>
    <div class="max-w-3xl mx-auto px-6">
      <Fragment set:html={mainHtml} />

      {/* Inline strategies render within the parent section */}
      {overflowHtml && strategy === 'accordion' && (
        <details class="mt-8 border-t pt-4">
          <summary class="cursor-pointer font-medium">Read more</summary>
          <div class={contentCls}>
            <Fragment set:html={overflowHtml} />
          </div>
        </details>
      )}

      {overflowHtml && strategy === 'readmore' && (
        <div data-readmore class="mt-8">
          <div
            id="overflow-content"
            class={`${contentCls} hidden`}
            data-readmore-content
            aria-hidden="true"
          >
            <Fragment set:html={overflowHtml} />
          </div>
          <button
            type="button"
            data-readmore-toggle
            aria-expanded="false"
            aria-controls="overflow-content"
            class="text-role-link font-medium underline"
          >
            Read more
          </button>
        </div>
      )}
    </div>
  </section>

  <!-- 9. Subsection strategy renders as a separate visual block below -->
  {overflowHtml && strategy === 'subsection' && (
    <section class={`${wrapperCls} text-role-body`}>
      <div class={containerCls}>
        <div class={contentCls}>
          <Fragment set:html={overflowHtml} />
        </div>
      </div>
    </section>
  )}
  ```

  Readmore JS contract: the toggle script must flip `aria-expanded` on the button, toggle `aria-hidden` and `hidden` on the content `div`, and update button text between "Read more" / "Show less".

  **Structured content overflow:** When overflow content is structured items (e.g., FAQ items, feature entries -- arrays with `title` + `description` fields), do not flatten to prose paragraphs. Instead, split by item index and render each item preserving its structure:
  - `"accordion"`: Each overflow item becomes a `<details>` element -- item title in `<summary>`, item description/body in the disclosure content. Use the component's typography classes for visual consistency.
  - `"readmore"`: Show first N items inline. Remaining items are hidden behind a toggle. All items use the same item template (title + description markup).
  - `"subsection"`: Render overflow items in a separate visual block using `contentArea.overflow` classes. Items keep their title/description structure -- do not merge into a prose block.

  Notes:
  - Partitioning content-unit arrays with `.slice()` is allowed -- it preserves all content across partitions (no truncation). See Prohibition 6 clarification.
  - `set:html` requires `md()` -- same sanitization invariant as Step 3b.
  - Prefer an overflow wrapper surface distinct from the parent section's. The fallback classes (`bg-surface-card`, semantic role-bearing prose) are a safety net -- component map overflow config should always be preferred.

#### Content Rendering Pattern: `md()` + `contentAreaClasses`

Mode A (composition maps present) uses structured section-ID entries with `blocks[]` and typed props. Mode B (no composition maps) may store raw markdown in `rawSections`. In both modes, markdown-bearing values render via `md()` + `set:html` with `contentAreaClasses`; no intermediate rendering abstraction.

**Required: Create `src/utils/inner-content-styles.ts`:**

```typescript
// src/utils/inner-content-styles.ts
// Tailwind child selectors that counteract Preflight CSS reset on ALL elements md() can produce.
// MUST be applied to every <div set:html={md(...)}> container.

export const contentAreaClasses = [
  'text-role-body',
  // Paragraphs
  '[&>p]:mb-4 [&>p:last-child]:mb-0',
  // Headings
  '[&>h3]:text-xl [&>h3]:font-semibold [&>h3]:mt-6 [&>h3]:mb-3 [&>h3]:text-role-heading',
  '[&>h4]:text-lg [&>h4]:font-semibold [&>h4]:mt-4 [&>h4]:mb-2 [&>h4]:text-role-heading',
  // Lists
  '[&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-4',
  '[&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-4',
  '[&_li]:mb-2',
  // Blockquote
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-role-muted [&>blockquote]:mb-4',
  // Table
  '[&>table]:w-full [&>table]:mb-4 [&_th]:border [&_th]:px-3 [&_th]:py-2 [&_th]:bg-surface-elevated [&_th]:text-role-body [&_td]:border [&_td]:px-3 [&_td]:py-2',
  // Horizontal rule
  '[&>hr]:my-6 [&>hr]:border-border',
  // Links
  '[&_a]:underline [&_a]:text-role-link',
  // Strong
  '[&_strong]:font-semibold',
].join(' ');

// Compact variant for FAQ answers and other tight contexts
export const contentAreaClassesTight = [
  'text-role-body',
  '[&>p]:mb-3 [&>p:last-child]:mb-0',
  '[&>h3]:text-lg [&>h3]:font-semibold [&>h3]:mt-4 [&>h3]:mb-2',
  '[&>h4]:text-base [&>h4]:font-semibold [&>h4]:mt-3 [&>h4]:mb-1',
  '[&>ul]:list-disc [&>ul]:pl-5 [&>ul]:mb-3',
  '[&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:mb-3',
  '[&_li]:mb-1',
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-3 [&>blockquote]:italic [&>blockquote]:text-role-muted [&>blockquote]:mb-3',
  '[&>table]:w-full [&>table]:mb-3 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:px-2 [&_td]:py-1',
  '[&>hr]:my-4 [&>hr]:border-border',
  '[&_a]:underline [&_a]:text-role-link',
  '[&_strong]:font-semibold',
].join(' ');
```

**Required: Add `mdInline()` to `src/utils/markdown.ts`:**

```typescript
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/** Block-level markdown -> sanitized HTML. Produces <p>, <ul>, <h3>, etc. */
export function md(input: string): string {
  const raw = marked.parse(input, { async: false }) as string;
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'width', 'height'],
    },
  });
}

/** Inline markdown -> sanitized HTML. No wrapping <p>. Use inside <li>, <span>, <td>. */
export function mdInline(input: string): string {
  const raw = marked.parseInline(input, { async: false }) as string;
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'width', 'height'],
    },
  });
}
```

**Hard rules:**
1. Every `set:html` receiving a `Markdown`-typed value MUST wrap it in `md()`. No exceptions.
2. Every `<div set:html={md(...)}>` MUST include either the component's `contentArea.proseClasses` from the map OR `contentAreaClasses` as fallback (Tailwind Preflight Antidote). When the component map entry has a `contentArea` field, use its `proseClasses` value. When absent, import and spread `contentAreaClasses`. Never hand-write child selectors inline.
3. NEVER use `<p set:html={md(...)}>` -- `md()` produces `<p>` tags, creating invalid nested `<p><p>...</p></p>`. Always use `<div>`.
4. Use `mdInline()` for inline contexts (`<li>`, `<span>`, `<td>`, inside existing `<p>`) where wrapping `<p>` tags are unwanted.

**Usage -- rendering a section with map-specified prose classes:**
```astro
---
import { md } from '../utils/markdown';

const { service } = Astro.props;
// proseClasses from component map's contentArea.proseClasses
const proseClasses = "prose prose-lg max-w-3xl text-role-body prose-headings:text-role-heading prose-a:text-role-link";
---

{service.rawSections['Service Intro'] && (
  <section class="bg-surface-base text-role-body">
    <h2 class="text-role-heading">{service.serviceIntro.heading}</h2>
    <div class={proseClasses}
         set:html={md(service.rawSections['Service Intro'])} />
  </section>
)}
```

**Usage -- fallback when no `contentArea` in map:**
```astro
---
import { contentAreaClasses } from '../utils/inner-content-styles';
import { md } from '../utils/markdown';

const { service } = Astro.props;
---

{service.rawSections['Service Intro'] && (
  <section class="bg-surface-base text-role-body">
    <h2 class="text-role-heading">{service.serviceIntro.heading}</h2>
    <div class={`max-w-3xl w-full ${contentAreaClasses}`}
         set:html={md(service.rawSections['Service Intro'])} />
  </section>
)}
```

**Usage -- FAQ answers (compact spacing):**
```astro
---
import { contentAreaClassesTight } from '../utils/inner-content-styles';
import { md } from '../utils/markdown';
---

<div class={contentAreaClassesTight} set:html={md(faq.answer)} />
```

**Usage -- list items (inline markdown, no wrapping `<p>`):**
```astro
<ul class="list-disc pl-6">
  {items.map(item => <li set:html={mdInline(item)} />)}
</ul>
```
