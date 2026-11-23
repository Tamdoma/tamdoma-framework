# SPA Tracking Patterns Reference

## The Problem

Single Page Applications (SPAs) and sites with client-side navigation (like Astro View Transitions) don't trigger traditional page loads. This means:

- Browser's `load` event fires only once
- GTM's default page view trigger won't fire on navigation
- Analytics will only track the initial page load

## Astro-Specific Pattern

Astro uses the `astro:page-load` event for View Transitions. This event fires:
- On initial page load
- After every client-side navigation

### Implementation

```javascript
document.addEventListener('astro:page-load', () => {
  // Push page view to GTM dataLayer
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'page_view',
    page_path: window.location.pathname,
    page_title: document.title,
    page_location: window.location.href
  });
});
```

### GTM Configuration

In Google Tag Manager:

1. Create a **Custom Event Trigger**:
   - Event name: `page_view`

2. Create a **GA4 Event Tag**:
   - Event name: `page_view`
   - Trigger: The custom event trigger above

3. **Keep the destination tag (`GA4 - Config`, `dest_ga`) as shipped**: its `Pageview - All Pages` trigger covers full page loads. The SPA `page_view` push is a dataLayer event the shipped container does not consume on its own; the Custom Event Trigger above plus a GA4 event tag sends it to GA4.

## Other SPA Frameworks

### React Router / Next.js

```javascript
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function usePageTracking() {
  const location = useLocation();

  useEffect(() => {
    window.dataLayer?.push({
      event: 'page_view',
      page_path: location.pathname
    });
  }, [location]);
}
```

### Vue Router / Nuxt

```javascript
router.afterEach((to) => {
  window.dataLayer?.push({
    event: 'page_view',
    page_path: to.path
  });
});
```

### SvelteKit

```javascript
// +layout.svelte
import { afterNavigate } from '$app/navigation';

afterNavigate(() => {
  window.dataLayer?.push({
    event: 'page_view',
    page_path: window.location.pathname
  });
});
```

## Custom Event Tracking for SPAs

### Click Event Delegation

Use event delegation to handle dynamically-added elements:

```javascript
document.addEventListener('click', (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;

  // CTA tracking
  const cta = target.closest('[data-track-cta]');
  if (cta) {
    window.dataLayer?.push({
      event: 'cta_click',
      cta_location: cta.getAttribute('data-cta-location') || 'unknown',
      cta_text: cta.textContent?.trim()
    });
  }

  // Link tracking
  const link = target.closest('a[data-track-link]');
  if (link) {
    window.dataLayer?.push({
      event: 'link_click',
      link_url: link.href,
      link_text: link.textContent?.trim()
    });
  }
});
```

## Re-Initialization Pattern

Some components need re-initialization after client-side navigation:

```javascript
document.addEventListener('astro:page-load', () => {
  // Track page view
  trackPageView();

  // Re-bind event listeners for new DOM
  initializeEventTracking();
});

function initializeEventTracking() {
  // Use data attributes to avoid double-binding
  document.querySelectorAll('[data-track-scroll]:not([data-tracked])').forEach(el => {
    el.setAttribute('data-tracked', 'true');
    observeScrollTracking(el);
  });
}
```

## Avoiding Duplicate Events

### Problem

Event listeners added in components can stack up after navigation.

### Solution 1: Event Delegation (Preferred)

Attach listeners to `document` or a persistent parent element.

### Solution 2: Cleanup Pattern

```javascript
let cleanup = null;

document.addEventListener('astro:page-load', () => {
  // Clean up previous listeners
  if (cleanup) cleanup();

  // Set up new listeners
  const controller = new AbortController();

  document.addEventListener('click', handleClick, { signal: controller.signal });

  cleanup = () => controller.abort();
});
```

### Solution 3: Data Attribute Flags

```javascript
document.addEventListener('astro:page-load', () => {
  document.querySelectorAll('[data-track]:not([data-bound])').forEach(el => {
    el.setAttribute('data-bound', 'true');
    el.addEventListener('click', () => trackEvent(el));
  });
});
```

## Testing SPA Tracking

### Manual Testing

1. Open browser DevTools → Network tab
2. Filter by "google-analytics" or "collect"
3. Navigate between pages
4. Verify requests fire for each navigation

### GTM Preview Mode

1. Enable GTM Preview mode
2. Navigate through the SPA
3. Each navigation should show a new `page_view` event
4. Check dataLayer for correct values

### GA4 DebugView

1. Add `?debug_mode=true` to URL
2. Open GA4 DebugView
3. Navigate through the SPA
4. Verify page_view events appear for each page

## Config for SPA Tracking

```yaml
tracking:
  page_views:
    enabled: true
    spa_mode: true  # Enables astro:page-load listener
  custom_events:
    - name: cta_click
      selector: "[data-track-cta]"
      on: click
      params:
        location_attr: data-cta-location
```

## Common Pitfalls

### 1. Double Page Views

**Problem:** Both GTM's built-in trigger and custom trigger fire.

**Solution:** The destination tag's All Pages trigger must stay. A `page_view` event tag that also fires on the initial `astro:page-load` duplicates the initial page view, so scope the custom-event trigger or dedupe; never remove triggers from the destination tag.

### 2. Missing Initial Page View

**Problem:** Custom listener misses the initial page load.

**Solution:** `astro:page-load` fires on initial load too, but verify in testing.

### 3. Stale Page Data

**Problem:** Page title/URL captured before DOM updates.

**Solution:** Use `setTimeout` or `requestAnimationFrame` if needed:

```javascript
document.addEventListener('astro:page-load', () => {
  requestAnimationFrame(() => {
    window.dataLayer?.push({
      event: 'page_view',
      page_title: document.title  // Now reflects new page
    });
  });
});
```

### 4. Consent State Lost

**Problem:** Consent state not persisted across navigations.

**Solution:** Store consent in cookie/localStorage, re-check on each page load.
