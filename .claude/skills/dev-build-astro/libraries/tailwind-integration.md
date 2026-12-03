# Tailwind CSS v4 Integration Contract

This always-loaded file contains the mandatory Tailwind rules for Astro builds. Read [tailwind-integration-reference.md](tailwind-integration-reference.md) only when implementation detail or troubleshooting is needed.

## Mandatory Contract

- Use Tailwind v4 through `@tailwindcss/vite`; do not add `@astrojs/tailwind`.
- Import the global stylesheet from `BaseLayout.astro` frontmatter. Never load it through a scoped `<style>` block.
- Put every global element selector inside `@layer base` and component classes inside `@layer components`. Write each custom utility as its own `@utility` rule, never inside `@layer utilities`: a class in `@layer utilities` compiles no variant forms in Tailwind v4, so `hover:` and `prose-headings:` forms silently compile to nothing.
- Never use CSS `@import url()` for an external font stylesheet. Use Fontsource before `@import "tailwindcss"`, or HTML `<link>` tags in the layout head.
- Preserve source component spacing, dimensions, typography, and opacity utilities exactly unless they conflict with the semantic contrast contract below.
- Every text-bearing page or section wrapper must carry exactly one semantic surface class, and every explicit foreground must use a role allowed by that surface.

## Installation And Configuration

```bash
npm install tailwindcss @tailwindcss/vite
```

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  vite: { plugins: [tailwindcss()] },
});
```

```css
/* src/styles/app.css */
@import "tailwindcss";

@layer base {
  html { @apply antialiased scroll-smooth; }
}
```

```astro
---
// BaseLayout.astro
import '../styles/app.css';
---

<body class="bg-surface-base text-role-body">
  <slot />
</body>
```

## Semantic Contrast Contract

### Required Token Precondition

`tokens.yaml` must provide the complete `semantic.colors.<scheme>.surface_foreground` map keyed by the declared background names for every scheme declared by `meta.theme_mode`. If any surface or foreground-role mapping is missing, halt instead of inventing a pair.

Surface vocabulary: one `bg-surface-<name>` utility per background the design system declares.

Closed foreground-role vocabulary:

- `text-role-body`
- `text-role-heading`
- `text-role-muted`
- `text-role-link`
- `text-role-inverse`

Every text-bearing wrapper carries exactly one surface class. Text descendants use only roles permitted by that surface's map. Image or gradient decoration beneath text requires the design-system's deterministic scrim and worst-case composite proof; decoration never replaces the semantic surface carrier.

### Runtime Binding

Generate explicit surface utilities, one per declared background. Each surface sets its background and all five inherited role variables; each `text-role-*` utility reads the nearest surface's variable. Do not emit independent raw foreground/background pairings.

One `@utility` rule per class, so variant forms (`hover:`, `prose-headings:`, `[&_a]:`) compile too:

```css
/* One rule per declared <name>: binds --surface-<name> plus the five --surface-<name>-* roles */
@utility bg-surface-base {
  background-color: var(--surface-base);
  --role-body: var(--surface-base-body);
  --role-heading: var(--surface-base-heading);
  --role-muted: var(--surface-base-muted);
  --role-link: var(--surface-base-link);
  --role-inverse: var(--surface-base-inverse);
}
@utility text-role-body { color: var(--role-body); }
@utility text-role-heading { color: var(--role-heading); }
@utility text-role-muted { color: var(--role-muted); }
@utility text-role-link { color: var(--role-link); }
@utility text-role-inverse { color: var(--role-inverse); }
```

Substitute values from `tokens.yaml`; never copy illustrative values from documentation. Website development-render-verify measures the rendered pairs at the text threshold. The satellite audit retains its separate carrier contract.

### Theme Mode

`meta.theme_mode` selects complete semantic variable sets:

| Mode | `:root` | Dark media block |
|---|---|---|
| `light` | Complete light surface and role variables | Forbidden |
| `dark` | Complete dark surface and role variables | Forbidden; dark is the base |
| `both` | Complete light surface and role variables | Required; replaces every surface and role variable with the complete dark set |

Do not use `dark:bg-*` and `dark:text-*` as independent pairing paths. A `both` build may use `@media (prefers-color-scheme: dark)` only to swap the complete semantic variable set.

### Usage

```astro
<section class="bg-surface-base text-role-body">
  <h2 class="text-role-heading">Heading</h2>
  <p>Body copy</p>
  <a class="text-role-link" href="/contact/">Contact</a>
</section>

<article class="bg-surface-linen text-role-body">
  <p class="text-role-muted">Supporting copy</p>
</article>
```

## Component And Prose Rules

- Preserve complete class strings; never construct Tailwind class names dynamically.
- `contentArea.proseClasses` may contain typography and layout utilities plus only the paired semantic roles allowed by its wrapper surface.
- Use `text-role-body`, `prose-headings:text-role-heading`, and `prose-a:text-role-link` for the normal prose set. Add `text-role-muted` or `text-role-inverse` only when the surface map permits it.
- A carried mockup heading inside a `.prose` wrapper takes `not-prose`. The typography plugin's rules all exclude `[class~="not-prose"]`, so the class keeps the plugin from overriding the carried heading's own styling.
- When component-map prose classes use `prose`, install the pinned version with `npm install @tailwindcss/typography@0.5.20` and register it with `@plugin "@tailwindcss/typography"` in the stylesheet.
- Tailwind preflight removes list, heading, link, and blockquote defaults. The shared components-layer link rule (`kit/pattern-link-styles.css`, imported as `link-styles.css`) restores links in running text; restore list, heading, and blockquote defaults through map-specified prose classes or the shared `contentAreaClasses` fallback.

## CSS Safety

Unlayered author selectors outrank Tailwind layers and can silently defeat utilities. Third-party CSS must use a layered import such as `@import "third-party.css" layer(base);`.

Tailwind v4 preview still uses the pinned v3 browser runtime because the v4 browser build cannot load the typography plugin. Treat preview-to-production `text-*`/`leading-*` behavior as known semantic drift and verify production output.

## Verification

- Build with zero errors and inspect compiled CSS coverage.
- Run the architecture verifier; it rejects external font `@import url()`, scoped global stylesheet imports, and missing plugin registration.
- Verify every composition surface resolves to a `bg-surface-<name>` for a declared background, and every prose role comes from the closed role vocabulary.
- For satellite builds, run `check-rendered-contrast`; do not bypass or replace its semantic carrier.

## Detailed Reference

See [tailwind-integration-reference.md](tailwind-integration-reference.md) for migration notes, full semantic variable examples, cascade and font failure modes, component patterns, preflight recovery, and troubleshooting.
