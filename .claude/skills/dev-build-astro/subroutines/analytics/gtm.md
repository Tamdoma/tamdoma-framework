---
name: gtm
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

# Subroutine: analytics/gtm

## Purpose

Implements Google Tag Manager container tracking in an Astro project with SPA-safe page view handling. GA4 is configured inside GTM, not via standalone gtag.js.

**Recommended for most projects** - GTM provides flexibility to add/modify tracking without code changes.

## Inputs

- `project_path`: Root path of the Astro project
- `analytics_config_path`: Path to analytics-config.yaml; parsed for `container.type`, `privacy.consent.*`, and `tracking.*`

## Process

When `offer_slug` is bound and `src/data/analytics.public.json` already exists in the Astro project, the offer joins a site that already loads its workspace container, so this entry ends and logs itself as not applicable. A bound offer whose site has no sink yet (it creates the site) installs analytics like an unbound run. Otherwise read `analytics-config.yaml` from `analytics_config_path`; when `container.type` is not `gtm`, this entry ends and logs itself as not applicable.

### 1. Create Analytics Component

Set the one top value `gtmWaitsForConsent` in Analytics frontmatter from
`analytics-config.yaml`: true only when `privacy.consent.mode` is
`simple_banner`, `privacy.consent.default` is `denied`, and
`privacy.consent.ad_signals` is not true (absent or false). Every other
config sets it false. That value decides the immediate start and the
noscript frame in the component below.

At the consent placeholder inside the merged script, insert the
`analytics/consent-lifecycle` output. That output sends every granted
update from one grant place (fresh Accept and restore on load both go
through it). On waiting sites, add `window.loadGtm();` inside that grant
place, immediately after its granted `gtag('consent', 'update', ...)`
call, and nowhere else. On sites that do not wait, add no such call: the
merged script calls `window.loadGtm()` itself right after the inserted
consent output when the value is false.

Create `src/components/Analytics.astro`:

```astro
---
/**
 * Analytics component - GTM container with SPA-safe page tracking
 * Generated by dev-build-astro analytics/gtm subroutine
 *
 * Public ID source:
 * - src/data/analytics.public.json: gtm_container_id
 *
 * CSP Requirements:
 * - Derived from the analytics phase's `security.csp_contributions`; edit that source, then reconcile this comment.
 * - script-src: 'self' https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com
 * - connect-src: 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com
 * - img-src: https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://c.bing.com
 * - style-src: https://www.googletagmanager.com (GTM preview/debug badge stylesheet)
 * - frame-src: https://www.googletagmanager.com (for noscript iframe)
 * - NOTE: This component uses inline scripts; CSP must allow them via nonces/hashes (preferred) or 'unsafe-inline'
 *
 * @see https://webreaper.dev/posts/astro-google-tag-manager-ga4/
 * @see https://www.analyticsmania.com/post/google-tag-manager-best-practices/
 */

interface Props {
  /** Enable debug mode for development */
  debug?: boolean;
}

const { debug = false } = Astro.props;

import analytics from '../data/analytics.public.json';

const gtmId = analytics.gtm_container_id;
const gtmSrc = `https://www.googletagmanager.com/gtm.js?id=${gtmId}`;
// Set from analytics-config.yaml (see the step above this block).
const gtmWaitsForConsent = false;
---

<>
    {/* Initialize dataLayer BEFORE GTM loads (best practice). One merged
        script: Astro wraps each define:vars script in a function, so the
        start must be defined here, before the consent insertion and the
        restore on load run. */}
    <script is:inline define:vars={{ debug, gtmSrc, gtmWaitsForConsent }}>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      window.gtag = gtag;

      // GTM start, runs once: pushes the gtm.js message, then injects the
      // script. The whole gtm.js?id= address rides in gtmSrc from
      // frontmatter so the built page carries the literal address.
      let gtmStarted = false;
      window.loadGtm = function () {
        if (gtmStarted) return;
        gtmStarted = true;
        window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
        var j = document.createElement('script');
        j.async = true;
        j.src = gtmSrc;
        if (document.head) document.head.appendChild(j);
        else document.documentElement.appendChild(j);
        if (debug) {
          console.log('[Analytics] GTM container loaded:', gtmSrc);
        }
      };

      // Insert analytics/consent-lifecycle output here before GTM loads.

      if (!gtmWaitsForConsent) window.loadGtm();

      if (debug) {
        console.log('[Analytics] dataLayer initialized with configured consent');
      }
    </script>

    {/* SPA Page View Tracking - emitted only when analytics.spa_mode is true.
        When false (MPA default), GTM's standard page-view trigger covers full loads. */}
    {analytics.spa_mode ? (
    <script is:inline define:vars={{ debug }}>
      // Fire on every page navigation (including initial load)
      document.addEventListener('astro:page-load', () => {
        window.dataLayer = window.dataLayer || [];

        // Push page_view event to dataLayer for GTM
        // page_view dataLayer push for SPA navigations; the destination tag's All Pages trigger covers full loads (a custom-event consumer for page_view is a container-side change)
        window.dataLayer.push({
          event: 'page_view',
          page_path: window.location.pathname,
          page_title: document.title,
          page_location: window.location.href
        });

        if (debug) {
          console.log('[Analytics] Page view pushed:', window.location.pathname);
        }
      }, { once: false }); // CRITICAL: { once: false } ensures handler fires on EVERY navigation
    </script>
    ) : (
    <script is:inline define:vars={{ debug }}>
      // Back-forward cache restore: emit one page_view when restored
      window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: 'page_view',
            page_path: window.location.pathname,
            page_title: document.title,
            page_location: window.location.href
          });
          if (debug) {
            console.log('[Analytics] Page view pushed (bfcache restore):', window.location.pathname);
          }
        }
      });
    </script>
    )}

    {/* Custom Event Tracking - uses event delegation for SPA compatibility */}
    <script is:inline define:vars={{ debug }}>
      // CTA Click Tracking
      // Usage: <button data-track-cta data-cta-location="hero">Get Started</button>
      document.addEventListener('click', (e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;

        const el = target.closest('[data-track-cta]');
        if (!el) return;

        const location = el.getAttribute('data-cta-location') || 'unknown';
        const text = el.textContent?.trim() || '';

        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'cta_click',
          cta_location: location,
          cta_text: text
        });

        if (debug) {
          console.log('[Analytics] CTA click:', location, text);
        }
      });

    </script>
</>

{/* GTM noscript fallback - place at opening of <body> via slot.
    Waiting sites carry no noscript frame: a visitor without JavaScript
    cannot accept, so the iframe would contact Google for nobody. */}
{!gtmWaitsForConsent ? (
<slot name="noscript">
  <noscript>
    <iframe
      src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
      height="0"
      width="0"
      style="display:none;visibility:hidden"
    ></iframe>
  </noscript>
</slot>
) : null}
```

### 2. Update Layouts

Patch every `src/layouts/*.astro` that renders `<head>`: render `<Analytics />` early in `<head>` before the layout's existing `<slot name="head" />`. Add `<slot name="head" />` right after `<Analytics />` only when the layout has none (`kit/pattern-layout-template.astro` and `kit/emdash/pattern-emdash-layout.astro` already have one). Never add a second head slot.

**IMPORTANT: Single render pattern** - The Analytics component should only be rendered ONCE. The noscript fallback is provided via slot to avoid re-running head scripts.

```astro
---
import Analytics from '../components/Analytics.astro';
// ... other imports
---

<!DOCTYPE html>
<html lang="en">
<head>
  <!-- GTM dataLayer, consent and snippet live here - early in <head> -->
  <Analytics debug={import.meta.env.DEV}>
    <!-- Slot content renders in <body> position via fragment -->
    <Fragment slot="noscript">
      <!-- GTM noscript fallback is injected here by Analytics component -->
    </Fragment>
  </Analytics>
  <slot name="head" /> <!-- the layout's existing head slot, moved after Analytics; added only when missing -->
  <!-- ... other meta tags ... -->
</head>
<body>
  <!--
    NOTE: Do NOT render <Analytics /> again here!
    The noscript iframe is already included via the slot above.
    Rendering Analytics twice would cause double GTM initialization.
  -->

  <!-- ... page content ... -->
</body>
</html>
```

**Alternative: Explicit noscript placement**

If you need the noscript iframe at a specific body position, extract it manually.
On waiting sites this manual frame is omitted entirely, exactly like the
`noscript` slot in step 1: a visitor without JavaScript cannot accept.

```astro
---
import analytics from '../data/analytics.public.json';
const gtmId = analytics.gtm_container_id;
---

<!DOCTYPE html>
<html lang="en">
<head>
  <Analytics debug={import.meta.env.DEV} />
  <slot name="head" /> <!-- the layout's existing head slot; added only when missing -->
</head>
<body>
  {/* Manual noscript - use instead of slot when body position matters */}
  <noscript>
    <iframe
      src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
      height="0"
      width="0"
      style="display:none;visibility:hidden"
    ></iframe>
  </noscript>

  <!-- ... page content ... -->
</body>
</html>
```

**Placement Notes:**
- Analytics component renders ONCE in `<head>` - dataLayer and consent initialize there. Sites that do not wait then request `gtm.js` at parse time. Waiting sites make no request at parse time: `window.loadGtm()` runs only from the single grant place, right after the granted update (fresh Accept, or restore on load for a returning accepted visitor in either stored form, scope-changed accept included). A second Accept adds no request, because the start runs once.
- `<slot name="head" />` follows `<Analytics />`, so page head scripts (the `kit/status-lead.js` block) run after the snippet and before DOM Ready
- The noscript iframe is for users without JavaScript (accessibility/SEO) on sites that do not wait. Waiting sites carry no noscript frame in either placement (slot or manual above), because a visitor without JavaScript cannot accept.
- Never render `<Analytics />` twice - this causes double GTM initialization
- The `script-execution` verification gate proves the `gtm.js` loader request fires per page load. On `simple_banner` sites it clicks Accept before it looks for the tag, so the waiting start passes it. Do not duplicate that check manually

### 3. Document Where the GTM Container Comes From

Create `src/components/Analytics.astro` header comment:

```
GTM container contents (GA4 destination tag, GA4 event tags, triggers, data
layer variables) come from arch-create-analytics-config: the API path publishes
them, the declined path writes gtm-container-import.json for a console import.
Do not create tags in Tag Manager by hand: a second GA4 destination tag or
Google tag for the same measurement ID stops the container from publishing,
and the API apply halts DUPLICATE_GOOGLE_TAG.
```

## Output

Files created/modified:
- `src/components/Analytics.astro` (created)
- every `src/layouts/*.astro` that renders `<head>` (modified - Analytics added before the head slot, head slot added only when missing)
- `src/data/analytics.public.json` (created by `analytics/apply-config`)

## Validation

- [ ] Analytics.astro exists at `src/components/Analytics.astro`
- [ ] Component imports `src/data/analytics.public.json`
- [ ] No hardcoded GTM IDs in component
- [ ] dataLayer and consent initialized BEFORE the snippet's `gtm.js` message; on waiting sites the `gtm.js` message comes only after the granted update
- [ ] `gtmWaitsForConsent` is set from the config, true only for `simple_banner` with default `denied` and `ad_signals` not true; on waiting sites the single grant place calls `window.loadGtm()` right after its granted update and nowhere else starts GTM
- [ ] Consent Mode v2 initialized through `analytics/consent-lifecycle`
- [ ] Sites that do not wait request `gtm.js` once at parse time through `window.loadGtm`; no timer, input listener or DOMContentLoaded start on any site
- [ ] When `analytics.spa_mode` is true, SPA page view handler uses `astro:page-load` with `{ once: false }`; when false, GTM trigger covers loads plus `pageshow`-persisted restore push
- [ ] Custom event handlers use event delegation
- [ ] Every layout that renders `<head>` imports and renders Analytics component in `<head>`, followed by `<slot name="head" />`
- [ ] GTM noscript fallback at opening of `<body>` on sites that do not wait; waiting sites carry no noscript frame in either placement

## HALT Conditions

- `HALT: MISSING_INPUT: analytics_config_path` - Config path not provided
- `HALT: NO_LAYOUTS` - No layout files found
- `HALT: LAYOUT_PARSE_ERROR` - Could not parse layout file

## Notes

### GTM vs gtag.js (Why GTM)

This implementation uses GTM as the container. GA4 is configured inside GTM, not via standalone gtag.js. Benefits:

1. **Flexibility:** Add/change tags without code deploys
2. **Version control:** Draft, preview, and rollback changes
3. **Consent management:** GTM handles consent gating natively
4. **Marketing pixels:** Easy to add Facebook, LinkedIn, etc.
5. **Future-proof:** Add features via GTM without touching code

### Consent Mode v2

Required for EU compliance. `analytics/consent-lifecycle` owns the consent
contract — defaults, offered scope, banner storage/restore rules, CMP
forwarding, and the single grant place every granted update goes through;
this entry embeds its output inside the merged script after the
`window.loadGtm` definition, and on waiting sites adds the start call in
that grant place.

### Immediate start

In #786, mobile LCP on one site ranged from 2.8 to 7.5 s with GTM in the head
and 1.5 to 1.7 s with GTM removed. A deferred GTM start, tried then and since
removed, brought most pages to 1.5 to 1.7 s.

Deferring the GTM start is not allowed: first-tap calls and fast ad bounces are
lost before a deferred start fires. `lighthouse-floor` guards LCP, and LCP is
fixed in the page (hero image, fonts), never by delaying GTM.

One exception: waiting sites (`simple_banner`, default `denied`,
`ad_signals` not true) start GTM only from the grant place, after the
granted update. Nothing before Accept is reportable there (no ad signals
are offered, and Google uses the anonymous pings only above 1,000 denied
events a day), so no recorded call or ad bounce is lost, and a returning
accepted visitor still loads GTM during page load. This is no timer or
deferral: the start is tied to the grant itself. Sites with
`ad_signals: true` or a `granted` default keep the immediate start,
because calls and ad bounces before any choice are recorded on them.

### SPA Page View Tracking

The `astro:page-load` listener exists only for `spa_mode: true`
(client-routed sites, not generated by this framework).
When false (MPA default), GTM's standard page-view trigger covers full page
loads, plus a `pageshow` listener that pushes one `page_view` event when
`event.persisted` (back-forward cache restore).

**Critical:** `{ once: false }` parameter ensures handler fires on EVERY navigation.

GTM Setup: Create a Custom Event trigger for `page_view` and use it to fire your GA4 Page View tag.

### Debug Mode

Pass `debug={true}` or `debug={import.meta.env.DEV}`:
- Logs dataLayer pushes to console
- Does not affect production tracking
- Use GTM Preview Mode for full debugging. GTM Preview shows nothing before Accept on a waiting site.

### Data Layer Best Practice

From [Analytics Mania](https://www.analyticsmania.com/post/ultimate-google-tag-manager-data-layer-tutorial/):
- Always push to dataLayer instead of scraping DOM
- Use consistent naming: snake_case for event names and parameters
- Prefix Data Layer Variables in GTM: `dlv - variable_name`

## References

- [Analytics Mania: GTM Best Practices](https://www.analyticsmania.com/post/google-tag-manager-best-practices/)
- [Stape: GTM Best Practices 2026](https://stape.io/blog/gtm-best-practices-and-tracking-tags)
- [WebReaper: Astro GTM + GA4](https://webreaper.dev/posts/astro-google-tag-manager-ga4/)
- [Analytics Mania: Data Layer Tutorial](https://www.analyticsmania.com/post/ultimate-google-tag-manager-data-layer-tutorial/)
