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

### 2. Verify Project Structure

Confirm Astro project has required structure:
- `src/layouts/` exists
- At least one layout file exists (`.astro` extension)

### 3. Dispatch to Provider Subroutine

Based on `container.type`:

| Container Type | Subroutine | Description |
|----------------|------------|-------------|
| `gtm` | `analytics/gtm` | GTM container with GA4 inside (recommended) |
| `ga4-direct` | `analytics/ga4-direct` | Direct gtag.js without GTM |

**GTM (default/recommended):**
```
Invoke: analytics/gtm
Pass: project_path, analytics_config (parsed)
```

GTM is the recommended approach - GA4 runs inside GTM container, providing flexibility for future changes.

**GA4 Direct:**
```
Invoke: analytics/ga4-direct
Pass: project_path, analytics_config (parsed)
```

Use only when:
- Client specifically wants direct GA4 without GTM
- Minimal tracking requirements
- No plans to add marketing pixels

### 4. Verify Implementation

After provider subroutine completes, verify:

- [ ] Analytics component created at `src/components/Analytics.astro`
- [ ] Component imported in layout(s)
- [ ] dataLayer initialized BEFORE tracking scripts
- [ ] Consent Mode v2 initialized with storage `denied`
- [ ] SPA page view handler present using `astro:page-load`
- [ ] Handler uses `{ once: false }` for repeated navigation
- [ ] Custom event handlers use event delegation
- [ ] `.env.example` includes required environment variables

### 5. Return

```
DONE
- Analytics component: src/components/Analytics.astro
- Container type: [gtm|ga4-direct]
- Layout updated: [list of updated layouts]
- Environment variables required:
  - PUBLIC_GTM_CONTAINER_ID (if gtm)
  - PUBLIC_GA4_MEASUREMENT_ID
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
- [ ] SPA tracking implemented with `astro:page-load`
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
  public_env:
    container_id: PUBLIC_GTM_CONTAINER_ID

analytics:
  ga4:
    enabled: true
    public_env:
      measurement_id: PUBLIC_GA4_MEASUREMENT_ID

privacy:
  consent:
    mode: none  # none | external_cmp | simple_banner
    default: denied

tracking:
  page_views:
    enabled: true
    spa_mode: true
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

As of March 2024, Consent Mode v2 is required for EU users. Both subroutines initialize consent as `denied` by default:

```javascript
gtag('consent', 'default', {
  'analytics_storage': 'denied',
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied'
});
```

The config's `privacy.consent.mode` determines how consent is managed:
- `none` - No consent banner; tracking follows `privacy.consent.default`
- `external_cmp` - External CMP (Cookiebot, OneTrust) handles consent
- `simple_banner` - Basic consent banner (requires additional implementation)

## References

- [Analytics Mania: GTM Best Practices](https://www.analyticsmania.com/post/google-tag-manager-best-practices/)
- [Ramon Malcolm: Astro GA4 + View Transitions](https://ramonmalcolm.com/articles/astro-js-google-analytics-integration-guide)
- [WebReaper: Astro GTM + GA4](https://webreaper.dev/posts/astro-google-tag-manager-ga4/)
