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
  - key: project_path
    type: path
    description: Path to the built Astro project root; bound by the post-build gates and dist_root resolution
  - key: site_url
    type: string
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env.production as SITE.
  - key: component_library_path
    type: path
    description: Path to design component library HTML (_component-library.html with comp-* IDs). Bound by the composition-coverage and architecture-compliance gates.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy. Bound by the composition-coverage, architecture-compliance and nav-closure gates.
  - key: analytics_config_path
    type: path
    description: Path to analytics-config.yaml (from arch-create-analytics-config). Bound by the consent-lifecycle, analytics-id-presence and script-execution gates.
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations.md from Phase 2c/2b. Bound by the schema-conformance gate.
  optional:
  - key: bundle_path
    type: path
    description: Reviewed mockup bundle root used by the inline map and publish commands.
  - key: site_media_map_path
    type: path
    description: Explicit media map location, forwarded to map, publish and check. Defaults to public/site-media-map.json, or public/offers/<slug>/site-media-map.json when offer-scoped.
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
  - key: ia_path
    type: path
    description: Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent.
  - key: meta_mapping_path
    type: path
    description: Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)
  - key: page_plan_path
    type: path
    description: "Path to the stamped page-plan.yaml, passed to the build entry as --page-plan verbatim when bound. The blueprint's marker-rooted /.spec/... form is not a native OS path and is never pre-resolved: extract-template-family.ts resolves it against the repository root at the plan read"
  - key: media_manifest_path
    type: path
    description: Path to media manifest JSON mapping photos to pages/sections
  - key: media_manifest_mode
    type: enum
    values:
    - require
    - skip
    description: Controls behavior when media_manifest_path is absent. 'require' halts; 'skip' (default) allows build without photos
  - key: media_path
    type: path
    description: Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by image variant selection in Phase 4D.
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
    - key: writer_content_path
      type: path
      description: Path to writer deliverables folder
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
3. Setup (setup.md)
4. Mockup and component-library analysis
5. Composition resolution
6. Content extraction, media integration, image-prop wiring, and team data integration
7. Tailwind (tailwind-setup.md), content collections (content-collections.md), components, content rendering helpers (content-rendering-helpers.md), fidelity, layouts (layouts.md), islands (islands.md), pages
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

**Membership branching** (classes come from `family-membership.ts check`, never from `pageType`):
- Resolved `custom` members -> read composition JSON from `composition_maps_path/custom/[slug].json`, use specified components in specified order. **Each CUSTOM page gets its own `.astro` file.**
- Resolved members of a named template family -> use its key from the resolver's `families` map to read `composition_maps_path/templates/<family-key>.json` and write the family's root rest route file per Named Template Types step 2 in the [page-assembly subroutine](page-assembly.md), emitting exactly that family's `pages[]` members at their writer-manifest routes
- Resolved `secondary` members -> prose wrapper (minimal chrome + markdown content)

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
  - version: resolved installed astro — `<output_path>/node_modules/astro/package.json` `.version`, else the declared spec in `<output_path>/package.json`, else `ASTRO_BASELINE` in `../../kit/astro-baseline.mjs` only when astro is not installed
- The resolved package name plus resolved version is the `subject` for the lookup
- Record the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` in the execution log per lookup (`proof: yes` only when `served_version` equals `requested_version` verbatim); rejected candidates go to lookup diagnostics as `{subject, candidate, reason_rejected}`, never into the evidence row; never the excerpt
- Use official docs to verify config syntax and API behavior
- Do NOT guess or rely on potentially outdated training knowledge

### Phase 2: Setup

**Load:** `setup.md`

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

1. **Read composition entries** -- for CUSTOM pages, read `composition_maps_path/custom/[slug].json` (schema: `composition-v1`). For each key in the resolver's `families` map, read `composition_maps_path/templates/<family-key>.json` (schema: `template-composition-v1`). Extract `bodyBackground`, `svgSymbols`, `globalDecorations`, `pages`, and `sections`.
2. **Map routes to templates** -- for each family, join its resolved member IDs to their writer-manifest routes and use the composition opened for that family key.
3. **Mount site-wide chrome once** -- site-wide chrome is never read from compositions; the layout mounts the component map's `mount: "layout"` components once, on template and CUSTOM pages alike.
4. **Apply section order** -- render sections in the exact order specified by the `sections` array (for templates: `contentArea.sections`). Each section entry specifies: `component` (the `comp-*` ID to render), `background` (three states: omitted/`""` inherits the body surface, `"<name>"` applies `bg-surface-<name>` for a background the design system declares, `component_owned` records the component and variant that paint the surface), `decorations` (adjacent elements), and `wrapper` (layout pattern). Text descendants consume only the paired `text-role-*` values from `tokens.yaml`.
5. **Apply page-level styling** -- use the declared `bodyBackground` surface name for the page wrapper, include SVG symbols from `svgSymbols`, and render global decorations from `globalDecorations`. Decorations never replace the semantic contrast carrier; image/gradient text surfaces require the design-system scrim.

**Fallback:** When `composition_maps_path` is absent and `mockup_path` is provided, fall back to the `mockup_path` workflow for page composition. For standalone/legacy mockup-only workflows, skip this phase entirely. **For website blueprint flows (local-business, national-brand, ecommerce), `composition_maps_path` is mandatory -- the orchestrator must provide it and the state machine enforces it at the `page_assembly` gate.**

**Content Extraction Integration:** When `composition_maps_path` is present, the composition-driven extraction path (Mode A in `content-extraction.md`) uses the composition's `content_source` and `content_mapping` fields to produce structured data files that align with component Props. See `content-extraction.md` for the authoritative specification and `../../kit/contracts.md` for the component-to-parser registry and output schema.

### Phase 3D: Plan Site Media

Run the publisher's map command inline after composition resolution and before content extraction or component conversion consumes media URLs:

```bash
bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts map \
  --project-path <output_path> \
  --spec-root <repo root> \
  [--bundle-root <bundle_path>] \
  [--compositions <composition_maps_path>] \
  [--design-system <design_system_path>] \
  [--offer-slug <offer_slug>] \
  [--map-path <site_media_map_path>]
```

Record the returned `map_path` as `site_media_map_path`. Resolve media identities through that map's `entries` and use its `favicon_url` for chrome. This plans URLs without copying bytes. Propagate a non-zero exit and its named error. Persist the bundle, compositions, design-system, offer and map bindings for Phase 4D.4, which uses those same values. This default route creates its own map and requires no earlier blueprint prep route.

### Phase 4: Content Extraction

On the website lane (both `writer_content_path` and `composition_maps_path` bound, with no `offer_slug`), run [prep/shared-data-prepass.md](../prep/shared-data-prepass.md) and then [prep/derive-page-data.md](../prep/derive-page-data.md) inline. The shared runner derives every census unit from the writer files and compositions. Stop on a derivation failure. After it passes, skip the manual extraction and writer integration below and continue to Phase 4D.

For agent-extracted and legacy builds, extract the mockup content to per-page data files as follows:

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

This step applies only to the agent-extracted or legacy path when writer deliverables are bound.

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

1. Read `manifest.yaml` and treat its `units[]` array as the single source of truth — the census every page resolves against
2. For each `units[]` entry:
   - Resolve the page markdown path: `writer_content_path + units[].path`
   - Require `units[].route` OR frontmatter `route` (do not infer routes from folder names)
   - Record `unit_id`, `route`, and absolute markdown path
3. Resolve each unit's membership class (`custom` / `families` / `secondary`) through `family-membership.ts check` — `--compositions` is `composition_maps_path`, `--writer-manifest` is this `manifest.yaml`, `--secondary` is the planner `secondary_pages.pages` unit-ID list. Writer `unit_type`, frontmatter `page_type`, IA `pageType`, folder names, and data files never decide membership
4. Process *all* units in the manifest census, whatever class the resolver assigned

**Example manifest entry:**
```yaml
units:
  - unit_id: exhaust-fan-installation
    unit_type: service-page
    path: service-pages/exhaust-fan-installation.md
    route: /exhaust-fan-installation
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

**Required:** Create the markdown helpers per `phases/content-rendering-helpers.md`: copy `kit/pattern-markdown-guard.ts` byte-unchanged to `src/utils/markdown-guard.ts` and write `src/utils/markdown.ts` with `md()` and `mdInline()` (`marked` + `sanitize-html` are pinned in `kit/pattern-package.json`).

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
  _registry.ts       # resolves members from the composition pages[] + loads one slug's module via import.meta.glob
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

**_registry.ts (per-page loader bound to the resolved member list):**

```typescript
// src/data/services/_registry.ts
// MEMBERS is the family's resolved members — the template composition's
// pages[] via family-membership.ts check — each with its writer-manifest
// route. Folder globs and data files never add members.
const MEMBERS: Array<{ slug: string; route: string }> = [
  { slug: 'exhaust-fan-installation', route: '/exhaust-fan-installation' },
  { slug: 'lighting-installation', route: '/lighting-installation' },
];

const modules = import.meta.glob('./*.ts');

export function listServiceSlugs(): string[] {
  return MEMBERS.map((m) => m.slug).sort();
}

export function listServiceRoutes(): Array<{ slug: string; route: string }> {
  return [...MEMBERS].sort((a, b) => a.slug.localeCompare(b.slug));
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
4. For any page below 100% coverage, follow `subroutines/finalize/coverage.md` Step 4 to inspect the function check's `EVIDENCE` lines and record the coverage choice, reason and evidence in the extraction log at `handoff.outputs.log_path`. Reuse that step's `EVIDENCE-CHOICE` states and evidence target references, then rerun `scripts/check-extracted-entries.js` with the same inputs plus `--coverage-log <log_path>` to validate the record.

---

### Phase 4D: Media Asset Integration

**Input:** `media_manifest_path` (optional), `media_manifest_mode` (enum: `require` | `skip`, default: `skip`), `media_path` (optional, used for image variant selection)

**Condition check (fail-closed):**

| `media_manifest_path` | `media_manifest_mode` | Behavior |
|------------------------|-----------------------|----------|
| Present + valid file | any | Proceed to validation |
| Present but missing/invalid | any | **HALT: INVALID_INPUT: media_manifest_path** |
| Absent/null | `require` | **HALT: MISSING_INPUT: media_manifest_path** -- set `media_manifest_mode: skip` to proceed without photos |
| Absent/null | `skip` (default) | **No-op** + `INFO: media_manifest_mode=skip` |

**When present, execute:**

1. **Read and validate manifest**
   - Parse JSON from `media_manifest_path`
   - Verify `$schema` is `media-manifest-v1`
   - Verify top-level keys: `services`, `locations`, `shared`

2. **Security validation (BLOCKING)**
   - Scan ALL `src`, `hero`, and `alt` values in the manifest
   - **HALT** if any value matches: `https?:`, `//`, `data:`, `javascript:`, `../`
   - Only safe local identity strings are permitted (pool `source_path`, bundle `delivered_path`, or composition `media_path` values)
   - Validation command: `grep -E '"(hero|src|alt)"\s*:\s*"(https?:|//|data:|javascript:|\.\./)"' <manifest_path>` must return empty

2B. **Semantic safety validation**
   - `needs_photography: true` services -> verify no photo paths will be assigned
   - `confidence: "category-only"` or `"fallback"` -> emit `WARN` for human review

On the website lane, skip steps 3–4 and continue to provenance review. Keep the manifest validation and report. Website image fields come from derivation.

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

5. **Provenance review**
   - If manifest-owned identity strings contain non-specific provenance tokens such as `placeholder`, `stock`, or `generic`, emit a WARN for review. Destination existence is owned by `phases/site-media-publish`.

6. **Validation report**
   - Emit structured report: matched/category-only/needs-photography counts, warnings, errors, overall status

**Schema reference:** [`_shared/schemas/media-manifest.md`](../../../_shared/schemas/media-manifest.md)

---

### Phase 4D.4: Site Media Publish

Execute `phases/site-media-publish` after media asset integration and before image prop wiring. It recomputes the media plan written inline during Phase 3D, hash-verifies staged sources, copies owned destinations under `public/media/`, rewrites data-file identity values to mapped `url`s, and sweeps only owned destinations. Requires the committed `site-media-map.json`; a missing or stale map halts (`SITE_MEDIA_MAP_MISSING`, `SITE_MEDIA_MAP_STALE`).

**Inputs:** `output_path`, `site_media_map_path`, plus optional `bundle_path`, `composition_maps_path`, `design_system_path`, `offer_slug`, and `data_files_path`. Forward the Phase 3D `design_system_path` unchanged to publish's `--design-system` flag.

**Reference:** `phases/site-media-publish.md`

---

### Phase 4D.5: Image Prop Wiring

Execute `phases/image-prop-wiring` after site media publish has finished and before page assembly can read section props.

This phase reads `_component-map.json` loaded during Phase 3B for `requiresImage` and `imageTreatment`; it does not depend on Phase 7 component file generation or Phase 7C plugin dependency setup.

**Inputs:** `data_files_path` (`src/data/`), `component_map`, `composition_maps_path`, plus optional `media_manifest_path`, `site_media_map_path`, and `image_slots_path`.

**Responsibilities:**

1. Check the canonical `images: SectionImage[]` array. For website files, read the array written by derivation. Offer and satellite lanes normalize their own image data here.
2. For one image, verify that the singular alias equals `images[0]`. For multiple images, verify that the alias is absent. Only offer and satellite lanes write the alias here.
3. Resolve composition `.spec/...` and manifest-derived source identities to committed `site-media-map.json` `url`s; satellite `06-images/...` sources stage under `public/images/` by the local satellite adapter.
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
   - Only safe local paths (e.g., `/media/photos/team/...`) are permitted

4. **Map providers to location data files in agent-extracted or legacy lanes only**
   - For each location in the project:
     - Filter `leadership` + `providers` entries whose `locations` array includes this location slug
     - Write/update location data file with `providers` field containing the filtered list

5. **Update shared team directory**
   - Write `src/data/shared/team-directory.json` with full leadership + providers arrays
   - Each entry: `{ name, credentials, position, imageSrc, locations[] }`

**Subroutine reference:** [`_shared/subroutines/prep/parse-team-csv.md`](../../../_shared/subroutines/prep/parse-team-csv.md)

---

### Phase 5: Tailwind Setup

**Load:** `tailwind-setup.md`

**Load:** `font-setup.md`

### Phase 6: Content Collections (Optional)

**Load:** `content-collections.md`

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
- Compare the mockup section to the `.astro` file and confirm its section, content and bindings are present.
- Keep shared components that preserve those functions. Record markup/class differences as review findings.

**Verification checklist (blocking):**
- [ ] Every mockup `data-section` exists as a component (`data-section` required for automated verification)
- [ ] Each section's content (headings, copy, list items) is present in the component or its data
- [ ] Each interactive element and data binding the mockup declares exists

**If blocking mismatch:** fix the component, or halt. Blocking failures name the component file and the missing section, content or binding. Fidelity means functional match, not identical form.

**Non-blocking:** form differences — class string order, attribute order, element order, paraphrase preserving meaning — are recorded as review findings in `fidelity_report`, not fixed and not halted.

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

**Load:** `content-rendering-helpers.md`

### Phase 8: Layouts

**Load:** `layouts.md`

### Phase 9: Islands (Svelte Only)

**Load:** `islands.md`

### CHECKPOINT GATE: Pre-Page Assembly (BLOCKING)

Before Phase 10, run the automated architecture check in [pre-page-gate.md](pre-page-gate.md#process) and complete the manual checklist below. A non-zero exit blocks page assembly.

**Manual verification checklist (ALL must be TRUE):**

| # | Check | Command | Expected |
|---|-------|---------|----------|
| 1 | No `pages.json` exists | `ls src/data/pages.json 2>/dev/null` | File not found |
| 2 | No centralized bundles | `ls src/data/services.{ts,json} 2>/dev/null` | File not found |
| 3 | Per-page data files exist | On the website lane, verify the derived file for each resolved census member in its data directory. For the other lanes, check the per-page extraction outputs. | Each page has its data file |
| 4 | Section components created | `find src/components -name "*.astro" \| wc -l` | mockup section count vs built component count printed (no floor) |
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
| Missing data files | Phase 4 incomplete | Rerun the applicable Phase 4 data preparation |
| Few components | Phase 7 skipped | Return to Phase 7, create ALL section components |
| Centralized bundles | Phase 4 misunderstanding | Split into per-page modules |

Pages compose components and data only. `<section>` markup belongs in Phase 7 components.

---

### Phase 10: Pages (Composition Only)

Pages import components and data. For the website lane, follow [page-assembly.md](page-assembly.md) for imports, the member list and typed section props. The examples below apply to the agent-extracted and legacy paths.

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
- **Subsection wiring:** When a section has overflow content, compose the subsection component (e.g., OverflowContent) directly after the parent section component. When the component map includes `contentArea.overflow` for the parent section, use those exact classes for the subsection wrapper, container, and content. Otherwise, prefer a subsection `variant` visually distinct from the parent section's background, typically a neighboring declared background or a related transitional color (see Principle 6). Never hide the parent section's bottom decorative boundary.

#### Service Page Template (With Full Content Sections)

When rendering service pages with writer content (from Phase 4C), use the registry to load per-page content:

```astro
---
// src/pages/[...service].astro
import Layout from '../layouts/Layout.astro';
import { listServiceRoutes, loadServiceBySlug } from '../data/services/_registry';
import serviceRoutes from '../data/shared/service-family-routes.json';

export function getStaticPaths() {
  // Resolved members at their writer-manifest routes — never enumerate the data folder.
  return listServiceRoutes().map(({ slug, route }) => ({
    params: { service: route.replace(/^\/+|\/+$/g, '') },
    props: { slug },
  }));
}

const { slug } = Astro.props;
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
          {serviceRoutes.filter((r) => service.relatedServices.includes(r.slug)).map((r) => (
            <a href={r.href} class="btn-secondary px-4 py-2">
              {r.label}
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

2. For each **dynamic-route template page** (`[...<param>].astro`):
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

Run the one build entry command, which owns the strict chain media publish →
page-data derivation → CSP policy compile → `npm run build`:

```bash
bun .claude/skills/dev-build-astro/scripts/build-entry.ts \
  --project <output_path> \
  [--writer-content <writer_content_path> \
   --compositions <composition_maps_path>] \
  [--component-map <component_library_path>/_component-map.json] \
  [--bundle-root <bundle_path>] \
  [--map-path <site_media_map_path>] \
  [--analytics <analytics_config_path>] \
  [--forms <forms_path>] \
  [--meta-mapping <meta_mapping_path>] \
  [--page-plan <page_plan_path>] \
  [--embed <note.json>]... \
  [--design-system <design_system_path>]
```

Pass the writer/composition pair only when both inputs are bound; when neither
is bound, omit the pair (the legacy lane skips derivation) together with
`--component-map`. Whenever the pair is passed, `--component-map` goes with it:
composition-driven derivation halts without it. Exactly one of the pair bound
is a malformed invocation — resolve the missing input upstream, never a
command variant. Pass `--bundle-root`/`--map-path`/`--design-system` only when
the matching input is bound, `--analytics`/`--forms` only for the files that
exist, and one `--embed` per provider-embed note as in the setup contract.

When `offer_slug` is bound, pass `--offer-slug <offer_slug>` and omit
`--writer-content`/`--compositions`: the entry then skips media publish and
derivation, which the offer lane owns. The derivation step rewrites page data
from the writer census and compositions on every build, so no writer-page edit
needs an intermediate step, and a writer page that does not fit its composition
fails the entry with file and line before the build runs.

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
- List largest JSON files in `dist/`.
- If a JSON is too large: split by page (one file per route) and load via `import.meta.glob()` or per-slug endpoints.

### Phase 16: Verify Mockup

Compare built output to original mockup:

1. Count sections in mockup
2. Count sections in built pages
3. Verify >= 95% completeness
4. Document any justified omissions

### Phase 17: Document

Write execution log to `handoff.outputs.log_path`.

### Phase 18: Post-Execution Architecture Verification (BLOCKING)

Use the gate runner results from [Final Verification](../../SKILL.md#final-verification) in the report below.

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
- [ ] Largest JSON: [filename] ([size])

Content Safety Checks:
- [ ] `markdown-leak-dist` found no raw markdown in HTML output: [PASS/FAIL]
- [ ] `h1-meta-content` found exactly one non-empty H1 per route: [PASS/FAIL]
- [ ] `sitemap-shape` found a parseable `dist/.build-origin.json`, a flat below-limit sitemap with indexable-route parity and no malformed, duplicate, relative, mixed-host, `noindex`-listed, or dirty `<loc>` entries, and every indexable route's canonical/og:url/twitter:url head tag equal to the record-derived URL: [PASS/FAIL]
- [ ] `archetype-intent` found every manifest-listed archetype route built and noindexed: [PASS/FAIL]
- [ ] `consent-lifecycle` found no permanently closed consent state: [PASS/FAIL]
- [ ] `csp-freshness` found the `csp` block in `dist/.build-origin.json` equal to the freshly recomputed `contributions_sha256` and header for the current contribution inputs, and `dist/_headers` byte-equal to the writer's render of those inputs (neither `CSP_STALE` nor `HEADERS_STALE`): [PASS/FAIL]
- [ ] `schema-conformance` found exactly one JSON-LD script containing one bound schema graph per indexable route with resolved same-page `@id` references and no producer tokens: [PASS/FAIL]
- [ ] No writer metadata in data files: [PASS/FAIL]
- [ ] All set:html sinks use md() or sanitize: [PASS/FAIL]

Content Completeness Checks:
- [ ] 0 unaccounted render-eligible keys per page (strict mode): [PASS/FAIL]
- [ ] No <p set:html={md( nesting in any component: [PASS/FAIL]
- [ ] No RichBlocks imports remaining: [PASS/FAIL]
- [ ] All sections props consumed (not just destructured): [PASS/FAIL]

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
- [ ] Composition consumption proof: [N] sections present per page, [M] marker findings: [PASS/FAIL]
- [ ] CUSTOM pages have sections wrapper: [PASS/FAIL]
- [ ] Zero composition-driven pages missing a declared section or its content: [PASS/FAIL]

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
| `components` | All components from mockup created |
| **`component_fidelity`** | **Phase 7B fidelity check passes (missing sections/content/bindings block; form diffs recorded as findings)** |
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
