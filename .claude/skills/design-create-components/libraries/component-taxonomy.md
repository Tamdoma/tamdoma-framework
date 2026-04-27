# Component Taxonomy

The component library uses a **10-category taxonomy** based on Atomic Design principles. This taxonomy applies to all projects and is the enforceable contract for component categorization.

Categories are ordered from smallest/simplest to largest/most complex. Every component must belong to exactly one category.

| # | Category | Slug | Description |
|---|----------|------|-------------|
| 1 | Atoms | `atoms` | Smallest indivisible elements (buttons, labels, badges, icons, dividers) |
| 2 | Content Blocks | `content-blocks` | Small compositions of 2-4 atoms forming a semantic unit (section headers, stat items, breadcrumbs) |
| 3 | Form Elements | `form-elements` | Input-related components (form fields, textareas, selects, checkboxes, search bars) |
| 4 | Cards | `cards` | Self-contained content units with a visual boundary (team cards, service cards, testimonials, FAQ items) |
| 5 | Heroes & Banners | `heroes-banners` | Full-width page sections at 1440px+ (heroes, CTA banners, feature banners) |
| 6 | Navigation | `navigation` | Global wayfinding -- menus shown as standalone components (nav bar, dropdowns, mega menus, footer) |
| 7 | Feedback | `feedback` | Status communication components (alerts, modals, spinners, progress bars, empty states) |
| 8 | Data Display | `data-display` | Structured/tabular data presentation (tables, comparison grids, pricing tables, timelines) |
| 9 | Layout | `layout` | Structural spatial organization components (section wrappers, grid containers, split layouts) |
| 10 | Overlays | `overlays` | Components floating above main content (modals, drawers, tooltips, popovers, cookie banners) |

## Allowed Category Values

The `category` field in `_component-map.json` must be one of:

```text
atoms, content-blocks, form-elements, cards, heroes-banners, navigation, feedback, data-display, layout, overlays
```

## Category Assignment Rules

1. **One category per component** -- if it could fit two, pick the more specific one
2. **Cards vs Content Blocks** -- if it has a visual boundary (border, bg, shadow), it's a Card
3. **Heroes vs Cards** -- if it's full-width (1440px+), it's a Hero
4. **Form Elements vs Content Blocks** -- if it wraps an input element, it's a Form Element
5. **Navigation vs Layout** -- if it contains links/wayfinding, it's Navigation
6. **Overlays vs Feedback** -- if it floats above content, it's an Overlay; if inline, it's Feedback

## HTML File Section Order

Components in library files must follow this section order:

```html
<body>
  <!-- 1. Atoms -->
  <!-- 2. Content Blocks -->
  <!-- 3. Form Elements -->
  <!-- 4. Cards -->
  <!-- 5. Heroes & Banners -->
  <!-- 6. Navigation -->
  <!-- 7. Feedback -->
  <!-- 8. Data Display -->
  <!-- 9. Layout -->
  <!-- 10. Overlays -->
  <!-- 11. Content Specimen (md() element reference) -->
</body>
```

Not all projects will have components in every category. Empty categories are omitted.

**Key principle:** Navigation menus (dropdowns, mega menus, mobile drawers) are shown as **standalone components**, not attached to the nav bar. This makes each independently referenceable by developer skills.
