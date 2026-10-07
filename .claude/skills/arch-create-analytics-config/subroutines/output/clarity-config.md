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

## Skip Conditions

```
IF clarity_enabled == false:
  Log: "Skipping Clarity configuration (disabled)"
  RETURN: clarity_config = null
```

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `clarity_enabled` | From decisions | Clarity status |
| `clarity_source` | From decisions | How decision was made |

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

### Declined GTM Import Path

Before generation, supply both public IDs:

- `ga4.measurement_id` in `/.spec/shared/business/integrations/google-analytics.yaml`
- `analytics_requirements.clarity.project_id`

The deterministic serializer writes the populated **const - Clarity Project ID**
Constant into `gtm-container-import.json`. It HALTs before writing the import if
either required value is empty; this route never emits an empty Constant.

### Credentialed API / Manual Setup Path

After the credentialed API deployment, create a **Constant** variable in GTM:

| Setting | Value |
|---------|-------|
| Variable Name | `const - Clarity Project ID` |
| Variable Type | Constant |
| Value | Your Clarity project ID |

### Getting Your Clarity Project ID

1. Go to https://clarity.microsoft.com
2. Create a new project or select existing
3. Go to **Settings > Setup > Install tracking code**
4. Copy the project ID (alphanumeric string, e.g., "abc123xyz")

### Consent Mode (required)

**Clarity does not automatically respect Consent Mode.** The canonical tag at
`kit/gtm-templates/clarity-tag.json` must satisfy the representation-neutral
consent requirement in `kit/contracts.md` `### GTM Tag Requirements`: consent is
required for `analytics_storage`.

This ensures Clarity only fires when `analytics_storage` consent is granted.

**Verification:**
1. Load site with consent denied
2. Open Network tab in DevTools
3. Clarity should make no requests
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
| Script blocked by CSP | Reconcile the emitted CSP from generated `security.csp_contributions`; do not add one-off Clarity origins here |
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

## Output

| Field | Type | Description |
|-------|------|-------------|
| `config_yaml` | object | Entry for analytics-config.yaml |
| `gtm_tag` | object | Custom HTML tag payload |
| `guide_section` | string | Implementation guide content |

## Requirements

### Consent Gating

Clarity does not automatically respect Google Consent Mode. Load the canonical
`kit/gtm-templates/clarity-tag.json` and verify it satisfies
`kit/contracts.md` `### GTM Tag Requirements`: consent is required for
`analytics_storage`. Do not duplicate a consumer-specific encoding here.

Without this, Clarity will record sessions even when consent is denied.

### GTM Variable

Clarity project ID is stored in GTM (not environment variables). The declined
import route populates the Constant before generation; the credentialed API
route retains the post-deployment manual Constant step. This placement:
1. Simplifies deployment (no env var management)
2. Keeps Clarity configuration within GTM
3. Easy to update without code changes

## Validation

- [ ] Skip if clarity_enabled == false
- [ ] Config entry generated
- [ ] GTM tag has consent settings
- [ ] Implementation guide section complete
- [ ] CSP hints noted
