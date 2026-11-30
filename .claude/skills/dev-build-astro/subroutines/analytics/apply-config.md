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
  - key: offer_slug
    type: string
    description: Bound offer slug (join mode).
  - key: gtm_container
    type: enum
    values:
    - workspace
    description: 'workspace: resolve the GTM container only from gtm.workspace_containers.<workspace>; a missing entry halts MISSING_ANALYTICS_ID instead of falling back to gtm.container_public_id'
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

# Subroutine: analytics/apply-config

## Purpose

Reads an analytics configuration YAML file (from `arch-create-analytics-config`), resolves the operator public analytics ID from the integrations file, writes the `src/data/analytics.public.json` sink, and verifies the installed analytics output as the last analytics route entry.

## Inputs

- `project_path`: Root path of the Astro project
- `analytics_config_path`: Path to analytics-config.yaml

## Process

When `offer_slug` is bound and `src/data/analytics.public.json` already exists in the Astro project, the offer joins a site that already loads its workspace container, so this entry ends and logs itself as not applicable. A bound offer whose site has no sink yet (it creates the site) installs analytics like an unbound run.

### 1. Validate Config File

```
1. Read analytics-config.yaml from analytics_config_path
2. Validate $schema is "analytics-config-v1"
3. Extract container, analytics, privacy, tracking, security sections
4. HALT if config is invalid or missing required fields
```

### 2. Resolve Public Analytics ID

Resolve the public analytics ID after config validation. Public analytics IDs
are not secrets and must not use `.env`.

Framework constants:

| Container Type | Integrations key | Sink file | Sink key |
|----------------|------------------|-----------|----------|
| `gtm` | `gtm.workspace_containers.<workspace>`, then `gtm.container_public_id` (only `gtm.workspace_containers.<workspace>` when `gtm_container` is `workspace`) | `src/data/analytics.public.json` | `gtm_container_id` |
| `ga4-direct` | `ga4.measurement_id` | `src/data/analytics.public.json` | `ga4_measurement_id` |

Read `/.spec/shared/business/integrations/google-analytics.yaml` and resolve the
key for the configured `container.type`:

```
IF container.type == "gtm":
  # A workspace entry wins: each workspace owns its own GTM container.
  # workspace = the <ws> segment of the handoff's /.spec/workspaces/<ws>/ paths.
  # gtm_container == "workspace" (bound by blueprints whose site must never
  # share the default container) allows no default: a missing workspace entry
  # halts MISSING_ANALYTICS_ID naming gtm.workspace_containers.{workspace}.
  IF gtm_container == "workspace":
    integrations_key = "gtm.workspace_containers.{workspace}"
    resolved_public_id = integrations.gtm.workspace_containers?[workspace]
  ELSE IF integrations.gtm.workspace_containers?[workspace] is set:
    integrations_key = "gtm.workspace_containers.{workspace}"
    resolved_public_id = integrations.gtm.workspace_containers[workspace]
  ELSE:
    integrations_key = "gtm.container_public_id"
    resolved_public_id = integrations.gtm.container_public_id
ELSE IF container.type == "ga4-direct":
  integrations_key = "ga4.measurement_id"
  resolved_public_id = integrations.ga4.measurement_id

IF resolved_public_id is missing or empty:
  HALT: MISSING_ANALYTICS_ID: /.spec/shared/business/integrations/google-analytics.yaml requires {integrations_key} for container.type {container.type}.

IF resolved_public_id is malformed or denylisted:
  HALT: MISSING_ANALYTICS_ID: Real public analytics ID required for {integrations_key}. Validity is defined in .claude/skills/dev-build-astro/scripts/analytics-id-rules.js.

Write src/data/analytics.public.json with the selected provider key.
```

### 3. Verify Project Structure

Confirm Astro project has required structure:
- `src/layouts/` exists
- At least one layout file exists (`.astro` extension)

### 4. Write spa_mode

`tracking.page_views.spa_mode` in the config is a framework default emitted
before the project exists. Write the default here, inside the built
project:

```
spa_mode = false

Write spa_mode into src/data/analytics.public.json alongside the provider key.
```

The sink then holds the provider key plus `spa_mode`.

### 5. Provider and Consent Entries

Provider and consent subroutines run as their own route entries earlier in the route, and each ends itself through its written `container.type` or `offer_slug` guard.

### 6. Verify Implementation

After the provider and consent route entries have run, verify:

- [ ] Analytics component created at `src/components/Analytics.astro`
- [ ] Public ID sink written at `src/data/analytics.public.json`
- [ ] Sink contains `gtm_container_id` xor `ga4_measurement_id`, plus `spa_mode` (`false` default)
- [ ] Component imported in layout(s)
- [ ] dataLayer initialized BEFORE tracking scripts
- [ ] Consent Mode v2 lifecycle emitted per `analytics/consent-lifecycle`
- [ ] When `spa_mode` is true, SPA page view handler present using `astro:page-load` (`true` path only)
- [ ] When `spa_mode` is true, handler uses `{ once: false }` for repeated navigation
- [ ] Custom event handlers use event delegation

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

This subroutine writes `src/data/analytics.public.json` and verifies the install. Provider components are created by the provider entries:
- `analytics/gtm` - Creates GTM-based Analytics.astro
- `analytics/ga4-direct` - Creates gtag.js-based Analytics.astro

## Validation

- [ ] analytics-config.yaml exists and is valid
- [ ] Container type is `gtm` or `ga4-direct`
- [ ] Analytics.astro component created
- [ ] Layout imports Analytics component
- [ ] `spa_mode: false` written to the sink
- [ ] SPA tracking implemented with `astro:page-load` when `spa_mode` is true (`true` path only)
- [ ] Consent Mode v2 initialized

## HALT Conditions

- `HALT: MISSING_INPUT: analytics_config_path` - Config path not provided
- `HALT: CONFIG_NOT_FOUND` - Config file doesn't exist at path
- `HALT: INVALID_CONFIG` - Config file invalid or wrong schema
- `HALT: MISSING_ANALYTICS_ID` - `/.spec/shared/business/integrations/google-analytics.yaml` is missing or has an empty/invalid resolved key for the configured `container.type`: `gtm.workspace_containers.<workspace>` or `gtm.container_public_id` for `gtm` (only `gtm.workspace_containers.<workspace>` when `gtm_container` is `workspace`), `ga4.measurement_id` for `ga4-direct`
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
    regions: [us]

tracking:
  page_views:
    enabled: true
    spa_mode: false  # framework default (MPA); apply-config writes the sink value
  custom_events:
    - name: cta_click
      selector: '[data-track-cta]'
      on: click

security:
  # Typed contributions consumed by the build-side CSP compiler (write-policy);
  # the config does not carry a rendered header.
  csp_contributions:
    - {producer: analytics, origin: analytics-config, directive: script-src,  source: self, request_kind: script,     applicability: production}
    - {producer: analytics, origin: analytics-config, directive: connect-src, source: self, request_kind: fetch,      applicability: production}
    - {producer: analytics, origin: analytics-config, directive: img-src,     source: self, request_kind: image,      applicability: production}
    - {producer: analytics, origin: analytics-config, directive: style-src,   source: self, request_kind: stylesheet, applicability: production}
    - {producer: analytics, origin: analytics-config, directive: frame-src,   source: self, request_kind: iframe,     applicability: production}
    - {producer: analytics, origin: analytics-config, directive: script-src,  source: https://www.googletagmanager.com, request_kind: script,     applicability: production}
    - {producer: analytics, origin: analytics-config, directive: connect-src, source: https://www.googletagmanager.com, request_kind: fetch,      applicability: production}
    - {producer: analytics, origin: analytics-config, directive: img-src,     source: https://www.googletagmanager.com, request_kind: image,      applicability: production}
    - {producer: analytics, origin: analytics-config, directive: style-src,   source: https://www.googletagmanager.com, request_kind: stylesheet, applicability: production}
    - {producer: analytics, origin: analytics-config, directive: frame-src,   source: https://www.googletagmanager.com, request_kind: iframe,     applicability: production}
    - {producer: analytics, origin: analytics-config, directive: connect-src, source: https://www.google-analytics.com,     request_kind: fetch, applicability: production}
    - {producer: analytics, origin: analytics-config, directive: connect-src, source: https://analytics.google.com,         request_kind: fetch, applicability: production}
    - {producer: analytics, origin: analytics-config, directive: connect-src, source: https://region1.google-analytics.com, request_kind: fetch, applicability: production}
    - {producer: analytics, origin: analytics-config, directive: img-src,     source: https://www.google-analytics.com,     request_kind: image, applicability: production}
    - {producer: analytics, origin: analytics-config, directive: img-src,     source: https://region1.google-analytics.com, request_kind: image, applicability: production}
  csp_posture:
    script_src_inline: true
    style_src_inline: true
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

Consent Mode v2 is required for EU users. `analytics/consent-lifecycle` owns
the consent contract — mode dispatch, defaults, offered scope, banner
storage/restore rules, and CMP forwarding — driven by `privacy.consent.*`.

## References

- [Analytics Mania: GTM Best Practices](https://www.analyticsmania.com/post/google-tag-manager-best-practices/)
- [Ramon Malcolm: Astro GA4 + View Transitions](https://ramonmalcolm.com/articles/astro-js-google-analytics-integration-guide)
- [WebReaper: Astro GTM + GA4](https://webreaper.dev/posts/astro-google-tag-manager-ga4/)
