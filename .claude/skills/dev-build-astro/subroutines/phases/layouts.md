---
name: phases/layouts
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Create the layout system (BaseLayout and header/mobile-nav wiring)
  using components, including font preload consumption and the motion
  and variant script mounts.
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
  - key: chosen_variant_path
    type: path
    description: "Approved mockup page; its head/body placement decides where each carried script mounts. Absent on routes with no approved page."
outputs:
  - key: layout_files
    type: array
    description: "src/layouts/BaseLayout.astro and related layout files"
---

# Subroutine: phases/layouts

## Purpose

Create layout system using components.

## When to Use

Invoke on the page-assembly-prep route after phases/plugin-dependency-setup and before phases/pre-page-gate.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Project output directory under the active workspace artifact root |
| `offer_slug` | string | No | Bound offer slug (join mode) |
| `chosen_variant_path` | path | No | Approved mockup page; read it to place each carried script in the head or the body as that page does. Absent on routes with no approved page |

## Process

On offer-scoped runs, font delivery and offer styles are owned by phases/font-setup: offer fonts and styles land in src/offers/<slug>/styles/offer.css under [data-offer="<slug>"] and font files in public/offers/<slug>/fonts/, so this entry ends and logs itself when offer_slug is bound.


Create layout system using components:

```astro
---
import Header from '../components/Header.astro';
import Footer from '../components/Footer.astro';
import '../styles/app.css';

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

**Load:** `../../kit/pattern-layout-template.astro`

The generated BaseLayout imports `../scripts/page-url` and defaults `canonicalUrl` from `pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)`.

When generating `Header.astro` for website blueprint flows with `src/data/shared/navigation.json`, instantiate `../../kit/typed-header-template.astro` inside the layout-owned `<header>` surface. The generated header statically imports any matching `comp-dropdown-*` and `comp-mega-menu-*` Astro components, builds the `components` prop map, and passes both `nav` and `components` to the canonical template. Generate `MobileNav.astro` from `../../kit/typed-mobile-nav-template.astro` against the same navigation data; the template renders the mobile drawer itself and needs no separate mobile data source. See `../../libraries/typed-nav-rendering.md`.

When creating `BaseLayout.astro`, consume the per-source font preload data produced by the Phase 5 font-setup sub-step. Add the recorded `?url` imports to the layout frontmatter and the `<link rel="preload">` tags to `<head>`. For `provider-embed` entries and `google` entries on the `<link>` fallback path, add the recorded stylesheet `<link>` (plus preconnect tags for the Google origins) instead.

6. Copy `kit/pattern-motion-observer.js` to `src/scripts/motion-observer.js` and mount it from `src/layouts/BaseLayout.astro` with `DOMContentLoaded` init, `pageshow`-persisted re-run, and `pagehide` teardown.
7. When the component library carries variant scripts, copy `_variant-code/scripts/` to `public/scripts/variant/` and mount them from `src/layouts/BaseLayout.astro` as `<script is:inline src="/scripts/variant/<file>">` in manifest order, with `type="module"` on modules only, no `defer` or `async` on classic scripts or dependencies, dependencies (same `is:inline` classic form) before the scripts that use them, and each tag in the head or the body as the approved page at `chosen_variant_path` places it, `init` on load and `pageshow` restore, and `cleanup` on `pagehide` -- see `../../libraries/motion-mount-guide.md` Variant Mount. An empty manifest generates no variant files.
