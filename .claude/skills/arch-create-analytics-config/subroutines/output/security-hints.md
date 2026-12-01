---
name: output/security-hints
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Generates typed CSP contributions based on configured providers.
  The build-side CSP compiler renders the final policy from these contributions.
---

# Security Hints

## Purpose

Generates typed CSP contributions based on the analytics providers being used.
Each contribution declares one origin, the directive it belongs to, and the
request kind it authorizes. The analytics skill never renders the final
Content-Security-Policy header: the build owner compiles contributions from
every producer into the policy.

## When to Use

- After all provider decisions are made
- Before writing analytics-config.yaml
- Part of output preparation

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `container.type` | From decisions | Container type |
| `clarity_enabled` | From decisions | Clarity status |
| `google_ads` | From the integrations record via analyze-requirements | Google Ads method record; `method: native_tags` gates the Ads contributions |
| `consent.ad_signals` | From analyze-requirements | Ad signals offered (privacy record `advertising: on`) |
| `providers` | From analyze-requirements | Provider configuration |

## Contribution Format

Every emitted item has this shape:

```yaml
- producer: analytics
  origin: analytics-config
  directive: script-src        # kebab-case CSP directive name
  source: https://www.googletagmanager.com
  request_kind: script          # script | stylesheet | image | font | fetch | iframe | form
  applicability: production     # analytics contributions are always production
```

The compiler dedupes per directive, renders `self` as `'self'`, and applies
the inline posture flags. Wildcard sources such as `https://*.clarity.ms` must
be quoted in YAML output.

## Process

### Step 1: Initialize Contributions

```
csp_contributions = [
  {producer: 'analytics', origin: 'analytics-config', directive: 'script-src',  source: 'self', request_kind: 'script',     applicability: 'production'},
  {producer: 'analytics', origin: 'analytics-config', directive: 'connect-src', source: 'self', request_kind: 'fetch',      applicability: 'production'},
  {producer: 'analytics', origin: 'analytics-config', directive: 'img-src',     source: 'self', request_kind: 'image',      applicability: 'production'},
  {producer: 'analytics', origin: 'analytics-config', directive: 'style-src',   source: 'self', request_kind: 'stylesheet', applicability: 'production'},
  {producer: 'analytics', origin: 'analytics-config', directive: 'frame-src',   source: 'self', request_kind: 'iframe',     applicability: 'production'},
]
```

### Step 2: Add GTM Domains

```
IF container.type == "gtm":
  push({directive: 'script-src',  source: 'https://www.googletagmanager.com', request_kind: 'script'})
  push({directive: 'connect-src', source: 'https://www.googletagmanager.com', request_kind: 'fetch'})
  push({directive: 'img-src',     source: 'https://www.googletagmanager.com', request_kind: 'image'})
  push({directive: 'style-src',   source: 'https://www.googletagmanager.com', request_kind: 'stylesheet'})
  push({directive: 'frame-src',   source: 'https://www.googletagmanager.com', request_kind: 'iframe'})

  Log: "Added GTM CSP contributions"
```

### Step 3: Add GA4 Domains

```
# GA4 is always enabled, add analytics domains
push({directive: 'connect-src', source: 'https://www.google-analytics.com',        request_kind: 'fetch'})
push({directive: 'connect-src', source: 'https://analytics.google.com',            request_kind: 'fetch'})
push({directive: 'connect-src', source: 'https://region1.google-analytics.com',    request_kind: 'fetch'})
push({directive: 'img-src',     source: 'https://www.google-analytics.com',        request_kind: 'image'})
push({directive: 'img-src',     source: 'https://region1.google-analytics.com',    request_kind: 'image'})

Log: "Added GA4 CSP contributions"
```

### Step 3b: Add GA4 Ads-Feature Domains (If Ad Signals)

```
IF consent.ad_signals:
  FOR src in ['https://*.google.com', 'https://*.g.doubleclick.net']:
    push({directive: 'connect-src', source: src, request_kind: 'fetch'})
    push({directive: 'img-src',     source: src, request_kind: 'image'})
  push({directive: 'connect-src', source: 'https://pagead2.googlesyndication.com', request_kind: 'fetch'})

  Log: "Added GA4 ads-feature CSP contributions"
```

### Step 4: Add Clarity Domains (If Enabled)

```
IF clarity_enabled:
  FOR src in ['https://www.clarity.ms', 'https://*.clarity.ms', 'https://c.bing.com']:
    push({directive: 'script-src',  source: src, request_kind: 'script'})
    push({directive: 'connect-src', source: src, request_kind: 'fetch'})
    push({directive: 'img-src',     source: src, request_kind: 'image'})

  Log: "Added Clarity CSP contributions"
```

### Step 5: Add Google Ads Domains (native_tags-gated step)

```
# The one step that emits Google Ads conversion-tag origins: the gated rows
# below are their single authoritative list. Step 3b holds the GA4 ad-signals list.
IF google_ads.method == "native_tags":
  # Google's Tag Platform CSP guide table for Google Ads, with the guide's
  # script-src-elem rows written as script-src per the schema enum. No
  # www.google.<TLD> regional rows - US landing pages, no wildcards.
  push({directive: 'script-src',  source: 'https://www.googleadservices.com',        request_kind: 'script'})
  push({directive: 'script-src',  source: 'https://www.google.com',                  request_kind: 'script'})
  push({directive: 'img-src',     source: 'https://www.googleadservices.com',        request_kind: 'image'})
  push({directive: 'img-src',     source: 'https://googleads.g.doubleclick.net',     request_kind: 'image'})
  push({directive: 'img-src',     source: 'https://pagead2.googlesyndication.com',   request_kind: 'image'})
  push({directive: 'img-src',     source: 'https://www.google.com',                  request_kind: 'image'})
  push({directive: 'connect-src', source: 'https://www.googleadservices.com',        request_kind: 'fetch'})
  push({directive: 'connect-src', source: 'https://googleads.g.doubleclick.net',     request_kind: 'fetch'})
  push({directive: 'connect-src', source: 'https://pagead2.googlesyndication.com',   request_kind: 'fetch'})
  push({directive: 'connect-src', source: 'https://www.google.com',                  request_kind: 'fetch'})
  push({directive: 'connect-src', source: 'https://ad.doubleclick.net',              request_kind: 'fetch'})

  Log: "Added Google Ads CSP contributions"
```

Under `ga4_import` or `none` the GA4-Ads link carries conversion reporting and
no conversion-tag origins are emitted: Ads tagging loads only through the tags
the native emitter creates.

### Step 6: Decide Inline-Script Posture

```
# The kit ships is:inline analytics/layout scripts and Astro experimental.csp
# is off by default, and the kit has no nonce plumbing. The honest posture is
# 'unsafe-inline' in script-src and style-src. Decide it once here; the
# compiler applies it when rendering the policy.
csp_posture = {script_src_inline: true, style_src_inline: true}

Log: "Inline posture: script-src and style-src allow inline (kit ships is:inline scripts; experimental.csp off; no nonce plumbing)"
```

### Step 7: Return Contributions and Posture

```
CSP_CONTRIBUTIONS_GENERATED
===========================
contributions: {csp_contributions.length} items
posture: script_src_inline={csp_posture.script_src_inline} style_src_inline={csp_posture.style_src_inline}

# Note: wildcard sources (*.clarity.ms) must be quoted in YAML output
--- CSP_CONTRIBUTIONS ---
security:
  csp_contributions:
{FOR each item in csp_contributions:}
    - producer: {item.producer}
      origin: {item.origin}
      directive: {item.directive}
      source: {item.source}
      request_kind: {item.request_kind}
      applicability: {item.applicability}
{END FOR}
  csp_posture:
    script_src_inline: {csp_posture.script_src_inline}
    style_src_inline: {csp_posture.style_src_inline}
--- END CSP_CONTRIBUTIONS ---
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `csp_contributions[].producer` | string | `analytics` for every item from this subroutine |
| `csp_contributions[].origin` | string | `analytics-config` (where the contribution came from) |
| `csp_contributions[].directive` | string | Kebab-case CSP directive (script-src, connect-src, img-src, style-src, frame-src) |
| `csp_contributions[].source` | string | Origin to allow; `self` renders as `'self'` |
| `csp_contributions[].request_kind` | string | script | stylesheet | image | font | fetch | iframe | form |
| `csp_contributions[].applicability` | string | Always `production` for analytics contributions |
| `csp_posture.script_src_inline` | boolean | Inline script posture the compiler applies to script-src |
| `csp_posture.style_src_inline` | boolean | Inline style posture the compiler applies to style-src |

## Provider Evidence

- Google's Tag Platform CSP guide lists `www.googletagmanager.com` for GTM script, image, and connect directives, lists `style-src https://www.googletagmanager.com` for Preview Mode, and lists `frame-src https://www.googletagmanager.com` for GA4/advertising and service-worker flows. The same guide lists GA4 `img-src` and `connect-src` wildcard coverage for `*.google-analytics.com`, which includes `region1.google-analytics.com`, without a GA4 `style-src` requirement.
- The same guide's main Google Analytics set, which includes Ads endpoints, adds Google and DoubleClick origins to `img-src` and `connect-src`. Step 3b holds that list and adds it when ad signals are offered. The guide's `https://*.google.<TLD>` entries are not emitted: a CSP host cannot wildcard the TLD, and each country domain would have to be listed.
- Microsoft's Clarity CSP guide recommends `https://*.clarity.ms` plus `https://c.bing.com`, and names `https://www.clarity.ms` plus `[a-z].clarity.ms` as the individual-domain form. This contract uses the wildcard form consistently alongside the explicit `www.clarity.ms` host and `c.bing.com`.
- Google's Tag Platform CSP guide carries a Google Ads table listing the ad-serving origins per directive for conversion tags written by the native_tags method, plus regional `www.google.<TLD>` rows this contract omits. The table's `script-src-elem` rows are written as `script-src` per the schema enum. The exact origins appear only in the gated step above, never duplicated here, so the step stays the single authoritative list.

## Domain Reference

### Always Included

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `self` | script-src, connect-src, img-src, style-src, frame-src | Same-origin resources |

### GTM Container

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.googletagmanager.com` | script-src | GTM script loading |
| `https://www.googletagmanager.com` | connect-src | GTM beacon requests |
| `https://www.googletagmanager.com` | img-src | GTM pixel beacons |
| `https://www.googletagmanager.com` | style-src | GTM preview/debug badge stylesheet |
| `https://www.googletagmanager.com` | frame-src | GTM noscript iframe |

### GA4 Analytics

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.google-analytics.com` | connect-src | Analytics data |
| `https://analytics.google.com` | connect-src | Analytics data |
| `https://region1.google-analytics.com` | connect-src | Regional analytics data |
| `https://www.google-analytics.com` | img-src | Analytics beacons |
| `https://region1.google-analytics.com` | img-src | Regional analytics beacons |

### GA4 Ads Features (When `consent.ad_signals`)

Google Signals and ads measurement origins, emitted only by Step 3b, which holds
the list.

### Microsoft Clarity

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.clarity.ms` | script-src | Clarity script |
| `https://*.clarity.ms` | script-src | Clarity load-balanced script |
| `https://c.bing.com` | script-src | Clarity support domain |
| `https://www.clarity.ms` | connect-src | Session data |
| `https://*.clarity.ms` | connect-src | Clarity load-balanced session data |
| `https://c.bing.com` | connect-src | Clarity support domain |
| `https://www.clarity.ms` | img-src | Clarity beacons |
| `https://*.clarity.ms` | img-src | Clarity load-balanced beacons |
| `https://c.bing.com` | img-src | Clarity support domain |

### Google Ads

Google's Tag Platform CSP guide documents the ad-serving origins per directive
for conversion tags. They are emitted only by the `native_tags`-gated step
above, which holds the single authoritative list; the hosts are deliberately
not repeated here. Under `ga4_import` or `none` no conversion-tag origins are contributed.

## Inline Scripts Posture

The kit ships `is:inline` analytics/layout scripts, Astro `experimental.csp` is
off by default, and there is no nonce plumbing. The compiler therefore applies
`'unsafe-inline'` to `script-src` and `style-src` per `security.csp_posture`.
This is decided once here; the build owner keeps the posture when compiling the
final policy.

## Validation

- [ ] Self included as a contribution in every fetch directive used
- [ ] GTM domains added to every directive the GTM runtime uses
- [ ] GTM `style-src` contribution includes the GTM origin for preview/debug badge stylesheets
- [ ] GA4 domains added to every directive the GA4 runtime uses
- [ ] GA4 ads-feature domains added when `consent.ad_signals` is true, and absent otherwise
- [ ] Clarity domains added to every directive the Clarity runtime uses, if enabled
- [ ] Ads domains added exactly per the gated rows when `google_ads.method` is `native_tags`, and never under `ga4_import` or `none`
- [ ] No Ads origin appears anywhere in this document outside Step 3b and the gated step
- [ ] Every contribution carries producer, origin, directive, source, request_kind, and applicability
- [ ] `security.csp_posture` emitted with both inline flags
- [ ] No pre-rendered policy header value in output (the build owner compiles it)
