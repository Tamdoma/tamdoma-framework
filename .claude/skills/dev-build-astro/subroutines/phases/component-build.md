---
name: phases/component-build
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Build Astro components from the component library HTML. Converts comp-*
  design component definitions into .astro component files with proper Props
  interfaces, Tailwind classes, and content area wiring.
inputs:
  required:
    - key: component_library_path
      type: path
      description: "Path to _component-library.html"
    - key: component_map
      type: path
      description: "Path to _component-map.json"
    - key: design_system_path
      type: path
      description: "Path to design system tokens"
    - key: batch
      type: array
      description: "Component IDs to build in this batch"
  optional:
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). Components write under src/offers/<slug>/components/ and data reads point at src/offers/<slug>/data/; when absent, paths are unchanged."
    - key: collection_types
      type: object
      description: "Collection type definitions from 5.1a (for template-type components)"
    - key: analytics_config_path
      type: path
      description: "Path to analytics-config.yaml from arch-create-analytics-config"
outputs:
  - key: component_files
    type: array
    description: "Astro component files in src/components/ organized by taxonomy category"
---

# Subroutine: phases/component-build

## Purpose

Build Astro components from the component library HTML. Converts `comp-*` design component definitions into `.astro` component files with proper Props interfaces, Tailwind classes, and content area wiring.

Parallelizable — one agent per component batch.

## When to Use

Invoke during sub-phase 5.2 of dev-build-astro. Runs in parallel with phases/content-extraction (5.1b) after schema definition (5.1a) completes.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `component_library_path` | string | Yes | Path to `_component-library.html` |
| `component_map` | object | Yes | Parsed `_component-map.json` |
| `design_system_path` | string | Yes | Path to design system tokens |
| `collection_types` | object | No | Collection type definitions from 5.1a (for template-type components) |
| `batch` | array | Yes | Component IDs to build in this batch |
| `offer_slug` | string | No | Bound offer slug (join mode); scopes writes to `src/offers/<slug>/` and `public/offers/<slug>/` |
| `analytics_config_path` | path | No | Path to analytics-config.yaml from arch-create-analytics-config |

## Process

### Analytics Event Markup

When `analytics_config_path` is supplied and the config's `tracking.custom_events` includes the `cta_click` event (selector `[data-track-cta]`), mark CTA elements with `data-track-cta` and `data-cta-location="<location>"`. When the input or the event is absent, emit no tracking markup and do not halt.

### Offer-Scoped Paths

When `offer_slug` is bound, write every component file under `src/offers/<slug>/components/[category]/` instead of `src/components/[category]/`, and keep generated imports inside the offer root: shared data imports read `src/offers/<slug>/data/` (for example the header's navigation import), and emitted asset URLs resolve under `public/offers/<slug>/`. Nothing writes to `src/components/`, `src/data/shared/`, or another offer's folders. When `offer_slug` is absent, `src/components/[category]/[ComponentName].astro` and all other paths in this document apply unchanged.

### Step 1: Read Component Definitions

For each `comp-*` ID in the batch:
1. Extract the HTML block from `_component-library.html`
2. Read properties from `_component-map.json` (category, source, image variant, content area)
3. Load design tokens for color/typography mapping

### Step 2: Build Props Interface

For each component, define a TypeScript Props interface. Components follow the **container + block pattern**:

**Section container components** (`SectionBenefits.astro`, `SectionFaq.astro`, etc.):
```typescript
interface Props {
  sectionId: string;  // metadata section identifier (e.g., "benefits", "faq")
  blocks: Array<{ heading?: string; content: string; shape: string }>;
  background?: string;
  className?: string;
}
```

**Block components** (`BlockFeatureItem.astro`, `BlockFaqEntry.astro`, etc.):
```typescript
interface Props {
  heading: string;
  content: string;
  image?: { src: string; alt: string };
  className?: string;
}
```

Rules:
- The Props contract is `interface Props` or `type Props = {...}` only. Every other form — `interface Props extends Base`, an imported `Props` type, a non-literal alias such as `type Props = A & B` — is unreadable to the component loader and surfaces as a `props-unavailable` finding at the binding checks.
- Section containers receive a `blocks[]` array and render block component children
- Block components render individual content units. Every markdown-typed prop renders through `md()`/`set:html` (block) or `mdInline()` (inline).
- Image props only for image-eligible blocks
- All text content comes through props (never hardcoded)
- `contentArea` prose rendering is driven by the component map. On custom pages, prose should be rare — if a custom page section renders as prose and contains repeating content items, the component map likely has a missing block definition. On template pages, prose is expected and normal.
- Href-bearing props, including props named `href`, `url`, `route`, or props shaped like route entries, are received from props or data. Components never derive render-eligible hrefs from sibling slugs.

### Step 3: Typed Navigation Shell

Instantiate `kit/typed-header-template.astro` and `kit/typed-mobile-nav-template.astro` per `libraries/typed-nav-rendering.md` Slot Recipe. Never rebuild the nav shell or mobile drawer from mockup HTML; only the panel content components come from the component library.

The generated `Header.astro` imports `src/data/shared/navigation.json`, statically imports the matching `comp-dropdown-*`/`comp-mega-menu-*` panel content components, builds the `components` map, and passes both into the kit template. Mobile nav follows the same pattern through `kit/typed-mobile-nav-template.astro`.

### Step 4: Convert HTML to Astro

Transform the design component HTML into an Astro component:

1. **Preserve Tailwind classes exactly** — Tailwind fidelity is critical
2. **Replace hardcoded text** with `{prop}` expressions
3. **Section containers** iterate `blocks[]` and render block component children
4. **Markdown-typed props** declared in component-map `markdownFields` render through `md()` for block contexts and `mdInline()` for inline contexts. Helper choice is context-driven.
5. **Preserve scoped styles** only where Tailwind cannot express the style (animations, pseudo-elements)
6. **Add `data-section` attributes** using the root name (strip `comp-section-`, `comp-block-`, or `comp-` prefix in that specificity order from the component ID)
   - A section container root also renders `id={sectionId}`, copied from `kit/pattern-section-container.astro`. It replaces any literal mockup root id, so the composition consumer id that page-assembly passes lands on the root and lock fragments resolve. `data-section` stays a literal string.
7. **Thin-form branch** — read `thin_form` from the component map entry. When declared, build the thin branch per `kit/pattern-thin-note.md`: the thin form renders when the rendered member count across the component's collection props is 0 or 1, inside the component's ONE literal `data-section` root — the same root element every form renders, carrying `data-state="empty"|"single"` and, for the note form only, `data-thin-form="note"`. The thin branch is never a second root element and never a shared root-owning component: `thin_form: "comp-section-note"` names the note form, whose shared inner markup is `NoteCard` — a `<div>` card rendered inside that root, never the standalone `comp-section-note` component, which keeps its own section root and `{heading, body}` contract — and a `thin_form` equal to the component's own ID renders its own thin layout.
8. **Route JavaScript-emitted local asset URLs through `assetUrl()`** from `src/scripts/asset-base.js`, passing a site-root-relative path without a leading slash. The site-root-relative path comes from `site-media-map.json` `url` values (planned destinations), never a hand-derived `/images/` or `assets/` literal. Per-component mockup-prefix derivation is prohibited.
9. **Form components carry the provider wiring.** A component that renders a lead `<form>` takes one optional typed `formspark` prop (`{action, botpoisonPublicKey, redirect, error, pageUrl, fileUploadField?}`). When it is set, the component itself renders `method="post"`, the action, `data-botpoison-public-key`, `data-source-fields`, the `_redirect`/`_error`/`_append` and `page_url` hidden inputs and the empty source-field inputs, per `_shared/subroutines/forms/formspark.md` Step 3. When `fileUploadField` is set, the component renders the named upload carrier per `_shared/libraries/formspark/INDEX.md` rule `upload-field`. Every section that embeds the form forwards the prop unchanged. Page assembly only passes the object. It cannot add markup inside a built component, and the form provider is known only after component build.

### Step 5: Handle Image Variants

For components with image variants:
1. Build base variant component (no image, design-complete without it)
2. Build image variant component (photo structurally integral)
3. Both share props interface but have different HTML structure
4. Wire variant selection in the parent via a `variant` prop
5. Every `SectionImage` whose `src` resolved through `site-media-map.json` renders through the kit `pattern-optimized-image-template.astro` `/media` form: pass `src`, `alt`, `width`, `height` and `candidates` from the entry verbatim, and author `sizes` as the painted width per `libraries/performance-checklist.md`. This covers both layers of a doubled hero — each layer gets its own OptimizedImage. Pass `phoneSrc` only for a full-bleed cover hero under a scrim/gradient/overlay, setting it to the phone-width candidate url; the section component chooses it, never inferred from `treatment`. For such an image emit no `<link rel="preload" as="image">` hero preload — `priority` (`fetchpriority="high"`) replaces it.

### Step 6: Handle OverflowContent

Read `libraries/content-separation-patterns.md#overflow-rendering-pattern` before wiring overflow. Components own strategy-specific markup (`subsection`, `accordion`, `readmore`) and must preserve the content area classes declared there.

For components with `contentArea` overflow configuration, wire the overflow rendering based on the resolved strategy:
1. `"subsection"` → overflow slot below the main section with `contentArea.overflow` classes (follow `libraries/content-separation-patterns.md#overflow-rendering-pattern`)
2. `"accordion"` → `<details>`/`<summary>` container within the component for overflow items (CSS-only, no island)
3. `"readmore"` → truncated container with show/hide toggle within the component
4. Overflow content renders when content exceeds the component's `maxParagraphs` threshold or composition forces `overflow: true`

A version-sensitive API use or an unsupported/erroring pattern during conversion (Step 4) or overflow wiring (Step 6) triggers one `connectors/context7` call at the `version-sensitive-api` or `erroring-pattern` boundary respectively, with the real question and resolved version, when preloaded evidence does not answer it. The execution log records the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` per lookup (`proof: yes` only when `served_version` equals `requested_version` verbatim; rejected candidates go to lookup diagnostics as `{subject, candidate, reason_rejected}`), never the excerpt.

### Step 7: Write Component Files

Write to `src/components/[category]/[ComponentName].astro`:
- One file per component (base variant)
- Image variant as a separate file or conditional within the same component
- Follow the naming convention: `comp-hero-split` → `HeroSplit.astro`, `comp-section-faq` → `SectionFaq.astro`, `comp-block-feature-item` → `BlockFeatureItem.astro`

## Output

Astro component files in `src/components/` organized by taxonomy category.

When the built-component to mockup-section ratio is low, record `COMPONENT-CHOICE <component> choice=<keep|merge|drop> reason=<why> evidence=<what you saw>` in the execution log before continuing.

## Validation

- [ ] Every component in the batch has a corresponding `.astro` file
- [ ] Props interfaces define all required content fields
- [ ] No hardcoded text in any component (all from props)
- [ ] Tailwind classes preserved exactly from component library HTML
- [ ] Every markdown-typed prop (per component-map `markdownFields`) renders through `md()` (block) or `mdInline()` (inline); no markdown-typed prop renders as bare `{prop}`
- [ ] All href-bearing props come from per-route data or canonical route projections
- [ ] Every JavaScript-emitted local asset URL uses `assetUrl()` with a slash-free `site-media-map.json` `url` value; no component derives a mockup prefix or hand-writes a `/images/` literal
- [ ] Image variants have structurally different HTML from base variants
- [ ] OverflowContent wiring present where component map specifies it
- [ ] `data-section` attributes match component IDs
- [ ] Every section container root renders `id={sectionId}` per `kit/pattern-section-container.astro`, with no literal mockup root id
- [ ] Every component whose map entry declares `thin_form` renders its thin branch per `kit/pattern-thin-note.md`: one literal `data-section` root per component file with `data-state` on it in the thin forms, `data-thin-form="note"` on that same root only in the note form — never on the prose fallback or an own-form thin — and no second root element or root-owning shared component
- [ ] Nav shell and mobile nav instantiate the typed kit templates; nav components carry `data-nav-panel-type`/`data-nav-panel-label` markers
- [ ] When `offer_slug` is bound, every written file sits under `src/offers/<slug>/` or `public/offers/<slug>/` and no shared dirs were touched
- [ ] When a parent component's scoped `<style>` targets CSS classes rendered by child components, those selectors use Astro's `:global()` wrapper because scoped styles do not cross component boundaries
- [ ] Every component rendering a lead `<form>` exposes the optional `formspark` prop and every section embedding the form forwards it unchanged
