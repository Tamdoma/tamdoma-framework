# Motion Mount Guide

The Astro build path mounts framework reveal motion once at layout level.

## Generated Files

- Copy `kit/pattern-motion-styles.css` to `src/styles/motion.css`.
- Copy `kit/pattern-motion-observer.js` to `src/scripts/motion-observer.js`.
- Import `src/styles/motion.css` exactly once from `src/styles/app.css`.
- Import the observer module from `src/layouts/BaseLayout.astro`.

## Required Mount

`BaseLayout.astro` must import the global stylesheet chain in frontmatter:

```astro
import '../styles/app.css';
```

The layout script must import the observer module, call `initMotion()` inside the existing `init()` function, run `init()` on `DOMContentLoaded` with a `pageshow`-persisted re-run, and call `teardownMotion()` on `pagehide`. Browsers fire `pageshow` and `pagehide` at `window` only; `DOMContentLoaded` stays on `document`.

```astro
<script>
  import { initMotion, teardownMotion } from '../scripts/motion-observer.js';

  function init() {
    initMotion();
  }

  document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      init();
    }
  });
  window.addEventListener('pagehide', teardownMotion);
</script>
```

This keeps the observer MPA-safe: every `DOMContentLoaded`/`pageshow`-persisted init re-queries the current DOM, and every `pagehide` disconnects observers.

## Variant Mount

When the component library carries variant code (`_variant-code/manifest.json`, schema `variant-code-v1`), the build mounts it beside the reveal mount:

- Concatenate `_variant-code/styles/` into `src/styles/variant.css` in manifest `styles[].order`.
- Import it exactly once from `src/styles/app.css` inside `@layer components`: `@import "./variant.css" layer(components);`
- Copy `_variant-code/scripts/` to `src/scripts/variant/` verbatim.
- `BaseLayout.astro` loads each carried script in manifest `scripts[].order` with a `<script>` tag that keeps the entry's `kind` (`type="module"` for `module`, a plain tag for `classic`). Manifest `dependencies[]` load before every file in their `before` list.
- Each script's `init` runs on `DOMContentLoaded` and on `pageshow` restore (`event.persisted`); its `cleanup` runs on `pagehide`, so persisted navigation never initialises twice.
- An empty manifest (no styles, no scripts) generates no variant files and no mount.
- The architecture check reads `_variant-code/manifest.json` from the project root; when it is absent, verification falls back to reference-only checks on the mounted files.

## Vocabulary

The canonical attribute vocabulary lives at `_shared/libraries/motion-vocabulary/README.md`.

Use:

```html
<section data-animate="fade-up" data-delay="100ms">
  ...
</section>
```

Allowed effects are `fade-up`, `fade-in`, `slide-left`, `slide-right`, and `scale-in`.

## Reduced Motion

`src/styles/motion.css` must include `@media (prefers-reduced-motion: reduce)`. The observer must also short-circuit when `window.matchMedia('(prefers-reduced-motion: reduce)').matches` is true.

Components should not create their own IntersectionObserver instances for the same reveal behavior.
