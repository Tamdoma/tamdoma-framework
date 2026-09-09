---
name: phases/font-setup
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Bridge design system font data to working browser font delivery.
  Reads tokens.yaml typography fields and installs Fontsource packages
  or falls back to HTML <link> tags.
inputs:
  required:
    - key: design_system_path
      type: path
      description: "Path to design system deliverables containing tokens.yaml"
    - key: project_path
      type: path
      path_class: workspace-artifact-root
      description: "Path to Astro project root"
outputs:
  - key: delivery_method
    type: string
    description: "'fontsource' or 'link-tags'"
  - key: preload_imports
    type: array
    description: "Fontsource ?url import lines for BaseLayout.astro frontmatter"
  - key: preload_links
    type: array
    description: "<link rel='preload'> tags for BaseLayout.astro <head>"
---

# Subroutine: phases/font-setup

## Purpose

Bridge design system font data to working browser font delivery.

## When to Use

Invoke from Phase 5 (Tailwind Setup) after `@theme {}` token configuration.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `design_system_path` | string | Yes | Path to design system deliverables containing `tokens.yaml` |
| `project_path` | string | Yes | Path to Astro project root |

## Process

This subroutine makes one delivery decision per project and writes one active path:
1. Try Fontsource install -> success -> write Fontsource path and stop
2. Try Fontsource install -> failure -> write `<link>` fallback path and stop
3. If post-build check 21 later fails after a successful Fontsource install -> apply the inline `@font-face` recovery path

It does not keep multiple delivery mechanisms active in the same project.

### Step 1: Read font data

Read `design_system_path/tokens.yaml` and extract:
- `typography.font_family.heading`
- `typography.font_family.body`
- `typography.font_fallbacks.heading`
- `typography.font_fallbacks.body`
- `typography.google_fonts_url`

### Step 2: Derive Fontsource package names

Transform each font family name into a Fontsource package slug:
- `fontFamily.toLowerCase().replace(/ /g, '-')`
- Package pattern: `@fontsource/{slug}`

### Step 3: Install Fontsource packages

Run:

```bash
npm install @fontsource/{heading-slug} @fontsource/{body-slug}
```

If install fails because the package does not exist, proceed to Step 3F.

### Step 4: Add CSS weight imports

Add Fontsource CSS imports to `src/styles/app.css` immediately before the `@import "tailwindcss"` line:

```css
@import "@fontsource/{heading-slug}/400.css";
@import "@fontsource/{heading-slug}/700.css";
@import "@fontsource/{body-slug}/400.css";
@import "@fontsource/{body-slug}/500.css";
@import "@fontsource/{body-slug}/700.css";
```

These are local module imports resolved by Vite's bundler, not external URL fetches.

### Step 5: Verify `@theme {}` variables

Confirm the generated `@theme {}` block uses the exact family names that the chosen delivery path loads:
- `--font-heading` matches the heading font family name
- `--font-sans` matches the body font family name

### Step 6: Record preload data for Phase 8

Record the Fontsource `?url` imports needed in `BaseLayout.astro` frontmatter:

```astro
import headingFont from '@fontsource/{heading-slug}/files/{heading-slug}-latin-400-normal.woff2?url';
import bodyFont from '@fontsource/{body-slug}/files/{body-slug}-latin-400-normal.woff2?url';
```

Record the matching preload links for the layout `<head>`:

```astro
<link rel="preload" href={headingFont} as="font" type="font/woff2" crossorigin />
<link rel="preload" href={bodyFont} as="font" type="font/woff2" crossorigin />
```

### Step 3F: Fallback - `<link>` tags

Only use this path when Fontsource install fails.

Use `google_fonts_url` from `tokens.yaml` and record these tags for `BaseLayout.astro`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="{google_fonts_url}" rel="stylesheet" />
```

Also:
- Document the external origin in the project's architecture notes (README or `app.css` comment block)
- Note CSP relaxation requirements: `font-src 'self' https://fonts.gstatic.com; style-src ... https://fonts.googleapis.com`

### Step 7: Inline `@font-face` recovery

Only use this recovery when post-build check 21 fails despite a successful Fontsource install.

Add `@font-face` declarations directly in `app.css` after `@import "tailwindcss"`. This is a documented recovery path, not a parallel default.

## Prohibited Pattern

NEVER use `@import url("https://...")` in CSS for external font stylesheets.

Reference: `libraries/tailwind-integration.md` section `External Font Stylesheet Prohibition (CRITICAL)`.

## Verification

Run `verify-astro-architecture.js` checks 20-21 after font setup.

## Output

Returns:
- `delivery_method`
- `preload_imports`
- `preload_links`
