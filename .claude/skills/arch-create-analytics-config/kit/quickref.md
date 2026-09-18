# Analytics Config Quick Reference

> **Canonical Schema:** See `kit/config-schema.yaml` for the authoritative config structure.
> All inline examples in this document and SKILL.md should match that schema.

## GTM-First Model

**Default to GTM as the container.** GA4 runs inside GTM, not via standalone gtag.js.

Why:
- GTM provides flexibility to add/change tags without code deploys
- GA4 can be configured entirely within GTM
- Easier to implement consent gating
- Single script load vs multiple

If `container.type: ga4-direct` is used, GTM-dependent providers (like Microsoft Clarity via GTM) must be disabled.

## Public ID Sink

Public analytics IDs are not secrets. Resolve the real value during the
analytics phase and write it to the committed generated-project sink.

```yaml
container:
  type: gtm
  public_id_sink:
    path: src/data/analytics.public.json
    key: gtm_container_id
```

For `container.type: ga4-direct`, use `key: ga4_measurement_id`.

## Consent Defaults

**Always default to `denied`** - this is the GDPR-safe choice.

| Default | Behavior | Use When |
|---------|----------|----------|
| `denied` | No tracking until consent | EU audience, unsure |
| `granted` | Track immediately | US-only, no regulations |

When in doubt, use `denied`.

## Consent Modes

| Mode | Implementation | Use When |
|------|----------------|----------|
| `none` | No consent UI | Internal tools, no regulations |
| `external_cmp` | Third-party consent platform | Enterprise, complex requirements |
| `simple_banner` | Built-in cookie banner | Small sites, basic compliance |

## SPA Tracking

For sites with client-side navigation (Astro View Transitions, SPA frameworks):

```yaml
tracking:
  page_views:
    enabled: true
    spa_mode: true  # true triggers astro:page-load listener; false is the MPA default
```

Build skill will implement:
```javascript
document.addEventListener('astro:page-load', () => {
  // Track page view via GTM dataLayer
  window.dataLayer?.push({
    event: 'page_view',
    page_path: window.location.pathname
  });
});
```

## Custom Event Patterns

Use data attributes for event targeting (stable across refactors):

```yaml
custom_events:
  - name: form_submit
    selector: form[data-track-form]
    on: submit
    params:
      form_name_attr: data-form-name

  - name: cta_click
    selector: "[data-track-cta]"
    on: click
    params:
      location_attr: data-cta-location
```

Build skill will implement:
```javascript
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-track-cta]');
  if (!el) return;

  window.dataLayer?.push({
    event: 'cta_click',
    cta_location: el.getAttribute('data-cta-location') || 'unknown'
  });
});
```

## CSP Hints

Derived from the analytics phase's `security.csp_hints`; edit that source, then reconcile this example.

Include these domains for GTM + GA4:

```yaml
security:
  csp_hints:
    script_src:
      - self
      - https://www.googletagmanager.com
      # Add if Clarity enabled:
      - https://www.clarity.ms
      - https://*.clarity.ms
      - https://c.bing.com
      # Tamdoma first-party (always included):
      - https://lens.tamdoma.ai
    connect_src:
      - self
      - https://www.google-analytics.com
      - https://analytics.google.com
      - https://region1.google-analytics.com
      - https://www.googletagmanager.com
      # Add if Clarity enabled:
      - https://www.clarity.ms
      - https://*.clarity.ms
      - https://c.bing.com
      # Tamdoma first-party (always included):
      - https://lens.tamdoma.ai
      - "*.pages.dev"
      - "*.workers.dev"
    img_src:
      - self
      - https://www.google-analytics.com
      - https://region1.google-analytics.com
      - https://www.googletagmanager.com
      # Add if Clarity enabled:
      - https://www.clarity.ms
      - https://*.clarity.ms
      - https://c.bing.com
      # Tamdoma first-party (always included):
      - "*.workers.dev"
    style_src:
      - self
      - https://www.googletagmanager.com
    frame_src:
      - self
      - https://www.googletagmanager.com
```

Tamdoma first-party integration domains (Lens, Workers, Pages) are always included. If using additional services such as Facebook Pixel, add their domains.

## Microsoft Clarity (Optional)

Clarity provides heatmaps and session recording. Enabled via GTM Custom HTML tag.

```yaml
analytics:
  clarity:
    enabled: true
    # NOTE: Project ID is configured in GTM as a Constant variable,
    # not via environment variable. See implementation-guide.md.
```

**Key points:**
- Requires GTM container (not supported with `ga4-direct`)
- Skill asks user if they want Clarity unless handoff has `providers.clarity: true`
- **Consent gating is required**: The GTM tag must be configured to require `analytics_storage` consent
- Clarity does not auto-pause based on Consent Mode - the tag must be explicitly gated
- Declined GTM import path: provide `ga4.measurement_id` in `/.spec/shared/business/integrations/google-analytics.yaml` and `analytics_requirements.clarity.project_id` before generation; the serializer emits a populated `{{const - Clarity Project ID}}` Constant and HALTs instead of emitting an empty value
- Credentialed API/manual path: after deployment, create the `{{const - Clarity Project ID}}` Constant in GTM and set its value
- See `kit/config-schema.yaml` for canonical config format

## Config Validation Checklist

Before completing config:

- [ ] Schema is `analytics-config-v1`
- [ ] Container type is `gtm`
- [ ] Public ID sink path/key is present and matches the container type
- [ ] Consent default is `denied` for opt-in or unknown regions
- [ ] Consent default is `granted` only for confirmed opt-out-only/no-consent-required analytics (`[us]` is the default no-opt-in value; absent `regions` resolves via the Step 2 jurisdiction check, explicit `regions: []` is fail-closed consent-required)
- [ ] SPA mode matches project requirements
- [ ] CSP hints cover all required directives for each analytics provider
- [ ] Custom events use data-attribute selectors
- [ ] If Clarity enabled: GTM container required, CSP hints include Clarity script, connect, and image origins
