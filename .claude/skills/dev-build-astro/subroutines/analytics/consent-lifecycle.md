# Subroutine: analytics/consent-lifecycle

## Purpose

Defines the shared Consent Mode v2 lifecycle contract used by
`analytics/gtm` and `analytics/ga4-direct`. Provider subroutines still own
provider loading, SPA page views, event tracking, public ID sink imports,
layout injection, and GTM noscript behavior; this subroutine owns consent
defaults and reachable grant paths.

## Inputs

- `project_path`: Root path of the Astro project
- `analytics_config`: Parsed analytics configuration object
- `privacy.consent.mode`: `none`, `external_cmp`, or `simple_banner`
- `privacy.consent.default`: `granted` or `denied`
- `privacy.consent.regions`: zero or more of `eu`, `uk`, `br`, `us_ca`
- Provider context from `analytics/gtm` or `analytics/ga4-direct`

## Process

### 1. Resolve Region Requirement

Compute `consent_required` before emitting defaults:

```
consent_required =
  privacy.consent.regions is empty
  OR privacy.consent.regions contains eu, uk, or br
```

`regions: []` means "apply to all" and is treated as consent-required. A
`granted` default is only valid when regions are non-empty and contain no opt-in
region, such as `regions: [us_ca]`.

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
| `simple_banner` | Emits deny-first default, visible accept/reject controls, consent persistence, and `gtag('consent', 'update', ...)` when the user accepts. |
| `external_cmp` | Emits deny-first default and a bridge that listens for a CMP/dataLayer `consent_update` event and forwards it to `gtag('consent', 'update', ...)`. |

### 4. Provider Integration

Providers consume this contract inside their `Analytics.astro` instructions:

- Initialize `window.dataLayer` and `gtag()` before loading GTM or GA4.
- Emit the mode/default block from this subroutine before provider loading.
- Keep provider-specific loading, SPA page views, custom event handling, public
  ID sink imports, layout injection, and GTM noscript fallback in the provider
  subroutine.
- Use analytics-only grants in examples and banner/CMP updates unless a future
  config field explicitly opts into ad signals.

## Output

Consent lifecycle instructions for the provider subroutine to embed in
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
