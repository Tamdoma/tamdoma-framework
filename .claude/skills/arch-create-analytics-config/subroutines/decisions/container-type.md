---
name: decisions/container-type
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Determines container type (GTM vs GA4-direct) and generates
  container configuration for analytics-config.yaml.
---

# Container Type Decision

## Purpose

Determines the analytics container type and generates the container configuration. GTM is always preferred unless GA4-direct is explicitly requested.

## When to Use

- After `prep/analyze-requirements` completes
- Before generating analytics-config.yaml

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `container.type` | From analyze-requirements | Requested container type |
| `providers` | From analyze-requirements | Provider configuration |

---

## Process

### Step 1: Determine Container Type

```
IF container.type == "ga4-direct":
  # User explicitly requested GA4-direct
  container_type = "ga4-direct"
  Log: "Container: GA4 Direct (user override)"
  Log: "WARNING: GA4-direct limits flexibility. GTM recommended for production."
ELSE:
  # Default to GTM (recommended)
  container_type = "gtm"
  Log: "Container: GTM (recommended)"
```

### Step 2: Validate Provider Compatibility

```
# GTM container requires GTM provider enabled
IF container_type == "gtm" AND providers.gtm == false:
  Log: "WARNING: GTM container requested but GTM provider disabled. Enabling GTM."
  providers.gtm = true

# GA4-direct cannot use GTM features
IF container_type == "ga4-direct":
  IF providers.clarity == true:
    HALT: INVALID_CONFIG: Clarity requires GTM container. Cannot use ga4-direct with Clarity.
```

### Step 3: Generate Container Config

**For GTM:**
```yaml
container:
  type: gtm
  public_env:
    container_id: PUBLIC_GTM_CONTAINER_ID
  load:
    strategy: async
    inject: head
```

**For GA4-direct:**
```yaml
container:
  type: ga4-direct
  public_env:
    measurement_id: PUBLIC_GA4_MEASUREMENT_ID
  load:
    strategy: async
    inject: head
```

### Step 4: Determine Environment Variable Names

```
IF container_type == "gtm":
  container_id_env = "PUBLIC_GTM_CONTAINER_ID"
  measurement_id_env = "PUBLIC_GA4_MEASUREMENT_ID"
ELSE:
  container_id_env = null  # Not used for ga4-direct
  measurement_id_env = "PUBLIC_GA4_MEASUREMENT_ID"
```

### Step 5: Return Configuration

```
CONTAINER_DECISION
==================
Type: {container_type}
Strategy: async
Inject: head

--- CONTAINER_CONFIG ---
type: {container_type}
public_env:
  container_id: {container_id_env}
  measurement_id: {measurement_id_env}
load:
  strategy: async
  inject: head
--- END CONTAINER_CONFIG ---

--- ENV_VARS ---
{container_id_env}: "GTM-XXXXXXX"  # Placeholder for .env.example
{measurement_id_env}: "G-XXXXXXXXXX"  # Placeholder for .env.example
--- END ENV_VARS ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `container.type` | enum | "gtm" or "ga4-direct" |
| `container.public_env.container_id` | string | Env var name for GTM ID |
| `container.public_env.measurement_id` | string | Env var name for GA4 ID |
| `container.load.strategy` | enum | "async" (always) |
| `container.load.inject` | enum | "head" (always) |

---

## GTM vs GA4-Direct Comparison

| Feature | GTM | GA4-Direct |
|---------|-----|------------|
| Flexibility | High (no code deploys for changes) | Low (requires code changes) |
| Clarity Support | Yes | No |
| Custom Tags | Yes | No |
| Consent Mode | Full support | Basic support |
| Debugging | GTM Preview Mode | Browser DevTools only |
| Recommended | Yes | Only for minimal setups |

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `INVALID_CONFIG` | GA4-direct + Clarity | `HALT: INVALID_CONFIG: Clarity requires GTM...` |

---

## Validation

- [ ] Container type is valid enum
- [ ] Load strategy is "async"
- [ ] Load inject is "head"
- [ ] Environment variable names follow pattern
- [ ] Provider compatibility validated
