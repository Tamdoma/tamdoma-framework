# Seeded Framework Issue

## User Intent Snapshot

A consumer project ran the full blueprint and produced a typed navigation data file conforming to the framework's `navigation-spec-v1` schema. That schema defines top-level nav items with `type: 'link' | 'cta' | 'mega-menu' | 'dropdown'`, where `mega-menu` carries `categories[]` and `dropdown` carries `groups[]`. The expectation was that the framework's canonical site header would render the appropriate panel shape for each type.

## Observed Symptom

The canonical `comp-site-header` component shipped by the framework ignored every nav item's `type` field entirely. Every top-level entry rendered as a flat link, including entries that carried tens of subcategories (e.g., a mega-menu with 67 city links across two county categories) and entries that carried grouped subnavigation (e.g., a Services dropdown with four service-category groups). The data was structurally correct; the renderer simply did not consult it.

## Expected Behavior

When a nav top-item declares `type: 'mega-menu'` with `categories[]`, the header should render the link in the top row plus a positioned panel containing those categories. When a top-item declares `type: 'dropdown'` with `groups[]`, the header should render the link plus a narrower grouped panel. The data shape is canonical; the renderer should honor it.

## Violated Framework Intent

`navigation-spec-v1` is shipped as if it were a complete contract. In practice, only the `label` and `href` fields are consumed by the canonical header. The `type`, `categories`, `groups`, `featured`, `headerHref`, and `headerClickable` fields are defined in the schema but unused at render time. The framework ships a schema it does not honor.

## Why This Is Framework-Owned

A consumer can locally rewrite the site header to render the panels themselves — but doing so duplicates work that the framework should be doing once, with one design language, across every consumer. Any future consumer with multi-tier navigation has to rebuild the same rendering layer from scratch, with no guidance about styling conventions, keyboard behavior, focus management, or accessibility patterns.

## Broken Systemic Contract

The contract that "navigation-spec-v1 is the full source of truth for header structure" is broken. Two halves of the contract — schema definition and schema rendering — are owned by the framework but only one half is implemented. The render half is missing.

## Scope Of The Framework Problem

- The canonical `comp-site-header` must render mega-menu and dropdown panels based on each item's `type`.
- The framework's design system must specify the visual idiom for those panels (positioning, color tokens, animation, spacing).
- Keyboard accessibility (focus-within open, Escape close, ARIA expanded toggling) must be specified once at the framework level.
- The `comp-mobile-nav` companion must also honor the typed data, collapsing mega-menu / dropdown panels into nested accordions.

## Recommended Direction

1. Rewrite the canonical `comp-site-header` to dispatch on `item.type`.
2. Specify a single visual idiom for both mega-menu and dropdown panels, parameterized by token-derived background, spacing, and transition values.
3. Use pure CSS hover + `focus-within` for opening panels; add a minimal inline `<script>` for ARIA + Escape; no client framework or animation library required.
4. Update `comp-mobile-nav` to consume the same data, collapsing panels into accordions on small viewports.
5. Add a verifier rule: any nav data with `type: 'mega-menu' | 'dropdown'` must produce a corresponding panel in the rendered HTML.

## Acceptance Criteria

- A project that declares a mega-menu in its nav data produces rendered HTML with the panel structure visible to crawlers (server-rendered, no JS required for the panel content to exist).
- Keyboard-only users can open and dismiss panels.
- `prefers-reduced-motion: reduce` disables panel-open transitions.
- The mobile nav collapses the same data into accordions without requiring a separate data source.

## Constraints And Exclusions

- This issue does not propose adding a UI library dependency (no headless UI, no Radix). The fix lives in canonical components plus design-token CSS.
- It does not propose changing the schema itself; the schema is correct.
- It does not propose dropping the existing flat top-row layout; that should be preserved as the always-visible surface.

## Sanitized Evidence Summary

In one consumer project, the typed nav data declared 1 mega-menu (67 city links across 2 county categories) and 2 dropdowns (4 service groups + 1 industry group). The canonical header rendered 0 panels for any of them — all three appeared as flat top-row links with no affordance for the additional structure. Rebuilding the header locally to honor the typed data took ~190 lines of net-new Astro / Tailwind / inline-JS — work the framework should own once.
