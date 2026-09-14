---
name: apply-config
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
    description: Path to analytics-config.yaml.
  optional:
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
    description: Canonical site URL. Required for whole-build routes (phases/whole-skill-default); written to <output_path>/.env as SITE.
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
    - key: analytics_config_path
      type: path
      description: Path to analytics-config.yaml from arch-create-analytics-config
---

# Subroutine: analytics/apply-config

## Purpose

Reads an analytics configuration YAML file (from `arch-create-analytics-config`) and coordinates the implementation of analytics tracking in an Astro project. This is the entry point subroutine that validates the config and dispatches to provider-specific subroutines.

## Inputs

- `project_path`: Root path of the Astro project
- `analytics_config_path`: Path to analytics-config.yaml

## Process

### 1. Validate Config File

```
1. Read analytics-config.yaml from analytics_config_path
2. Validate $schema is "analytics-config-v1"
3. Extract container, analytics, privacy, tracking, security sections
4. HALT if config is invalid or missing required fields
```

### 2. Resolve Public Analytics ID

Resolve the public analytics ID after config validation and before provider
dispatch. Public analytics IDs are not secrets and must not use `.env`.

Framework constants:

| Container Type | `outputs.json` source | Sink file | Sink key |
|----------------|-----------------------|-----------|----------|
| `gtm` | `container.public_id` | `src/data/analytics.public.json` | `gtm_container_id` |
| `ga4-direct` | `data_stream.measurement_id` | `src/data/analytics.public.json` | `ga4_measurement_id` |

Strict ladder:

```
IF fresh outputs.json exists and contains the provider ID:
  resolved_public_id = provider ID from outputs.json
ELSE IF src/data/analytics.public.json exists and contains the provider key:
  resolved_public_id = committed sink value
ELSE:
  AskUserQuestion:
    "Enter the public analytics ID to write to src/data/analytics.public.json at key {provider_key}."

IF resolved_public_id is missing, empty, undefined, malformed, or denylisted:
  HALT: MISSING_ANALYTICS_ID: Real public analytics ID required for {provider_key}. Validity is defined in .claude/skills/dev-build-astro/scripts/analytics-id-rules.js.

Write src/data/analytics.public.json with the selected provider key.
```

`outputs.json` always wins when present. The committed sink is only a rerun
fallback when there is no fresh `outputs.json`.

### 3. Verify Project Structure

Confirm Astro project has required structure:
- `src/layouts/` exists
- At least one layout file exists (`.astro` extension)

### 4. Derive spa_mode

`tracking.page_views.spa_mode` in the config is a framework default emitted
before the project exists. Derive the final value here, inside the built
project:

```
spa_mode = false

IF astro.config.mjs OR any src/layouts/*.astro imports or references
   astro:transitions (ClientRouter or ViewTransitions):
  spa_mode = true

IF any src/layouts/*.astro sets enableViewTransitions={false}:
  spa_mode = false

Write spa_mode into src/data/analytics.public.json alongside the provider key.
```

The sink then holds the provider key plus `spa_mode`.

### 5. Dispatch to Provider and Consent Subroutines

Dispatch in two dimensions:

1. Provider by `container.type`
2. Consent lifecycle by `privacy.consent.mode`, through
   `analytics/consent-lifecycle`

Based on `container.type`:

| Container Type | Subroutine | Description |
|----------------|------------|-------------|
| `gtm` | `analytics/gtm` | GTM container with GA4 inside (recommended) |
| `ga4-direct` | `analytics/ga4-direct` | Direct gtag.js without GTM |

Based on `privacy.consent.mode`:

| Consent Mode | Lifecycle closure |
|--------------|-------------------|
| `none` | Emits the configured default and no UI. Valid with `default: granted` only when `privacy.consent.regions` is non-empty and contains no opt-in region. |
| `simple_banner` | Emits deny-first default, accept/reject UI, persistence, and `gtag('consent', 'update', ...)` wiring. |
| `external_cmp` | Emits deny-first default and a dataLayer/CMP `consent_update` listener bridge. |

**GTM (default/recommended):**
```
Invoke: analytics/gtm
Pass: project_path, analytics_config (parsed), analytics/consent-lifecycle output
```

GTM is the recommended approach - GA4 runs inside GTM container, providing flexibility for future changes.

**GA4 Direct:**
```
Invoke: analytics/ga4-direct
Pass: project_path, analytics_config (parsed), analytics/consent-lifecycle output
```

Use only when:
- Client specifically wants direct GA4 without GTM
- Minimal tracking requirements
- No plans to add marketing pixels

### 6. Verify Implementation

After provider subroutine completes, verify:

- [ ] Analytics component created at `src/components/Analytics.astro`
- [ ] Public ID sink written at `src/data/analytics.public.json`
- [ ] Sink contains `gtm_container_id` xor `ga4_measurement_id`, plus `spa_mode`
- [ ] Component imported in layout(s)
- [ ] dataLayer initialized BEFORE tracking scripts
- [ ] Consent Mode v2 default follows `privacy.consent.default`
- [ ] `default: granted` grants `analytics_storage` only; ad signals remain `denied`
- [ ] `default: denied` has a reachable grant path for `simple_banner` or `external_cmp`
- [ ] When `spa_mode` is true, SPA page view handler present using `astro:page-load`
- [ ] When `spa_mode` is true, handler uses `{ once: false }` for repeated navigation
- [ ] Custom event handlers use event delegation

When `spa_mode` is true, the same handler covers routerless mockup documents because BaseLayout supplies one synthetic `astro:page-load` event at native DOM readiness; analytics components must not add their own mockup-only listener.

### 7. Return

```
DONE
- Analytics component: src/components/Analytics.astro
- Container type: [gtm|ga4-direct]
- Layout updated: [list of updated layouts]
- Public ID sink: src/data/analytics.public.json
- CSP hints: [list domains to whitelist]
```

## Output

This subroutine coordinates implementation. Actual files are created by the provider subroutines:
- `analytics/gtm` - Creates GTM-based Analytics.astro
- `analytics/ga4-direct` - Creates gtag.js-based Analytics.astro

## Validation

- [ ] analytics-config.yaml exists and is valid
- [ ] Container type is `gtm` or `ga4-direct`
- [ ] Analytics.astro component created
- [ ] Layout imports Analytics component
- [ ] `spa_mode` derived from astro.config.mjs/layouts and written to the sink
- [ ] SPA tracking implemented with `astro:page-load` when `spa_mode` is true
- [ ] Consent Mode v2 initialized

## HALT Conditions

- `HALT: MISSING_INPUT: analytics_config_path` - Config path not provided
- `HALT: CONFIG_NOT_FOUND` - Config file doesn't exist at path
- `HALT: INVALID_CONFIG` - Config file invalid or wrong schema
- `HALT: UNSUPPORTED_CONTAINER: [type]` - Container type not `gtm` or `ga4-direct`
- `HALT: NO_LAYOUTS` - No layout files found to inject Analytics component
- `HALT: LAYOUT_PARSE_ERROR` - Could not parse layout file

## Config Schema Reference

```yaml
$schema: analytics-config-v1

container:
  type: gtm  # gtm | ga4-direct
  public_id_sink:
    path: src/data/analytics.public.json
    key: gtm_container_id

analytics:
  ga4:
    enabled: true

privacy:
  consent:
    mode: none  # none | external_cmp | simple_banner
    default: granted
    regions: [us_ca]

tracking:
  page_views:
    enabled: true
    spa_mode: true  # framework default; apply-config derives the final value
  custom_events:
    - name: cta_click
      selector: '[data-track-cta]'
      on: click
    - name: form_submit
      selector: 'form[data-track-form]'
      on: submit

security:
  csp_hints:
    script_src:
      - self
      - https://www.googletagmanager.com
    connect_src:
      - self
      - https://www.google-analytics.com
      - https://analytics.google.com
      - https://region1.google-analytics.com
      - https://www.googletagmanager.com
    img_src:
      - self
      - https://www.google-analytics.com
      - https://region1.google-analytics.com
      - https://www.googletagmanager.com
    style_src:
      - self
      - https://www.googletagmanager.com
    frame_src:
      - self
      - https://www.googletagmanager.com
  headers:
    Content-Security-Policy: "script-src 'self' https://www.googletagmanager.com 'unsafe-inline'; connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com; img-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com; style-src 'self' https://www.googletagmanager.com 'unsafe-inline'; frame-src 'self' https://www.googletagmanager.com"
```

## Notes

### Container Type Decision Tree

```
Want flexibility to add marketing pixels later?
├── Yes → use gtm
└── No
    └── Want to minimize JavaScript?
        ├── Yes → use ga4-direct
        └── No → use gtm (default)
```

### Consent Mode v2 Requirements

Consent Mode v2 is required for EU users. Consent lifecycle is
owned by `analytics/consent-lifecycle` and driven by
`privacy.consent.mode`, `privacy.consent.default`, and
`privacy.consent.regions`.

```javascript
gtag('consent', 'default', {
  'analytics_storage': 'granted',
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied'
});
```

The config's `privacy.consent.mode` determines how consent is managed:
- `none` - No consent banner; valid only when the region gate says consent is not required
- `external_cmp` - External CMP (Cookiebot, OneTrust) handles consent through a listener bridge
- `simple_banner` - Basic consent banner with accept/reject, persistence, and update wiring

## References

- [Analytics Mania: GTM Best Practices](https://www.analyticsmania.com/post/google-tag-manager-best-practices/)
- [Ramon Malcolm: Astro GA4 + View Transitions](https://ramonmalcolm.com/articles/astro-js-google-analytics-integration-guide)
- [WebReaper: Astro GTM + GA4](https://webreaper.dev/posts/astro-google-tag-manager-ga4/)
