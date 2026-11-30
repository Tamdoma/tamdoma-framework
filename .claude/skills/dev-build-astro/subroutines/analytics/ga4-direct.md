---
name: ga4-direct
parent_skill: dev-build-astro
inputs:
  required:
  - key: output_path
    type: path
    path_class: workspace-artifact-root
    description: Where to build the Astro project under the active workspace artifact root
  - key: project_name
    type: string
    description: Project identifier (from blueprint)
  - key: project_path
    type: path
    description: Astro project path.
  - key: analytics_config_path
    type: path
    description: Path to analytics-config.yaml (from arch-create-analytics-config)
  optional:
  - key: offer_slug
    type: string
    description: Bound offer slug (join mode).
  - key: mockup_path
    type: path
    description: Path to HTML/Tailwind mockup file(s) to convert
  - key: chosen_variant_path
    type: path
    description: Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority
  - key: design_system_path
    type: path
    description: Path to design system with tokens
  - key: writer_content_path
    type: path
    description: Path to per-page writer deliverables folder (contains manifest.yaml)
  - key: component_map
    type: object
    description: Component map object (output of phases/mockup-analysis; used for subroutine execution)
  - key: component_library_path
    type: path
    description: Path to design component library HTML (_component-library.html with comp-* IDs). Required when design chain includes design-create-components.
  - key: ia_path
    type: path
    description: Path to IA deliverable. Used by content-extraction fallback when _navigation-spec.json is absent.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions). Also contains _navigation-spec.json for navigation hierarchy.
  - key: meta_mapping_path
    type: path
    description: Path to seo-planning meta-mapping.md (authoritative source for meta.title/meta.description)
  - key: schema_recommendations_path
    type: path
    description: Path to seo-planning schema-recommendations.md from Phase 2c/2b (authoritative source for structured-data recommendations when supplied)
  - key: media_manifest_path
    type: path
    description: Path to media manifest JSON mapping photos to pages/sections
  - key: media_manifest_mode
    type: enum
    values:
    - auto
    - require
    - skip
    description: Controls behavior when media_manifest_path is absent. 'auto' (default) generates manifest from photos via shared resolver; 'require' halts; 'skip' allows build without photos
  - key: media_path
    type: path
    description: Path to user-provided photos directory. Always passed by orchestrator when /.spec/shared/business/media/photos/ contains files. Used by auto-mode manifest generation in Phase 4D.
  - key: image_slots_path
    type: path
    description: 'Satellite-network only: path to the project''s 06-images/ directory for image-manifest-v1 slot wiring.'
  - key: team_data_path
    type: path
    description: Path to structured team JSON with provider-location assignments
  - key: annotations_path
    type: path
    description: Durable Lens annotation snapshot for a built-site review fix round.
  - key: site_url
    type: string
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env.production as SITE.
  variants:
  - when:
      blueprint:
      - local-business-website
      - national-brand-website
      - ecommerce-website
    required:
    - key: component_library_path
      type: path
      description: Path to component library from design-create-components
    - key: composition_maps_path
      type: path
      description: Path to composition maps from design-create-compositions
    - key: writer_content_path
      type: path
      description: Path to writer deliverables folder
---

# Subroutine: analytics/ga4-direct

## Purpose

Implements direct GA4 tracking via gtag.js in an Astro project with SPA-safe page view handling. Use this when GTM is NOT used as the container.

**Note:** For most projects, prefer GTM (`analytics/gtm`) as it provides more flexibility. Use this subroutine only when:
- Client specifically wants direct GA4 without GTM overhead
- Minimal tracking requirements (page views + basic events only)
- No plans to add marketing pixels later

## Inputs

- `project_path`: Root path of the Astro project
- `analytics_config_path`: Path to analytics-config.yaml; parsed for `container.type`, `privacy.consent.*`, and `tracking.*`

## Process

When `offer_slug` is bound and `src/data/analytics.public.json` already exists in the Astro project, the offer joins a site that already loads its workspace container, so this entry ends and logs itself as not applicable. A bound offer whose site has no sink yet (it creates the site) installs analytics like an unbound run. Otherwise read `analytics-config.yaml` from `analytics_config_path`; when `container.type` is not `ga4-direct`, this entry ends and logs itself as not applicable.

### 1. Create Analytics Component

Create `src/components/Analytics.astro`:

```astro
---
/**
 * Analytics component - Direct GA4 tracking with SPA-safe page views
 * Generated by dev-build-astro analytics/ga4-direct subroutine
 *
 * Public ID source:
 * - src/data/analytics.public.json: ga4_measurement_id
 *
 * CSP Requirements (derived from the analytics phase's `security.csp_contributions`; edit that source, then reconcile this comment):
 * - script-src: 'self' https://www.googletagmanager.com
 * - connect-src: 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com
 * - img-src: 'self' https://www.google-analytics.com https://region1.google-analytics.com
 * - NOTE: This component uses inline scripts; CSP must allow them via nonces/hashes (preferred) or 'unsafe-inline'
 */

interface Props {
  /** Enable debug mode for development */
  debug?: boolean;
}

const { debug = false } = Astro.props;

import analytics from '../data/analytics.public.json';

const measurementId = analytics.ga4_measurement_id;
---

<>
    {/* GA4 Script - load gtag.js asynchronously */}
    <script
      async
      src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
    ></script>

    {/* Initialize dataLayer and gtag function */}
    <script is:inline define:vars={{ measurementId, debug }}>
      // Initialize dataLayer
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}

      // Insert analytics/consent-lifecycle output here before GA4 config.

      if (debug) {
        console.log('[Analytics] GA4 dataLayer initialized');
      }
    </script>

    {/* SPA-safe page view tracking - emitted only when analytics.spa_mode is true */}
    {analytics.spa_mode ? (
    <script is:inline define:vars={{ measurementId, debug }}>
      // Fire on every page navigation (including initial load)
      document.addEventListener('astro:page-load', () => {
        if (typeof gtag !== 'function') return;

        gtag('js', new Date());
        gtag('config', measurementId, {
          page_path: window.location.pathname,
          page_location: window.location.href,
          page_title: document.title
        });

        if (debug) {
          console.log('[Analytics] Page view:', window.location.pathname);
        }
      }, { once: false });
    </script>
    ) : (
    <script is:inline define:vars={{ measurementId }}>
      // Standard page-view tracking on full loads (MPA default)
      gtag('js', new Date());
      gtag('config', measurementId);
      // Back-forward cache restore: emit one page_view when restored
      window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
          gtag('config', measurementId);
        }
      });
    </script>
    )}
</>
```

### 2. Add Custom Event Handlers

Read `tracking.custom_events` from `analytics_config_path` when generating the component. Serialize the resolved array into a `const customEvents = ...;` declaration in `Analytics.astro` frontmatter before passing it to the script through `define:vars`; use `[]` when `custom_events` is absent. Each entry is `{name, selector, on, params}`; `params` maps `<param>_attr` keys to attribute names read on the matched element. `src/data/analytics.public.json` holds no custom events.

One delegated `click` listener binds every entry with `on: click` to its own selector: `target.closest(event.selector)` decides the match and a matched element emits `gtag('event', event.name, params)` once per activation. Entries with other `on` values bind nothing from this listener. When the click target sits inside a `label` whose `control` is inside the same matched element, the click is skipped - the browser forwards a click to the control, which counts the activation once.

```astro
{/* Custom Event Tracking - one delegated listener for all click-bound custom events (SPA compatible) */}
<script is:inline define:vars={{ debug, customEvents }}>
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (typeof gtag !== 'function') return;

    const label = target.closest('label');
    for (const customEvent of customEvents || []) {
      if (customEvent.on !== 'click') continue;
      const el = target.closest(customEvent.selector);
      if (!el) continue;
      // A label forwards a click to its control; when that control is inside
      // the matched element the forwarded click counts, so skip this one.
      if (label && label.control && el.contains(label.control) && !label.control.contains(target)) continue;

      const params = {};
      for (const [key, attr] of Object.entries(customEvent.params || {})) {
        if (!key.endsWith('_attr')) continue;
        const value = el.getAttribute(attr);
        if (value !== null) params[key.slice(0, -'_attr'.length)] = value;
      }
      if (customEvent.name === 'cta_click') {
        params.cta_location = el.getAttribute('data-cta-location') || 'unknown';
        params.cta_text = el.textContent.trim();
      }

      gtag('event', customEvent.name, params);

      if (debug) {
        console.log('[Analytics] Custom event:', customEvent.name, params);
      }
    }
  });
</script>
```

Note: `generate_lead` is emitted by the thank-you page seed.

### 3. Update Layouts

Patch every `src/layouts/*.astro` that renders `<head>`: render `<Analytics />` in `<head>` before the layout's existing `<slot name="head" />`. Add `<slot name="head" />` right after `<Analytics />` only when the layout has none (`kit/pattern-layout-template.astro` and `kit/emdash/pattern-emdash-layout.astro` already have one). Never add a second head slot.

```astro
---
import Analytics from '../components/Analytics.astro';
// ... other imports
---

<!DOCTYPE html>
<html lang="en">
<head>
  <!-- ... meta tags ... -->
  <Analytics debug={import.meta.env.DEV} />
  <slot name="head" /> <!-- the layout's existing head slot; added only when missing -->
</head>
<body>
  <!-- ... content ... -->
</body>
</html>
```

## Output

Files created/modified:
- `src/components/Analytics.astro` (created)
- every `src/layouts/*.astro` that renders `<head>` (modified - Analytics added before the head slot, head slot added only when missing)
- `src/data/analytics.public.json` (created by `analytics/apply-config`)

## Validation

- [ ] Analytics.astro exists at `src/components/Analytics.astro`
- [ ] Component imports `src/data/analytics.public.json`
- [ ] No hardcoded GA4 measurement IDs in component
- [ ] When `analytics.spa_mode` is true, uses `astro:page-load` event with `{ once: false }` for SPA page views; when false, emits standard `gtag('config')` on load plus `pageshow`-persisted restore measurement
- [ ] Consent Mode v2 initialized through `analytics/consent-lifecycle`
- [ ] Custom event handlers use event delegation
- [ ] Every layout that renders `<head>` imports and renders Analytics component in `<head>`, followed by `<slot name="head" />`

## HALT Conditions

- `HALT: MISSING_INPUT: analytics_config_path` - Config path not provided
- `HALT: NO_LAYOUTS` - No layout files found
- `HALT: LAYOUT_PARSE_ERROR` - Could not parse layout file

## Notes

### gtag.js vs GTM

This subroutine uses direct gtag.js. Benefits:
1. **Simpler:** Single script, no GTM account needed
2. **Lighter:** Less JavaScript to load
3. **Faster:** No container resolution overhead

Drawbacks:
1. **Less flexible:** Code changes needed to add/modify tracking
2. **No marketing pixels:** Can't easily add Facebook, LinkedIn, etc.
3. **No version control:** Changes are immediate, no GTM workspace drafts

### SPA Page View Tracking

The `astro:page-load` listener exists only for `spa_mode: true`
(client-routed sites, not generated by this framework).
When false (MPA default), the component emits the standard `gtag('js', ...)` /
`gtag('config', ...)` snippet so full page loads record page views, plus a
`pageshow` listener that re-fires one `gtag('config', ...)` page_view when
`event.persisted` (back-forward cache restore).

The `{ once: false }` parameter is critical - it ensures the handler fires on every navigation, not just the first.

### Consent Mode v2

`analytics/consent-lifecycle` owns the consent contract — defaults, offered
scope, banner storage/restore rules, and CMP forwarding; this entry only
embeds its output after the gtag.js loader.

### Debug Mode

Pass `debug={true}` or `debug={import.meta.env.DEV}` to Analytics component:
- Logs page views and events to console
- Does not affect production tracking

## References

- [Analytics Mania: GA4 Installation](https://www.analyticsmania.com/post/how-to-install-google-analytics-4-with-google-tag-manager/)
- [Ramon Malcolm: Astro GA4 + View Transitions](https://ramonmalcolm.com/articles/astro-js-google-analytics-integration-guide)
- [WebReaper: Astro GTM + GA4](https://webreaper.dev/posts/astro-google-tag-manager-ga4/)
