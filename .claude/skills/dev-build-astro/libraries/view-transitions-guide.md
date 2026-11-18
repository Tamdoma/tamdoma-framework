# View Transitions Guide

## Purpose

Generated sites are MPA by default with native full-document loads. Cross-document view transitions are an optional CSS-only enhancement. Client routing (`<ClientRouter />`/`ViewTransitions`) is out of scope for generated sites.

## Setup (Optional CSS Only)

### 1. Add the At-Rule

In `src/styles/app.css` (or the global stylesheet chain):

```css
@view-transition {
  navigation: auto;
}

@media (prefers-reduced-motion: reduce) {
  @view-transition {
    navigation: none;
  }
}
```

### 2. That's It!

Cross-document navigations now use the browser default transition. No component, no client router, no JavaScript required.

## Reduced Motion

The `prefers-reduced-motion` opt-out is required whenever the at-rule is used:

```css
@media (prefers-reduced-motion: reduce) {
  @view-transition {
    navigation: none;
  }
}
```

Do not ship cross-document transitions without this opt-out.

## Router-Only Directives (Out of Scope)

The following require the client router, which is out of scope for generated sites. Do not emit them:

- `transition:persist`, `transition:animate`, `transition:name` directives
- `astro:*` lifecycle events
- Any client-router component import or emission

The `fade`/`slide` helper imports from `astro:transitions` are non-router helpers and may be kept where a router-only example documents them; the directives above remain out of scope.

## Mockup Build Mode

Prefix-served review mockups use the dedicated `phases/build-mockup` subroutine. Production and mockup builds are both router-free by construction (MPA default); the mockup differs only by the per-document asset-base carrier and the post-build projection of root-absolute HTML/CSS references to per-file-relative references. No bridge is emitted.

After the build, `dev-build-astro` owns projection of root-absolute HTML and CSS references to per-file-relative references plus the per-document carrier used by `src/scripts/asset-base.js`. JavaScript-emitted local asset URLs must call `assetUrl()` with slash-free input, and the verifier rejects visible root-absolute literals in executable scripts. This includes in-page navigation; Lens receives a complete prefix-safe artifact set and never scans or rewrites it.

## Inline Script Compliance (MANDATORY)

Every inline script that touches the DOM follows the MPA listener contract: `init()` on `DOMContentLoaded`, re-run on `pageshow` when `event.persisted` is true (bfcache restore), teardown on `pagehide`. Browsers fire `pageshow` and `pagehide` at `window` only; `DOMContentLoaded` stays on `document`.

### Rule 1: Use `DOMContentLoaded` Plus `pageshow`-Persisted for Initialization

```astro
<script>
  // BAD: Runs once on initial load, breaks after bfcache restore
  const button = document.querySelector('.menu-toggle');
  button?.addEventListener('click', toggleMenu);

  // GOOD: Runs on load and after bfcache restore
  function init() {
    const button = document.querySelector('.menu-toggle');
    button?.addEventListener('click', toggleMenu);
  }

  document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      init();
    }
  });
</script>
```

`DOMContentLoaded` fires on initial load. `pageshow` with `event.persisted` fires after a bfcache restore. Together they cover every document presentation.

### Rule 2: Re-Query DOM Nodes

Never keep stale references:

```javascript
// BAD: Stale reference after restore
let modal; // Global reference
function init() {
  if (!modal) {
    modal = document.querySelector('.modal'); // Only set once!
  }
}

// GOOD: Fresh query on every init
function init() {
  const modal = document.querySelector('.modal'); // Fresh reference
  if (modal) {
    initModal(modal);
  }
}
```

### Rule 3: Prevent Duplicate Listeners

Choose an idempotency strategy:

**Option A: Event Delegation (Recommended)**
```javascript
// Delegate to document - no duplicates possible
document.addEventListener('click', (e) => {
  if (e.target.matches('.menu-toggle')) {
    toggleMenu();
  }
});
```

**Option B: Replace-with-Clone**
```javascript
function init() {
  const button = document.querySelector('.menu-toggle');
  if (button) {
    // Clone removes all listeners
    const newButton = button.cloneNode(true);
    button.parentNode.replaceChild(newButton, button);
    newButton.addEventListener('click', toggleMenu);
  }
}
```

**Option C: Guard Flag**
```javascript
function init() {
  const button = document.querySelector('.menu-toggle');
  if (button && !button.dataset.initialized) {
    button.dataset.initialized = 'true';
    button.addEventListener('click', toggleMenu);
  }
}
```

### Rule 4: Cleanup Observers on `pagehide` (When Needed)

For long-lived observers tied to a specific document:

```javascript
let observer = null;

function init() {
  // Create new observer for this document
  observer = new IntersectionObserver(handleIntersect);
  document.querySelectorAll('.animate-on-scroll').forEach(el => {
    observer.observe(el);
  });
}

function teardown() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

document.addEventListener('DOMContentLoaded', init);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    init();
  }
});
window.addEventListener('pagehide', teardown);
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

  // Run on load and after bfcache restore
  document.addEventListener('DOMContentLoaded', init);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      init();
    }
  });
  window.addEventListener('pagehide', teardownMotion);
</script>
```

### Script Compliance Checklist

- [ ] All `<script>` blocks use `DOMContentLoaded` plus `pageshow`-persisted
- [ ] DOM queries inside `init()` (not cached globally)
- [ ] Listeners use event delegation OR prevent duplicates
- [ ] Long-lived observers cleanup on `pagehide`
- [ ] No global element references that persist across restores

## Browser Support

The CSS `@view-transition` at-rule with `navigation: auto` is supported in Chromium-based browsers. For unsupported browsers, pages load normally with native full-document navigation (graceful fallback).
