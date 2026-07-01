---
name: output/security-hints
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Generates Content Security Policy hints based on configured providers.
  Build skills use these hints to configure CSP headers.
---

# Security Hints

## Purpose

Generates CSP (Content Security Policy) hints based on the analytics providers being used. These hints tell build skills which domains to whitelist in the site's CSP configuration.

## When to Use

- After all provider decisions are made
- Before writing analytics-config.yaml
- Part of output preparation

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `container.type` | From decisions | Container type |
| `clarity_enabled` | From decisions | Clarity status |
| `providers` | From analyze-requirements | Provider configuration |

---

## Process

### Step 1: Initialize CSP Hints

```yaml
csp_hints:
  script_src:
    - self
  connect_src:
    - self
  img_src:
    - self
  style_src:
    - self
  frame_src:
    - self
```

### Step 2: Add GTM Domains

```
IF container.type == "gtm":
  csp_hints.script_src.push("https://www.googletagmanager.com")
  csp_hints.connect_src.push("https://www.googletagmanager.com")
  csp_hints.img_src.push("https://www.googletagmanager.com")
  csp_hints.style_src.push("https://www.googletagmanager.com")
  csp_hints.frame_src.push("https://www.googletagmanager.com")

  Log: "Added GTM to CSP hints"
```

### Step 3: Add GA4 Domains

```
# GA4 is always enabled, add analytics domains
csp_hints.connect_src.push("https://www.google-analytics.com")
csp_hints.connect_src.push("https://analytics.google.com")
csp_hints.connect_src.push("https://region1.google-analytics.com")

csp_hints.img_src.push("https://www.google-analytics.com")
csp_hints.img_src.push("https://region1.google-analytics.com")

Log: "Added GA4 analytics domains"
```

### Step 4: Add Clarity Domains (If Enabled)

```
IF clarity_enabled:
  csp_hints.script_src.push("https://www.clarity.ms")
  csp_hints.script_src.push("https://*.clarity.ms")
  csp_hints.script_src.push("https://c.bing.com")
  csp_hints.connect_src.push("https://www.clarity.ms")
  csp_hints.connect_src.push("https://*.clarity.ms")
  csp_hints.connect_src.push("https://c.bing.com")
  csp_hints.img_src.push("https://www.clarity.ms")
  csp_hints.img_src.push("https://*.clarity.ms")
  csp_hints.img_src.push("https://c.bing.com")

  Log: "Added Clarity to CSP hints"
```

### Step 5: Add Tamdoma First-Party Integration Domains

```
# Tamdoma-owned integrations are always included (not gated on config)
csp_hints.script_src.push("https://lens.tamdoma.ai")

csp_hints.connect_src.push("https://lens.tamdoma.ai")
csp_hints.connect_src.push("*.pages.dev")
csp_hints.connect_src.push("*.workers.dev")

csp_hints.img_src.push("*.workers.dev")

Log: "Added Tamdoma first-party integration domains"
```

### Step 6: Add Inline Script Consideration

```
# Note for build skills about inline scripts
IF container.type == "gtm":
  csp_hints._notes = {
    inline_scripts: "GTM and Custom HTML tags use inline scripts. Options: (1) Use nonces/hashes (preferred), (2) Add 'unsafe-inline' to script-src (less secure)"
  }
```

### Step 7: Return CSP Hints

```
CSP_HINTS_GENERATED
===================
script_src: {csp_hints.script_src.length} domains
connect_src: {csp_hints.connect_src.length} domains
img_src: {csp_hints.img_src.length} domains
style_src: {csp_hints.style_src.length} domains
frame_src: {csp_hints.frame_src.length} domains

# Note: wildcard domains (*.pages.dev, *.workers.dev) must be quoted in YAML output
--- CSP_HINTS ---
security:
  csp_hints:
    script_src:
{FOR each domain in csp_hints.script_src:}
      - {domain}
{END FOR}
    connect_src:
{FOR each domain in csp_hints.connect_src:}
      - {domain}
{END FOR}
    img_src:
{FOR each domain in csp_hints.img_src:}
      - {domain}
{END FOR}
    style_src:
{FOR each domain in csp_hints.style_src:}
      - {domain}
{END FOR}
    frame_src:
{FOR each domain in csp_hints.frame_src:}
      - {domain}
{END FOR}
--- END CSP_HINTS ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `csp_hints.script_src` | array | Domains for script-src directive |
| `csp_hints.connect_src` | array | Domains for connect-src directive |
| `csp_hints.img_src` | array | Domains for img-src directive |
| `csp_hints.style_src` | array | Domains for style-src directive |
| `csp_hints.frame_src` | array | Domains for frame-src directive |
| `csp_hints._notes` | object | Implementation notes |

---

## Provider Evidence

- Google's Tag Platform CSP guide lists `www.googletagmanager.com` for GTM script, image, and connect directives, lists `style-src https://www.googletagmanager.com` for Preview Mode, and lists `frame-src https://www.googletagmanager.com` for GA4/advertising and service-worker flows. The same guide lists GA4 `img-src` and `connect-src` wildcard coverage for `*.google-analytics.com`, which includes `region1.google-analytics.com`, without a GA4 `style-src` requirement.
- Microsoft's Clarity CSP guide recommends `https://*.clarity.ms` plus `https://c.bing.com`, and names `https://www.clarity.ms` plus `[a-z].clarity.ms` as the individual-domain form. This contract uses the wildcard form consistently alongside the explicit `www.clarity.ms` host and `c.bing.com`.

## Domain Reference

### Always Included

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `self` | script_src, connect_src, img_src, style_src, frame_src | Same-origin resources |

### GTM Container

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.googletagmanager.com` | script_src | GTM script loading |
| `https://www.googletagmanager.com` | connect_src | GTM beacon requests |
| `https://www.googletagmanager.com` | img_src | GTM pixel beacons |
| `https://www.googletagmanager.com` | style_src | GTM preview/debug badge stylesheet |
| `https://www.googletagmanager.com` | frame_src | GTM noscript iframe |

### GA4 Analytics

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.google-analytics.com` | connect_src | Analytics data |
| `https://analytics.google.com` | connect_src | Analytics data |
| `https://region1.google-analytics.com` | connect_src | Regional analytics data |
| `https://www.google-analytics.com` | img_src | Analytics beacons |
| `https://region1.google-analytics.com` | img_src | Regional analytics beacons |

### Microsoft Clarity

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.clarity.ms` | script_src | Clarity script |
| `https://*.clarity.ms` | script_src | Clarity load-balanced script |
| `https://c.bing.com` | script_src | Clarity support domain |
| `https://www.clarity.ms` | connect_src | Session data |
| `https://*.clarity.ms` | connect_src | Clarity load-balanced session data |
| `https://c.bing.com` | connect_src | Clarity support domain |
| `https://www.clarity.ms` | img_src | Clarity beacons |
| `https://*.clarity.ms` | img_src | Clarity load-balanced beacons |
| `https://c.bing.com` | img_src | Clarity support domain |

### Tamdoma First-Party Integrations

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://lens.tamdoma.ai` | script_src | Lens widget script |
| `https://lens.tamdoma.ai` | connect_src | Lens widget API calls |
| `*.pages.dev` | connect_src | Cloudflare Pages endpoints |
| `*.workers.dev` | connect_src | Lens Workers API backend |
| `*.workers.dev` | img_src | Lens image serving |

---

## Inline Scripts Note

GTM containers often require inline scripts. Build skills should handle this via:

1. **Nonces** (preferred): Add `nonce` attribute to inline scripts, include in CSP
2. **Hashes**: Compute hash of inline script, include in CSP
3. **unsafe-inline** (fallback): Less secure but simplest

The implementation guide will document this consideration.

---

## Validation

- [ ] Self included in all directives
- [ ] GTM domains added to every directive the GTM runtime uses
- [ ] GTM `style_src` includes the GTM origin for preview/debug badge stylesheets
- [ ] GA4 domains added to every directive the GA4 runtime uses
- [ ] Clarity domains added to every directive the Clarity runtime uses, if enabled
- [ ] Tamdoma first-party domains added (Lens, Workers, Pages)
- [ ] Notes included for inline script handling
