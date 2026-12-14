---
name: component-construction
parent_skill: design-create-components
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write component library deliverables
  - key: chosen_variant_path
    type: path
    description: Path to the selected variant HTML file
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: pages
    type: array
    description: All page types to build components for
  optional:
  - key: business_scope
    type: string
    description: Project business scope for the per-row Local-Business Coverage Contract in kit/contracts.md.
  - key: industry
    type: string
    description: Project industry for the service-area grid. The client-gallery row applies regardless of industry.
  - key: brand_assets_path
    type: path
    description: Path to logo/images
  - key: media_path
    type: path
    description: Path to user-provided photos directory (hero images, team portraits, location shots).
  - key: ia_path
    type: path
    description: Path to IA deliverable. When present, navigation hierarchy must be represented.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory.
---

# Subroutine: build/component-construction

## Purpose

Build components as HTML from the chosen variant's aesthetic — Tailwind utilities when the variant uses Tailwind, the variant's own carried CSS otherwise — producing the component library HTML, component map JSON, carried variant code, and motion record.

## When to Use

Phase 3 of the design-create-components process. Runs after gap-analysis (Round 2, sequential).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `gap_table` | object | Yes | Output from Phase 2 (gap-analysis) — prioritized component list with `source` field |
| `chosen_variant_path` | string | Yes | Path to the chosen variant HTML file |
| `design_system_path` | string | Yes | Path to design system tokens (`tokens.yaml`) |
| `output_path` | string | Yes | Where to write the output HTML files |
| `content_path` | path | Yes | Path to content deliverable directory (read content files directly) |

## Process

### Step 1: Map Tokens to Tailwind (Tailwind variants only)

When the chosen variant uses Tailwind, read `tokens.yaml` and create Tailwind CDN config:
- Always load the pinned Tailwind v3 preview CDN with typography plugin: `<script src="https://cdn.tailwindcss.com/3.4.17?plugins=typography"></script>` — required for Content Specimen (always present) and all `prose` utility classes
- Map ALL token values into Tailwind custom config
- Brand colors (full 50-950 scales)
- Surface colors, typography colors, semantic colors
- Font families from the chosen variant's `<script type="application/json" id="font-delivery">` note in its `<head>`
- Font delivery: copy the note's local font files into `_font-assets/` beside `_component-map.json`, write the note as `_font-delivery.json` beside `_component-map.json` with `assets_root: "_font-assets"` and unchanged `files[].path` values, and load fonts in `_component-library.html` from that note

When the variant does not use Tailwind, skip the config entirely: styling comes from the variant's carried CSS in `_variant-code/` (Step 5).

### Step 2: Build Components by Priority

Components follow the **container + block pattern**: section-level container components (`comp-section-*`) define layout and render inner block components (`comp-block-*`) as children. Each content unit from the writer's output becomes a block component instance.

- **Container components** — Define section layout, background, padding, and child arrangement (grid, stack, alternating). These are the `<section>` wrappers.
- **Block components** — Render individual content units (feature item, FAQ entry, testimonial, stat callout). These are reusable across sections.
- **Intentional prose sections** — Sections where content has NO repeating structure and is genuinely flowing narrative. On custom pages, this should be rare. Prose is common on template pages (blog posts, legal text, article bodies).

For each component in the gap table (priority order):

**Variant-extracted components (`source: variant`):**

1. **Create wrapper:** `<div id="comp-section-{root}" class="comp-wrapper">` (or `comp-block-{root}` for blocks, `comp-{root}` for standalone)
2. **Apply taxonomy category** as section grouping in HTML
3. **Build semantic HTML** preserving the variant's aesthetic choices
   - **Section padding normalization:** Utilities representing section edge rhythm (`py-*`, `pt-*`, `pb-*`, `px-*`, `pl-*`, `pr-*`) must live on the `<section>` wrapper element. Preserve all other hierarchy/attributes/class strings verbatim, including `data-animate` and `data-delay`. If the variant places edge padding on a child element, hoist it to the `<section>`. Child elements carry only internal spacing (gaps between siblings, content width).
   - **Dual-variant construction (image-eligible components):** When a component is `imageEligible: true`, build both base (e.g., `comp-section-{root}`) and image (e.g., `comp-section-{root}-image`) as structurally different layouts per the Independence Test defined in SKILL.md Step 5.5. The base variant must be a self-contained design using typography, color, patterns, or spatial composition — no image-shaped wells or gradient placeholders. The image variant must have the photograph as structurally integral. Decide and document the base variant's visual weight strategy in `_component-notes.md` BEFORE writing its HTML.
4. **Apply styling** using design system tokens — Tailwind classes when the variant uses Tailwind, the carried CSS selectors otherwise
5. **Add interaction states** (hover, focus, transitions) matching the variant's approach. Motion comes from the variant's carried code — never inline a component-level reveal observer.
6. **Use real content** read from `content_path` files (never lorem ipsum)
7. **Paragraph census:** Count paragraphs in the source content for this section. After building the component HTML, verify at least as many `<p>` elements appear (rendered count >= source count). If any paragraphs are missing, adjust the component layout to accommodate all content — do not drop paragraphs.

**Content-originated components (`source: content`):**

These components have no variant HTML to extract from. The content shape provides structural intent; the variant provides aesthetic language.

1. **Read content shape specification** from `_section-inventory.yaml` for this section's structural intent: layout arrangement, content blocks, hierarchy, column count, stacking behavior
2. **Create wrapper:** `<div id="comp-section-{root}" class="comp-wrapper">` (or `comp-block-{root}` for blocks)
3. **Apply taxonomy category** as section grouping in HTML
4. **Build semantic HTML** by synthesizing content shape + variant aesthetic:
   - Use the content shape's layout intent (grid arrangement, content hierarchy, block ordering)
   - Apply the variant's aesthetic language (typography choices, color palette, spacing rhythm, animation tier, shadow approach, border radius)
   - Preserve framework motion attributes (`data-animate`, `data-delay`) and consume the shared motion observer rather than inlining a component-level observer.
   - Apply design system tokens for systematic consistency
   - Follow the same `comp-*` class naming and `data-section` attribute conventions as variant-extracted components
   - Apply section padding normalization (same rule as variant-extracted components)
5. **Apply styling** using design system tokens — Tailwind classes when the variant uses Tailwind, the carried CSS selectors otherwise
6. **Add interaction states** matching the variant's approach
7. **Use real content** read from `content_path` files (never lorem ipsum)
8. **Document in `_component-notes.md`:** Note that this component is content-originated and the structural decisions made
9. **Paragraph census:** Count paragraphs in the source content for this section. After building the component HTML, verify at least as many `<p>` elements appear (rendered count >= source count). If any paragraphs are missing, adjust the component layout to accommodate all content — do not drop paragraphs.

**Canonical local-business coverage components:**

When the gap table contains `comp-section-client-gallery`, `comp-section-service-area-grid`, or `comp-section-services-directory` from the Local-Business Coverage Contract, build them as content-originated `data-display` components using the reference templates in `libraries/canonical-sections/`. The selected variant still owns visual language, spacing, and interaction style; the reference templates own prop shape, accessibility, composition binding, and verifier expectations.

**IA navigation-originated components (`source: ia`):**

These components are required by the IA navigation specification (dropdown/mega-menu hierarchy) but have no direct variant HTML or content shape. The variant's header aesthetic provides visual language; the IA navigation spec provides structural requirements.

1. **Read IA navigation requirements** from `ia_navigation_requirements` (passed from Step 4e via gap-analysis)
2. **Create wrapper:** `<div id="comp-{root}" class="comp-wrapper">` — use naming convention `comp-dropdown-{group}`, `comp-mega-menu-{group}`, or `comp-mobile-nav`
3. **Apply taxonomy category:** `navigation` — these are always standalone navigation components
4. **Build semantic HTML** by synthesizing IA hierarchy requirements + variant header aesthetic:
   - **Dropdown components:** `<nav>` wrapper with `<ul>/<li>` hierarchy, using CSS `:hover`/`:focus-within` for desktop visibility toggle. Match the variant header's typography, colors, spacing, and interaction approach
   - **Mega-menu components:** Multi-column grid/flex structure with category headings. Use the variant's card/content-block aesthetic for the expanded panel
   - **Mobile navigation:** Accordion pattern using `<details>/<summary>` for expandable sub-items. All dropdown/mega-menu groups must appear as expandable sections
   - Apply design system tokens for color, typography, and spacing consistency
   - Follow the standalone principle: these are independent `comp-*` entries, not embedded inside `comp-header`
5. **Apply styling** using design system tokens — Tailwind classes when the variant uses Tailwind, the carried CSS selectors otherwise; no `<style>` blocks for properties the active styling path already expresses
6. **Add interaction states:** hover reveals for desktop, touch-friendly expand/collapse for mobile
7. **Document in `_component-notes.md`:** Note that this component is IA navigation-originated, the hierarchy depth it supports, and which IA nav groups it covers

### Step 3: Build _component-library.html

Isolated component definitions with `comp-*` IDs — same components as Tab 2 but without the tab wrapper. This is the authoritative reference for component internal structure.

A collection component whose map entry declares `thin_form` renders a thin form (see the thin-form contract in `kit/contracts.md`) when the rendered member count across its collection props is 0 or 1. The library carries one thin specimen per declaring component inside the same comp-wrapper as its full form, built from the longest and shortest real thin member in `content_path`: two specimen instances when the longest and shortest differ, one when they coincide. Each specimen instance is the component's own `data-section` root carrying the matching `data-state` — `"empty"` for the zero-item specimen, `"single"` for the one-item specimen — so the dev build sees the thin rendering it must reproduce.

### Step 4: Generate _component-map.json

For each component built:
```json
{
  "$schema": "component-map-v1",
  "components": {
    "comp-section-{root}": {
      "astroComponent": "",
      "status": "needs-creation",
      "source": "variant | content | ia",
      "category": "[taxonomy-category]",
      "notes": "[any notes]",
      "markdownFields": ["body"],
      "contentArea": {
        "proseClasses": "[Tailwind prose classes for md() content rendering]",
        "overflow": {
          "wrapperClasses": "[subsection wrapper bg + padding]",
          "containerClasses": "[subsection container max-width + centering]",
          "contentClasses": "[subsection prose classes]"
        }
      }
    }
  }
}
```

The `markdownFields` field is optional but required for any component that renders writer-content prose props, regardless of `contentArea` presence. Populate it on block components that render paragraph text, descriptions, answers, statements, or similar writer-authored prose. Omit it on container components that only arrange child blocks and render no markdown-bearing props of their own. The `contentArea` field is also optional — include it only on section-level components whose canonical HTML contains a prose content region (body paragraphs, long-form descriptions, or any area where the dev skill will render writer-provided markdown). The `overflow` sub-object is optional; include it when the component's content may overflow into a subsection. See contracts.md for full schema details.

### Step 5: Write _variant-code/ and _motion-record.json

Copy the variant's extracted code (Step 1 of section-extraction) beside `_component-map.json`, verbatim — code is copied, never rewritten:

- `_variant-code/manifest.json` — schema `variant-code-v1` (see contracts.md): `variant`, `styles[]` (`file`, `order`, `selectors`), `scripts[]` (`file`, `kind`, `order`, `init`, `cleanup`, `selectors`), `dependencies[]` (`url`, `kind`, `before`), `rebased_urls[]` (`from`, `to`)
- `_variant-code/styles/` — the carried stylesheets
- `_variant-code/scripts/` — the carried scripts
- `_motion-record.json` — schema `motion-record-v1` (see contracts.md): per-section `description` and `scenarios`; a section with no motion has no entry; a scenario whose target or acted-on element shows only below a breakpoint sets `viewport` to a width below it

Components keep `data-animate` and `data-delay` and never inline a component-level reveal observer — the shared observer and the carried code own motion.

### Step 6: Apply Layout Variety Rules

Verify the component library follows layout variety rules:
- No same layout pattern twice in a row
- At least one dark section per page
- 3+ distinct layout types per page

### Step 7: Styling Gate (BLOCKING)

Scan the generated `_component-library.html` for styling. Components must be styled by Tailwind utility classes or by the variant's carried CSS -- not scoped CSS.

1. Count Tailwind utility patterns in the library HTML (e.g., `class="..."` attributes containing utility-like tokens: `bg-`, `text-`, `p-`, `m-`, `flex`, `grid`, `gap-`, `font-`, `rounded-`, `border`, `shadow`, `hover:`, `md:`, `max-w-`, `min-h-`, `w-`, `h-`, `z-`, `transition`, `duration`, `opacity`, `translate`, `overflow`).
2. If utility count is **zero** and `_variant-code/` carries no styles: `HALT: STYLING_UNRESOLVED -- component library has neither Tailwind utilities nor carried variant CSS.`
3. If utility count is **low** (< 3 per component on average) and carried CSS is not the styling source: WARN and flag for manual review.

This gate prevents unstyled component libraries from passing into the dev-build-astro pipeline where they would create dual-source-of-truth drift.

## Card Navigation Rule

A card with one destination has one native link whose name is concise — the card's title. The card's photo, its title and its plain surface all reach that link. Photo and title get no links of their own. A visible CTA is plain text styled as an affordance, not a second link. Nothing interactive sits inside an anchor. The link is reachable at rest with no hover and keeps a visible focus ring.

**Taught default: the stretched title link.** The card carries `relative`; the title's link is stretched over the whole card with Tailwind utilities (`after:absolute after:inset-0`):

```html
<article class="relative ...">
  <img src="..." alt="..." />
  <h3><a href="/products/widget" class="after:absolute after:inset-0">Widget</a></h3>
</article>
```

The stretched link uses utilities because the Tailwind rule bars an empty-content scoped `::after` (`libraries/tailwind-rule.md`).

Valid variations:

| Variation | Detail |
|-----------|--------|
| Whole-card anchor | An `<a>` wrapping the whole card, when nothing interactive sits inside it and the link name stays concise |
| Second control (Add to Cart, wishlist, swatch) — anchor region | A photo-and-title anchor region with the control as its sibling |
| Second control (Add to Cart, wishlist, swatch) — stretched link | The stretched link with the control raised above it (`relative z-10`) |
| Selectable description text | Kept outside the navigation surface. A selectable description never justifies a dead destination photo |

The two second-control forms both pass when the two actions stay independent.

Cards with a second destination are not redesigned. Informational cards and cart line items are out of scope by purpose.

## Output

| File | Description |
|------|-------------|
| `_component-library.html` | Isolated component definitions with `comp-*` IDs |
| `_component-map.json` | Component mapping with status and categories |
| `_variant-code/manifest.json` | Carried-code manifest (`variant-code-v1`) |
| `_variant-code/styles/` | Variant stylesheets, copied verbatim |
| `_variant-code/scripts/` | Variant scripts, copied verbatim |
| `_motion-record.json` | Per-section motion record (`motion-record-v1`) |

## Validation

- [ ] Every gap table entry has a corresponding component built
- [ ] All components have `comp-*` ID wrappers
- [ ] Taxonomy category order followed in library HTML
- [ ] `_component-map.json` has entry for every `comp-*` ID
- [ ] Writer-prose rendering props are declared in `markdownFields`; pure container components omit the field
- [ ] Real content used (no lorem ipsum or placeholder text)
- [ ] Design tokens applied consistently
- [ ] Interaction states present on all interactive elements
- [ ] Variant's aesthetic faithfully preserved in all components (both variant-extracted and content-originated)
- [ ] Content-originated components (`source: content`) pass the same quality bar as variant-extracted components: Tailwind utility or carried-CSS usage, design token application, interaction states, real content
- [ ] Content-originated components documented in `_component-notes.md` with structural decisions
- [ ] IA navigation-originated components (`source: ia`) are standalone `comp-*` entries with `category: navigation`, not embedded in `comp-header`
- [ ] IA navigation-originated components documented in `_component-notes.md` with hierarchy depth and covered nav groups
- [ ] Image-eligible components have both base and image variants with structurally different HTML (Independence Test — different grid/flex arrangement, different visual weight distribution; same layout with image swapped for gradient = FAIL)
- [ ] Base variants look intentionally complete without imagery — no image-shaped wells or gradient placeholders
- [ ] `_variant-code/` files copied verbatim and `manifest.json` matches `variant-code-v1`
- [ ] `_motion-record.json` matches `motion-record-v1`; sections with no motion have no entry
- [ ] Components keep `data-animate`/`data-delay`; no component-level reveal observer inlined
- [ ] Styling Gate passed (Tailwind utilities or carried CSS present)
