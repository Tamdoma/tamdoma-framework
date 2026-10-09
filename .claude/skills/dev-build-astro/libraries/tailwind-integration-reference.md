# Tailwind CSS v4 Integration Reference

Use this on-demand reference with the authoritative mandatory contract in [tailwind-integration.md](tailwind-integration.md). If wording differs, the mandatory contract wins.

## Contents

- [Preview runtime](#preview-runtime)
- [Configuration details](#configuration-details)
- [Semantic surface implementation](#semantic-surface-implementation)
- [Cascade layers](#cascade-layers)
- [Font loading](#font-loading)
- [Imports and scoped styles](#imports-and-scoped-styles)
- [Component patterns](#component-patterns)
- [Production and migration](#production-and-migration)
- [Preflight and prose](#preflight-and-prose)
- [Troubleshooting](#troubleshooting)

## Preview Runtime

Framework preview surfaces remain pinned to `https://cdn.tailwindcss.com/3.4.17?plugins=typography`. A local fixture confirmed that `https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4` handles `@theme`, but the browser build rejects plugins and config files. Production Astro projects still use Tailwind v4.

The main drift is `text-*` plus `leading-*`: v3 text-size utilities also emit line height, while v4 carries line height independently through `--tw-leading`. Verify responsive typography in the production build rather than assuming preview parity.

## Configuration Details

Tailwind v4 uses CSS-first configuration:

```css
@import "tailwindcss";

@theme {
  --color-primary-500: #3b82f6;
  --color-primary-700: #1d4ed8;
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-heading: 'Poppins', sans-serif;
  --spacing-18: 4.5rem;
  --breakpoint-xs: 475px;
}
```

For a legacy v3 project, keep `tailwind.config.mjs`, scan `src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}`, and register `@tailwindcss/typography` when the component map declares prose classes. Do not add a class-based dark-mode pairing path; `meta.theme_mode` still owns complete semantic variable-set selection.

## Semantic Surface Implementation

The design-system carrier is a cross-product of the declared backgrounds and five foreground roles. This complete example uses the conventional `base`/`card`/`elevated` names and shows the wiring shape only; replace every value from `tokens.yaml`.

```css
:root {
  --surface-base: #ffffff;
  --surface-card: #f5f5f5;
  --surface-elevated: #eeeeee;
  --surface-base-body: #111111;
  --surface-base-heading: #111111;
  --surface-base-muted: #444444;
  --surface-base-link: #005577;
  --surface-base-inverse: #111111;
  --surface-card-body: #111111;
  --surface-card-heading: #111111;
  --surface-card-muted: #444444;
  --surface-card-link: #005577;
  --surface-card-inverse: #111111;
  --surface-elevated-body: #111111;
  --surface-elevated-heading: #111111;
  --surface-elevated-muted: #444444;
  --surface-elevated-link: #005577;
  --surface-elevated-inverse: #111111;
}

/* Emit only for meta.theme_mode: both. */
@media (prefers-color-scheme: dark) {
  :root {
    --surface-base: #111111;
    --surface-card: #222222;
    --surface-elevated: #333333;
    --surface-base-body: #ffffff;
    --surface-base-heading: #ffffff;
    --surface-base-muted: #dddddd;
    --surface-base-link: #99ddff;
    --surface-base-inverse: #ffffff;
    --surface-card-body: #ffffff;
    --surface-card-heading: #ffffff;
    --surface-card-muted: #dddddd;
    --surface-card-link: #99ddff;
    --surface-card-inverse: #ffffff;
    --surface-elevated-body: #ffffff;
    --surface-elevated-heading: #ffffff;
    --surface-elevated-muted: #dddddd;
    --surface-elevated-link: #99ddff;
    --surface-elevated-inverse: #ffffff;
  }
}

@layer utilities {
  .bg-surface-base {
    background-color: var(--surface-base);
    --role-body: var(--surface-base-body);
    --role-heading: var(--surface-base-heading);
    --role-muted: var(--surface-base-muted);
    --role-link: var(--surface-base-link);
    --role-inverse: var(--surface-base-inverse);
  }
  .bg-surface-card {
    background-color: var(--surface-card);
    --role-body: var(--surface-card-body);
    --role-heading: var(--surface-card-heading);
    --role-muted: var(--surface-card-muted);
    --role-link: var(--surface-card-link);
    --role-inverse: var(--surface-card-inverse);
  }
  .bg-surface-elevated {
    background-color: var(--surface-elevated);
    --role-body: var(--surface-elevated-body);
    --role-heading: var(--surface-elevated-heading);
    --role-muted: var(--surface-elevated-muted);
    --role-link: var(--surface-elevated-link);
    --role-inverse: var(--surface-elevated-inverse);
  }
  .text-role-body { color: var(--role-body); }
  .text-role-heading { color: var(--role-heading); }
  .text-role-muted { color: var(--role-muted); }
  .text-role-link { color: var(--role-link); }
  .text-role-inverse { color: var(--role-inverse); }
}
```

For `theme_mode: light`, keep only complete light values in `:root`. For `theme_mode: dark`, put the complete dark values in `:root` and emit no media pass. For `theme_mode: both`, use complete light values in `:root` and replace every surface and role value inside the dark media query.

## Cascade Layers

`@import "tailwindcss"` creates `base`, `components`, and `utilities` layers. Unlayered author styles outrank all of them, so this silently breaks semantic utilities:

```css
/* Wrong: defeats text-role-link. */
a { color: inherit; }
```

Use a base layer instead:

```css
@layer base {
  a { text-decoration: none; }
}
```

Put `html`, `body`, `a`, `img`, `h1`-`h6`, lists, blockquotes, focus selectors, selection, and placeholders in `@layer base`. `@theme`, Tailwind directives, `@keyframes`, `@font-face`, and component-scoped Astro `:global()` selectors are exceptions. Import third-party CSS as `@import "third-party.css" layer(base);`.

## Font Loading

Never place an external `@import url()` after Tailwind. LightningCSS expands Tailwind first, making the later import invalid and silently dropping the font.

The delivery path comes from the font delivery note (`_font-delivery.json`); each family's recorded `source` picks one of four paths.

`google` source -> Fontsource imports, one per recorded face and `language_coverage` subset:

```css
@import "@fontsource/cormorant-garamond/latin-400.css";
@import "@fontsource/cormorant-garamond/latin-700.css";
@import "tailwindcss";
```

`local` source -> `@font-face` rules for the recorded faces only, pointing at files copied to `public/fonts/`:

```css
@font-face {
  font-family: 'Client Serif';
  src: url('/fonts/client-serif-400.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

`provider-embed` source, or `google` when the Fontsource package is missing -> layout-head `<link>` to the recorded `embed_url` (preconnect to that provider's origins):

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond&display=swap" rel="stylesheet" />
```

`system` source loads nothing.

The architecture verifier blocks external font `@import url()` usage.

## Imports And Scoped Styles

Import the global stylesheet from layout frontmatter:

```astro
---
import '../styles/app.css';
---
```

Do not wrap that import in an Astro `<style>` block; scoped styles stop preflight from reaching child components. Use `@source` directives only when explicit scanning is needed.

## Component Patterns

Use complete class names in lookup tables. Do not assemble class fragments dynamically. Preserve exact source values such as `min-h-[80vh]`, `max-w-[580px]`, `p-[2.5rem]`, and `text-[1.0625rem]`. Semantic surface and role replacement is the explicit exception: raw foreground/background utilities from a source artifact must be resolved to the approved closed carrier before production.

```astro
<article class="bg-surface-card text-role-body rounded-lg p-6">
  <h3 class="text-role-heading">Title</h3>
  <p class="text-role-muted">Supporting text</p>
</article>
```

```svelte
<button class="bg-surface-elevated text-role-inverse rounded-lg px-4 py-2">
  <slot />
</button>
```

## Production And Migration

Tailwind v4 automatically detects used classes. Build the project and inspect `dist/_astro/*.css`; use `@source` for explicit scan roots when needed. Migration order:

1. Remove `@astrojs/tailwind`.
2. Install `@tailwindcss/vite`.
3. Add the Vite plugin.
4. Replace `tailwind.config.mjs` theme declarations with `@theme` where the project is fully on v4.
5. Replace `@tailwind` directives with `@import "tailwindcss"`.
6. Generate the complete semantic surface/role variable sets from `tokens.yaml`.
7. Build and verify every declared scheme.

## Preflight And Prose

Preflight removes list markers, heading sizes, link styling, and blockquote spacing. Every markdown container must use map-specified `contentArea.proseClasses` or the shared fallback. A normal role-safe prose set is:

```text
prose prose-lg max-w-3xl text-role-body prose-headings:text-role-heading prose-a:text-role-link
```

When custom scoped recovery is necessary, read inherited semantic variables instead of introducing raw colors:

```css
.my-content :global(ul) { list-style-type: disc; padding-left: 1.5em; }
.my-content :global(ol) { list-style-type: decimal; padding-left: 1.5em; }
.my-content :global(a) { color: var(--role-link); text-decoration: underline; }
```

Install `@tailwindcss/typography` and register `@plugin "@tailwindcss/typography"` in v4 CSS whenever the component map uses `prose`.

## Troubleshooting

- Classes missing: confirm source files are scanned and class names are complete literals.
- Wrong colors despite correct classes: find unlayered global or third-party selectors.
- Wrong font: remove external CSS `@import url()` and use Fontsource or layout links.
- Dark output desynchronized: remove independent `dark:bg-*`/`dark:text-*` utilities and verify one complete scheme-variable swap.
- Markdown looks unstyled: verify the typography plugin and prose/container fallback.
- Satellite contrast halt: repair the producer surface or role mapping; never suppress the audit or patch `dist`.
