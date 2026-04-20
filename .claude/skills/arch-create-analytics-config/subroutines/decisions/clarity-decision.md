---
name: decisions/clarity-decision
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Determines whether Microsoft Clarity should be enabled.
  Asks user interactively when not explicitly set in handoff.
---

# Clarity Decision

## Purpose

Determines if Microsoft Clarity (heatmaps + session recording) should be enabled. Only asks the user when Clarity is not explicitly configured in the handoff.

## When to Use

- After `prep/analyze-requirements` completes
- Before generating GTM configuration

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `providers.clarity` | From analyze-requirements | true/false/undefined |
| `container.type` | From analyze-requirements | Container type |

---

## Process

### Step 1: Check Explicit Configuration

```
IF providers.clarity == true:
  clarity_enabled = true
  clarity_source = "handoff"
  Log: "Clarity enabled via handoff (explicit: true)"
  SKIP to Step 3

ELSE IF providers.clarity == false:
  clarity_enabled = false
  clarity_source = "handoff"
  Log: "Clarity disabled via handoff (explicit: false)"
  SKIP to Step 3
```

### Step 2: Ask User (Interactive)

**Only reached if `providers.clarity` is undefined/missing.**

```
Use AskUserQuestion:
  Question: "Do you want Microsoft Clarity for heatmap and session recording?"
  Header: "Clarity"
  Options:
    - Label: "Yes (Recommended)"
      Description: "Enables Clarity via GTM for UX insights - see where users click, scroll, and interact"
    - Label: "No"
      Description: "Skip Clarity, only GA4 tracking"

IF user selects "Yes (Recommended)":
  clarity_enabled = true
  clarity_source = "user"
  Log: "Clarity enabled via user selection"

ELSE:
  clarity_enabled = false
  clarity_source = "user"
  Log: "Clarity disabled via user selection"
```

### Step 3: Validate GTM Requirement

```
IF clarity_enabled == true AND container.type != "gtm":
  HALT: INVALID_CONFIG: Clarity requires GTM container. Set container.type to "gtm" or disable Clarity.
```

### Step 4: Return Decision

```
CLARITY_DECISION
================
Enabled: {clarity_enabled}
Source: {clarity_source}
Container: {container.type}

--- CLARITY_CONFIG ---
enabled: {clarity_enabled}
source: {clarity_source}
requires_gtm_variable: {clarity_enabled}
csp_additions:
  script_src: ["https://www.clarity.ms"]
  connect_src: ["https://www.clarity.ms"]
--- END CLARITY_CONFIG ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `clarity_enabled` | boolean | Whether Clarity is enabled |
| `clarity_source` | enum | "handoff" or "user" |
| `requires_gtm_variable` | boolean | Need to document GTM variable setup |
| `csp_additions` | object | CSP hints to add if enabled |

---

## Downstream Effects

When `clarity_enabled == true`:

1. **gtm-desired-state.json**: Include Clarity Custom HTML tag
2. **analytics-config.yaml**: Set `analytics.clarity.enabled: true`
3. **security.csp_hints**: Add `https://www.clarity.ms` to script_src and connect_src
4. **implementation-guide.md**: Include Clarity setup section with GTM variable instructions

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `INVALID_CONFIG` | Clarity + non-GTM | `HALT: INVALID_CONFIG: Clarity requires GTM container...` |

---

## Validation

- [ ] Decision made (not left undefined)
- [ ] Source recorded (handoff or user)
- [ ] GTM requirement validated if enabled
- [ ] CSP additions prepared if enabled
