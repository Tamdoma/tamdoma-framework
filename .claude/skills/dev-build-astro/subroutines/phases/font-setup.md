---
name: phases/font-setup
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Bridge font delivery note data to working browser font delivery.
  Reads _font-delivery.json and loads each family per its recorded
  source: Fontsource, local @font-face, provider <link>, or system.
inputs:
  optional:
    - key: font_delivery_path
      type: path
      description: "Path to the components-stage _font-delivery.json note"
    - key: project_path
      type: path
      path_class: workspace-artifact-root
      description: "Path to Astro project root"
    - key: offer_slug
      type: string
      description: 'Bound offer slug (join mode). Font files write under public/offers/<slug>/fonts/ and tokens plus @font-face rules scope under [data-offer="<slug>"] in the offer stylesheet; when absent, paths are unchanged.'
outputs:
  - key: delivery_method
    type: object
    description: "Map of family to delivery path: 'fontsource', 'link-tags', 'local-files', 'provider-embed', or 'system'"
  - key: preload_imports
    type: array
    description: "Fontsource ?url import lines for BaseLayout.astro frontmatter"
  - key: preload_links
    type: array
    description: "<link rel='preload'> tags for BaseLayout.astro <head>"
---

# Subroutine: phases/font-setup

## Purpose

Bridge font delivery note data to working browser font delivery.

## When to Use

Invoke on the `data-extraction-prep` route after `phases/tailwind-setup` and `@theme {}` token configuration.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `font_delivery_path` | string | No | Path to the components-stage `_font-delivery.json` note |
| `project_path` | string | No | Path to Astro project root |
| `offer_slug` | string | No | Bound offer slug (join mode); scopes font output to `public/offers/<slug>/fonts/` and styles to `[data-offer="<slug>"]` |

## Process

If `font_delivery_path` is absent or the note is unreadable, end this entry and log it; font delivery runs only when a `_font-delivery.json` note is supplied.

This subroutine loads each family per the `source` recorded in the note. The note is the source of truth: never hardcode weights, subsets, or package names. A family keeps exactly one delivery path.

### Offer-Scoped Font Delivery

When `offer_slug` is bound, fonts and tokens for the offer scope under `[data-offer="<slug>"]`, which page assembly stamps on the offer root element:

- Copy `local` files into `public/offers/<slug>/fonts/` and write the project note copy to `src/offers/<slug>/font-delivery.json` with `assets_root` set to `/offers/<slug>/fonts`; verification resolves that scoped note for offer runs instead of `project_path/font-delivery.json`.
- Write the offer stylesheet `src/offers/<slug>/styles/offer.css`; shared `src/styles/app.css` stays read-only.
- Scope the offer's `--font-*` tokens inside a `[data-offer="<slug>"] { ... }` rule so they apply only to the offer subtree. Emit the offer's `@font-face` rules with `src` URLs pointing at `/offers/<slug>/fonts/...`; the toolchain does not allow `@font-face` nested inside a selector, so rules sit top-level in `offer.css` and only their family references live inside the scope — a `@font-face` the offer never references is not emitted.
- Record preload links and `?url` imports for the offer's page/layout head, not shared `BaseLayout.astro`.

When `offer_slug` is absent, `public/fonts/`, `font-delivery.json` at the project root, `src/styles/app.css`, and `BaseLayout.astro` apply exactly as the steps below describe.

### Step 1: Read the font delivery note

Read `font_delivery_path` (`_font-delivery.json`). The container is `{assets_root, fonts[]}`; each entry carries `family`, `faces[{weight_min, weight_max, style}]`, `language_coverage[]`, `source`, `files[{path}]`, `embed_url`, `license_evidence`, `access`, `chosen_by`. `assets_root` is relative to the directory holding the note; `files[].path` is relative to `assets_root`.

### Step 2: Copy local files and write the project note

For every entry with `source: "local"`, copy each `files[].path` from `<note_dir>/<assets_root>/` into `project_path/public/fonts/`, preserving the path values unchanged.

Write `project_path/font-delivery.json` as a copy of the note with `assets_root` set to `"public/fonts"` and every other field identical.

### Step 3: Load `google` families via Fontsource

For each entry with `source: "google"`, derive the package slug as `family.toLowerCase().replace(/ /g, '-')` and install `@fontsource/{slug}`. Then add one CSS import per recorded face and per recorded `language_coverage` subset to `src/styles/app.css` immediately before the `@import "tailwindcss"` line:

```css
@import "@fontsource/{slug}/{subset}-{weight}-normal.css";
@import "@fontsource/{slug}/{subset}-{weight}-italic.css";
```

Emit one import for each `{weight_min..weight_max, style}` face and each subset in `language_coverage`. These are local module imports resolved by Vite's bundler, not external URL fetches.

### Step 3F: Fallback - `<link>` to `embed_url`

Only use this path when the Fontsource package for a `google` family does not exist.

Record these tags for `BaseLayout.astro`, using the entry's recorded `embed_url`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="{embed_url}" rel="stylesheet" />
```

Also:
- Document the external origin in the project's architecture notes (README or `app.css` comment block)
- Note CSP relaxation requirements: `font-src 'self' https://fonts.gstatic.com; style-src ... https://fonts.googleapis.com`

### Step 4: Load `local` families via `@font-face`

For each entry with `source: "local"`, write one `@font-face` per recorded face in `app.css` after `@import "tailwindcss"`, pointing at the file copied in Step 2:

```css
@font-face {
  font-family: '{family}';
  src: url('/fonts/{files[].path}') format('woff2');
  font-weight: {weight_min} {weight_max};
  font-style: {style};
  font-display: swap;
}
```

Use a single `font-weight` value when `weight_min` equals `weight_max`. Write rules for the recorded faces only.

### Step 5: Load `provider-embed` and `system` families

For each entry with `source: "provider-embed"`, add a stylesheet `<link>` to `BaseLayout.astro` whose `href` is exactly the recorded `embed_url`. Note the provider origins in the project's CSP.

For each entry with `source: "system"`, load nothing: no files, no imports, no tags.

### Step 6: Verify `@theme {}` and record preload data

Confirm the generated `@theme {}` block uses the exact family names that the note loads:
- `--font-heading` matches the heading-role family name
- `--font-sans` matches the body-role family name

For each Fontsource-loaded family, record the `?url` imports needed in `BaseLayout.astro` frontmatter, one per critical face and subset from the note:

```astro
import headingFont from '@fontsource/{slug}/files/{slug}-{subset}-{weight}-normal.woff2?url';
```

Record the matching preload links for the layout `<head>`:

```astro
<link rel="preload" href={headingFont} as="font" type="font/woff2" crossorigin />
```

For `local` families, record preload links pointing at the public path:

```astro
<link rel="preload" href="/fonts/{files[].path}" as="font" type="font/woff2" crossorigin />
```

`provider-embed` and `system` families record no preload data.

### Step 7: Inline `@font-face` recovery

Only use this recovery when post-build check 21 fails despite a successful Fontsource install.

Add `@font-face` declarations directly in `app.css` after `@import "tailwindcss"`. This is a documented recovery path, not a parallel default.

## Prohibited Pattern

NEVER use `@import url("https://...")` in CSS for external font stylesheets.

Reference: `libraries/tailwind-integration.md` section `External Font Stylesheet Prohibition (CRITICAL)`.

## Verification

Run `verify-astro-architecture.js` checks 20-21 after font setup. Check 21 reads `project_path/font-delivery.json` and fails when the note is missing; offer runs resolve `src/offers/<slug>/font-delivery.json` for the same check.

## Output

Returns:
- `delivery_method`
- `preload_imports`
- `preload_links`
