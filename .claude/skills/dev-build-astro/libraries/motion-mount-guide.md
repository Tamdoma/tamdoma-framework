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

The layout script must import the observer module, call `initMotion()` inside the existing `init()` function, and call `teardownMotion()` on `astro:before-swap`.

```astro
<script>
  import { initMotion, teardownMotion } from '../scripts/motion-observer.js';

  function init() {
    initMotion();
  }

  document.addEventListener('astro:page-load', init);
  document.addEventListener('astro:before-swap', teardownMotion);
</script>
```

This keeps the observer View-Transitions-safe: every `astro:page-load` re-queries the current DOM, and every `astro:before-swap` disconnects observers before the page changes.

In routerless mockup builds, BaseLayout's inline DOM-ready bridge emits the same `astro:page-load` initialization event once per full document; motion consumers do not add a separate `DOMContentLoaded` path.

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
