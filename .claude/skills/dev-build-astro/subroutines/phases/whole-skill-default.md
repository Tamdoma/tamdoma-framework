---
name: phases/whole-skill-default
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Execute the full dev-build-astro phase sequence when omitted-target local
  planning selects the whole-skill/default path. Bundles orphan phases inline
  and preserves the original monolithic process without sibling dispatch.
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: Where to build the Astro project under the active workspace artifact root
  - key: project_name
    type: string
    description: Project identifier (from blueprint)
  - key: site_url
    type: string
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env as SITE.
  optional:
  - key: mockup_path
    type: path
    description: Path to HTML/Tailwind mockup file(s) to convert
  - key: chosen_variant_path
    type: path
    description: Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority
  - key: design_system_path
    type: path
    description: Path to design system with tokens
  - key: writer_content_path
    type: path
    description: Path to per-page writer deliverables folder (contains manifest.yaml)
  - key: component_map
    type: object
    description: Component map object (output of phases/mockup-analysis; used for subroutine execution)
  - key: analytics_config_path
    type: path
    description: Path to analytics-config.yaml (from arch-create-analytics-config)
  - key: component_library_path
    type: path
    description: Path to design component library HTML (_component-library.html with comp-* IDs). Required when design chain includes design-create-components.
  - key: ia_path
    type: path
    description: Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy.
  - key: meta_mapping_path
    type: path
    description: Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)
  - key: media_manifest_path
    type: path
    description: Path to media manifest JSON mapping photos to pages/sections
  - key: media_manifest_mode
    type: enum
    values:
    - auto
    - require
    - skip
    description: Controls behavior when media_manifest_path is absent. 'auto' (default) generates manifest from photos via shared resolver; 'require' halts; 'skip' allows build without photos
  - key: media_path
    type: path
    description: Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by auto-mode manifest generation in Phase 4D.
  - key: image_slots_path
    type: path
    description: 'Satellite-network only: path to the project''s 06-images/ directory for image-manifest-v1 slot wiring.'
  - key: team_data_path
    type: path
    description: Path to structured team JSON with provider-location assignments
  - key: annotations_path
    type: path
    description: Durable Lens annotation snapshot for a built-site review fix round.
  - key: business_data_path
    type: path
    description: Path to /.spec/shared/business/ for domain knowledge discovery.
  variants:
  - when:
      blueprint:
      - local-business-website
      - national-brand-website
      - ecommerce-website
    required:
    - key: component_library_path
      type: path
      description: Path to component library from design-create-components
    - key: composition_maps_path
      type: path
      description: Path to composition maps from design-create-compositions
    - key: writer_content_path
      type: path
      description: Path to writer deliverables folder
    - key: analytics_config_path
      type: path
      description: Path to analytics-config.yaml from arch-create-analytics-config
outputs:
  - key: project_path
    type: path
    description: "Astro project path"
  - key: execution_log
    type: path
    description: "Execution log written to handoff output path"
---

# Subroutine: phases/whole-skill-default

## Purpose

Run the full dev-build-astro sequence for a broad build objective. This is a leaf-static executable subroutine: it does not declare a selected-target array and does not invoke sibling subroutines through Agent.

## Bundled Phase Order

Documentation only; execute the process below inline.

1. Startup and handoff loading
2. Environment check
3. Setup
4. Mockup and component-library analysis
5. Composition resolution
6. Content extraction, media integration, image-prop wiring, and team data integration
7. Tailwind, content collections, components, fidelity, layouts, islands, pages
8. Middleware, SEO, optimization, testing, build, verification, documentation
9. Post-execution architecture verification and handoff logging

## Process

### Development Sub-Phase DAG

```
5.0 Config/foundation (static-first default)
  |
  v
5.1a Schema definition (template-type collections only; CUSTOM pages use plain JSON)
  |
  +--> 5.1b Data extraction
  |      |
  |      v
  |    5.1c Media asset integration
  |      |
  |      v
  |    5.1d Image prop wiring (single-writer; reads Phase 3B component map)
  |
  +--> 5.2 Component build
  |
  v
5.2.5 Plugin dependency setup (single-writer)
  |
  v (barrier)
5.3 Page assembly
  |
  v
5.4 Polish/verification
```

**pageType Branching:**
- `CUSTOM` pages -> read composition JSON from `composition_maps_path/custom/[slug].json`, use specified components in specified order. **Each CUSTOM page gets its own `.astro` file.**
- Named template types -> read template composition from `composition_maps_path/templates/[type].json`, use `[slug].astro` with Content Collections
- `SECONDARY` pages -> prose wrapper (minimal chrome + markdown content)

> **VIOLATION: CUSTOM pages in slug routes.** NEVER use `[slug].astro` or `[...slug].astro` for CUSTOM pages. Each CUSTOM page has a unique composition and MUST receive a dedicated page file. Collapsing CUSTOM pages into a shared dynamic route causes data key mismatches, empty sections, and rendering failures. See the Page File Strategy Gate in the [page-assembly subroutine](page-assembly.md). Enforced by Check 18 in the architecture verifier.

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Business Data Discovery -- *Required so built pages reference real media assets instead of missing or placeholder paths*

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../../../_shared/business-data-discovery.md).

**Data categories for this skill:** `media/MEDIA-INDEX`, `media/photos`

Skip any categories already provided via explicit handoff inputs.

### Phase 1: Environment Check

Validate project state before any operations:

**output_path Resolution (BLOCKING):**
1. Require the resolved `output_path` supplied by the handoff.
2. Verify sentinel folders exist at the repository root:
   - `.spec/` must exist
   - `.claude/` must exist
   - If missing -> WARN and confirm with user

**package.json Compatibility Check:**
- If root has existing `package.json` with `"type": "commonjs"`:
  - Do NOT change to `"type": "module"`
  - Astro works fine with `.mjs` config files
  - Merge dependencies without changing module type

**Scripts Block Enforcement:**
- Read `<output_path>/package.json` and check for `scripts.dev`, `scripts.build`, `scripts.preview`
- Only apply when `astro` is in `dependencies` or `devDependencies`
- If any are missing, merge defaults: `"dev": "astro dev"`, `"build": "astro build"`, `"preview": "astro preview"`
- Do NOT overwrite existing scripts with the same key

**Project State Validation:**
1. Check working directory (not nested)
2. Check for existing `package.json` with "astro" dependency
3. Check for existing `astro.config.mjs`
4. Check for existing `src/` directory

**Decision Logic:**
- NO project: Proceed to `setup`
- Config exists: Run the named sitemap finalizer and site URL migrations in `environment-check.md`; start at `tailwind` only after they pass
- src/ exists: Start at `mockup_analysis`
- Pages exist: Start at `optimize`

**BLOCKING:** If project exists, NEVER run `npm create astro@latest`.

### Documentation Lookup

When uncertain about Astro APIs, configuration, or patterns:
- Invoke subroutine: connectors/context7
  - library: astro
  - query: <topic>
  - version: <ASTRO_BASELINE.astro from ../../kit/astro-baseline.mjs>
- Use official docs to verify config syntax and API behavior
- Do NOT guess or rely on potentially outdated training knowledge

### Phase 2: Setup

Create project structure manually (no interactive wizards):

```
[output_path]/
|-- src/
|   |-- components/     # Astro components
|   |-- layouts/        # Page layouts
|   |-- pages/          # Route files
|   |-- data/           # JSON content files
|   |-- content/        # Content Collections
|   \-- styles/         # Global CSS
|-- public/             # Static assets
|-- astro.config.mjs    # Configuration
|-- site-url.cjs        # Site URL resolver (byte-equal to kit pattern)
|-- page-map-writer.cjs # Page map writer (byte-equal to kit pattern)
|-- .env                # Build-provided SITE=<site_url> (gitignored)
|-- .env.development    # Dev environment (SITE=http://localhost:4321)
|-- .env.example        # Environment template for reference
|-- tailwind.config.mjs # Tailwind config
\-- package.json        # Dependencies
```

**Use templates:** Load `../../kit/pattern-astro-config-template.mjs` and copy `../../kit/pattern-sitemap-finalizer.cjs` byte-unchanged to `[output_path]/sitemap-finalizer.cjs`. Copy `../../kit/pattern-site-url.cjs` byte-unchanged to `[output_path]/site-url.cjs` beside `astro.config.mjs`. Copy `../../kit/pattern-page-map-writer.cjs` byte-unchanged to `[output_path]/page-map-writer.cjs` beside `astro.config.mjs`; the config's `page-map` integration imports it, so `astro dev` breaks when the file is absent. Copy `../../kit/pattern-build-origin.cjs` byte-unchanged to `[output_path]/build-origin.cjs` beside `astro.config.mjs`; the config's `build-origin` integration imports it and it writes `dist/.build-origin.json`. Copy `../../kit/pattern-page-url.ts` byte-unchanged to `[output_path]/src/scripts/page-url.ts`.

**Create package.json from the manifest template:** Read `../../kit/pattern-package.json`, replace `[project-name]`, and write to `[output_path]/package.json`. Its versions are the `ASTRO_BASELINE` pin; do not install dependencies ad-hoc with different versions.

**Create `.env` files:** Copy from `../../kit/pattern-env.development` and `../../kit/pattern-env.example`. Write `[output_path]/.env` containing `SITE=<site_url>` so the handoff-provided site URL reaches `astro build`; `.env` is gitignored by `pattern-gitignore` and the handoff stays the authority.

**Gitignore:** Use `../../kit/pattern-gitignore` as the env section of the project's `.gitignore`.

**Production override:** For Cloudflare Pages production, add `SITE=https://yourdomain.com` in the dashboard. On other platforms, set `SITE` in their env vars UI.

### Phase 3: Mockup Analysis (CRITICAL)

When `mockup_path` is provided, perform a lossless translation from mockup HTML -> Astro components.

1. **Create a component map (1:1 with mockup sections)**
   - Each `<header>`, top-level `<section>`, and `<footer>` becomes exactly one `.astro` component.
   - Do not merge/split/reorder sections unless the mockup does.
   - `<header>` -> Header.astro
   - `<section>` with class/id -> SectionName.astro
   - `<footer>` -> Footer.astro
   - Repeated patterns -> Card.astro, Feature.astro

2. **Document component boundaries**
   ```
   mockup.html sections:
   - header.navbar -> Header.astro
   - section.hero -> HeroSection.astro
   - section.features -> FeaturesGrid.astro
   - section.testimonials -> Testimonials.astro
   - section.cta -> CallToAction.astro
   - footer -> Footer.astro
   ```

3. **Identify props (ONLY where the mockup contains literal content)**
   - Text nodes -> string props (verbatim)
   - Repeated blocks -> array props (rendered HTML must remain identical)
   - Links -> href + label props
   - Images -> src + alt props

**Non-negotiable:** component output must match the mockup section when props contain the mockup strings/urls.

**Reference:** `../../libraries/mockup-to-components-guide.md`

### Phase 3B: Component Library Analysis (when `component_library_path` provided)

When `component_library_path` is provided, perform a component-level cross-reference before content extraction.

1. **Parse component library** -- extract all `comp-*` sections from the HTML
2. **Read component map** -- load `_component-map.json` if co-located with the library
3. **Gap analysis** -- for each `comp-*` entry:
   - Extract canonical HTML markup (tag structure, class strings, element hierarchy)
   - Compare against existing `.astro` components (if any)
   - Flag gaps: components in library with no Astro counterpart (`needs-creation`)
   - Flag drift: Astro components whose markup diverges from library definition
4. **Output component gap report** -- list of matched/inline/needs-creation/drift items
5. **Authority split:** `composition_maps_path` defines page-level composition; component library defines component internals. If they disagree on a component's internal structure, the **component library wins**

**When `component_library_path` is not provided:**
- If the design chain includes `design-create-components` output (handoff contains `design_create_components` origin or components folder contains `_component-library.html`): **FAIL FAST** -- auto-discover `component_library_path` from the components output folder. If `_component-library.html` is not found, halt with `HALT: MISSING_INPUT: [component_library_path]`. The component library is required for design->dev chain integrity.
- For standalone/legacy mockup-only workflows: Skip this phase entirely. The existing workflow continues unchanged.

**Reference:** `component-library-analysis.md`

### Phase 3C: Page Composition Resolution

When `composition_maps_path` is provided, use the composition map JSON files as the primary authority for page assembly:

1. **Read composition entries** -- for CUSTOM pages, read `composition_maps_path/custom/[slug].json` (schema: `composition-v1`); for template-type pages, read `composition_maps_path/templates/[type].json` (schema: `template-composition-v1`). Extract `bodyBackground`, `svgSymbols`, `globalDecorations`, `pages`, and `sections`.
2. **Map routes to templates** -- for each output route, look up the IA template type and find its composition entry. The `pages` array confirms which slugs use which template.
3. **Apply chrome zones** (template compositions only) -- render `chrome.header`, `chrome.footer`, `chrome.breadcrumbs`, and `chrome.sidebar` (when non-null) from the template composition. CUSTOM pages define their own header/footer as section entries.
4. **Apply section order** -- render sections in the exact order specified by the `sections` array (for templates: `contentArea.sections`). Each section entry specifies: `component` (the `comp-*` ID to render), `background` (exactly one semantic `bg-surface-base|card|elevated` contrast carrier, or inherited from the body), `decorations` (adjacent elements), and `wrapper` (layout pattern). Text descendants consume only the paired `text-role-*` values from `tokens.yaml`.
5. **Apply page-level styling** -- use the single semantic `bodyBackground` surface for the page wrapper, include SVG symbols from `svgSymbols`, and render global decorations from `globalDecorations`. Decorations never replace the semantic contrast carrier; image/gradient text surfaces require the design-system scrim.

**Fallback:** When `composition_maps_path` is absent and `mockup_path` is provided, fall back to the `mockup_path` workflow for page composition. For standalone/legacy mockup-only workflows, skip this phase entirely. **For website blueprint flows (local-business, national-brand, ecommerce), `composition_maps_path` is mandatory -- the orchestrator must provide it and the state machine enforces it at the `page_assembly` gate.**

**Content Extraction Integration:** When `composition_maps_path` is present, the composition-driven extraction path (Mode A in `content-extraction.md`) uses the composition's `content_source` and `content_mapping` fields to produce structured data files that align with component Props. See `content-extraction.md` for the authoritative specification and `../../kit/contracts.md` for the component-to-parser registry and output schema.

### Phase 4: Content Extraction

Extract all content from mockup to JSON data files:

**src/data/home.json:**
```json
{
  "hero": {
    "headline": "[from mockup]",
    "subheadline": "[from mockup]",
    "cta": { "text": "[from mockup]", "href": "/contact" }
  },
  "features": [
    { "title": "[from mockup]", "description": "[from mockup]", "icon": "star" }
  ]
}
```

**Rules:**
- One content file per output page route.
- Use `src/data/pages/<routeKey>.json` for simple single pages (home/about/contact).
- Use `src/data/<family>/<slug>.{ts,json}` for route families (services/locations/articles).
- Shared/global content may live under `src/data/shared/*` (nav/footer/etc).
- Structure matches component props.
- No hardcoded text in components.
- Copy content verbatim from the mockup (no paraphrasing; preserve casing/punctuation).
- If the mockup contains inline markup (`<strong>`, `<br/>`, etc.), keep it in the string and render with `set:html`.

**Reference:** `../../libraries/content-separation-patterns.md`

### Phase 4C: Writer Content Integration

> **Precedence:** When `composition_maps_path` is provided, the composition-aware extraction in `content-extraction.md` (Mode A) is the authoritative specification. The utilities below (`parseAllSections()`, `stripWriterMetadata()`, `parseFaqs()`, `parseTable()`) apply to all extraction modes. The Section-to-Storage Mapping and heading-only typed fields below apply ONLY to the legacy non-composition path (Mode B). When compositions are available, the subroutine's composition-driven extraction produces the authoritative data shape -- see also `../../kit/contracts.md` for the component-to-parser registry and output schema.

**Authority Model:**
- If `composition_maps_path` is present: canonical for page structure (section order, backgrounds, decorations) for each page/template type.
- If `composition_maps_path` is absent and `mockup_path` is provided: `mockup_path` is fallback canonical UI reference for that page.
- If both `composition_maps_path` and `mockup_path` are absent: writer deliverables are the canonical content source.
- In all cases, writer deliverables remain source of truth for authored copy and must not be silently contradicted by stale UI artifacts.

**REQUIRED for local-business-website blueprint** when `writer_content_path` is provided.

#### Step 1: Verify Writer Deliverables

1. Check `writer_content_path` exists
2. Read `manifest.yaml` from writer_content_path
3. Verify manifest status is "complete"
4. Count pages listed in manifest

**If manifest missing or incomplete:** HALT with message to orchestrator.

#### Step 2: Scan Content Structure

1. Read `manifest.yaml` and treat it as the single source of truth
2. For each `pages[]` entry:
   - Resolve the page markdown path: `writer_content_path + pages[].path`
   - Require `pages[].route` OR frontmatter `route` (do not infer routes from folder names)
   - Record `slug`, `page_type`, `route`, and absolute markdown path
3. Process *all* pages in the manifest, regardless of `page_type`

**Example manifest entry:**
```yaml
pages:
  - slug: exhaust-fan-installation
    path: service-pages/exhaust-fan-installation.md
    page_type: service
    route: /services/exhaust-fan-installation/
    status: complete
```

#### Step 3: Parse Markdown Sections

For each page markdown file (ALL page types):
1. Parse YAML frontmatter (extract `page_type`, `slug`, `route`, etc.)
2. Parse *every* section block that matches: `### <Section Name> Section`
3. Store results in a generic `sections` map so unknown/new page types are not dropped

**Parsing Logic:**

```typescript
function parseAllSections(markdownBody: string): Record<string, string> {
  const sectionHeader = /^###\s+(.+?)\s+Section\s*$/gm;
  const matches: Array<{ name: string; index: number }> = [];

  let m: RegExpExecArray | null;
  while ((m = sectionHeader.exec(markdownBody)) !== null) {
    matches.push({ name: m[1].trim(), index: m.index });
  }

  const sections: Record<string, string> = {};
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : markdownBody.length;
    const block = markdownBody.slice(start, end);
    const headerLineEnd = block.indexOf('\n');
    const withoutHeader = headerLineEnd >= 0 ? block.slice(headerLineEnd + 1) : '';
    const cleaned = withoutHeader.replace(/\n---\n\s*$/s, '').trim();
    sections[matches[i].name] = cleaned;
  }
  return sections;
}

// Pre-processing: strip writer metadata before section parsing
// Heading patterns sourced from /.claude/skills/_shared/constants/metadata-boundary.json
function stripWriterMetadata(markdownBody: string): string {
  // Primary: truncate at <!-- METADATA --> delimiter
  const delimiterIndex = markdownBody.indexOf('<!-- METADATA -->');
  if (delimiterIndex !== -1) {
    return markdownBody.slice(0, delimiterIndex);
  }
  // Fallback: truncate at first writer-internal heading
  const metaHeading = /^##\s+(SEO Principles|Handoff Notes|Writing Notes)/im;
  const match = metaHeading.exec(markdownBody);
  if (match) {
    return markdownBody.slice(0, match.index);
  }
  return markdownBody;
}

function parseTable(section: string): Array<Record<string, string>> {
  const lines = section.split('\n').filter(l => l.startsWith('|'));
  if (lines.length < 3) return []; // Need header, separator, at least one row
  const headers = lines[0].split('|').filter(Boolean).map(h => h.trim());
  return lines.slice(2).map(line => {
    const cells = line.split('|').filter(Boolean).map(c => c.trim());
    return Object.fromEntries(headers.map((h, i) => [h, cells[i] || '']));
  });
}

function parseFaqs(section: string): Array<{question: string, answer: string}> {
  const faqs = [];
  const regex = /\*\*([^*]+)\?\*\*\n([\s\S]*?)(?=\n\*\*|\n---|\n##|$)/g;
  let match;
  while ((match = regex.exec(section)) !== null) {
    faqs.push({ question: match[1].trim() + '?', answer: match[2].trim() });
  }
  return faqs;
}
```

**Output Rule (mode-aware):**
- **Mode A (composition maps present):** Use section-marker IDs as canonical keys and emit structured entries only (`sectionId`, `parseStatus: "structured"`, `component`, `blocks[]`) per `content-extraction.md` and `../../kit/contracts.md`.
- **Mode B (no composition maps):** Legacy extraction may persist `rawSections` for non-composition flows.
- Never mix Mode A and Mode B contracts in a single page output. In Mode A, do not emit `sourceRawKey` or `parseStatus: "fallback"`.

**Pre-processing:** Before parsing content in either mode, apply the writer metadata boundary rule (`<!-- METADATA -->`) so writer-internal metadata never enters renderable content.

#### Step 3A: Composition-Aware Structured Extraction

This skill intentionally defers detailed extraction behavior to:
- `content-extraction.md` (authoritative Mode A flow)
- `../../kit/contracts.md` (authoritative composition-data schema)

If any inline guidance conflicts with those files, the subroutine + kit contracts take precedence.

#### Step 3b: Convert Markdown to HTML

All `Markdown`-typed values in data files will be rendered via Astro's `set:html` directive, which is a **raw DOM sink** (no escaping, no sanitization). Raw markdown (e.g., `## Heading`, `**bold**`) passes through literally as plain text.

**Required: Install markdown + sanitizer:**
```bash
npm install marked sanitize-html
# or: npm install marked isomorphic-dompurify
```

**Required: Create `src/utils/markdown.ts`:**
```typescript
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/**
 * Convert markdown to sanitized HTML.
 * MUST be used for every Markdown value before set:html.
 */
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
```

**Hard rule:** `md()` MUST sanitize output. `set:html` is a raw DOM sink -- unsanitized HTML creates XSS vectors.

**Two valid approaches:**
1. **Build-time** (recommended): Call `md()` in the page/component frontmatter, pass HTML strings to `set:html`. Zero runtime cost.
2. **Render-time**: Call `md()` inline in the template expression. Simpler but runs on every render.

Either approach is acceptable. The strict invariant is: **every `set:html` receiving a `Markdown`-typed value MUST pass through `md()` first.**

#### Step 4: Create/Update Data Files (MANDATORY: PER-PAGE FILES)

Create one module per page/slug; DO NOT create a centralized `services.ts`.

**Recommended structure:**

```
src/data/services/
  _types.ts          # shared types (Markdown, ServicePageContent)
  _registry.ts       # lists slugs + loads one slug's module via import.meta.glob
  exhaust-fan-installation.ts
  lighting-installation.ts
```

**Explicitly forbidden:**
- `src/data/services.ts`
- `src/data/services.json`
- `src/data/services/index.ts` that re-exports every module

**_types.ts (shared types, legacy Mode B example):**

```typescript
// src/data/services/_types.ts
/** Raw markdown string. MUST be converted via md() and sanitized before use in set:html */
export type Markdown = string;

export interface ServicePageContent {
  // Core metadata
  title: string;
  heroTitle: string;
  description: string;
  intro: Markdown;

  // Canonical content source -- components render via md() + contentAreaClasses
  // Each key is a section heading, value is raw markdown from writer deliverable
  rawSections: Record<string, Markdown>;

  // Section headings (used for <h2> etc. -- content comes from rawSections)
  serviceIntro: { heading: string };
  signs?: { heading: string };
  process?: { heading: string };
  benefits?: { heading: string };
  whyChooseUs: { heading: string };

  // Inherently structured elements
  faq?: { heading: string; items: Array<{ question: string; answer: Markdown }> };
  relatedServices?: { heading: string; slugs: string[] };
}
```

**_registry.ts (per-page loader using import.meta.glob):**

```typescript
// src/data/services/_registry.ts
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

**Generic Parsing Approach:**
- Do NOT assume any specific section must exist
- Do NOT expect minimum content in any section
- Arrays can have 0-N elements
- Parse whatever content exists, don't enforce counts
- Always use conditional rendering for optional sections

#### Step 5: Verify Content Coverage

After parsing and creating data files:

1. For each page in manifest:
   - Count parsed section IDs found in source markdown (`section_ids_found`)
   - Count generated section entries (`section_entries_generated`) -- `data.sections` (CUSTOM), top-level section IDs (TEMPLATE), or `rawSections` in Mode B legacy flows
   - Calculate coverage: `(section_entries_generated / section_ids_found) * 100`

2. Report coverage:
   ```
   CONTENT INTEGRATION REPORT
   ==========================
   Pages processed: [N]
   Average coverage: [X]%

   Pages below 90%:
   - [slug]: [X]% (missing: signs, faqs)
   ```

3. **If average coverage < 90%:** WARN but continue (don't block)
4. **If any page < 50%:** HALT and report to orchestrator

---

### Phase 4D: Media Asset Integration

**Input:** `media_manifest_path` (optional), `media_manifest_mode` (enum: `auto` | `require` | `skip`, default: `auto`), `media_path` (optional, required for auto mode)

**Condition check (fail-closed):**

| `media_manifest_path` | `media_manifest_mode` | Behavior |
|------------------------|-----------------------|----------|
| Present + valid file | any | Proceed to validation |
| Present but missing/invalid | any | **HALT: INVALID_INPUT: media_manifest_path** |
| Absent/null | `auto` (default) | Invoke `../../../_shared/subroutines/media/resolve-assets.md` to generate manifest from `media_path`, then proceed. If no photos -> graceful no-op. |
| Absent/null | `require` | **HALT: MISSING_INPUT: media_manifest_path** -- set `media_manifest_mode: auto` to generate, or `skip` to proceed without photos |
| Absent/null | `skip` | **No-op** + `INFO: media_manifest_mode=skip` |

**When present, execute:**

1. **Read and validate manifest**
   - Parse JSON from `media_manifest_path`
   - Verify `$schema` is `media-manifest-v1`
   - Verify top-level keys: `services`, `locations`, `shared`

2. **Security validation (BLOCKING)**
   - Scan ALL `src`, `hero`, and `alt` values in the manifest
   - **HALT** if any value matches: `https?:`, `//`, `data:`, `javascript:`, `../`
   - Only safe local paths (e.g., `/images/services/...`) are permitted
   - Validation command: `grep -E '"(hero|src|alt)"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <manifest_path>` must return empty

2B. **Semantic safety validation**
   - `needs_photography: true` services -> verify no photo paths will be assigned
   - `confidence: "category-only"` or `"fallback"` -> emit `WARN` for human review
   - Filename-conflict rejection: same image path assigned to multiple services -> **HALT**

3. **Map photos to service page data files**
   - For each service slug in `manifest.services`:
     - If `needs_photography: true` -> set `galleryImages: []`, clear `heroImage`, skip photo assignment
     - Otherwise: read data file `src/data/services/<slug>.ts`, add `galleryImages` from gallery entries, update `heroImage` from `hero`
   - Services in the project but not in the manifest -> **no change** (manifest only controls services it declares)
   - Services in the manifest but not in the project -> emit `WARN` (no data file found)

4. **Map photos to location page data files**
   - For each location slug in `manifest.locations`:
     - Read corresponding data file `src/data/locations/<slug>.ts`
     - Add facility gallery images from manifest
   - Apply `manifest.shared.facility` photos as fallback for locations without specific entries

5. **Asset existence validation (BLOCKING)**
   - Verify every `src` and `hero` path in the manifest exists in `public/` (excluding `needs_photography` entries)
   - **HALT** if any referenced file is missing -- emit list of missing paths and suggest running `prep/media-asset-preparation`

6. **Validation report**
   - Emit structured report: matched/category-only/needs-photography counts, warnings, errors, overall status

**Schema reference:** [`_shared/schemas/media-manifest.md`](../../../_shared/schemas/media-manifest.md)

---

### Phase 4D.5: Image Prop Wiring

Execute `phases/image-prop-wiring` after media asset integration has finished and before page assembly can read section props.

This phase reads `_component-map.json` loaded during Phase 3B for `requiresImage` and `imageTreatment`; it does not depend on Phase 7 component file generation or Phase 7C plugin dependency setup.

**Inputs:** `data_files_path` (`src/data/`), `component_map`, `composition_maps_path`, plus optional `media_manifest_path`, `media_path`, and `image_slots_path`.

**Responsibilities:**

1. Normalize image-bearing section entries to `images: SectionImage[]`.
2. Derive `image = images[0]` only when exactly one image exists.
3. Translate composition `.spec/...` and satellite `06-images/...` sources to staged public-rooted paths.
4. Consume Step 3C media treatment output verbatim; do not recompute treatment precedence.
5. HALT on `IMAGE_PROP_SOURCE_MISSING`, `IMAGE_PROP_COMPONENT_NOT_FOUND`, `IMAGE_PROP_ASSET_MISSING`, `IMAGE_PROP_UNSAFE_PATH`, and `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH`.
6. Append image-prop wiring counts to `.render-coverage-report.json`.

**Blocking rule:** Page assembly must not start until required image slots for image variants are wired into data entries. Base variants continue without synthetic image props.

**Reference:** `phases/image-prop-wiring.md`

---

### Phase 4E: Team Data Integration

**Input:** `team_data_path` (optional)

**Condition check:**
- If `team_data_path` is absent or null -> **no-op** + emit `INFO: No team data provided -- skipping provider integration`
- If path provided but file missing/invalid JSON -> **HALT: INVALID_INPUT: team_data_path** with actionable error

**When present, execute:**

1. **Read and validate team data**
   - Parse JSON from `team_data_path`
   - Verify `$schema` is `team-data-v1`
   - Verify top-level keys: `leadership`, `providers`

2. **PII denylist check (BLOCKING)**
   - Scan ALL keys and values in the team data JSON
   - **HALT** if any key matches (case-insensitive): `license`, `dea`, `npi`, `email`, `phone`, `ssn`
   - Validation command: `grep -i -E '"(license|dea|npi|email|phone|ssn)"' <team_data_path>` must return empty
   - The Escribe CSV (clinical credentialing data) MUST NOT be read or consumed

3. **Safe path check on imageSrc (BLOCKING)**
   - Scan ALL `imageSrc` values in the team data
   - **HALT** if any value matches: `https?:`, `//`, `data:`, `javascript:`, `../`
   - Only safe local paths (e.g., `/images/team/...`) are permitted

4. **Map providers to location data files**
   - For each location in the project:
     - Filter `leadership` + `providers` entries whose `locations` array includes this location slug
     - Write/update location data file with `providers` field containing the filtered list

5. **Update shared team directory**
   - Write `src/data/shared/team-directory.json` with full leadership + providers arrays
   - Each entry: `{ name, credentials, position, imageSrc, locations[] }`

**Subroutine reference:** [`_shared/subroutines/prep/parse-team-csv.md`](../../../_shared/subroutines/prep/parse-team-csv.md)

---

### Phase 5: Tailwind Setup

Configure Tailwind CSS v4:

1. Install: `tailwindcss` and `@tailwindcss/vite` at the exact versions pinned in `../../kit/pattern-package.json` (already satisfied when package.json was written from that template)
2. Create `src/styles/app.css` with:
   - `@import "tailwindcss"`
   - `@import "./motion.css" layer(components)` exactly once, copied from `kit/pattern-motion-styles.css`
   - `@import "./variant.css" layer(components)` exactly once when the component library carries variant styles (`_variant-code/styles/` concatenated into `src/styles/variant.css` in manifest order -- see `../../libraries/motion-mount-guide.md` Variant Mount)
   - `@layer base { html { scrollbar-gutter: stable; } }` to prevent layout shifts when scrollbars appear/disappear
   - All global element selectors MUST be inside `@layer base { }` -- see `../../libraries/tailwind-integration.md` Section CSS Cascade Layer Discipline
3. Configure design tokens via `@theme { }` in CSS (Tailwind v4 CSS-first config)
4. Add `@tailwindcss/vite` plugin to `astro.config.mjs`
5. Install and configure font loading from the font delivery note (`_font-delivery.json`)
6. Copy `kit/pattern-motion-observer.js` to `src/scripts/motion-observer.js` and mount it from `src/layouts/BaseLayout.astro` with `DOMContentLoaded` init, `pageshow`-persisted re-run, and `pagehide` teardown.
7. When the component library carries variant scripts, copy `_variant-code/scripts/` to `src/scripts/variant/` and mount them from `src/layouts/BaseLayout.astro` in manifest order with each script's `kind` kept, dependencies before the scripts that use them, `init` on load and `pageshow` restore, and `cleanup` on `pagehide` -- see `../../libraries/motion-mount-guide.md` Variant Mount. An empty manifest generates no variant files.

   **Load:** `font-setup.md`

   **NEVER use CSS `@import url()` for external font stylesheets** - see `../../libraries/tailwind-integration.md` section `External Font Stylesheet Prohibition (CRITICAL)`.

**Reference:** `../../libraries/tailwind-integration.md`

### Phase 6: Content Collections (Optional)

If `content_collections: true`:

1. Create `src/content/config.ts` with Zod schemas
2. Set up collection folders (blog/, docs/)
3. Configure type generation

**Reference:** `../../libraries/content-collections-guide.md`

### Phase 7: Components (CRITICAL - BEFORE PAGES)

Build ALL components identified in Phase 3:

**Component Template Pattern:**
```astro
---
interface Props {
  headline: string;
  subheadline?: string;
  cta?: { text: string; href: string };
}

const { headline, subheadline, cta } = Astro.props;
---

<section class="...">
  <h1>{headline}</h1>
  {subheadline && <p>{subheadline}</p>}
  {cta && <a href={cta.href}>{cta.text}</a>}
</section>
```

**Rules:**
- TypeScript Props interface required
- No inline content - all from props
- Tailwind utility classes from mockup HTML `class` attributes preserved verbatim in Astro component markup -- **exception:** section-edge padding utilities (`py-*`, `pt-*`, `pb-*`, `px-*`, `pl-*`, `pr-*`) may be hoisted to the `<section>` wrapper per Principle 5
- When the component library uses Tailwind markup classes for styling (not `<style>` blocks), preserve those Tailwind classes in the Astro components -- do not move them into scoped `<style>` blocks
- When the component library styles through carried CSS (`_variant-code/`), keep the library's selectors and markup unchanged -- do not convert them to Tailwind utilities or scoped `<style>` blocks; the carried stylesheets mount through `src/styles/variant.css` per `../../libraries/motion-mount-guide.md` Variant Mount
- **Value-level fidelity:** Tailwind class tokens from the library must be preserved exactly in the component, including arbitrary value arguments. Do not substitute, round, or "improve" values. If the library says `min-h-[80vh]`, the component must say `min-h-[80vh]` -- not `min-h-screen`. Prohibited substitutions: `min-h-[80vh]` -> `min-h-screen`, `max-w-[580px]` -> `max-w-xl`, `tracking-[0.18em]` -> `tracking-widest`, `p-[2.5rem]` -> `p-10`. Only deviate if the library's exact token does not compile, and document the deviation.
- Preserve full mockup markup (element hierarchy + attributes), not just classes
- Avoid abstraction drift: shared components must be render-identical to mockup snippets
- Scoped `<style>` only for properties that cannot be expressed as Tailwind utilities (`:global()`, `::before`/`::after`, `@keyframes`, cross-boundary hover selectors)

**Load:** `../../kit/pattern-component-template.astro`

### Phase 7B: Mockup Fidelity Check (REQUIRED)

For each component derived from the mockup:
- Compare the mockup section HTML to the `.astro` file and confirm no markup/class drift.
- If a shared component changes markup/classes vs the mockup snippet, inline the snippet instead.

**Verification checklist:**
- [ ] Same outer tag/`id`/exact `class` string as mockup
- [ ] Same Tailwind class values as mockup/library (no substituted utilities, rounded dimensions, or inflated spacing)
- [ ] Same `data-section` value as mockup (required for automated verification)
- [ ] No added/removed/reordered elements/attributes
- [ ] JSON/content strings are verbatim from the mockup (no paraphrase; preserve punctuation/casing)

**If mismatch:** fix the component to match the mockup, or halt. Fidelity means matching, not improving.

**Automated gate:** Run the fidelity verifier before proceeding to layouts:
```bash
bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <mockup-path> --strict
```

**Component library cross-reference** (when `component_library_path` was provided in Phase 3B):
- For each `.astro` component that maps to a `comp-*` ID:
  - Compare rendered structure against library definition
  - Verify class strings match the library (not just the page mockup)
  - Verify element hierarchy matches
  - Flag divergences for correction
- Authority split: component library definition takes precedence for component internals; `composition_maps_path` is authoritative for page-level composition context

### Phase 7C: Plugin Dependency Setup (BLOCKING, DAG node 5.2.5)

Run this phase after component build and before the pre-page-assembly checkpoint when the component map declares plugin-dependent class prefixes.

1. Read `/.claude/skills/_shared/constants/plugin-class-catalogue.json`.
2. Compare `component_map.*.contentArea.proseClasses` against catalogue `class_prefixes` using the word-boundary prefix matcher.
3. If no catalogue entries match, continue with no changes.
4. If catalogue entries match, install missing packages using the project's lockfile-selected package manager.
5. Register matched plugins in `src/styles/app.css` for Tailwind v4 or `tailwind.config.{mjs,js,ts}` for Tailwind v3.
6. Return affected files so targeted and verification flows include dependency, lockfile, CSS, and config changes.

**Blocking rule:** Page assembly must not start while a catalogue-matched plugin is missing from `package.json` or is not registered in CSS/config.

#### Content Rendering Pattern: `md()` + `contentAreaClasses`

Mode A (composition maps present) uses structured section-ID entries with `blocks[]` and typed props. Mode B (no composition maps) may store raw markdown in `rawSections`. In both modes, markdown-bearing values render via `md()` + `set:html` with `contentAreaClasses`; no intermediate rendering abstraction.

**Required: Create `src/utils/inner-content-styles.ts`:**

```typescript
// src/utils/inner-content-styles.ts
// Tailwind child selectors that counteract Preflight CSS reset on ALL elements md() can produce.
// MUST be applied to every <div set:html={md(...)}> container.

export const contentAreaClasses = [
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
  '[&>table]:w-full [&>table]:mb-4 [&_th]:border [&_th]:px-3 [&_th]:py-2 [&_th]:bg-surface-card [&_th]:text-role-body [&_td]:border [&_td]:px-3 [&_td]:py-2',
  // Horizontal rule
  '[&>hr]:my-6 [&>hr]:border-border',
  // Links
  '[&_a]:underline [&_a]:text-role-link',
  // Strong
  '[&_strong]:font-semibold',
].join(' ');

// Compact variant for FAQ answers and other tight contexts
export const contentAreaClassesTight = [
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
  <section>
    <h2>{service.serviceIntro.heading}</h2>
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
  <section>
    <h2>{service.serviceIntro.heading}</h2>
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

### Phase 8: Layouts

Create layout system using components:

```astro
---
import Header from '../components/Header.astro';
import Footer from '../components/Footer.astro';
import '../styles/app.css';

interface Props {
  title: string;
  description?: string;
}

const { title, description } = Astro.props;
---

<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  {description && <meta name="description" content={description} />}
</head>
<body>
  <Header />
  <main>
    <slot />
  </main>
  <Footer />
</body>
</html>
```

**Load:** `../../kit/pattern-layout-template.astro`

The generated BaseLayout imports `../scripts/page-url` and defaults `canonicalUrl` from `pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)`.

When generating `Header.astro` for website blueprint flows with `src/data/shared/navigation.json`, instantiate `../../kit/typed-header-template.astro` inside the layout-owned `slot="nav"` surface. The generated header statically imports any matching `comp-dropdown-*` and `comp-mega-menu-*` Astro components, builds the `components` prop map, and passes both `nav` and `components` to the canonical template. Generate `MobileNav.astro` from `../../kit/typed-mobile-nav-template.astro` against the same navigation data; do not create a separate mobile data source. See `../../libraries/typed-nav-rendering.md`.

When creating `BaseLayout.astro`, consume the per-source font preload data produced by the Phase 5 font-setup sub-step. Add the recorded `?url` imports to the layout frontmatter and the `<link rel="preload">` tags to `<head>`. For `provider-embed` entries and `google` entries on the `<link>` fallback path, add the recorded stylesheet `<link>` (plus preconnect tags for the Google origins) instead.

### Phase 9: Islands (Svelte Only)

For interactive components requiring client-side JavaScript:

1. Create `.svelte` component in `src/components/islands/`
2. Use `client:visible` directive (default)
3. Keep bundle minimal
4. Copy `../../kit/pattern-asset-base.js` to `src/scripts/asset-base.js` when browser JavaScript emits local asset URLs. Route each URL through `assetUrl()` with a site-root-relative path that has no leading slash; never derive a mockup prefix inside a component.

**Svelte Island Pattern:**
```svelte
<script lang="ts">
  export let items: Array<{ title: string }>;
  let activeIndex = 0;
</script>

<div class="...">
  {#each items as item, i}
    <button
      class:active={i === activeIndex}
      on:click={() => activeIndex = i}
    >
      {item.title}
    </button>
  {/each}
</div>
```

**Usage in Astro:**
```astro
---
import Tabs from './islands/Tabs.svelte';
const tabData = await import('../data/tabs.json');
---
<Tabs client:visible items={tabData.items} />
```

**Reference:** `../../libraries/islands-patterns.md`

### CHECKPOINT GATE: Pre-Page Assembly (BLOCKING)

Run this gate before Phase 10. A non-zero exit blocks page assembly.

**Run verification script:**
```bash
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path>
```

**Manual verification checklist (ALL must be TRUE):**

| # | Check | Command | Expected |
|---|-------|---------|----------|
| 1 | No `pages.json` exists | `ls src/data/pages.json 2>/dev/null` | File not found |
| 2 | No centralized bundles | `ls src/data/services.{ts,json} 2>/dev/null` | File not found |
| 3 | Per-page data files exist | `ls src/data/pages/*.json \| wc -l` | >= page count |
| 4 | Section components created | `find src/components -name "*.astro" \| wc -l` | >= mockup section count * 0.8 |
| 5 | No inline HTML planned | Review phase 7 output | All sections are components |
| 6 | Astro scripts in package.json | Check package.json scripts block | dev, build, preview all present |

**If ANY check fails:**
1. **STOP** - Do not proceed to Phase 10
2. **IDENTIFY** which phase was incomplete (Phase 3, 4, or 7)
3. **RETURN** to the incomplete phase and finish it
4. **RE-RUN** this checkpoint

**Failure scenarios and corrections:**

| Failure | Root Cause | Action Required |
|---------|------------|-----------------|
| `pages.json` exists | Phase 4 violation | Delete file, create per-page files |
| Missing data files | Phase 4 incomplete | Extract content from mockups to JSON |
| Few components | Phase 7 skipped | Return to Phase 7, create ALL section components |
| Centralized bundles | Phase 4 misunderstanding | Split into per-page modules |

Pages compose components and data only. `<section>` markup belongs in Phase 7 components.

---

### Phase 10: Pages (Composition Only)

Pages import components and data - NO inline HTML:

```astro
---
import Layout from '../layouts/Layout.astro';
import HeroSection from '../components/HeroSection.astro';
import FeaturesGrid from '../components/FeaturesGrid.astro';
import Testimonials from '../components/Testimonials.astro';
import CallToAction from '../components/CallToAction.astro';

import homeData from '../data/home.json';
---

<Layout title="Home" description={homeData.meta.description}>
  <HeroSection {...homeData.hero} />
  <FeaturesGrid items={homeData.features} />
  <Testimonials items={homeData.testimonials} />
  <CallToAction {...homeData.cta} />
</Layout>
```

**Rules:**
- Import all components at top
- Import page data from JSON
- Pass data to components via props
- NO HTML content in page files
- **Subsection wiring:** When a section has overflow content, compose the subsection component (e.g., OverflowContent) directly after the parent section component. When the component map includes `contentArea.overflow` for the parent section, use those exact classes for the subsection wrapper, container, and content. Otherwise, the subsection's `variant` must differ from the parent section's background -- use a transitional color (see Principle 6). Never hide the parent section's bottom decorative boundary.

#### Service Page Template (With Full Content Sections)

When rendering service pages with writer content (from Phase 4C), use the registry to load per-page content:

```astro
---
import Layout from '../../layouts/Layout.astro';
import { listServiceSlugs, loadServiceBySlug } from '../../data/services/_registry';

export async function getStaticPaths() {
  return listServiceSlugs().map((slug) => ({ params: { slug } }));
}

const { slug } = Astro.params;
const service = await loadServiceBySlug(slug);
---

<Layout>
  <!-- Hero (existing) -->

  <!-- Definition Section (NEW) -->
  {service.definition?.length > 0 && (
    <section class="bg-surface-base text-role-body py-16 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-role-heading text-2xl mb-6">What This Service Includes</h2>
        <div class="space-y-4 text-role-muted">
          {service.definition.map((p: string) => <p>{p}</p>)}
        </div>
      </div>
    </section>
  )}

  <!-- Signs Section (NEW) -->
  {service.signs?.length > 0 && (
    <section class="py-16 bg-surface-card text-role-body border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-role-heading mb-6">Signs You Need This Service</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="text-role-muted border-b border-zinc-700">
              <tr>
                <th class="text-left p-4">Sign</th>
                <th class="text-left p-4">What It Indicates</th>
                <th class="text-left p-4">Consequence If Ignored</th>
              </tr>
            </thead>
            <tbody class="text-role-muted">
              {service.signs.map((row) => (
                <tr class="border-b border-zinc-800">
                  <td class="p-4">{row.symptom}</td>
                  <td class="p-4">{row.indication}</td>
                  <td class="p-4">{row.urgency}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )}

  <!-- Process Section (NEW) -->
  {service.process?.length > 0 && (
    <section class="bg-surface-base text-role-body py-16 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-role-heading mb-6">Our Process</h2>
        <ol class="space-y-6">
          {service.process.map((step, i) => (
            <li class="flex gap-4">
              <span class="text-role-link font-mono font-bold text-xl">{i + 1}.</span>
              <div>
                <h3 class="font-display font-bold text-role-heading mb-2">{step.step}</h3>
                <p class="text-role-muted">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )}

  <!-- FAQ Section (NEW) -->
  {service.faqs?.length > 0 && (
    <section class="py-16 bg-surface-card text-role-body border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-role-heading mb-8">Frequently Asked Questions</h2>
        <div class="space-y-4 max-w-3xl">
          {service.faqs.map((faq) => (
            <details class="group card p-6">
              <summary class="cursor-pointer font-display font-bold text-role-heading flex justify-between items-center">
                {faq.question}
                <svg class="w-5 h-5 text-role-link group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <div class="mt-4 text-role-muted">{faq.answer}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )}

  <!-- Benefits Section (supports both old and new format) -->
  {service.benefits?.length > 0 && (
    <section class="bg-surface-base text-role-body py-16 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-role-heading mb-6">Benefits</h2>
        <div class="space-y-4">
          {service.benefits.map((benefit) => (
            typeof benefit === 'string' ? (
              <p class="text-role-muted">- {benefit}</p>
            ) : (
              <div>
                {benefit.title && <h3 class="font-bold text-role-heading">{benefit.title}</h3>}
                <p class="text-role-muted">{benefit.content}</p>
              </div>
            )
          ))}
        </div>
      </div>
    </section>
  )}

  <!-- Related Services (NEW) -->
  {service.relatedServices?.length > 0 && (
    <section class="py-16 bg-surface-card text-role-body">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-role-heading mb-6">Related Services</h2>
        <div class="flex flex-wrap gap-4">
          {service.relatedServices.map((slug) => (
            <a href={`/services/${slug}/`} class="btn-secondary px-4 py-2">
              {slug.replace(/-/g, ' ')}
            </a>
          ))}
        </div>
      </div>
    </section>
  )}
</Layout>
```

#### Post-Page-Write Render Coverage Audit

After assembling ALL pages in Phase 10, audit data key render coverage:

1. For each **static page** (CUSTOM, HOME, SECONDARY):
   - Read the data file (JSON or TS)
   - Enumerate all top-level keys and `sections.*` sub-keys
   - Subtract metadata keys: `meta`, `seo`, `slug`, `title`, `route`, `pageType`, `type`, `rawSections`, `relatedServices`
   - Confirm each remaining key is referenced in the page template's component props
   - Flag any orphan key as a blocking issue

2. For each **dynamic-route template page** (`[slug].astro`, `[...slug].astro`):
   - Enumerate all slugs from the registry (`listServiceSlugs()` or equivalent)
   - For each slug, resolve its data module and enumerate render-eligible keys
   - Confirm each key is referenced in the shared template's component render calls
   - Flag any orphan key as a blocking issue

A page with orphan data keys MUST NOT be considered complete. Either add a component render for the orphan key, or classify the key as metadata in the exclusion list.

### Phase 11: Middleware (Optional)

If `auth_required: true`:

Create `src/middleware.ts`:
```typescript
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  const session = context.cookies.get('session')?.value;

  if (context.url.pathname.startsWith('/dashboard')) {
    if (!session) {
      return context.redirect('/login');
    }
    // Validate session, set context.locals
  }

  return next();
});
```

**Reference:** `../../libraries/middleware-auth-patterns.md`

### Phase 12: SEO

Add structured data and meta tags:

1. OpenGraph images (1200x630px)
2. JSON-LD structured data:
   - If the active blueprint/handoff declares `schema_recommendations_path` and the bound path is readable, render the producer's resolved `@graph` per `../../libraries/schema-graph-rendering.md`. Emit one JSON-LD script per page and suppress only the fallback JSON-LD examples from `../../libraries/seo-structured-data.md`.
   - If that binding is declared but `schema_recommendations_path` is absent or unreadable, halt exactly as specified in `../../libraries/schema-graph-rendering.md`.
   - If no schema recommendations binding is declared for the active flow, use the JSON-LD fallback guidance in `../../libraries/seo-structured-data.md`.
3. Sitemap via @astrojs/sitemap
4. robots.txt configuration

**Reference:** `../../libraries/seo-structured-data.md`
**Reference:** `../../libraries/schema-graph-rendering.md`

### Phase 13: Optimize

Apply performance optimizations:

1. Enable View Transitions in layouts
2. Verify `client:visible` usage
3. Check image optimization
4. Minimize render-blocking resources

**Reference:** `../../libraries/performance-checklist.md`

### Phase 14: Testing (Optional)

If `testing: true`:

1. Configure Vitest with `getViteConfig()`
2. Set up Playwright for E2E
3. Create test for critical paths

**Reference:** `../../libraries/testing-setup.md`

### Phase 15: Build

**Runtime Scripts Pre-Check (BLOCKING):** Before running any build command, verify `scripts.build` exists in `package.json`. If missing, return to environment-check to add missing scripts. This pre-check is required because resume paths bypass Gate 2.

Run production build and verify:

```bash
npm run build
```

The `astro:build:done` sitemap finalizer is the only post-build sitemap mutator. It
prunes rendered noindex routes and collapses a single remaining chunk before the
build command returns. Do not run a second prune command or hand-edit
`sitemap({ filter })` in `astro.config.mjs`.

**Verification:**
- 0 build errors
- dist/ folder populated
- All routes generate HTML
- Bundle size reasonable

**Data artifact size check (REQUIRED when site has public JSON or JSON endpoints):**
- List largest JSON files in `dist/` and FAIL if any single JSON exceeds the budget (e.g. 200KB).
- If a JSON is too large: split by page (one file per route) and load via `import.meta.glob()` or per-slug endpoints.

Run the verification script:
```bash
bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js . --max-json-kb 200
```

Or manually check largest JSON files (Windows PowerShell):
```powershell
Get-ChildItem dist -Recurse -File -Filter *.json |
  Sort-Object Length -Descending |
  Select-Object -First 20 FullName,Length
```

### Phase 16: Verify Mockup

Compare built output to original mockup:

1. Count sections in mockup
2. Count sections in built pages
3. Verify >= 95% completeness
4. Document any justified omissions

### Phase 17: Document

Write execution log to `handoff.outputs.log_path`.

### Phase 18: Post-Execution Architecture Verification (BLOCKING)

This phase runs the full architecture compliance check to ensure no violations were introduced during development.

**Run verification:**
```bash
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path> --strict
```

**Also run data granularity check:**
```bash
bun .claude/skills/dev-build-astro/scripts/verify-astro-data-granularity.js <project-path> --max-json-kb 200
```

**Metadata boundary check:**
```bash
bun .claude/skills/dev-build-astro/scripts/verify-metadata-boundary.js <project-path>
```

**Content specimen check** (when component library available):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-content-specimen.js <_component-library.html>
```

**Content safety checks:**
```bash
# Raw markdown leak check (same semantics as the markdown-leak-dist gate)
bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js <project-path>
# Expect: exit 0 -- no markdown emphasis, link, heading, or backtick tokens in dist HTML outside <script>/<style>/<pre>/<code>

# Metadata leak check
grep -rl 'SEO Principles\|Handoff Notes' src/data/ | head -5
# Expect: empty -- writer metadata must not enter data files

# Sink safety check
grep -rn 'set:html=' src/components/ src/pages/ | grep -v 'md(' | grep -v 'sanitize'
# Expect: only non-markdown values (table cells, code blocks)
```

**Verification Report (include in execution log):**

```
POST-EXECUTION VERIFICATION REPORT
==================================
Date: [YYYY-MM-DD]
Project: [project-name]

Architecture Checks:
- [ ] No pages.json exists
- [ ] No centralized bundles (services.ts, etc.)
- [ ] Per-page data files: [count]/[expected]
- [ ] Section components: [count]/[mockup-sections] ([%])
- [ ] No inline HTML in pages: [PASS/FAIL]
- [ ] No bulk re-export index files: [PASS/FAIL]

Data Granularity Checks:
- [ ] No dist JSON > 200KB: [PASS/FAIL]
- [ ] Largest JSON: [filename] ([size])

Content Safety Checks:
- [ ] `markdown-leak-dist` found no raw markdown in HTML output: [PASS/FAIL]
- [ ] `h1-meta-content` found exactly one non-empty H1 per route: [PASS/FAIL]
- [ ] `sitemap-shape` found a parseable `dist/.build-origin.json`, a flat below-limit sitemap with indexable-route parity and no malformed, duplicate, relative, mixed-host, `noindex`-listed, or dirty `<loc>` entries, and every indexable route's canonical/og:url/twitter:url head tag equal to the record-derived URL: [PASS/FAIL]
- [ ] `archetype-intent` found every manifest-listed archetype route built and noindexed: [PASS/FAIL]
- [ ] `consent-lifecycle` found no permanently closed consent state: [PASS/FAIL]
- [ ] `schema-conformance` found exactly one JSON-LD script containing one bound schema graph per indexable route with resolved same-page `@id` references and no producer tokens: [PASS/FAIL]
- [ ] No writer metadata in data files: [PASS/FAIL]
- [ ] All set:html sinks use md() or sanitize: [PASS/FAIL]

Content Completeness Checks:
- [ ] No substring(0, in any .astro render file: [PASS/FAIL]
- [ ] No blocks[0] cherry-picking in any .astro render file: [PASS/FAIL]
- [ ] 0 unaccounted render-eligible keys per page (strict mode): [PASS/FAIL]
- [ ] No <p set:html={md( nesting in any component: [PASS/FAIL]
- [ ] No RichBlocks imports remaining: [PASS/FAIL]
- [ ] All sections props consumed (not just destructured): [PASS/FAIL]
- [ ] All <div set:html={md( include map-specified proseClasses or fallback contentAreaClasses: [PASS/FAIL]
- [ ] Content Specimen present in component library: [PASS/FAIL]

Font Loading Checks:
- [ ] No @import url() external font stylesheet in source CSS: [PASS/FAIL] (automated: check 20)
- [ ] Font delivery evidence in built output (@font-face or <link> stylesheet): [PASS/FAIL] (automated: check 21)
- [ ] BaseLayout frontmatter imports ../styles/app.css and no <style>@import loads ../styles/: [PASS/FAIL] (automated: check 22)
- [ ] Motion mount contract: [PASS/FAIL] (automated: check 23)
- [ ] Font preload <link> tags present in built HTML <head> for 1-2 critical weights: [PASS/FAIL]
- [ ] font-display: swap present in @font-face declarations (if Fontsource path): [PASS/FAIL]
- [ ] If <link> fallback path: external origin documented, CSP relaxation noted: [PASS/FAIL]
- [ ] Visual spot-check: heading and body fonts render as specified, not as fallback: [PASS/FAIL]

Composition Fidelity Checks (when composition_maps_path provided):
- [ ] Composition consumption proof: [N] structured per page: [PASS/FAIL]
- [ ] CUSTOM pages have sections wrapper: [PASS/FAIL]
- [ ] Zero composition-driven pages with 0 structured entries: [PASS/FAIL]

Final Status: [PASS/FAIL]
```

**If verification FAILS:**
1. Do NOT mark the skill as complete
2. Identify the specific violation(s)
3. Return to the appropriate phase to fix
4. Re-run Phase 15 (Build)
5. Re-run Phase 18 (Verification)

**Skill completion is BLOCKED until this phase passes.**

### Return Format (CC2.x Uniform)

Return exactly this format:
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Phase Exit Criteria

| Phase | Required Output |
|-------|-----------------|
| `environment_check` | Project status documented |
| `setup` | astro.config.mjs, package.json, src/ structure |
| `mockup_analysis` | Component list documented |
| `content_extraction` | JSON data files created (per-page, NOT centralized) |
| `writer_integration` | Data files updated with writer content, >= 90% average coverage |
| `tailwind` | @tailwindcss/vite configured, app.css |
| `content_collections` | src/content/config.ts (if enabled) |
| `components` | All components from mockup created (>= 80% of mockup sections) |
| **`component_fidelity`** | **Phase 7B fidelity check passes (markup/class/content match mockup)** |
| **`plugin_dependency_setup`** | **All catalogued plugins installed and registered (BLOCKING)** |
| `layouts` | BaseLayout.astro MPA layout (no ViewTransitions) |
| `islands` | Svelte components (if interactive needed) |
| **`checkpoint_gate`** | **verify-astro-architecture.js PASSES (BLOCKING)** |
| `pages` | All routes created, composing components only (NO inline HTML) |
| `middleware` | middleware.ts (if auth enabled) |
| `seo` | Meta tags, structured data |
| `optimize` | Performance verified |
| `testing` | Test config (if enabled) |
| `build` | dist/ populated, 0 errors |
| `verify_mockup` | >= 95% section coverage |
| `document` | Execution log written |
| **`post_verification`** | **verify-astro-architecture.js + verify-astro-data-granularity.js PASS (BLOCKING)** |

---
