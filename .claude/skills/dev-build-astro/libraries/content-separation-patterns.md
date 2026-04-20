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
│   ├── services/           # Route family: one file per slug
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
- For dynamic route families (`/services/[slug]/`), one file per slug in a folder.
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
    "backgroundImage": "/images/hero-bg.jpg"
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
      "avatar": "/images/avatars/jane.jpg"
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
    "src": "/images/logo.svg",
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
              { "label": "Plumbing", "href": "/services/plumbing/" },
              { "label": "Electrical", "href": "/services/electrical/" }
            ]
          },
          {
            "header": "Commercial",
            "headerClickable": false,
            "items": [
              { "label": "HVAC", "href": "/services/hvac/" }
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
          { "label": "Plumbing", "href": "/services/plumbing/" },
          { "label": "Electrical", "href": "/services/electrical/" }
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
    "src": "/images/logo.svg",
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

**Usage in [slug].astro:**
```astro
---
import { listServiceSlugs, loadServiceBySlug } from '../../data/services/_registry';

export async function getStaticPaths() {
  return listServiceSlugs().map((slug) => ({ params: { slug } }));
}

const { slug } = Astro.params;
const data = await loadServiceBySlug(slug);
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
