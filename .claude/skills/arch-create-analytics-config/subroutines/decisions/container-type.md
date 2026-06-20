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
  public_id_sink:
    path: src/data/analytics.public.json
    key: gtm_container_id
  load:
    strategy: async
    inject: head
```

**For GA4-direct:**
```yaml
container:
  type: ga4-direct
  public_id_sink:
    path: src/data/analytics.public.json
    key: ga4_measurement_id
  load:
    strategy: async
    inject: head
```

### Step 4: Determine Public ID Sink

```
IF container_type == "gtm":
  analytics_public_id_key = "gtm_container_id"
ELSE:
  analytics_public_id_key = "ga4_measurement_id"

analytics_public_id_sink_path = "src/data/analytics.public.json"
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
public_id_sink:
  path: src/data/analytics.public.json
  key: {analytics_public_id_key}
load:
  strategy: async
  inject: head
--- END CONTAINER_CONFIG ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `container.type` | enum | "gtm" or "ga4-direct" |
| `container.public_id_sink.path` | string | Committed public ID JSON path (`src/data/analytics.public.json`) |
| `container.public_id_sink.key` | string | Provider-specific public ID key (`gtm_container_id` or `ga4_measurement_id`) |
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
- [ ] Public ID sink path/key matches the selected provider
- [ ] Provider compatibility validated
