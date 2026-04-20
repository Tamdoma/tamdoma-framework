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
```

### Step 2: Add GTM Domains

```
IF container.type == "gtm":
  csp_hints.script_src.push("https://www.googletagmanager.com")

  Log: "Added GTM to script_src"
```

### Step 3: Add GA4 Domains

```
# GA4 is always enabled, add analytics domains
csp_hints.connect_src.push("https://www.google-analytics.com")
csp_hints.connect_src.push("https://analytics.google.com")

# GA4 may load images for debugging
csp_hints.img_src.push("https://www.google-analytics.com")

Log: "Added GA4 analytics domains"
```

### Step 4: Add Clarity Domains (If Enabled)

```
IF clarity_enabled:
  csp_hints.script_src.push("https://www.clarity.ms")
  csp_hints.connect_src.push("https://www.clarity.ms")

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
--- END CSP_HINTS ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `csp_hints.script_src` | array | Domains for script-src directive |
| `csp_hints.connect_src` | array | Domains for connect-src directive |
| `csp_hints.img_src` | array | Domains for img-src directive |
| `csp_hints._notes` | object | Implementation notes |

---

## Domain Reference

### Always Included

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `self` | All | Same-origin resources |

### GTM Container

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.googletagmanager.com` | script_src | GTM script loading |

### GA4 Analytics

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.google-analytics.com` | connect_src | Analytics data |
| `https://analytics.google.com` | connect_src | Analytics data |
| `https://www.google-analytics.com` | img_src | Debug beacons |

### Microsoft Clarity

| Domain | Directive | Purpose |
|--------|-----------|---------|
| `https://www.clarity.ms` | script_src | Clarity script |
| `https://www.clarity.ms` | connect_src | Session data |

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
- [ ] GTM domains added for GTM containers
- [ ] GA4 domains always added
- [ ] Clarity domains added if enabled
- [ ] Tamdoma first-party domains added (Lens, Workers, Pages)
- [ ] Notes included for inline script handling
