# Mockup to Components Guide

## Purpose

Convert HTML/Tailwind mockups into Astro components via lossless translation: copy mockup markup first, then parameterize content without changing structure/classes.

## Component Extraction Process

### Step 1: Identify Semantic Sections

Scan the mockup HTML for:

```html
<!-- These become components -->
<header>           → Header.astro
<nav>              → Navigation.astro (or part of Header)
<section class="hero">     → HeroSection.astro
<section class="features"> → FeaturesGrid.astro
<section id="testimonials"> → Testimonials.astro
<section class="cta">      → CallToAction.astro
<footer>           → Footer.astro
```

### Step 2: Identify Repeated Patterns

Look for repeated structures:

```html
<!-- Multiple cards = Card.astro component -->
<div class="card">
  <h3>Title 1</h3>
  <p>Description 1</p>
</div>
<div class="card">
  <h3>Title 2</h3>
  <p>Description 2</p>
</div>
```

This becomes:
- `Card.astro` - Single card component
- Parent component receives array prop

### Step 3: Document Component Boundaries

Create a component map:

```
mockup.html analysis:
├── Header.astro
│   ├── logo (img)
│   └── nav links (array)
├── HeroSection.astro
│   ├── headline (string)
│   ├── subheadline (string)
│   └── cta (object: text, href)
├── FeaturesGrid.astro
│   └── items (array of Feature)
├── Feature.astro (child)
│   ├── icon (string)
│   ├── title (string)
│   └── description (string)
├── Testimonials.astro
│   └── items (array of Testimonial)
├── CallToAction.astro
│   ├── headline (string)
│   ├── description (string)
│   └── button (object: text, href)
└── Footer.astro
    ├── links (array)
    └── copyright (string)
```

### Step 4: Define Props for Each Component

Extract prop types from content:

```typescript
// HeroSection.astro
interface Props {
  headline: string;
  subheadline?: string;
  cta?: {
    text: string;
    href: string;
  };
  backgroundImage?: string;
}
```

### Step 5: Extract Content to JSON

**Before (inline in mockup):**
```html
<section class="hero">
  <h1>Welcome to Acme Corp</h1>
  <p>Building the future, one product at a time.</p>
  <a href="/contact">Get Started</a>
</section>
```

**After (in src/data/home.json):**
```json
{
  "hero": {
    "headline": "Welcome to Acme Corp",
    "subheadline": "Building the future, one product at a time.",
    "cta": {
      "text": "Get Started",
      "href": "/contact"
    }
  }
}
```

### Step 6: Component Library Cross-Reference (when available)

If a component library (`_component-library.html`) and component map (`_component-map.json`) are provided:

1. For each `comp-*` entry in the library, verify the corresponding `.astro` component matches the canonical markup
2. **Authority rule:** the component library definition is authoritative for a component's internal structure — not the page mockup context
3. Flag any drift between library definition and built component
4. Use the component map status field to track: `matched`, `inline`, `needs-creation`
5. **Value-level cross-reference:** after verifying structural markup, compare each Tailwind class token in the library's `class` attribute against the component's `class` attribute. Every token must appear identically — flag any substituted, rounded, or "improved" values (e.g., library `min-h-[80vh]` vs component `min-h-screen`). Justify or correct each discrepancy before marking the component as matched.

See: `subroutines/phases/component-library-analysis.md`

## Component Naming Conventions

| Mockup Pattern | Component Name |
|----------------|----------------|
| `<header>` | Header.astro |
| `<section class="hero">` | HeroSection.astro |
| `<section id="features">` | FeaturesGrid.astro |
| `<div class="feature-card">` (repeated) | FeatureCard.astro |
| `<section class="testimonials">` | Testimonials.astro |
| `<div class="testimonial">` (repeated) | TestimonialCard.astro |
| `<section class="cta">` | CallToAction.astro |
| `<footer>` | Footer.astro |

## Rules

1. **Every section = component** - Even if used once
2. **No inline content** - All text from props
3. **Preserve full markup** - Copy hierarchy + attributes + class strings from the mockup (not "similar" classes)
   - **Section padding exception:** Section-edge padding utilities (`py-*`, `pt-*`, `pb-*`, `px-*`, `pl-*`, `pr-*`) that represent section rhythm must live on the `<section>` wrapper element, not on child content elements. All other hierarchy/attributes/class strings stay fidelity-locked. If the mockup places edge padding on a child `<div>`, hoist it to the `<section>` during extraction.
4. **No abstraction drift** - Shared components allowed only if they render identical markup to the snippet they replace
5. **TypeScript Props required** - Define interface
6. **Single responsibility** - One section per component

## Anti-Patterns

**Bad: Inline content**
```astro
<section class="hero">
  <h1>Welcome to Acme</h1>  <!-- NO! -->
</section>
```

**Good: Props-driven**
```astro
---
interface Props {
  headline: string;
}
const { headline } = Astro.props;
---
<section class="hero">
  <h1>{headline}</h1>
</section>
```

**Bad: Mixing concerns**
```astro
<!-- NO: Multiple unrelated sections -->
<section class="hero">...</section>
<section class="features">...</section>
```

**Good: Single section**
```astro
<!-- YES: One component = one section -->
<section class="hero">...</section>
```

## Page Composition Patterns

Converting sections to components is step 1. Step 2 is composing them with visual variety.

**Anti-pattern:** Every page uses the same `SectionHeader` + `ContentArea` pattern. All pages look identical despite having different content.

**Rule:** When building custom pages (not homepage, not dynamic routes), vary at least two of these across the page:

1. **Header style** — centered (`SectionHeaderCentered`) vs editorial/left-aligned (`SectionHeaderEditorial`)
2. **Background** — alternate between page colors (e.g., offwhite → beige → offwhite) to create visual rhythm
3. **Dividers** — add `SectionDivider` between thematic breaks, not between every section
4. **Section type** — mix editorial sections, card grids, process steps, FAQ sections. Don't repeat the same section type back-to-back

**For reusable projects:** Consider creating section composition components (`EditorialSection`, `CenteredSection`, `CardGridSection`, `ProcessSection`, `FaqSection`) that bundle header + content + background logic so new pages can compose from a small vocabulary of pre-wired sections.
