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

The layout script must import the observer module, call `initMotion()` inside the existing `init()` function, run `init()` on `DOMContentLoaded` with a `pageshow`-persisted re-run, and call `teardownMotion()` on `pagehide`.

```astro
<script>
  import { initMotion, teardownMotion } from '../scripts/motion-observer.js';

  function init() {
    initMotion();
  }

  document.addEventListener('DOMContentLoaded', init);
  document.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      init();
    }
  });
  document.addEventListener('pagehide', teardownMotion);
</script>
```

This keeps the observer MPA-safe: every `DOMContentLoaded`/`pageshow`-persisted init re-queries the current DOM, and every `pagehide` disconnects observers.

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
