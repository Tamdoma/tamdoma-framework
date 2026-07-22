# Tailwind CSS v4 Integration Guide

**This guide covers Tailwind CSS v4 (2025) patterns for Astro projects.**

## Preview Runtime Note

Framework preview surfaces remain pinned to `https://cdn.tailwindcss.com/3.4.17?plugins=typography` for now. On 2026-04-03, a local Gate 0 fixture confirmed that `https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4` handled `@theme`, but adding `@plugin "@tailwindcss/typography"` raised `The browser build does not support plugins or config files.` Without that plugin, the framework's required `prose` styling does not render in preview, so mockup and component-library preview cannot yet migrate to the v4 browser runtime.

This means preview-to-production semantic drift remains a known framework issue until a supported v4 preview path is proven. Production Astro projects should still follow the v4 guidance in this document.

## Installation

```bash
# Tailwind v4 with Vite plugin (recommended for Astro)
npm install tailwindcss @tailwindcss/vite
```

## Configuration

### astro.config.mjs (Tailwind v4)

```javascript
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
  },
});
```

**Note:** Tailwind v4 uses Vite plugin directly instead of `@astrojs/tailwind`.

### src/styles/app.css (Tailwind v4)

Tailwind v4 uses CSS-first configuration:

```css
@import "tailwindcss";

/* Theme customization using CSS variables (Tailwind v4) */
@theme {
  /* Colors */
  --color-primary-50: #eff6ff;
  --color-primary-100: #dbeafe;
  --color-primary-500: #3b82f6;
  --color-primary-600: #2563eb;
  --color-primary-700: #1d4ed8;
  --color-primary-900: #1e3a8a;

  --color-secondary: #64748b;
  --color-accent: #f59e0b;

  /* Fonts */
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-heading: 'Poppins', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  /* Custom spacing */
  --spacing-18: 4.5rem;
  --spacing-112: 28rem;
  --spacing-128: 32rem;

  /* Custom breakpoints */
  --breakpoint-xs: 475px;
  --breakpoint-3xl: 1920px;
}
```

### Legacy: tailwind.config.mjs (v3 compatibility)

If using Tailwind v3 or migrating gradually:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#1e3a8a',
        },
        secondary: '#64748b',
        accent: '#f59e0b',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Poppins', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],  // Add require('@tailwindcss/typography') when component map includes contentArea.proseClasses
}
```

## Base Styles (Tailwind v4)

### src/styles/app.css

```css
@import "tailwindcss";

/* Theme tokens */
@theme {
  --color-primary-50: #eff6ff;
  --color-primary-100: #dbeafe;
  --color-primary-500: #3b82f6;
  --color-primary-600: #2563eb;
  --color-primary-700: #1d4ed8;
  --color-primary-900: #1e3a8a;

  --color-secondary: #64748b;
  --color-accent: #f59e0b;

  --font-sans: 'Inter', system-ui, sans-serif;
  --font-heading: 'Poppins', sans-serif;
}

/* Base styles */
@layer base {
  html {
    @apply antialiased scroll-smooth;
  }

  body {
    @apply bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100;
  }

  h1 {
    @apply text-4xl font-bold font-heading;
  }

  h2 {
    @apply text-3xl font-semibold font-heading;
  }

  h3 {
    @apply text-2xl font-medium font-heading;
  }

  a {
    @apply text-primary-600 hover:text-primary-700 transition-colors;
  }
}

/* Component classes */
@layer components {
  .btn {
    @apply inline-flex items-center justify-center px-4 py-2
           font-medium rounded-lg transition-colors
           focus:outline-none focus:ring-2 focus:ring-offset-2;
  }

  .btn-primary {
    @apply btn bg-primary-600 text-white
           hover:bg-primary-700 focus:ring-primary-500;
  }

  .btn-secondary {
    @apply btn bg-gray-200 text-gray-900
           hover:bg-gray-300 focus:ring-gray-500;
  }

  .btn-outline {
    @apply btn border-2 border-primary-600 text-primary-600
           hover:bg-primary-50 focus:ring-primary-500;
  }

  .card {
    @apply bg-white rounded-xl shadow-lg p-6
           dark:bg-gray-800;
  }

  .input {
    @apply w-full px-4 py-2 border border-gray-300 rounded-lg
           focus:ring-2 focus:ring-primary-500 focus:border-transparent
           dark:bg-gray-700 dark:border-gray-600;
  }

  .container-custom {
    @apply max-w-7xl mx-auto px-4 sm:px-6 lg:px-8;
  }
}

/* Custom utilities */
@layer utilities {
  .text-balance {
    text-wrap: balance;
  }

  .animate-fade-in {
    animation: fadeIn 0.3s ease-in-out;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
}
```

### CSS Cascade Layer Discipline (CRITICAL)

In Tailwind v4, `@import "tailwindcss"` creates CSS Cascade Layers: `base`, `components`, and `utilities`. **Unlayered author styles (any CSS selector NOT inside an `@layer` block) have higher cascade priority than ALL layers — including `@layer utilities`.** This means a simple global reset like `a { color: inherit; }` written outside a layer will silently defeat every Tailwind utility applied to anchor elements.

This is a **silent bug** — no build error, no warning. The page compiles successfully but renders with wrong colors, spacing, or typography.

**Rule: All global element selectors MUST be inside `@layer base { }`.** Custom component classes go in `@layer components { }`. Custom utilities go in `@layer utilities { }`. No unlayered author selectors are permitted in the project stylesheet.

**BUG — unlayered style defeats Tailwind utility:**
```css
@import "tailwindcss";

/* WRONG: this unlayered selector defeats ALL Tailwind color utilities on <a> */
a { color: inherit; text-decoration: none; }
```
A `<a class="text-neutral-950">` renders with `color: inherit` instead of the intended dark color — invisible text on white backgrounds.

**FIX — place inside `@layer base`:**
```css
@import "tailwindcss";

@layer base {
  a { color: inherit; text-decoration: none; }
}
```
Now Tailwind utilities correctly override the base style.

**Common global selectors that MUST be inside `@layer base`:**
`html`, `body`, `a`, `img`, `h1`-`h6`, `ul`, `ol`, `blockquote`, `:focus-visible`, `::selection`, `::placeholder`

**Exceptions — these are allowed at the top level (NOT subject to this rule):**
- `@theme { }` — processed by Tailwind's engine, not the CSS cascade
- `@import "tailwindcss"` and other Tailwind directives (`@plugin`, `@source`)
- `@keyframes` — layer-agnostic
- `@font-face` — layer-agnostic
- Component-scoped `:global()` selectors inside Astro `<style>` blocks (scoped, not global author styles)

**Third-party CSS hazard:** If a project imports third-party CSS that is unlayered, it will also defeat Tailwind utilities. Mitigation: use a layered import — `@import "third-party.css" layer(base);` — which places the imported styles inside the `base` layer. This is a known limitation — third-party CSS is outside the agent's control, but the hazard should be recognized.

### External Font Stylesheet Prohibition (CRITICAL)

**NEVER use `@import url()` in CSS to load external font stylesheets.** In Tailwind v4, `@import "tailwindcss"` expands inline via LightningCSS into thousands of lines of CSS. Any `@import url("https://...")` placed after it is invalid per CSS spec - all `@import` rules must precede other rules - and is silently dropped. The build reports 0 errors. The browser renders fallback system fonts instead of the intended design system fonts.

This is a silent bug - no build error, no warning. The page compiles successfully but renders with wrong typography.

**BUG - external font @import after Tailwind:**
```css
@import "tailwindcss";
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond&display=swap");

/* The Google Fonts import is silently dropped - fonts never load */
```

**CORRECT - Fontsource local imports (default path):**
```css
@import "@fontsource/cormorant-garamond/400.css";
@import "@fontsource/cormorant-garamond/700.css";
@import "tailwindcss";
```
These are local module imports resolved by Vite's bundler, not external URL fetches.

**CORRECT - HTML `<link>` tags (fallback path):**
```html
<!-- In BaseLayout.astro <head>: -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond&display=swap" rel="stylesheet" />
```

**Automated enforcement:** `verify-astro-architecture.js` check 20 blocks on `@import url(` targeting external font stylesheets in source CSS.

**Reference:** `subroutines/phases/font-setup.md` for the full font loading workflow.

### Key Tailwind v4 Changes

| v3 Pattern | v4 Pattern |
|------------|------------|
| `@tailwind base/components/utilities` | `@import "tailwindcss"` |
| `tailwind.config.mjs` theme | `@theme { }` in CSS |
| `text-*` sets font-size + line-height | `text-*` sets font-size only; `leading-*` wins via `--tw-leading` |
| `require('@tailwindcss/forms')` | Native support, no plugin |
| `@astrojs/tailwind` integration | `@tailwindcss/vite` plugin |
| No cascade layer concern | **All custom CSS must be inside `@layer`** (see above) |

### Semantic Drift

Version alignment matters because the framework copies Tailwind class strings verbatim from preview artifacts into production components. That only stays faithful when preview and production are running the same Tailwind semantics.

The biggest drift here is `text-*` plus `leading-*`. In Tailwind v3, text-size utilities emit both `font-size` and a default `line-height`, so a responsive class like `md:text-xl` can override a non-responsive `leading-relaxed` at the `md` breakpoint. In Tailwind v4, `text-*` sets only the font size. The line-height comes from `leading-*`, which is carried through `--tw-leading`, so `leading-relaxed` keeps winning across breakpoints unless you change the class list.

That is why the same class string can render differently across the framework boundary:

```html
<p class="text-lg md:text-xl leading-relaxed">Example copy</p>
```

- Preview on the pinned v3 runtime: the responsive `md:text-xl` utility brings its own line-height and can override the earlier non-responsive `leading-relaxed`.
- Production on Tailwind v4: `md:text-xl` changes size only, while `leading-relaxed` continues to define the line-height.

The result is inflated typography in production even though the class string is unchanged. Until the preview contract can move to a supported Tailwind v4 path, treat this as a known framework-level semantic mismatch rather than a component-authoring mistake.

### Import in Layout

```astro
---
// BaseLayout.astro
import '../styles/app.css';
---

<!DOCTYPE html>
<html lang="en">
  <!-- ... -->
</html>
```

### Scoped Style Import Prohibition (CRITICAL)

Never load the global stylesheet through a `<style>` block in `BaseLayout.astro`.

```astro
<style>
  @import '../styles/app.css';
</style>
```

Astro scopes `<style>` tags by default, so Tailwind preflight stops at `BaseLayout.astro` and does not reach child components. Automated enforcement: `verify-astro-architecture.js` check 22 blocks this pattern and requires `import '../styles/app.css';` in frontmatter.

## Usage in Components

### Astro Components

```astro
---
interface Props {
  variant?: 'primary' | 'secondary';
}

const { variant = 'primary' } = Astro.props;
---

<button class:list={[
  'btn',
  { 'btn-primary': variant === 'primary' },
  { 'btn-secondary': variant === 'secondary' },
]}>
  <slot />
</button>
```

### With Dynamic Classes

```astro
---
const isActive = true;
const size = 'lg';

const sizeClasses = {
  sm: 'text-sm px-2 py-1',
  md: 'text-base px-4 py-2',
  lg: 'text-lg px-6 py-3',
};
---

<div class:list={[
  'rounded-lg',
  isActive && 'ring-2 ring-primary-500',
  sizeClasses[size],
]}>
  Content
</div>
```

### In Svelte Islands

```svelte
<!-- Button.svelte - Island component -->
<script lang="ts">
  export let variant: 'primary' | 'secondary' = 'primary';

  const variants = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300',
  };
</script>

<button class="btn {variants[variant]}">
  <slot />
</button>
```

**Note:** All islands use Svelte exclusively in this project.

## Dark Mode

### Configuration

```javascript
// tailwind.config.mjs
export default {
  darkMode: 'class', // or 'media' for system preference
  // ...
}
```

### Usage

```astro
<div class="bg-white dark:bg-gray-900">
  <p class="text-gray-900 dark:text-gray-100">
    Adapts to dark mode
  </p>
</div>
```

### Toggle Script

```astro
<script is:inline>
  const theme = localStorage.getItem('theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.classList.toggle('dark', theme === 'dark');
</script>
```

## Production Optimization

### Automatic Purging (Tailwind v4)

Tailwind v4 automatically detects and purges unused classes based on your source files. The Vite plugin scans all files in your project.

For explicit control:

```css
/* In app.css */
@source "../components/**/*.{astro,svelte}";
@source "../layouts/**/*.astro";
@source "../pages/**/*.astro";
```

### Check Build Size

```bash
npm run build

# Check CSS file size in dist/_astro/
ls -la dist/_astro/*.css
# Should be <50KB for most sites
```

### Common Issues

**Classes not applying:**
- Ensure files are in scanned directories
- Dynamic class names must be complete (not constructed)

```javascript
// BAD: Tailwind can't detect dynamic classes
const color = 'red';
<div class={`text-${color}-500`} />

// GOOD: Use complete class names
const colorClasses = {
  red: 'text-red-500',
  blue: 'text-blue-500',
};
<div class={colorClasses[color]} />
```

**Large CSS file:**
- Review custom `@theme` extensions
- Ensure content paths are specific
- Use `@source` directive for explicit scans

## Migrating from Tailwind v3

1. Remove `@astrojs/tailwind` from `astro.config.mjs`
2. Install `@tailwindcss/vite`
3. Add Vite plugin to `astro.config.mjs`
4. Replace `tailwind.config.mjs` with `@theme` in CSS
5. Update `@tailwind` directives to `@import "tailwindcss"`
6. Test and verify all styles work

## Color Usage Rules (MANDATORY)

### PROHIBITED: Direct Brand Scale Usage

Components must NEVER use raw brand color scales directly:

```astro
<!-- PROHIBITED -->
<button class="bg-brand-primary text-white">
<span class="text-brand-primary">
<div class="bg-brand-500">
```

### REQUIRED: Semantic Token Usage

This rule applies only after `tokens.yaml` supplies the closed `surface_foreground` map for every scheme declared by `meta.theme_mode`. If that precondition is missing or incomplete, halt instead of inventing a foreground/background pair. Every text-bearing wrapper carries exactly one `bg-surface-base`, `bg-surface-card`, or `bg-surface-elevated` class, and text descendants use only `text-role-body`, `text-role-heading`, `text-role-muted`, `text-role-link`, or `text-role-inverse` as allowed by that surface map.

Always use semantic tokens that enforce contrast requirements:

```astro
<!-- REQUIRED -->
<button class="bg-surface-elevated text-role-inverse">
<span class="text-role-link">
<div class="bg-surface-card text-role-body">
```

### Why This Matters

A pastel color like `#BAD0D0` works as a subtle background tint but:
- Fails as text on white (contrast ~2:1, needs 4.5:1)
- Fails as button background with white text (same issue)

By forcing semantic tokens, we:
1. Ensure the design system defines accessible pairs upfront
2. Prevent component authors from making contrast mistakes
3. Make accessibility the default, not an afterthought

### Semantic Token Definitions

Generate the semantic surface classes as explicit utilities. The surface class sets both its background and the five inherited foreground-role variables; each `text-role-*` class reads the variable selected by its nearest surface wrapper. This is the runtime binding that makes the same role resolve differently on `base`, `card`, and `elevated`.

```css
:root {
  --surface-base: #ffffff;
  --surface-card: #f5f5f5;
  --surface-elevated: #eeeeee;
  --surface-base-body: #111111; --surface-base-heading: #111111; --surface-base-muted: #444444; --surface-base-link: #005577; --surface-base-inverse: #111111;
  --surface-card-body: #111111; --surface-card-heading: #111111; --surface-card-muted: #444444; --surface-card-link: #005577; --surface-card-inverse: #111111;
  --surface-elevated-body: #111111; --surface-elevated-heading: #111111; --surface-elevated-muted: #444444; --surface-elevated-link: #005577; --surface-elevated-inverse: #111111;
}

/* Emit this block only for theme_mode: both. For theme_mode: dark, put the
   dark values in :root and emit no duplicate media pass. */
@media (prefers-color-scheme: dark) {
  :root {
    --surface-base: #111111;
    --surface-card: #222222;
    --surface-elevated: #333333;
    --surface-base-body: #ffffff; --surface-base-heading: #ffffff; --surface-base-muted: #dddddd; --surface-base-link: #99ddff; --surface-base-inverse: #ffffff;
    --surface-card-body: #ffffff; --surface-card-heading: #ffffff; --surface-card-muted: #dddddd; --surface-card-link: #99ddff; --surface-card-inverse: #ffffff;
    --surface-elevated-body: #ffffff; --surface-elevated-heading: #ffffff; --surface-elevated-muted: #dddddd; --surface-elevated-link: #99ddff; --surface-elevated-inverse: #ffffff;
  }
}

@layer utilities {
  .bg-surface-base {
    background-color: var(--surface-base);
    --role-body: var(--surface-base-body); --role-heading: var(--surface-base-heading); --role-muted: var(--surface-base-muted); --role-link: var(--surface-base-link); --role-inverse: var(--surface-base-inverse);
  }
  .bg-surface-card {
    background-color: var(--surface-card);
    --role-body: var(--surface-card-body); --role-heading: var(--surface-card-heading); --role-muted: var(--surface-card-muted); --role-link: var(--surface-card-link); --role-inverse: var(--surface-card-inverse);
  }
  .bg-surface-elevated {
    background-color: var(--surface-elevated);
    --role-body: var(--surface-elevated-body); --role-heading: var(--surface-elevated-heading); --role-muted: var(--surface-elevated-muted); --role-link: var(--surface-elevated-link); --role-inverse: var(--surface-elevated-inverse);
  }
  .text-role-body { color: var(--role-body); }
  .text-role-heading { color: var(--role-heading); }
  .text-role-muted { color: var(--role-muted); }
  .text-role-link { color: var(--role-link); }
  .text-role-inverse { color: var(--role-inverse); }
}
```

Substitute every value from `semantic.colors.<scheme>.surface` and `surface_foreground`; do not reuse the illustrative values above. The strict audit boundary checks all 15 surface/role pairs in every declared scheme at 4.5:1 because an unsampled page cannot prove that a role is always rendered as large text.

### Usage Examples

```astro
<!-- Primary button -->
<button class="bg-surface-elevated text-role-inverse">
  Submit
</button>

<!-- Section label / accent text -->
<span class="text-role-link uppercase text-sm font-semibold">
  Featured
</span>

<!-- Subtle background card -->
<div class="bg-surface-card text-role-body rounded-lg p-4">
  Highlighted content
</div>
```

## Component Library Translation Pitfalls

When translating a component library into Astro components, the library's Tailwind classes are the spec. Reproduce them exactly — do not "improve" them.

**Prohibited value substitutions:**

| Library has | Do NOT change to | Why it drifts |
|---|---|---|
| `min-h-[80vh]` | `min-h-screen` | Changes 80vh to 100vh — inflated dimension |
| `max-w-[580px]` | `max-w-xl` | xl = 36rem ≈ 576px — rounded/different value |
| `text-white/80` | `text-gray-200` | Changes opacity approach to color approach |
| `p-[2.5rem]` | `p-10` | 10 = 2.5rem in default scale, but arbitrary value is the spec — preserve it |
| `gap-[1.5rem]` | `gap-6` | Same numeric result but deviates from library token |
| `text-[1.0625rem]` | `text-lg` | lg = 1.125rem — different value entirely |

**Rules:**
1. If the library uses an arbitrary value like `[80vh]`, keep it — do not substitute a named utility even if one exists
2. If the library uses a named utility like `p-6`, keep it — do not convert to `p-[1.5rem]`
3. If the library's exact token does not compile in the project's Tailwind config, document the deviation as a comment next to the substitution
4. Spacing, dimensions, typography, and opacity values are the most common drift sources — cross-reference these first

## Tailwind Preflight Resets (CRITICAL)

Tailwind v4 preflight resets styles that affect rendered HTML/markdown content:

| Element | What preflight removes | You must restore |
|---|---|---|
| `ul`, `ol` | `list-style: none`, `padding: 0`, `margin: 0` | `list-style-type: disc`/`decimal`, `padding-left`, `margin` |
| `h1`-`h6` | `font-size: inherit`, `font-weight: inherit` | Size/weight per heading level |
| `a` | `color: inherit`, `text-decoration: inherit` | Color, underline/hover styles |
| `blockquote` | `margin: 0` | Left border, padding, margin |

**When a component renders HTML via `set:html={md(...)}`, the rendered elements hit preflight resets.** Lists lose bullets, links lose color, headings lose size.

**Important:** When writing custom global resets to complement or override Tailwind preflight, always place them inside `@layer base { }` — never as unlayered author styles. See § CSS Cascade Layer Discipline above.

**Fix pattern — scoped `:global()` styles:**
```css
.my-content :global(ul) { list-style-type: disc; padding-left: 1.5em; }
.my-content :global(ol) { list-style-type: decimal; padding-left: 1.5em; }
.my-content :global(a) { color: var(--color-link); text-decoration: underline; }
```

**Tailwind Typography plugin (`@tailwindcss/typography`):**
This rule is enforced at three layers: `phases/plugin-dependency-setup` (install + registration during build), Check 15 in `scripts/verify-astro-architecture.js` (post-state architecture gate; package presence AND CSS/config registration), and `test-verify`'s `verify/css-output-coverage` subroutine (compiled-CSS rule-set coverage).

Add `prose` class to any container that renders markdown HTML. This restores all element styles automatically. When the component map specifies `contentArea.proseClasses`, this plugin is required: install it (`npm install @tailwindcss/typography`) and register it via `@plugin "@tailwindcss/typography"` in your CSS (v4) or in the `plugins` array of `tailwind.config.mjs` (v3).
