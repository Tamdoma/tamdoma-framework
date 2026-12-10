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
- `privacy.consent.ad_signals`: optional boolean; `true` extends the offered scope to the three ad signals

## Process

When `offer_slug` is bound and `src/data/analytics.public.json` already exists in the Astro project, the offer joins a site that already loads its workspace container, so this entry ends and logs itself as not applicable. A bound offer whose site has no sink yet (it creates the site) installs analytics like an unbound run.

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

Read `privacy.consent.ad_signals` from the config. The offered scope is
`["analytics_storage"]` when it is absent or false, and
`["analytics_storage","ad_storage","ad_user_data","ad_personalization"]`
when `ad_signals: true`.

`default: granted` grants the offered scope. With `ad_signals` absent or false
it grants `analytics_storage` and denies the three ad signals:

```javascript
gtag('consent', 'default', {
  'analytics_storage': 'granted',
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied'
});
```

With `ad_signals: true` it grants all four Consent Mode v2 signals:

```javascript
gtag('consent', 'default', {
  'analytics_storage': 'granted',
  'ad_storage': 'granted',
  'ad_user_data': 'granted',
  'ad_personalization': 'granted'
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

A `denied` default grants nothing, even with `ad_signals: true`. On
deny-first sites ad signals are granted solely through the `simple_banner`
accept or `external_cmp` forwarding below.

### 3. Dispatch Mode Closure

| Mode | Required closure |
|---|---|
| `none` | Emits only the configured default. Valid with `default: granted` only when consent is not required; the default grants the offered scope (all four signals when `ad_signals: true`, `analytics_storage` only otherwise). `default: denied` with no opener is not a closed lifecycle. |
| `simple_banner` | Emits deny-first default, visible accept/reject controls (`data-consent-accept` and `data-consent-reject`), consent persistence, and `gtag('consent', 'update', ...)` on choice. Accept queues an update granting every offered signal (all four when `ad_signals: true`, `analytics_storage` only otherwise); reject queues all denied. |
| `external_cmp` | Emits deny-first default and a bridge that listens on `window` for the CMP's `consent_update` CustomEvent and forwards `event.detail` to `gtag('consent', 'update', ...)` as given — the CMP's decision applies whole, including ad signals when the CMP offers them. |

The `script-execution` runtime gate depends on both closures on deny-first
sites: it grants consent right after page load by clicking
`[data-consent-accept]` on `simple_banner` sites, and by dispatching
`window.dispatchEvent(new CustomEvent('consent_update', {detail: {...}}))`
with the Consent Mode keys on `external_cmp` sites, so a bridge attached to
a different target or a missing accept marker fails the gate.

#### simple_banner storage contract

Store the choice in `localStorage` under the fixed key `analytics_consent` as
JSON `{"scope":[<offered signal names>],"choice":"accept"|"reject"}` where
`scope` is the offered scope at decision time. A legacy bare `'granted'` or
`'denied'` value under the same key reads as an analytics-only-scope accept or
reject.

Restore on load:

- Stored scope equals the offered scope → apply the stored choice, banner hidden.
- Stored scope differs → stored reject keeps all-denied and shows the banner;
  stored accept keeps only previously granted purposes still offered
  (`analytics_storage` granted, ad purposes denied) and shows the banner.
  Nothing is promoted to ad consent.
- No stored value → show the banner.
- Any stored or fresh choice hides the banner.

"Banner showing" reads as the `[data-consent-accept]` element visible.

The consent reopen control is a footer-rendered `<button type="button" data-consent-open>` (the footer `action` entry in `libraries/typed-nav-rendering.md`). `simple_banner` wiring reopens the banner on it; `external_cmp` wiring opens the CMP on it.

#### Grant place and waiting rule

Send every granted `gtag('consent', 'update', ...)` from one grant
place in the emitted code. Fresh Accept and restore on load both go
through it: stored JSON accept, legacy bare `'granted'`, and
scope-changed accept (analytics-only granted update, banner shown
again) included. Reject and denied restore send no granted update.

One config waits: `simple_banner` with default `denied` and
`ad_signals` not true (absent or false). On a GTM site with that config
the provider loads nothing before the grant place runs and is granted:
no request to Google and no cookieless pings, because nothing before
Accept is reportable there (no ad signals are offered, and Google uses
the anonymous pings only above 1,000 denied events a day). A returning
accepted visitor still loads during page load, untouched. Every other
config starts the provider at once: `ad_signals: true` (calls and ad
bounces before a choice are recorded), a `granted` default, `none`, and
`external_cmp`.

This subroutine names no provider start and adds no start call. The
gtm entry hooks its start into the grant place on waiting sites (and
starts at once on every other site). `ga4-direct` is unchanged by the
waiting rule: its config call queues before consent, so a late load
would send the first page view as denied.

### 4. Provider Integration

The provider route entries embed this contract in their `Analytics.astro` output:

- Initialize `window.dataLayer` and `gtag()` before loading GTM or GA4.
- Emit the mode/default block from this subroutine before provider loading.
- Keep provider-specific loading, SPA page views, custom event handling, public
  ID sink imports, layout injection, and GTM noscript fallback in the provider
  subroutine.
- Banner updates grant exactly the offered scope; a `denied` default never
  grants ad signals.
- Every granted update (fresh Accept, restore in either stored form,
  scope-changed accept) goes through the one grant place; this
  subroutine names no provider start, and the provider entry hooks its
  own start into that place only where its rules say to wait.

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
- [ ] `default: granted` grants the offered scope: all four signals with
  `ad_signals: true`, `analytics_storage` only with the three ad signals denied
  otherwise
- [ ] `default: denied` denies all four Consent Mode v2 signals
- [ ] `simple_banner` has reachable `gtag('consent', 'update', ...)` wiring,
  accept grants the offered scope, reject denies all, and the choice persists
  under `analytics_consent` as `{"scope":[<offered>],"choice":...}`
- [ ] `external_cmp` has a `consent_update` listener bridge
- [ ] Every granted update goes through one grant place, fresh Accept and
  restore (both stored forms, scope-changed included) alike
- [ ] The only waiting config is `simple_banner` with default `denied` and
  `ad_signals` not true; on a GTM site with that config no provider load
  happens before the first grant, and every other GTM config loads at once
- [ ] `mode: none, default: denied` is not emitted as a closed lifecycle

## HALT Conditions

- `HALT: CONSENT_LIFECYCLE_OPEN` - Consent is required, but the lifecycle has no
  reachable grant path
- `HALT: CONSENT_DEFAULT_OVERGRANT` - Consent is required, but default is
  `granted`

## Notes

`simple_banner` stays minimal: accept, reject, persistence, privacy-policy link,
and update wiring. `external_cmp` forwards the CMP decision as given; scope
filtering is the CMP's job. A polished banner component or theming system is
outside this subroutine.
