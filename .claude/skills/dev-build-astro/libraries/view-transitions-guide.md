# View Transitions Guide

## Purpose

View Transitions provide smooth, app-like page navigation using the browser's native View Transition API. Zero JavaScript required for basic transitions.

## Setup

### 1. Add to Layout

**src/layouts/Layout.astro:**
```astro
---
import { ViewTransitions } from 'astro:transitions';

interface Props {
  title: string;
}

const { title } = Astro.props;
---

<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  <ViewTransitions />
</head>
<body>
  <slot />
</body>
</html>
```

### 2. That's It!

All page navigations now use smooth transitions. No additional configuration needed for basic fade transitions.

## Transition Directives

### transition:name

Create paired elements that morph between pages:

```astro
<!-- Page 1: Blog list -->
<img
  src={post.heroImage}
  transition:name={`hero-${post.slug}`}
/>

<!-- Page 2: Blog detail -->
<img
  src={post.heroImage}
  transition:name={`hero-${post.slug}`}
/>
```

Elements with matching `transition:name` values will morph into each other during navigation.

### transition:animate

Control animation style:

```astro
<!-- Fade (default) -->
<div transition:animate="fade">...</div>

<!-- Slide from right -->
<div transition:animate="slide">...</div>

<!-- No animation -->
<div transition:animate="none">...</div>

<!-- Custom animation -->
<div transition:animate={myCustomAnimation}>...</div>
```

### transition:persist

Keep element state across navigation:

```astro
<!-- Video continues playing -->
<video transition:persist>...</video>

<!-- Form keeps input values -->
<form transition:persist>...</form>

<!-- Island keeps state -->
<Counter client:load transition:persist />
```

## Custom Animations

### Define Custom Animation

```astro
---
import { fade, slide } from 'astro:transitions';
---

<div transition:animate={fade({ duration: '0.5s' })}>
  Slow fade
</div>

<div transition:animate={slide({ duration: '0.3s' })}>
  Fast slide
</div>
```

### Full Custom Animation

```astro
---
const myAnimation = {
  old: {
    name: 'fadeOut',
    duration: '0.3s',
    easing: 'ease-out',
    fillMode: 'forwards',
  },
  new: {
    name: 'fadeIn',
    duration: '0.3s',
    easing: 'ease-in',
    fillMode: 'backwards',
  },
};
---

<style>
  @keyframes fadeOut {
    from { opacity: 1; }
    to { opacity: 0; }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
</style>

<div transition:animate={myAnimation}>...</div>
```

## Page-Level Control

### Fallback Behavior

For browsers without View Transition API support:

```astro
<ViewTransitions fallback="swap" />
<!-- Options: "animate" | "swap" | "none" -->
```

### Prevent Transitions

On specific links:

```astro
<a href="/page" data-astro-reload>Full reload</a>
```

### Preload on Hover

```astro
<a href="/page" data-astro-prefetch>Preloads on hover</a>
```

## Events

Listen for transition events in client scripts:

```astro
<script>
  document.addEventListener('astro:before-preparation', (e) => {
    console.log('Navigation starting');
  });

  document.addEventListener('astro:after-preparation', (e) => {
    console.log('New page loaded');
  });

  document.addEventListener('astro:before-swap', (e) => {
    console.log('About to swap DOM');
  });

  document.addEventListener('astro:after-swap', (e) => {
    console.log('DOM swapped');
  });

  document.addEventListener('astro:page-load', (e) => {
    console.log('Page fully loaded');
  });
</script>
```

## Common Patterns

### Shared Header

Header stays fixed, content transitions:

```astro
<header transition:persist>
  <nav>...</nav>
</header>

<main transition:animate="slide">
  <slot />
</main>
```

### Image Gallery

Images morph between list and detail:

```astro
<!-- List page -->
{images.map((img) => (
  <a href={`/gallery/${img.id}`}>
    <img
      src={img.thumbnail}
      transition:name={`image-${img.id}`}
    />
  </a>
))}

<!-- Detail page -->
<img
  src={image.full}
  transition:name={`image-${image.id}`}
/>
```

### Loading Indicator

Show loading state during navigation:

```astro
<script>
  document.addEventListener('astro:before-preparation', () => {
    document.body.classList.add('loading');
  });

  document.addEventListener('astro:after-swap', () => {
    document.body.classList.remove('loading');
  });
</script>

<style>
  .loading::after {
    content: '';
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 3px;
    background: var(--accent);
    animation: loading 1s ease-in-out infinite;
  }
</style>
```

## Best Practices

1. **Use sparingly** - Not every element needs a transition
2. **Match names carefully** - Same `transition:name` on both pages
3. **Test without transitions** - Ensure fallback works
4. **Keep animations fast** - 300ms or less
5. **Use persist for state** - Forms, videos, islands

## View Transitions Configuration

View Transitions are **enabled by default** in the BaseLayout.

### Disabling View Transitions

To disable for a specific page or entire site:

```astro
<!-- Disable for one page -->
<BaseLayout title="Special Page" enableViewTransitions={false}>
  <SpecialContent />
</BaseLayout>
```

To disable site-wide, update your BaseLayout default:

```astro
const {
  enableViewTransitions = false,  // Changed from true
} = Astro.props;
```

### When to Disable View Transitions

Consider disabling when:

1. **Minimal JS is critical**
   - Static documentation sites
   - Content-focused blogs with no interactivity
   - Accessibility-first sites targeting low-bandwidth users

2. **Complex third-party integrations**
   - Analytics that don't support SPA navigation
   - Chat widgets that break on DOM swap
   - Payment forms with strict security requirements

3. **Custom navigation handling**
   - Multi-page forms with server-side validation
   - Pages with complex scroll restoration needs
   - Integration with non-Astro frameworks

### When to Keep View Transitions Enabled

Keep enabled (default) for:

1. **Marketing sites** - Smooth transitions improve perceived performance
2. **Portfolio sites** - Visual polish matters
3. **E-commerce** - Product browsing benefits from SPA-like feel
4. **Apps with persistent state** - Audio players, shopping carts

### Pairing with Performance Optimizations

When View Transitions are enabled, also ensure:

```javascript
// astro.config.mjs
build: {
  inlineStylesheets: 'auto', // Breaks ClientRouter → CSS chain
}
```

And preload critical fonts to break CSS → font chain.

## Mockup Build Mode

Prefix-served review mockups use the dedicated `phases/build-mockup` subroutine. The layout derives `mockupBuild` from the server-side `MOCKUP_BUILD=true` build flag and emits `<ViewTransitions />` only when `!mockupBuild && enableViewTransitions`; the production default and page-level override remain unchanged.

Without the router, native document navigation does not emit Astro lifecycle events. The BaseLayout therefore owns the only sanctioned `DOMContentLoaded` listener: one plain `is:inline` script dispatches one synthetic `astro:page-load` event on each document's DOM readiness. This event means native document readiness in mockup mode, not router-swap completion. Consumer scripts continue listening only to `astro:page-load`.

After the build, `dev-build-astro` owns projection of root-absolute HTML and CSS references to per-file-relative references plus the per-document carrier used by `src/scripts/asset-base.js`. JavaScript-emitted local asset URLs must call `assetUrl()` with slash-free input, and the verifier rejects visible root-absolute literals in executable scripts. This includes in-page navigation; Lens receives a complete prefix-safe artifact set and never scans or rewrites it. The boundary-side option is declined.

## Inline Script Compliance (MANDATORY)

When View Transitions are enabled, every inline script that touches the DOM must follow these rules.

### Rule 1: Use `astro:page-load` for Initialization

```astro
<script>
  // BAD: Runs once on initial load, breaks after navigation
  const button = document.querySelector('.menu-toggle');
  button?.addEventListener('click', toggleMenu);

  // GOOD: Runs on every navigation
  document.addEventListener('astro:page-load', () => {
    const button = document.querySelector('.menu-toggle');
    button?.addEventListener('click', toggleMenu);
  });
</script>
```

`astro:page-load` fires:
- Once on initial page load
- After every View Transitions navigation

This is the equivalent of `DOMContentLoaded` for every navigation.

### Rule 2: Re-Query DOM Nodes

Never keep stale references across navigations:

```javascript
// BAD: Stale reference after navigation
let modal; // Global reference
document.addEventListener('astro:page-load', () => {
  if (!modal) {
    modal = document.querySelector('.modal'); // Only set once!
  }
});

// GOOD: Fresh query on every navigation
document.addEventListener('astro:page-load', () => {
  const modal = document.querySelector('.modal'); // Fresh reference
  if (modal) {
    initModal(modal);
  }
});
```

### Rule 3: Prevent Duplicate Listeners

Choose an idempotency strategy:

**Option A: Event Delegation (Recommended)**
```javascript
// Delegate to document - no duplicates possible
document.addEventListener('astro:page-load', () => {
  // Handler queries current DOM, no direct element listeners
});

document.addEventListener('click', (e) => {
  if (e.target.matches('.menu-toggle')) {
    toggleMenu();
  }
});
```

**Option B: Replace-with-Clone**
```javascript
document.addEventListener('astro:page-load', () => {
  const button = document.querySelector('.menu-toggle');
  if (button) {
    // Clone removes all listeners
    const newButton = button.cloneNode(true);
    button.parentNode.replaceChild(newButton, button);
    newButton.addEventListener('click', toggleMenu);
  }
});
```

**Option C: Guard Flag**
```javascript
document.addEventListener('astro:page-load', () => {
  const button = document.querySelector('.menu-toggle');
  if (button && !button.dataset.initialized) {
    button.dataset.initialized = 'true';
    button.addEventListener('click', toggleMenu);
  }
});
```

### Rule 4: Cleanup Observers (When Needed)

For long-lived observers tied to a specific page:

```javascript
let observer = null;

document.addEventListener('astro:page-load', () => {
  // Create new observer for this page
  observer = new IntersectionObserver(handleIntersect);
  document.querySelectorAll('.animate-on-scroll').forEach(el => {
    observer.observe(el);
  });
});

document.addEventListener('astro:before-swap', () => {
  // Cleanup before page changes
  if (observer) {
    observer.disconnect();
    observer = null;
  }
});
```

### Rule 5: Single Init Function Pattern

Consolidate initialization into one function:

```astro
<script>
  function init() {
    // Re-query all DOM nodes
    const menuToggle = document.querySelector('.menu-toggle');
    const modal = document.querySelector('.modal');
    const carousel = document.querySelector('.carousel');

    // Initialize each (idempotently)
    if (menuToggle) initMenuToggle(menuToggle);
    if (modal) initModal(modal);
    if (carousel) initCarousel(carousel);
  }

  // Run on every navigation
  document.addEventListener('astro:page-load', init);
</script>
```

### Script Compliance Checklist

- [ ] All `<script>` blocks use `astro:page-load`
- [ ] DOM queries inside the event handler (not cached globally)
- [ ] Listeners use event delegation OR prevent duplicates
- [ ] Long-lived observers cleanup on `astro:before-swap`
- [ ] No consumer `DOMContentLoaded` listeners (the layout-owned mockup bridge is the sole exception)
- [ ] No global element references that persist across navigations

## Browser Support

View Transitions API is supported in:
- Chrome 111+
- Edge 111+
- Opera 97+

For unsupported browsers, pages load normally (graceful fallback).
