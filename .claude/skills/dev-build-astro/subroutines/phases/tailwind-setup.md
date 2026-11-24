---
name: phases/tailwind-setup
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Configure Tailwind CSS v4: pinned install, src/styles/app.css with
  layer discipline, @theme tokens, and the vite plugin.
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: "Where to build the Astro project under the active workspace artifact root"
  optional:
  - key: offer_slug
    type: string
    description: "Bound offer slug (join mode)."
outputs:
  - key: app_css_path
    type: path
    description: "src/styles/app.css written for the project"
---

# Subroutine: phases/tailwind-setup

## Purpose

Configure Tailwind CSS v4.

## When to Use

Invoke on the data-extraction-prep route after phases/setup.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |
| `offer_slug` | string | No | Bound offer slug (join mode) |

## Process

On offer-scoped runs, font delivery and offer styles are owned by phases/font-setup: offer fonts and styles land in src/offers/<slug>/styles/offer.css under [data-offer="<slug>"] and font files in public/offers/<slug>/fonts/, so this entry ends and logs itself when offer_slug is bound.


Configure Tailwind CSS v4:

1. Install: `tailwindcss` and `@tailwindcss/vite` at the exact versions pinned in `../../kit/pattern-package.json` (already satisfied when package.json was written from that template)
2. Create `src/styles/app.css` with:
   - `@import "tailwindcss"`
   - `@import "./motion.css" layer(components)` exactly once, copied from `kit/pattern-motion-styles.css`
   - `@import "./variant.css" layer(components)` exactly once when the component library carries variant styles (`_variant-code/styles/` concatenated into `src/styles/variant.css` in manifest order -- see `../../libraries/motion-mount-guide.md` Variant Mount)
   - `@import "./link-styles.css" layer(components)` exactly once, copied from `kit/pattern-link-styles.css` to `src/styles/link-styles.css`
   - `@layer base { html { scrollbar-gutter: stable; } }` to prevent layout shifts when scrollbars appear/disappear
   - All global element selectors MUST be inside `@layer base { }` -- see `../../libraries/tailwind-integration.md` Section CSS Cascade Layer Discipline
3. Configure design tokens via `@theme { }` in CSS (Tailwind v4 CSS-first config)
4. Add `@tailwindcss/vite` plugin to `astro.config.mjs`


   **NEVER use CSS `@import url()` for external font stylesheets** - see `../../libraries/tailwind-integration.md` section `External Font Stylesheet Prohibition (CRITICAL)`.

**Reference:** `../../libraries/tailwind-integration.md`

