---
name: page-builder
parent_skill: design-create-mockup
inputs:
  required:
  - key: pages
    type: array
    description: 'Array of page types to create variants for (initially: [''homepage''])'
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: output_path
    type: path
    description: Where to write variant mockups
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  - key: assignments_path
    type: path
    description: Path to page/variant assignments file.
  - key: master_handoff_path
    type: path
    description: Path to the master handoff JSON.
  optional:
  - key: ia_path
    type: path
    description: Path to IA deliverable (for navigation structure)
  - key: brand_assets_path
    type: path
    description: Path to logo/images
  - key: asset_map
    type: object
    description: 'Per-section asset metadata: dimensions, aspect ratios, prominence, design notes. When present, enforces content-first layout decisions.'
  - key: media_path
    type: path
    description: Declared photo pool root for prep staging (managed tree `/.spec/shared/business/media/web/photos/`). Prep stages the pool into the delivery folder; when present, variants use real photos and photo treatment decisions are documented in _photo-treatments.yaml.
  - key: variant_styles
    type: array
    items_type: string
    description: Specific DNA named styles to explore
  - key: component_library_path
    type: path
    description: Path to component library directory (page-mockups mode)
  - key: chosen_variant_path
    type: path
    description: Path to client-chosen variant HTML (page-mockups mode -- locked aesthetic source)
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (page-mockups mode -- required for section mapping)
  - key: annotations_path
    type: path
    description: Path to the pulled Lens annotation snapshot JSON (mockup-refine mode). On round N re-entry, chosen_variant_path names the prior final.html.
  - key: reference_site_path
    type: path
    description: Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists
  - key: reference_url
    type: string
    description: Live URL of the reference site; alternative to reference_site_path
  one_of:
  - mode: at_most_one
    keys:
    - reference_site_path
    - reference_url
    description: 'Provide exactly one reference site source: reference_site_path OR reference_url'
---

# Subroutine: build/page-builder

## Purpose

Build ONE definitive page mockup from a pre-computed page assignment. Each build agent operates in isolation — it reads only its own page entry from `_page-assignments.yaml` and produces a single `[page-type].html` file. This is **composition, not exploration**: the aesthetic is locked, component classes are sacrosanct, and composition section order is followed exactly.

## When to Use

Invoke during the build phase of the page-mockup three-phase parallel flow. The orchestrator spawns up to `parallel_max` (5) build agents concurrently, each with a per-page handoff containing `page_type` and `assignments_path`.

---

> **KEY DIFFERENCE FROM build/variant-builder:** The variant-builder explores new aesthetics — each variant invents its own creative direction. The page-builder composes known parts — every decision is constrained by the locked aesthetic and component library. If the component library has a `comp-hero-home` class, you use `comp-hero-home` exactly as defined. You do NOT improvise new component designs.

---

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `page_type` | string | Yes | Which page type to build (e.g., "homepage", "about", "service") |
| `assignments_path` | string | Yes | Path to `_page-assignments.yaml` written by prep agent |
| `master_handoff_path` | string | Yes | Path to master handoff JSON |
| `pages` | array | Yes | Page types (hooks enforce at `validate-handoff-schema.ts:468`) |
| `content_path` | path | Yes | Path to content deliverable directory |
| `output_path` | string | Yes | Where to write the page HTML file |
| `design_system_path` | string | Yes | Path to design system with `tokens.yaml` |

**Note:** The per-page handoff must include `user_confirmation.proceed: true` — required by hooks at `validate-handoff-schema.ts:720`.

## Process

### Step 1: Read Page Assignment

Read `_page-assignments.yaml` from `assignments_path`. Extract:
- Own page entry matching `page_type`
- `locked_aesthetic` — all aesthetic values (animation tier, spacing, shadows, radius, banding, typography)
- `available_components` — full list of `comp-*` classes
- `shared_context` — paths to tokens, component library, content, composition maps

### Step 2: Read Composition JSON for Section Order

Read the composition JSON for this page type from `shared_context.composition_maps_path`:
- For CUSTOM pages: read `composition_maps_path/custom/[slug].json`, extract `sections[]` array
- For template types: read `composition_maps_path/templates/[type].json`, extract `contentArea.sections[]`
- Extract section order, component assignments, and content mappings

**RULE: Composition section order is authoritative.** Sections appear in the mockup in the exact order specified by the composition JSON. No reordering, no omission, no insertion of sections not in the composition.

### Step 3: Read Content for This Page Type

Read the content file(s) for this page type from `content_path`:
- Read manifest.yaml to locate the correct content file
- Extract all headings, body copy, CTAs, and structured data

**RULE: Real content is mandatory.** No lorem ipsum, no placeholder text, no paraphrasing. Use the exact copy from the writer deliverables.

### Step 4: Read Component Library

Read `_component-library.html` from `shared_context.component_library_path`:
- Identify which `comp-*` classes to use for each composition section
- Match section purposes to component categories
- Note which components have image variants (from `available_components[].imageVariant` in assignments)

**RULE: Component classes are sacrosanct.** Every `comp-*` class used in the page mockup must exist in the component library exactly as defined. Do not invent new `comp-*` classes. Do not modify the internal structure of components.

### Step 4.1: Composition Coverage Pre-Check (defense-in-depth)

Before proceeding to composition, verify composition coverage using the deterministic `section_component_map` from this page's assignment entry:

1. Read `section_component_map` for this page type from `_page-assignments.yaml`
2. For each entry in the map, confirm the mapped `comp-*` class exists in `available_components`
3. If any entry maps to `null` or a non-existent component: **FAIL** with an explicit error:
   ```
   HALT: COMPOSITION_COVERAGE_GAP
   Page: [page_type]
   Missing components for composition sections:
   - [section_name] → [mapped comp-* or null] — not found in component library
   Action: Re-run design-create-components with content_path to generate missing components
   ```

This check uses the deterministic mapping produced by page-planner — no fuzzy matching. It is a secondary defense — the primary coverage gate runs at `design-create-components` completion.

### Step 4.5: Select Image or Base Variant Per Section

When `media_context` is present in assignments (indicating client photography was staged into the delivery folder):
1. For each section that has an image-eligible component, decide whether to use the base or image variant:
   - Use image variant (e.g., `comp-section-{root}-image`) when an available photo genuinely fits the section's content and purpose
   - Use base variant (e.g., `comp-section-{root}`) when no suitable photo exists, or the section works better without imagery
2. Not every section needs the image variant — only use it when an available image adds genuine value
3. When no suitable client photo exists for a section, fall back to the base variant (e.g., `comp-section-{root}`) which uses CSS gradient backgrounds. Do NOT use external stock photo URLs (unsplash.com, pexels.com, placeholder.com, etc.) — the same no-external-images policy applies in both variant and page flows
4. Document which variant was chosen and why for each section (used by page-assembler notes)

**Photo Path Resolution:** Photos come only from the staged `asset_paths`/`media_context` entries in the assignments — `media_context.media_path` names the staged bundle root (`assets/`) and `media_context.provenance_path` its `assets/provenance.json`. Reference a photo by its staged `assets/photos/…` path relative to the HTML file (for example `<img src="assets/photos/hero.jpg">`). Every `<img src>` resolves inside the delivery folder. The worker never writes a binary file.

**Video Uses:** When the staged `video_groups[]` in `media_context.provenance_path`'s `provenance.json` contains a use the design assigns to this page's section, emit the `kit/video-playback.md` markup for its role — background video emits the contract's markup plus its reference controller verbatim (adapt only the toggle's markup, styling, and accessible-name text; the reference controller already syncs aria-pressed and the label span); every video reference resolves inside the delivery folder.

When `media_context` is absent, use base variants for all sections.

### Step 5: Load Tokens and Configure Tailwind

Read `tokens.yaml` from `design_system_path` and inject ALL tokens into the Tailwind config. This is identical to the variant-builder token loading.

### Step 5.5: Map Reference Sections (BLOCKING)

The handoff carries exactly one of `reference_site_path` or `reference_url` (enforced by `one_of`).

1. Resolve the reference source from `reference_site_path` or `reference_url` in the master handoff (`master_handoff_path`).
2. Apply `kit/contracts.md` → "Reference Section Mapping" before writing any HTML.
3. Record each unmapped reference section as an `UNMAPPED_REFERENCE_SECTION: [name]` finding — never silently drop it.

### Step 6: Compose Page HTML

Build the full page HTML using the locked aesthetic:

1. **Tailwind config:** Inject ALL brand tokens (identical to variant-builder)
2. **Fonts:** Load from `_font-delivery.json` beside `_component-map.json`
3. **Section order:** Follow composition JSON exactly — each section maps to one or more `comp-*` components
4. **Component usage:** Use `comp-*` classes verbatim from the library
5. **Content:** Insert real content from writer deliverables into component slots
   - Do not insert headings inside a writer paragraph — an injected heading breaks the sentence the coverage gate checks
   - Attributions are verbatim — quote and testimonial attribution lines reproduce the writer text exactly
6. **Spacing:** Apply locked `spacing_rhythm` values from assignments
7. **Shadows:** Apply locked `shadow_approach` from assignments
8. **Border radius:** Apply locked `border_radius` from assignments
9. **Background banding:** Apply locked `background_banding` pattern from assignments
10. **Typography:** Apply locked `typography_scale` from assignments
11. **Animations:** Reuse the chosen variant's own motion code carried through the locked aesthetic — same `animation_tier` and `animation_library` as the chosen variant. When that code loads an engine from a CDN, keep its resilience guard verbatim (typeof guard + fallback timer + try/catch)
12. **Navigation:** From IA structure, consistent across all pages
13. **Responsive:** Apply breakpoints (375px, 768px, 1024px, 1440px)
14. **Reduced-motion:** CSS `prefers-reduced-motion` media query (mandatory)
15. **`data-section` attributes:** Every `<header>`, `<section>`, `<footer>` gets a `data-section` attribute

### Step 7: Write Output

Write the completed HTML to `output_path/[page-type].html`.

Write per-page execution log to `outputs.log_path` with:
- Page type and composition source
- Components used (list of `comp-*` classes)
- Locked aesthetic values applied
- Section count and order

### Step 7.1: Mockup Coverage Gate (BLOCKING)

Run the sentence-coverage gate against the page you just wrote:

```bash
bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <master_handoff_path> --pages <page_type>
```

- Exit 0: continue. Stdout prints `COVERAGE pass matched=N missing=0 invented=N`.
- Exit 1: **FAIL** as `FAIL: MOCKUP_COVERAGE` — list the missing writer sentences from the stdout line and `<deliverable_dir>/_coverage-report.json`.
- Exit 2: **HALT** as `HALT: <code>` using the code printed on stderr (for example `HALT: PAIRING_UNMATCHED_FILE`).

## Output

| File | Location | Description |
|------|----------|-------------|
| `[page-type].html` | `output_path` | Definitive page mockup HTML |
| Per-page log | `outputs.log_path` | Build decisions and component usage |

## Validation

Run the **Page Mockup Validation Checklist** from `kit/contracts.md` as a self-check before returning:

- [ ] Every `comp-*` class in the page HTML exists in the component library
- [ ] Composition coverage: every section in this page's composition JSON has a matching `comp-*` component (Step 4.1 pre-check passed)
- [ ] Section order matches composition JSON exactly
- [ ] No lorem ipsum or placeholder text (`Lorem ipsum|dolor sit amet|[TODO]|[PLACEHOLDER]|[TBD]`)
- [ ] Locked aesthetic applied: animation tier matches assignments
- [ ] Motion reuse: the page reuses the chosen variant's own motion code; when that code loads an engine from a CDN, its resilience guard is preserved verbatim (`typeof` guard, reveal fallback, timeout, `onerror`, try/catch). Commented-out snippets do NOT satisfy this check.
- [ ] Locked aesthetic applied: spacing rhythm matches assignments
- [ ] Locked aesthetic applied: shadow approach matches assignments
- [ ] Locked aesthetic applied: border radius matches assignments
- [ ] Responsive breakpoints present (375px, 768px, 1024px, 1440px or Tailwind sm:/md:/lg:/xl:)
- [ ] `prefers-reduced-motion` media query present
- [ ] All tokens injected into Tailwind config
- [ ] `data-section` attributes on all section elements
- [ ] Real content from writer deliverables (not paraphrased)
- [ ] Paragraph census (advisory): for early detection only, aggregate rendered paragraph count >= source paragraph count. Authoritative content-completeness enforcement is `test-verify/verify/mockup-content-coverage`.
- [ ] Mockup coverage gate passed: `run-coverage.ts --handoff <master_handoff_path> --pages <page_type>` exited 0 (Step 7.1)
- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing

## Return

```
DONE
Log: [outputs.log_path]
```
