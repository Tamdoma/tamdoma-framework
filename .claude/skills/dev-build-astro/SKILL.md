---
name: dev-build-astro
version: "2.3.0"
_schema_version: "3.0.0"
description: |
  Builds production-ready Astro websites with component-first architecture. Converts HTML/Tailwind mockups into Astro components by analyzing sections, extracting content to JSON, and building presentation-only components. Uses Svelte for islands (interactive components). Implements Content Collections, View Transitions, and modern security patterns (CSP, middleware auth). Includes BLOCKING checkpoint gates and post-execution verification to enforce architecture compliance.
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: log
workspace: development

# Input Manifest (handoff.inputs.* contract)
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to build the Astro project (use '.' for single-project)"
    - key: project_name
      type: string
      description: "Project identifier (from blueprint)"
  optional:
    - key: mockup_path
      type: path
      description: "Path to HTML/Tailwind mockup file(s) to convert"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens"
    - key: writer_content_path
      type: path
      description: "Path to per-page writer deliverables folder (contains manifest.yaml)"
    - key: component_map
      type: object
      description: "Component map object (output of phases/mockup-analysis; used for subroutine execution)"
    - key: subroutine
      type: string
      description: "Subroutine to execute (e.g., phases/environment-check, analytics/apply-config)"
    - key: analytics_config_path
      type: path
      description: "Path to analytics-config.yaml (from arch-create-analytics-config)"
    - key: component_library_path
      type: path
      description: "Path to design component library HTML (_component-library.html with comp-* IDs). Required when design chain includes design-create-components."
    - key: ia_path
      type: path
      description: "Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy."
    - key: media_manifest_path
      type: path
      description: "Path to media manifest JSON mapping photos to pages/sections"
    - key: media_manifest_mode
      type: enum
      values: [auto, require, skip]
      description: "Controls behavior when media_manifest_path is absent. 'auto' (default) generates manifest from photos via shared resolver; 'require' halts; 'skip' allows build without photos"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by auto-mode manifest generation in Phase 4D."
    - key: team_data_path
      type: path
      description: "Path to structured team JSON with provider-location assignments"
  variants:
    - when:
        subroutine: "phases/mockup-analysis"
      required:
        - key: mockup_path
          type: path
          description: "Path to mockup HTML/Tailwind file(s) to analyze"
    - when:
        subroutine: "phases/content-extraction"
      required:
        - key: component_map
          type: object
          description: "Component map object (from phases/mockup-analysis)"
    - when:
        subroutine: "analytics/apply-config"
      required:
        - key: analytics_config_path
          type: path
          description: "Path to analytics-config.yaml (from arch-create-analytics-config)"
    - when:
        subroutine: "targeted/apply-change"
      required: []
    - when:
        subroutine: "phases/component-library-analysis"
      required:
        - key: component_library_path
          type: path
          description: "Path to component library HTML (required for design->dev chain)"
    - when:
        blueprint: ["local-business-website", "national-brand-website", "ecommerce-website"]
      required:
        - key: component_library_path
          type: path
          description: "Path to component library from design-create-components"
        - key: composition_maps_path
          type: path
          description: "Path to composition maps from design-create-compositions"
        - key: writer_content_path
          type: path
          description: "Path to writer deliverables folder"
        - key: analytics_config_path
          type: path
          description: "Path to analytics-config.yaml from arch-create-analytics-config"

kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/astro-syntax-quickref.md
      default_load: true
      purpose: Astro syntax quick reference
    - path: libraries/content-collections-guide.md
      default_load: true
      purpose: Content Collections setup and usage
    - path: libraries/content-separation-patterns.md
      default_load: true
      purpose: JSON data file patterns for content
    - path: libraries/csp-security-guide.md
      default_load: true
      purpose: Content Security Policy configuration
    - path: libraries/islands-patterns.md
      default_load: true
      purpose: Svelte islands architecture patterns
    - path: libraries/middleware-auth-patterns.md
      default_load: true
      purpose: Middleware authentication patterns
    - path: libraries/mockup-to-components-guide.md
      default_load: true
      purpose: Converting mockups to Astro components
    - path: libraries/performance-checklist.md
      default_load: true
      purpose: Performance optimization checklist
    - path: libraries/seo-structured-data.md
      default_load: true
      purpose: SEO and structured data implementation
    - path: libraries/tailwind-integration.md
      default_load: true
      purpose: Tailwind CSS v4 integration
    - path: libraries/testing-setup.md
      default_load: true
      purpose: Vitest and Playwright test setup
    - path: libraries/view-transitions-guide.md
      default_load: true
      purpose: View Transitions API usage
context_loading:
  mode: legacy_full
mcp_tools:
  - astro-docs

# PE2: Parallel Execution Flags
parallelizable: true
parallel_mode: internal  # Mixed execution: sequential phases first, then parallel page assembly. Skill manages its own phase sequencing.
parallel_dimension: pages
parallel_max: 5
parallel_condition: "All components must exist before page assembly"
shared_inputs:
  - design_system_path
  - layout_components
  - global_styles
  - data_files
unique_inputs:
  - page_route
  - page_data_file
parallel_notes: |
  5.0: Config/foundation (sequential)
  5.1a: Schema definition (sequential)
  5.1b: Navigation extraction + parity gate (single-writer, sequential)
  5.1c + 5.2: Data extraction + Component build (PARALLEL, navigation artifacts read-only)
  5.3: Page assembly (PARALLEL up to 5 after barrier)
  5.4: Polish/verification (sequential)

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
---

# Astro Development v2.0

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `phases/environment-check` | Project state detection, validation, blocking checks |
| `phases/mockup-analysis` | Analyzing mockup structure, identifying sections |
| `phases/component-library-analysis` | Cross-reference component library comp-* definitions against Astro components |
| `phases/content-extraction` | JSON data file generation, writer content integration |
| `phases/media-asset-integration` | Phase 4D: Media manifest consumption, photo-to-page mapping (fail-closed, semantic safety, asset existence validation) |
| `phases/team-data-integration` | Phase 4E: Team data consumption, provider-to-location mapping |
| `phases/verification-gates` | Mockup fidelity checks, architecture compliance |
| `phases/build-verify` | Build execution, artifact size checking |
| `analytics/apply-config` | Entry point for analytics implementation from config YAML |
| `targeted/apply-change` | Focused modification to an existing Astro project without full pipeline |
| `analytics/gtm` | GTM container tracking with SPA-safe page views (recommended) |
| `analytics/ga4-direct` | Direct GA4 tracking via gtag.js (without GTM) |
| `phases/component-build` | Build Astro components from component library (parallelizable per component batch) |
| `phases/page-assembly` | Assemble pages from composition maps (parallelizable per page, branches on pageType) |
| `prep/compute-batch-assignments` | Verify component phase gate, partition pages into batches for parallel assembly |
| `prep/compute-content-batch-assignments` | Partition page routes into batches for parallel content extraction (runs after nav pre-pass) |
| `batch/page-assembly-batch` | Process a batch of pages for assembly (bounded parallelization, inline execution) |
| `batch/content-extraction-batch` | Process a batch of pages for content extraction -- page-local work only, no shared artifact writes |
| `finalize/content-extraction-finalize` | Run media/team integration after batch content extraction completes (single-writer shared artifacts) |

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss -- handoff inputs and business assets will not be loaded.

**Subroutine Dispatcher:**
When invoked with `subroutine: [partition]/[name]`, load and execute:
`subroutines/[partition]/[name].md`

Supported partitions: `phases`, `analytics`, `prep`, `batch`, `finalize`, `targeted`

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill keeps its full internal phase sequence when no `subroutine` is provided. When `subroutine` is present, run Step 0 and any Step 0.x startup/context-loading steps first, then dispatch only the requested subroutine.

## Purpose

Build production-ready Astro websites using component-first architecture. Every section from mockups becomes an Astro component. Content is separated into JSON data files. Pages are purely compositional - they import components and data, never contain inline HTML content.

## Key Principles

> **MANDATE:** "I never want to leave it up to you to decide whether or not to use data or not. I always want to use data."
>
> This means: Data separation is NOT optional. Content is ALWAYS externalized to JSON files. No exceptions. No judgment calls.

### 1. Component-First Architecture (CRITICAL)
- **Components BEFORE Pages** - Never build pages first
- Every section in a mockup becomes a `.astro` component
- Even single-use sections (homepage hero) must be components
- Pages only compose components - no inline HTML content
- **VIOLATION = BLOCKING** - verify-astro-architecture.js enforces this

### 2. Content Separation (MANDATORY - NOT OPTIONAL)
- **Content is NEVER inline in components** - NO EXCEPTIONS
- All page content stored in `src/data/*.json`
- Components receive content via props only
- Pattern: `page.astro` imports JSON -> passes to components
- **Do NOT decide "this page is simple enough to skip data files"** - ALWAYS use data files

### 2B. Data Granularity (CRITICAL)
- One content file per output page route.
- For dynamic route families (e.g. `/services/[slug]/`), one content file per slug in a folder (e.g. `src/data/services/<slug>.ts`).
- NEVER create "template-level" aggregated data files that contain multiple pages (e.g. `services.ts`, `services.json`, `pages.json`).
- NEVER re-export all per-page content modules from an `index.ts` (this re-creates the central bundle).
- For dynamic loading, use `import.meta.glob()` maps (Vite/Astro) so pages load exactly one content file.

### 2C. Render Coverage (MANDATORY)
- **Every render-eligible key in a page's data file must have a corresponding component render call in the page template.** No silent omissions.
- After assembling each page, enumerate `Object.keys(data)` and `Object.keys(data.sections || {})`, subtract metadata keys (`meta`, `seo`, `slug`, `title`, `route`, `pageType`, `type`, `rawSections`, `relatedServices`), and confirm each remaining key appears in a component prop pass.
- If a key has no render site, either add one or document why it is intentionally excluded.
- **Anti-alias-chain rule:** Do NOT use `a || b` fallback patterns for section rendering. Each render-eligible key must be independently accessed and rendered. Alias chains silently shadow content when both branches exist -- the second key is always dropped.
- **Enforcement:** `verify-composition-coverage.js` enforces this in strict mode (zero orphan keys per page).

### 3. Svelte-Only Islands
- Interactive components use **Svelte exclusively** (2KB bundle)
- No React, Vue, or Preact
- Default directive: `client:visible` (lazy load)
- Only use `client:load` for critical above-fold interactivity

### 4. Mockup Fidelity (CRITICAL)
- When `mockup_path` is provided, the mockup HTML is the UI contract: structure + class strings + copy.
- Start by copying the exact mockup markup into `.astro` components.
- Allowed edits: replace literal strings/urls/src/alt with props; convert repeated blocks to loops only if rendered HTML is identical.
- Disallowed: rewrap/reorder elements, change semantic tags, rename/remove/simplify classes, or rewrite copy.
- **Exception -- Section Padding (see Principle 5):** Section-edge padding utilities (`py-*`, `pt-*`, `pb-*`, `px-*`, `pl-*`, `pr-*`) must be hoisted to the `<section>` wrapper even if the mockup places them on child elements. All other markup stays fidelity-locked.
- Shared components may only replace mockup snippets when their rendered output is identical to the snippet they replace.
- Preserve stable section identifiers from the mockup (`data-section`, `id`) so sections can be checked deterministically.

### 5. Section Padding Ownership
- The `<section>` element (or its designated inner wrapper) owns ALL edge padding -- top, bottom, left, and right.
- Child components contribute zero external padding that affects section rhythm. Components handle only internal content spacing (gaps between siblings, content width constraints).
- Internal spacing between siblings inside a section is controlled by the section wrapper (via `gap` on flex/grid, or `margin-top` on non-first children).
- Content components use `max-width` + `mx-auto` for horizontal centering; the section provides horizontal padding via `px-*`.
- If a component IS a `<section>` itself (e.g., full-bleed hero, overflow-content blocks), it owns its own padding. Components INSIDE a section defer to the parent section.

### 8. CSS Cascade Layer Discipline (Tailwind v4)
- All global element selectors in the project stylesheet must be inside `@layer base`. Unlayered author styles silently defeat Tailwind utilities -- no build error, no warning.
- **Reference:** `libraries/tailwind-integration.md` Section CSS Cascade Layer Discipline for the full rule, exceptions, and examples.

### 7. Composition-Data Vocabulary Contract (MANDATORY)
When a composition system declares section types, a canonical section-to-data-key mapping must be created as a single source of truth. Both the page template and the data files consume this mapping. Ad-hoc per-case key lookups in page templates are prohibited. Build-time validation must verify that every composition section resolves to non-null data for every page.

- **Single mapping module.** Create `_section-map.ts` mapping each section type to its data accessor. Templates import this map -- no switch/case.
- **Canonical section IDs.** Section keys are metadata identifiers from `content_source`/`content_mapping` (kebab-case IDs such as `hero`, `service-intro`, `faq`). Do not derive keys from heading text.
- **Type-safe data bags.** Use explicit per-category interfaces, not `Record<string, T>`. The type system must reject mismatched keys at compile time.
- **No `as any` casts.** Template data access must be fully typed. `as any` is a signal of a broken vocabulary contract.
- **Vocabulary manifest.** When `_vocabulary-manifest.json` exists (from `design-create-compositions` validator), it is the authoritative vocabulary. Data files and templates must match its `canonicalDataKey` values.
- **Build-time audit.** The `composition-coverage` verification gate checks both JSON and TypeScript composition bindings. In strict mode, unresolvable TS bindings fail with `UNVERIFIABLE_TS_BINDING`.

### 6. Organic Subsection Principle (CRITICAL)
When a section's content is too large to fit gracefully, the overflow goes into a **subsection** below. Subsections are distinct visual regions -- not merged blobs, not unrelated blocks.

- **Every section can have a subsection.** This is expected, designed-for behavior -- not an edge case.
- **Subsections use a transitional background.** One step away on the palette from the parent section (e.g., warm gold parent -> beige subsection, beige parent -> offwhite subsection). Never the same background as the parent.
- **Parent decorative boundaries stay visible.** Do not hide bottom rules/bars when a subsection follows. The boundary marks where the section ends and the subsection begins.
- **OverflowContent is the standard subsection component.** Its `variant` prop controls the subsection background. The variant must always differ from the parent section's background.
- **Map-driven overflow styling:** When the component map includes a `contentArea.overflow` specification for a component, use those exact classes for the subsection wrapper, container, and content. The component skill owns the visual treatment; the dev skill owns the trigger decision (whether content actually overflows). When `contentArea.overflow` is absent, apply the existing transitional-background heuristic.
- **Overflow threshold:** When `contentArea.maxParagraphs` is set, count paragraphs in the content source. If count exceeds `maxParagraphs`, apply overflow treatment. If not set, use visual judgment (existing behavior).
- **Multi-strategy overflow resolution:** The `contentArea.overflowStrategies` array lists available strategies in priority order. The composition map may override with `section.overflowStrategy`. Resolution order:
  1. If composition section has `overflowStrategy`: use that specific strategy
  2. Else if component has `overflowStrategies`: use `overflowStrategies[0]` (default)
  3. Else: use `"subsection"` (legacy default)
  Available strategies: `"subsection"` (new visual block with `overflow` classes), `"accordion"` (collapsible `<details>` regions), `"readmore"` (truncate with JS toggle).
- **VIOLATION:** A subsection sharing the same background as its parent with no visible boundary between them. This produces an undifferentiated blob.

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
  const strategies = componentMap[componentName]?.contentArea?.overflowStrategies Section ['subsection'];

  // 2. Fallback classes when component map has no overflow config (transitional-background heuristic)
  const wrapperCls = overflowConfig?.wrapperClasses Section 'bg-gray-50 py-16';
  const containerCls = overflowConfig?.containerClasses Section 'max-w-6xl mx-auto px-6';
  const contentCls = overflowConfig?.contentClasses Section 'prose prose-lg max-w-3xl';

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
    ? (maxParagraphs Section Math.ceil(allParagraphs.length / 2))
    : allParagraphs.length;
  const mainParagraphs = allParagraphs.slice(0, splitIndex);
  const overflowParagraphs = allParagraphs.slice(splitIndex);

  // 6. Resolve strategy: composition override > component default > "subsection"
  const strategy = strategyOverride Section strategies[0] Section 'subsection';

  // 7. Render each partition through md() separately
  const mainHtml = md(mainParagraphs.join('\n\n'));
  const overflowHtml = overflowParagraphs.length
    ? md(overflowParagraphs.join('\n\n'))
    : '';
  ---

  <!-- 8. Main section renders mainHtml + inline overflow strategies -->
  <section class={section.background}>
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
            class="text-primary font-medium underline"
          >
            Read more
          </button>
        </div>
      )}
    </div>
  </section>

  <!-- 9. Subsection strategy renders as a separate visual block below -->
  {overflowHtml && strategy === 'subsection' && (
    <section class={wrapperCls}>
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
  - Split on source markdown paragraphs, then render. Never split post-render HTML -- violates Prohibition 6.
  - Partitioning content-unit arrays with `.slice()` is allowed -- it preserves all content across partitions (no truncation). See Prohibition 6 clarification.
  - `set:html` requires `md()` -- same sanitization invariant as Step 3b.
  - Overflow wrapper class MUST differ from parent section background. The fallback classes (`bg-gray-50`, generic prose) are a safety net -- component map overflow config should always be preferred.
  - When `section.overflow === true` but `maxParagraphs` is absent, content splits at the midpoint to guarantee a non-empty overflow subsection.
  - Strategy branches: `"subsection"` renders a new visual block; `"accordion"` uses native `<details>`/`<summary>`; `"readmore"` uses a JS-toggled hidden region with `aria-expanded`/`aria-controls`/`aria-hidden` state management.

## Input Specification

### Handoff JSON (CC2.x Pattern)

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

### Mandatory Inputs (With Defaults)

| Input | Type | Default | Description |
|-------|------|---------|-------------|
| `output_path` | string | `.` | Project output directory. Default: project root. Use subfolder ONLY for multi-project blueprints. |
| `project_name` | string | (required) | Project name for package.json |
| `writer_content_path` | string | null | Path to writer deliverables folder (for local-business-website blueprint) |

### Prompt User (Ask if not provided)

| Input | Prompt | Default |
|-------|--------|---------|
| `render_mode` | "How should pages render? (static/ssr/hybrid)" | `static` |
| `mockup_path` | "Path to HTML/Tailwind mockup? (or 'none')" | `none` |
| `adapter` | "Deployment target? (static/vercel/cloudflare/node)" | `static` |

### Optional Inputs (Use defaults)

| Input | Type | Default | Description |
|-------|------|---------|-------------|
| `design_system_path` | string | null | Path to design tokens |
| `content_collections` | boolean | true | Use Content Collections |
| `auth_required` | boolean | false | Include middleware auth |
| `view_transitions` | boolean | true | Enable View Transitions |
| `testing` | boolean | true | Include test setup |
| `media_manifest_path` | string | null | Path to media manifest JSON (from orchestrator) |
| `media_manifest_mode` | enum | `auto` | Controls absent-manifest behavior: `auto` generates from photos, `require` halts, `skip` allows build without photos |
| `media_path` | string | null | Path to user-provided photos directory (for auto-mode manifest generation) |
| `team_data_path` | string | null | Path to structured team JSON (from orchestrator) |
| `composition_maps_path` | string | null | Path to composition maps directory (JSON files from design-create-compositions). **Mandatory for website blueprint flows**; optional for standalone/direct-mode builds. |

## Process

### Development Sub-Phase DAG

```
5.0 Config/foundation (static-first default)
  |
  v
5.1a Schema definition (template-type collections only; CUSTOM pages use plain JSON)
  |
  +--> 5.1b Data extraction
  |
  +--> 5.2 Component build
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

> **VIOLATION: CUSTOM pages in slug routes.** NEVER use `[slug].astro` or `[...slug].astro` for CUSTOM pages. Each CUSTOM page has a unique composition and MUST receive a dedicated page file. Collapsing CUSTOM pages into a shared dynamic route causes data key mismatches, empty sections, and rendering failures. See the Page File Strategy Gate in the [page-assembly subroutine](subroutines/phases/page-assembly.md). Enforced by Check 18 in the architecture verifier.

### Step 0: Load Handoff (BLOCKING)

**CRITICAL: This step runs FIRST before any other work.**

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

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `media/MEDIA-INDEX`, `media/photos`

Skip any categories already provided via explicit handoff inputs.

### Phase 1: Environment Check

Validate project state before any operations:

**output_path Resolution (BLOCKING):**
1. If `output_path` not provided -> use `.` (project root)
2. If `output_path` is a subfolder (e.g., `site/`, `web/`, `app/`):
   - Check if blueprint specifies `multi_project: true`
   - If NOT multi-project -> **BLOCK** with error:
     ```
     ERROR: Subfolder output_path requires multi_project blueprint.
     For single-project blueprints, use output_path: "."
     ```
3. Verify sentinel folders exist at output_path parent:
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
- Config exists: Start at `tailwind`
- src/ exists: Start at `mockup_analysis`
- Pages exist: Start at `optimize`

**BLOCKING:** If project exists, NEVER run `npm create astro@latest`.

### Documentation Lookup

When uncertain about Astro APIs, configuration, or patterns:
- Query the astro-docs MCP tool directly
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
|-- .env.development    # Dev environment (SITE=http://localhost:4321)
|-- .env.example        # Environment template for reference
|-- tailwind.config.mjs # Tailwind config
\-- package.json        # Dependencies
```

**Use templates:** Load `kit/pattern-astro-config-template.mjs`

**Create `.env` files:** Copy from `kit/pattern-env.development` and `kit/pattern-env.example`.

**Gitignore:** Use `kit/pattern-gitignore` as the env section of the project's `.gitignore`.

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

**Reference:** `libraries/mockup-to-components-guide.md`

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

**Reference:** `subroutines/phases/component-library-analysis.md`

### Phase 3C: Page Composition Resolution

When `composition_maps_path` is provided, use the composition map JSON files as the primary authority for page assembly:

1. **Read composition entries** -- for CUSTOM pages, read `composition_maps_path/custom/[slug].json` (schema: `composition-v1`); for template-type pages, read `composition_maps_path/templates/[type].json` (schema: `template-composition-v1`). Extract `bodyBackground`, `svgSymbols`, `globalDecorations`, `pages`, and `sections`.
2. **Map routes to templates** -- for each output route, look up the IA template type and find its composition entry. The `pages` array confirms which slugs use which template.
3. **Apply chrome zones** (template compositions only) -- render `chrome.header`, `chrome.footer`, `chrome.breadcrumbs`, and `chrome.sidebar` (when non-null) from the template composition. CUSTOM pages define their own header/footer as section entries.
4. **Apply section order** -- render sections in the exact order specified by the `sections` array (for templates: `contentArea.sections`). Each section entry specifies: `component` (the `comp-*` ID to render), `background` (wrapper class), `decorations` (adjacent elements), and `wrapper` (layout pattern).
5. **Apply page-level styling** -- use `bodyBackground` for the page wrapper, include SVG symbols from `svgSymbols`, and render global decorations from `globalDecorations`.

**Fallback:** When `composition_maps_path` is absent and `mockup_path` is provided, fall back to the `mockup_path` workflow for page composition. For standalone/legacy mockup-only workflows, skip this phase entirely. **For website blueprint flows (local-business, national-brand, ecommerce), `composition_maps_path` is mandatory -- the orchestrator must provide it and the state machine enforces it at the `page_assembly` gate.**

**Content Extraction Integration:** When `composition_maps_path` is present, the composition-driven extraction path (Mode A in `phases/content-extraction`) uses the composition's `content_source` and `content_mapping` fields to produce structured data files that align with component Props. See `phases/content-extraction` for the authoritative specification and `kit/contracts.md` for the component-to-parser registry and output schema.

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

**Reference:** `libraries/content-separation-patterns.md`

### Phase 4C: Writer Content Integration

> **Precedence:** When `composition_maps_path` is provided, the composition-aware extraction in `phases/content-extraction` (Mode A) is the authoritative specification. The utilities below (`parseAllSections()`, `stripWriterMetadata()`, `parseFaqs()`, `parseTable()`) apply to all extraction modes. The Section-to-Storage Mapping and heading-only typed fields below apply ONLY to the legacy non-composition path (Mode B). When compositions are available, the subroutine's composition-driven extraction produces the authoritative data shape -- see also `kit/contracts.md` for the component-to-parser registry and output schema.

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
- **Mode A (composition maps present):** Use section-marker IDs as canonical keys and emit structured entries only (`sectionId`, `parseStatus: "structured"`, `component`, `blocks[]`) per `phases/content-extraction` and `kit/contracts.md`.
- **Mode B (no composition maps):** Legacy extraction may persist `rawSections` for non-composition flows.
- Never mix Mode A and Mode B contracts in a single page output. In Mode A, do not emit `sourceRawKey` or `parseStatus: "fallback"`.

**Pre-processing:** Before parsing content in either mode, apply the writer metadata boundary rule (`<!-- METADATA -->`) so writer-internal metadata never enters renderable content.

#### Step 3A: Composition-Aware Structured Extraction

This skill intentionally defers detailed extraction behavior to:
- `subroutines/phases/content-extraction.md` (authoritative Mode A flow)
- `kit/contracts.md` (authoritative composition-data schema)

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
| Absent/null | `auto` (default) | Invoke `_shared/subroutines/media/resolve-assets` to generate manifest from `media_path`, then proceed. If no photos -> graceful no-op. |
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

**Schema reference:** [`_shared/schemas/media-manifest.md`](../_shared/schemas/media-manifest.md)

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

**Subroutine reference:** [`_shared/subroutines/prep/parse-team-csv.md`](../_shared/subroutines/prep/parse-team-csv.md)

---

### Phase 5: Tailwind Setup

Configure Tailwind CSS v4:

1. Install: `npm install tailwindcss @tailwindcss/vite`
2. Create `src/styles/app.css` with:
   - `@import "tailwindcss"`
   - `@layer base { html { scrollbar-gutter: stable; } }` to prevent layout shifts when scrollbars appear/disappear
   - All global element selectors MUST be inside `@layer base { }` -- see `libraries/tailwind-integration.md` Section CSS Cascade Layer Discipline
3. Configure design tokens via `@theme { }` in CSS (Tailwind v4 CSS-first config)
4. Add `@tailwindcss/vite` plugin to `astro.config.mjs`
5. Install and configure font loading from design system tokens

   **Load:** `subroutines/phases/font-setup.md`

   **NEVER use CSS `@import url()` for external font stylesheets** - see `libraries/tailwind-integration.md` section `External Font Stylesheet Prohibition (CRITICAL)`.

**Reference:** `libraries/tailwind-integration.md`

### Phase 6: Content Collections (Optional)

If `content_collections: true`:

1. Create `src/content/config.ts` with Zod schemas
2. Set up collection folders (blog/, docs/)
3. Configure type generation

**Reference:** `libraries/content-collections-guide.md`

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
- **Value-level fidelity:** Tailwind class tokens from the library must be preserved exactly in the component, including arbitrary value arguments. Do not substitute, round, or "improve" values. If the library says `min-h-[80vh]`, the component must say `min-h-[80vh]` -- not `min-h-screen`. Prohibited substitutions: `min-h-[80vh]` -> `min-h-screen`, `max-w-[580px]` -> `max-w-xl`, `text-white/80` -> `text-gray-200`, `p-[2.5rem]` -> `p-10`. Only deviate if the library's exact token does not compile, and document the deviation.
- Preserve full mockup markup (element hierarchy + attributes), not just classes
- Avoid abstraction drift: shared components must be render-identical to mockup snippets
- Scoped `<style>` only for properties that cannot be expressed as Tailwind utilities (`:global()`, `::before`/`::after`, `@keyframes`, cross-boundary hover selectors)

**Load:** `kit/pattern-component-template.astro`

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

**If mismatch:** fix or halt (do not rationalize; do not "improve").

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
  '[&>h3]:text-xl [&>h3]:font-semibold [&>h3]:mt-6 [&>h3]:mb-3 [&>h3]:text-text-primary',
  '[&>h4]:text-lg [&>h4]:font-semibold [&>h4]:mt-4 [&>h4]:mb-2 [&>h4]:text-text-primary',
  // Lists
  '[&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-4',
  '[&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-4',
  '[&_li]:mb-2',
  // Blockquote
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-text-secondary [&>blockquote]:mb-4',
  // Table
  '[&>table]:w-full [&>table]:mb-4 [&_th]:border [&_th]:px-3 [&_th]:py-2 [&_th]:bg-surface-secondary [&_td]:border [&_td]:px-3 [&_td]:py-2',
  // Horizontal rule
  '[&>hr]:my-6 [&>hr]:border-border',
  // Links
  '[&_a]:underline [&_a]:text-primary hover:[&_a]:text-primary-hover',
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
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-3 [&>blockquote]:italic [&>blockquote]:text-text-secondary [&>blockquote]:mb-3',
  '[&>table]:w-full [&>table]:mb-3 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:px-2 [&_td]:py-1',
  '[&>hr]:my-4 [&>hr]:border-border',
  '[&_a]:underline [&_a]:text-primary hover:[&_a]:text-primary-hover',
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
const proseClasses = "prose prose-lg max-w-3xl text-navy/80 prose-headings:text-navy prose-a:text-primary";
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
import { ViewTransitions } from 'astro:transitions';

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
  <ViewTransitions />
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

**Load:** `kit/pattern-layout-template.astro`

When creating `BaseLayout.astro`, consume the font preload data produced by the Phase 5 font-setup sub-step. Add the recorded `?url` imports to the layout frontmatter and the `<link rel="preload">` tags to `<head>`. If the `<link>` fallback path was used, add preconnect + stylesheet tags instead.

### Phase 9: Islands (Svelte Only)

For interactive components requiring client-side JavaScript:

1. Create `.svelte` component in `src/components/islands/`
2. Use `client:visible` directive (default)
3. Keep bundle minimal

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

**Reference:** `libraries/islands-patterns.md`

### CHECKPOINT GATE: Pre-Page Assembly (BLOCKING)

**MANDATORY VERIFICATION BEFORE PHASE 10**

This checkpoint MUST pass before building ANY pages. Failure here BLOCKS all subsequent phases.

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

**CRITICAL:** Pages are COMPOSITION ONLY. If you find yourself writing `<section>` tags in a page file, STOP - you skipped Phase 7.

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
    <section class="py-16 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-white mb-6">What This Service Includes</h2>
        <div class="space-y-4 text-zinc-400">
          {service.definition.map((p: string) => <p>{p}</p>)}
        </div>
      </div>
    </section>
  )}

  <!-- Signs Section (NEW) -->
  {service.signs?.length > 0 && (
    <section class="py-16 bg-zinc-900 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-white mb-6">Signs You Need This Service</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="text-zinc-300 border-b border-zinc-700">
              <tr>
                <th class="text-left p-4">Sign</th>
                <th class="text-left p-4">What It Indicates</th>
                <th class="text-left p-4">Consequence If Ignored</th>
              </tr>
            </thead>
            <tbody class="text-zinc-400">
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
    <section class="py-16 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-white mb-6">Our Process</h2>
        <ol class="space-y-6">
          {service.process.map((step, i) => (
            <li class="flex gap-4">
              <span class="text-lime-500 font-mono font-bold text-xl">{i + 1}.</span>
              <div>
                <h3 class="font-display font-bold text-white mb-2">{step.step}</h3>
                <p class="text-zinc-400">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )}

  <!-- FAQ Section (NEW) -->
  {service.faqs?.length > 0 && (
    <section class="py-16 bg-zinc-900 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-white mb-8">Frequently Asked Questions</h2>
        <div class="space-y-4 max-w-3xl">
          {service.faqs.map((faq) => (
            <details class="group card p-6">
              <summary class="cursor-pointer font-display font-bold text-white flex justify-between items-center">
                {faq.question}
                <svg class="w-5 h-5 text-lime-500 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </summary>
              <div class="mt-4 text-zinc-400">{faq.answer}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )}

  <!-- Benefits Section (supports both old and new format) -->
  {service.benefits?.length > 0 && (
    <section class="py-16 border-b border-zinc-800">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-white mb-6">Benefits</h2>
        <div class="space-y-4">
          {service.benefits.map((benefit) => (
            typeof benefit === 'string' ? (
              <p class="text-zinc-400">- {benefit}</p>
            ) : (
              <div>
                {benefit.title && <h3 class="font-bold text-white">{benefit.title}</h3>}
                <p class="text-zinc-400">{benefit.content}</p>
              </div>
            )
          ))}
        </div>
      </div>
    </section>
  )}

  <!-- Related Services (NEW) -->
  {service.relatedServices?.length > 0 && (
    <section class="py-16 bg-zinc-900">
      <div class="container-section">
        <h2 class="heading-display text-2xl text-white mb-6">Related Services</h2>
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

**Reference:** `libraries/middleware-auth-patterns.md`

### Phase 12: SEO

Add structured data and meta tags:

1. OpenGraph images (1200x630px)
2. JSON-LD structured data
3. Sitemap via @astrojs/sitemap
4. robots.txt configuration

**Reference:** `libraries/seo-structured-data.md`

### Phase 13: Optimize

Apply performance optimizations:

1. Enable View Transitions in layouts
2. Verify `client:visible` usage
3. Check image optimization
4. Minimize render-blocking resources

**Reference:** `libraries/performance-checklist.md`

### Phase 14: Testing (Optional)

If `testing: true`:

1. Configure Vitest with `getViteConfig()`
2. Set up Playwright for E2E
3. Create test for critical paths

**Reference:** `libraries/testing-setup.md`

### Phase 15: Build

**Runtime Scripts Pre-Check (BLOCKING):** Before running any build command, verify `scripts.build` exists in `package.json`. If missing, return to environment-check to add missing scripts. This pre-check is required because resume paths bypass Gate 2.

Run production build and verify:

```bash
npm run build
```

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

**MANDATORY final verification before marking skill complete.**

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
# Raw markdown leak check
grep -rl '^\#\# \|^\*\*' dist/ --include='*.html' | head -5
# Expect: empty -- no raw markdown syntax in built HTML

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
- [ ] No raw markdown in HTML output: [PASS/FAIL]
- [ ] No writer metadata in data files: [PASS/FAIL]
- [ ] All set:html sinks use md() or sanitize: [PASS/FAIL]

Content Completeness Checks:
- [ ] No substring(0, in *PageContent*.astro: [PASS/FAIL]
- [ ] No blocks[0] cherry-picking in *PageContent*.astro: [PASS/FAIL]
- [ ] No <p set:html={md( nesting in any component: [PASS/FAIL]
- [ ] No RichBlocks imports remaining: [PASS/FAIL]
- [ ] All sections props consumed (not just destructured): [PASS/FAIL]
- [ ] All <div set:html={md( include map-specified proseClasses or fallback contentAreaClasses: [PASS/FAIL]
- [ ] Content Specimen present in component library: [PASS/FAIL]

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

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

---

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
| `layouts` | BaseLayout.astro with ViewTransitions |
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

## PROHIBITED Operations (BLOCKING)

These operations MUST cause immediate skill failure. **Run verification before ANY phase completion.**

### Prohibition 0: Raw Image Tags

Never use raw `<img>` tags without explicit width/height:

```astro
<!-- PROHIBITED -->
<img src={image.src} alt="Photo" />
<img src="/images/photo.jpg" alt="Photo" />

<!-- ALLOWED: Astro Image with dimensions -->
<Image src={photo} alt="Photo" width={800} height={600} />

<!-- RECOMMENDED: OptimizedImage wrapper -->
<OptimizedImage src={photo} alt="Photo" />
```

**Why:** Raw `<img>` without dimensions causes CLS (layout shift) when images load. Always use Astro's `<Image>` component with imported ImageMetadata, or the OptimizedImage wrapper.

**Reference:** `kit/pattern-optimized-image-template.astro`

### Prohibition 0B: External Decorative Assets

Never load decorative assets (textures, patterns, gradients) from external origins:

```css
/* PROHIBITED */
background-image: url('https://grainy-gradients.vercel.app/noise.svg');
background-image: url('https://external-cdn.com/pattern.png');

/* REQUIRED: Self-host in public/ or src/assets/ */
background-image: url('/textures/noise.svg');
```

**Why:** External decorative assets create:
- Dependency chain (delays page render)
- Downtime risk (third-party outages)
- Caching unpredictability
- Privacy/tracking concerns

Self-host all decorative assets. No exceptions for visual effects.

**Reference:** `libraries/performance-checklist.md#third-party-origins-policy`

### Inline Script Requirements

Every `<script>` that touches the DOM must:

1. **Initialize on `astro:page-load`**
   ```javascript
   document.addEventListener('astro:page-load', () => {
     // DOM initialization here
   });
   ```

2. **Re-query DOM nodes inside the handler**
   ```javascript
   // GOOD: Fresh query
   document.addEventListener('astro:page-load', () => {
     const el = document.querySelector('.my-element');
   });

   // BAD: Stale global reference
   const el = document.querySelector('.my-element');
   ```

3. **Prevent duplicate listeners** (event delegation recommended)

Scripts that don't access DOM (pure logic, analytics config) are exempt.

**Reference:** `libraries/view-transitions-guide.md#inline-script-compliance`

### Prohibition 1: Scaffolding Commands
**NEVER:** `npm create astro@latest`, `npx create-astro`, etc.
**Evidence:** `README.md` contains scaffolding template text
**Check:** `grep -l "npm create astro" README.md` should return nothing
**Auto-enforcement:** Skill FAILS if detected

### Prohibition 2: Module Type Change
**NEVER:** Change root `package.json` from `commonjs` to `module`
**Reason:** Breaks `.claude/hooks/*.ts` tooling
**Check:** Root package.json `type` field must remain unchanged
**Auto-enforcement:** Skill FAILS if root package.json type changed

### Prohibition 3: Nested Project Without Flag
**NEVER:** Create `site/`, `app/`, `web/` subfolders for single-project blueprints
**Check:** `ls -d site/ app/ web/ 2>/dev/null` should return nothing unless `multi_project: true`
**Auto-enforcement:** Skill FAILS if subfolder exists without flag

### Prohibition 4: Centralized Multi-Page Bundles (CRITICAL)
**NEVER create files that contain multiple pages' content:**
- `src/data/pages.json` <- EXPLICITLY PROHIBITED
- `src/data/services.ts` or `src/data/services.json`
- `public/data/services.json` or `public/data/pages.json`
- `src/data/<family>/index.ts` that re-exports every per-page module

**Validation command:**
```bash
# This MUST return empty. Any output = VIOLATION
ls src/data/pages.json src/data/services.{ts,json} public/data/services.json 2>/dev/null
```

**Auto-enforcement:** Run `verify-astro-architecture.js` before Phase 10 and after Phase 15

### Prohibition 5: Inline HTML in Page Files (CRITICAL)
**NEVER write `<section>` tags directly in `.astro` page files.**
- Pages are COMPOSITION ONLY
- Every section must be a component imported from `src/components/`
- If writing `<section>` in a page, you SKIPPED Phase 7

**Validation command:**
```bash
# This MUST return empty. Any output = VIOLATION
grep -l "<section" src/pages/*.astro
```

**Evidence of violation:**
- Page file contains `<section class=...>`
- Page file contains raw HTML instead of `<ComponentName {...props} />`
- Page file has >50 lines of HTML content

### Prohibition 6: Content Truncation in Components (CRITICAL)

**NEVER truncate or cherry-pick structured content in components:**
- NEVER use `.substring()`, `.slice()`, or `.split('\n')[0]` on content fields to discard content. (Exception: partitioning content-unit arrays for overflow handling is allowed -- `.slice()` on a paragraph array that distributes ALL content across main + overflow partitions is not truncation. See Principle 6 Overflow Implementation Pattern.)
- NEVER pass structured content to `SectionHeader body=` (which renders as a plain string `<p>`)
- NEVER access only `blocks[0]` when a section has multiple blocks
- NEVER use `.filter(b => b.type === ...)` to discard block types (e.g., filtering out lists/callouts)
- NEVER use a `RichBlocks` intermediate rendering component
- ALWAYS render content via `md()` + `set:html` on a `<div>` with the component's `contentArea.proseClasses` from the map (or `contentAreaClasses` fallback)
- Use mode-appropriate persisted content sources: Mode A uses structured section-ID entries; Mode B uses `rawSections`. Do not require `rawSections` in Mode A outputs.

**Validation commands:**
```bash
# All MUST return empty. Any output = VIOLATION
grep -rn "substring\|\.slice\|\.split.*\[0\]" src/components/*PageContent*.astro | grep -v "allLocations"
grep -rn "blocks\[0\]" src/components/*PageContent*.astro
grep -rn "RichBlocks" src/components/
grep -rn "\.filter(b =>" src/components/*PageContent*.astro
```

### Prohibition 7: Nested `<p>` Tags in Markdown Output (CRITICAL)

**NEVER use `<p set:html={md(...)}>`.** `md()` (marked.parse) wraps text in `<p>` tags. Placing this inside another `<p>` produces `<p><p>...</p></p>` -- invalid HTML that browsers break by auto-closing the outer `<p>`, destroying paragraph spacing and layout.

- ALWAYS use `<div set:html={md(...)}>` for block-level markdown output
- Use `mdInline()` (marked.parseInline) for inline contexts: `<li>`, `<span>`, `<td>`, inside existing `<p>`

**Validation command:**
```bash
# Must return empty. Any output = VIOLATION
grep -rn "<p.*set:html={md" src/components/
```

### Prohibition Enforcement Script

**MANDATORY:** Run before Phase 10 AND after Phase 15:
```bash
bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path> --mockup-path <mockup-path> --component-library-path <library-path> --strict
```

**Exit code 0 = PASS, Exit code 1 = BLOCK (do not proceed)**

---

**NEVER use these commands:**
- `npm create astro@latest` (creates nested project)
- `npm init astro` (interactive wizard)
- `npx astro add tailwind` (interactive)
- Any React/Vue island components

**INSTEAD use:**
- Manual file creation with templates
- `npm install astro tailwindcss @tailwindcss/vite @astrojs/svelte`

## Output Specification

### Project Structure
```
[output_path]/
|-- src/
|   |-- components/        # Presentation-only components
|   |   |-- Header.astro
|   |   |-- HeroSection.astro
|   |   |-- FeaturesGrid.astro
|   |   \-- islands/       # Svelte interactive components
|   |       \-- Tabs.svelte
|   |-- layouts/
|   |   \-- Layout.astro
|   |-- pages/
|   |   |-- index.astro    # Composes components
|   |   \-- about.astro
|   |-- data/              # Content as JSON
|   |   |-- home.json
|   |   \-- about.json
|   |-- content/           # Content Collections
|   |   \-- config.ts
|   \-- styles/
|       \-- app.css
|-- public/
|-- astro.config.mjs
|-- tailwind.config.mjs
\-- package.json
```

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/development/astro-development/[YYYY-MM-DD]-[project].md`

### Handoff Requirements

The execution log provides:
- Project path and structure
- Component inventory with props
- Data files created
- Routes with data sources
- Build status
- Performance notes

## Validation Checklist

Before completing:

### Mockup Fidelity (CRITICAL)
- [ ] When `composition_maps_path` is provided, each route's section order matches its composition map
- [ ] Component HTML matches mockup section structure exactly
- [ ] All Tailwind utility classes from mockup/component-library HTML `class` attributes preserved verbatim (no renaming/simplifying/moving to `<style>`) -- exception: section-edge padding utilities (`py-*`, `pt-*`, `pb-*`, `px-*`, `pl-*`, `pr-*`) may be hoisted to `<section>` per Principle 5
- [ ] Tailwind class values match the mockup/library exactly -- no substituted utilities, rounded dimensions, or inflated spacing (e.g., `min-h-[80vh]` must not become `min-h-screen`)
- [ ] When `component_library_path` is present, class fidelity is verified against component library canonical markup first (library takes precedence over page mockup)
- [ ] Content in JSON files is verbatim from mockup (no paraphrasing)
- [ ] Shared components render identical markup to mockup snippets
- [ ] No sections missing, merged, split, or reordered vs mockup

### Architecture
- [ ] Every mockup section is a component
- [ ] Components have TypeScript Props interfaces
- [ ] No inline content in components
- [ ] Content stored in JSON data files
- [ ] Pages only compose components

### Technical
- [ ] astro.config.mjs valid
- [ ] Build completes with 0 errors
- [ ] Islands use Svelte only
- [ ] Islands use client:visible by default
- [ ] ViewTransitions enabled
- [ ] scrollbar-gutter: stable applied to html element inside `@layer base`

### Content
- [ ] JSON data file per page
- [ ] No placeholder text
- [ ] >= 95% mockup coverage
- [ ] No raw markdown in rendered output: Verify `##` and `**` syntax does not appear literally in built HTML
- [ ] No writer metadata in page data: Verify parsed section content does not contain SEO Principles or Handoff Notes (`sections.*.blocks[].content` in Mode A, `rawSections` in Mode B)
- [ ] All set:html sinks sanitized: Every `set:html` receiving Markdown is wrapped in `md()`

## Quality Criteria

**Good:**
- Component markup matches mockup exactly (lossless translation)
- Tailwind utility classes from mockup/component-library preserved in HTML `class` attributes (not moved to scoped `<style>`)
- Content extracted verbatim (no rewrites)
- Components receive content via props
- JSON data files for all content
- Svelte islands with client:visible
- TypeScript Props interfaces
- ViewTransitions enabled

**Bad:**
- Markup/class drift from mockup
- Paraphrased or "improved" content
- Missing mockup sections
- Shared components that change mockup markup
- Inline HTML content in pages
- React/Vue islands
- client:load everywhere
- No TypeScript props
- Hardcoded text in components

## Sources

- [Astro Documentation](https://docs.astro.build/)
- [Content Collections](https://docs.astro.build/en/guides/content-collections/)
- [View Transitions](https://docs.astro.build/en/guides/view-transitions/)
- [Islands Architecture](https://docs.astro.build/en/concepts/islands/)
- [Official Astro Docs MCP](https://mcp.docs.astro.build/)
