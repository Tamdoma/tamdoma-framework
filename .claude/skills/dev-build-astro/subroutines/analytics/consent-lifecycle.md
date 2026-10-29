---
name: consent-lifecycle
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

# Subroutine: analytics/consent-lifecycle

## Purpose

Emits the shared Consent Mode v2 lifecycle contract that the
`analytics/gtm` and `analytics/ga4-direct` route entries embed in their
`Analytics.astro` output. It parses `privacy.consent.*` from
`analytics_config_path` and owns consent defaults and reachable grant paths;
provider subroutines still own provider loading, SPA page views, event
tracking, public ID sink imports, layout injection, and GTM noscript behavior.

## Inputs

- `project_path`: Root path of the Astro project
- `analytics_config_path`: Path to analytics-config.yaml; parsed for `privacy.consent.*`
- `privacy.consent.mode`: `none`, `external_cmp`, or `simple_banner`
- `privacy.consent.default`: `granted` or `denied`
- `privacy.consent.regions`: zero or more of `eu`, `uk`, `br`, `us_ca`, `us`

## Process

When `offer_slug` is bound, offer runs install analytics through the offer path and this entry ends and logs itself as not applicable.

### 1. Resolve Region Requirement

Compute `consent_required` before emitting defaults:

```
consent_required =
  privacy.consent.regions is empty
  OR privacy.consent.regions contains eu, uk, or br
```

`regions: []` means "apply to all" and is treated as consent-required. A
`granted` default is only valid when regions are non-empty and contain no opt-in
region; `[us]` is the default no-opt-in value.

If `consent_required` is true, emit a deny-first lifecycle with a reachable
opener. Do not emit `mode: none, default: granted`.

### 2. Map Consent Defaults

`default: granted` grants analytics only:

```javascript
gtag('consent', 'default', {
  'analytics_storage': 'granted',
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied'
});
```

`default: denied` denies all four Consent Mode v2 signals:

```javascript
gtag('consent', 'default', {
  'analytics_storage': 'denied',
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied'
});
```

Ad-signal opt-in is a follow-up schema expansion. Do not invent an ad-signal
field, and do not grant `ad_storage`, `ad_user_data`, or `ad_personalization`
from `default: granted`.

### 3. Dispatch Mode Closure

| Mode | Required closure |
|---|---|
| `none` | Emits only the configured default. Valid with `default: granted` only when consent is not required. `default: denied` with no opener is not a closed lifecycle. |
| `simple_banner` | Emits deny-first default, visible accept/reject controls, consent persistence, and `gtag('consent', 'update', ...)` when the user accepts. The accept control carries `data-consent-accept`. |
| `external_cmp` | Emits deny-first default and a bridge that listens on `window` for the CMP's `consent_update` CustomEvent, reads the Consent Mode keys from `event.detail`, and forwards them to `gtag('consent', 'update', ...)`. |

The `script-execution` runtime gate depends on both closures on deny-first
sites: it grants consent right after page load by clicking
`[data-consent-accept]` on `simple_banner` sites, and by dispatching
`window.dispatchEvent(new CustomEvent('consent_update', {detail: {...}}))`
with the Consent Mode keys on `external_cmp` sites, so a bridge attached to
a different target or a missing accept marker fails the gate.

The consent reopen control is a footer-rendered `<button type="button" data-consent-open>` (the footer `action` entry in `libraries/typed-nav-rendering.md`). `simple_banner` wiring reopens the banner on it; `external_cmp` wiring opens the CMP on it.

### 4. Provider Integration

The provider route entries embed this contract in their `Analytics.astro` output:

- Initialize `window.dataLayer` and `gtag()` before loading GTM or GA4.
- Emit the mode/default block from this subroutine before provider loading.
- Keep provider-specific loading, SPA page views, custom event handling, public
  ID sink imports, layout injection, and GTM noscript fallback in the provider
  subroutine.
- Use analytics-only grants in examples and banner/CMP updates unless a future
  config field explicitly opts into ad signals.

### 5. Verifier detection shape

`verify-consent-lifecycle.js` detects analytics operations, not strings: a
`<script>` whose `src` contains `googletagmanager.com/gtm.js` or
`googletagmanager.com/gtag/js`, a dynamic loader assignment with `?id=` in a
script body, or a `gtag('consent', 'default'|'update')` call inside a `<script>`
body. Mentions in prose or comments do not count. The `data-consent-accept`
marker is checked as a DOM attribute; its absence is reported as a review
finding, not a gate failure.

## Output

Consent lifecycle instructions for the provider entries to embed in
`src/components/Analytics.astro`.

## Validation

- [ ] Region requirement is resolved before default mapping
- [ ] `regions: []` is treated as consent-required
- [ ] `default: granted` grants `analytics_storage` only
- [ ] `default: denied` denies all four Consent Mode v2 signals
- [ ] `simple_banner` has reachable `gtag('consent', 'update', ...)` wiring
- [ ] `external_cmp` has a `consent_update` listener bridge
- [ ] `mode: none, default: denied` is not emitted as a closed lifecycle

## HALT Conditions

- `HALT: CONSENT_LIFECYCLE_OPEN` - Consent is required, but the lifecycle has no
  reachable grant path
- `HALT: CONSENT_DEFAULT_OVERGRANT` - Consent is required, but default is
  `granted`
- `HALT: CONSENT_AD_SIGNAL_UNSUPPORTED` - A requested ad-signal grant has no
  schema-backed opt-in field

## Notes

`simple_banner` stays minimal: accept, reject, persistence, privacy-policy link,
and update wiring. A polished banner component or theming system is outside this
subroutine.
