---
name: output/clarity-config
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Generates Clarity-specific configuration for analytics-config.yaml
  and implementation-guide.md when Clarity is enabled.
---

# Clarity Configuration

## Purpose

Generates all Clarity-specific configuration elements when Microsoft Clarity is enabled. This includes config file entries, GTM tag payload, and implementation guide content.

## When to Use

- Only when `clarity_enabled == true`
- After Clarity decision is made
- Part of output preparation

---

## Skip Conditions

```
IF clarity_enabled == false:
  Log: "Skipping Clarity configuration (disabled)"
  RETURN: clarity_config = null
```

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `clarity_enabled` | From decisions | Clarity status |
| `clarity_source` | From decisions | How decision was made |

---

## Process

### Step 1: Generate Config Entry

```yaml
# For analytics-config.yaml
analytics:
  clarity:
    enabled: true
    # NOTE: Project ID is configured in GTM as a Constant variable,
    # not via environment variable. See implementation-guide.md.
```

### Step 2: Load GTM Tag Payload

**Use canonical template:** `kit/gtm-templates/clarity-tag.json`

Do NOT duplicate the tag payload here. Load from the canonical source to prevent drift.

### Step 3: Generate Implementation Guide Section

```markdown
## Microsoft Clarity Setup

### Overview

Clarity is enabled for heatmaps and session recording. The Clarity tag fires via GTM.

### GTM Variable Configuration

Create a **Constant** variable in GTM:

| Setting | Value |
|---------|-------|
| Variable Name | `Clarity Project ID` |
| Variable Type | Constant |
| Value | Your Clarity project ID |

### Getting Your Clarity Project ID

1. Go to https://clarity.microsoft.com
2. Create a new project or select existing
3. Go to **Settings > Setup > Install tracking code**
4. Copy the project ID (alphanumeric string, e.g., "abc123xyz")

### Consent Mode (CRITICAL)

**Clarity does NOT automatically respect Consent Mode.** The GTM tag is configured with:

```json
"consentSettings": {
  "consentStatus": "required",
  "consentType": ["analytics_storage"]
}
```

This ensures Clarity only fires when `analytics_storage` consent is granted.

**Verification:**
1. Load site with consent denied
2. Open Network tab in DevTools
3. Clarity should make NO requests
4. Grant consent → Clarity should start

### Tag Configuration

The Clarity tag in `gtm-desired-state.json`:
- Type: Custom HTML
- Fires on: All Pages
- Consent: Required for `analytics_storage`
- Firing option: Once per page

### Troubleshooting

| Issue | Solution |
|-------|----------|
| Clarity not recording | Check GTM variable value |
| Recording without consent | Verify consentSettings in tag |
| Script blocked by CSP | Reconcile the emitted CSP from generated `security.csp_hints`; do not add one-off Clarity origins here |
```

### Step 4: Return Configuration

```
CLARITY_CONFIG_GENERATED
========================
Enabled: true
Source: {clarity_source}

--- CONFIG_YAML ---
analytics:
  clarity:
    enabled: true
--- END CONFIG_YAML ---

--- GTM_TAG ---
{JSON.stringify(clarity_tag, null, 2)}
--- END GTM_TAG ---

--- GUIDE_SECTION ---
{implementation_guide_section}
--- END GUIDE_SECTION ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `config_yaml` | object | Entry for analytics-config.yaml |
| `gtm_tag` | object | Custom HTML tag payload |
| `guide_section` | string | Implementation guide content |

---

## Critical Requirements

### Consent Gating

Clarity does NOT automatically respect Google Consent Mode. The GTM tag MUST have:

```json
"consentSettings": {
  "consentStatus": "required",
  "consentType": ["analytics_storage"]
}
```

Without this, Clarity will record sessions even when consent is denied.

### GTM Variable

Clarity project ID is stored in GTM (not environment variables) because:
1. Simplifies deployment (no env var management)
2. Keeps Clarity configuration within GTM
3. Easy to update without code changes

---

## Validation

- [ ] Skip if clarity_enabled == false
- [ ] Config entry generated
- [ ] GTM tag has consent settings
- [ ] Implementation guide section complete
- [ ] CSP hints noted
