---
name: planning/generate-desired-state
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Generates gtm-desired-state.json with all triggers, tags, and variables.
  Uses goal-to-gtm mapping for deterministic transformation.
---

# Generate Desired State

## Purpose

Generates the `gtm-desired-state.json` file containing all GTM resources that will be created. This file is produced in both `plan` and `apply` modes. Trigger references stay placeholders here; `scripts/serialize-gtm-import.js` resolves them in the import file.

## When to Use

- After goals are processed via `_shared/mapping/goal-to-gtm`
- After Clarity decision is made
- Before writing deliverables

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `goals` | From analyze-requirements | Goal definitions derived from conversion.md |
| `measurement_id` | From the committed sink or declined-branch `integrations.ga4_measurement_id` | GA4 measurement ID |
| `clarity_enabled` | From decisions | Clarity status |
| `clarity_project_id` | From normalized `analytics_requirements.clarity.project_id` | Non-secret Clarity project ID for declined GTM imports |
| `gtm_container_public_id` | From `integrations.gtm_container_public_id` | Operator-supplied container id for declined GTM imports |
| `decision` | From check-credentials | Apply election |
| `container.type` | From container decision | `gtm` or `ga4-direct` |
| `mode` | From load-handoff | plan or apply |
| `project_slug` | From load-handoff | Project identifier |

## Offer rule (offer_slug bound)

When `offer_slug` is bound, the Step 1 mapping emits offer-scoped resources under this rule. Single source: `scripts/gtm-import-rules.js` (`SHARED_RESOURCE_NAMES`, `OFFER_NAME_SUFFIX`, `offerPathRegex`, `isOfferResource`).

- Shared base is exactly `SHARED_RESOURCE_NAMES`: `GA4 - Config`, `Pageview - All Pages`, `dlv - variant`. Shared resources carry `scope: shared`; all other resources carry `scope: offer` and their name ends with ` - <offer_slug>`.
- Every non-shared trigger carries a `{{Page Path}}` matches-regex (`matchRegex`) condition `^/<offer_slug>(/|$)`.
- Every offer event tag carries event parameters `offer_slug` and `variant`.

## Process

### Step 1: Invoke Goal-to-GTM Mapping

```
Invoke subroutine: _shared/mapping/goal-to-gtm
  goals: {goals}
  measurement_id: {measurement_id}

Parse result to extract:
  - triggers[]
  - tags[]
  - conversions[]
  - variables[]

Log: "Goal mapping complete"
Log: "Triggers: {triggers.length}"
Log: "Tags: {tags.length}"
Log: "Conversions: {conversions.length}"
Log: "Variables: {variables.length}"
```

### Step 2: Add Clarity Tag (If Enabled)

```
IF clarity_enabled:
  # Load Clarity tag template
  clarity_tag = Read("kit/gtm-templates/clarity-tag.json")

  # Add to tags array
  tags.push(clarity_tag)

  Log: "Added Clarity Custom HTML tag"
```

### Step 3: Assign Trigger References

```
# Ensure each trigger has a trigger_ref for reliable resolution
trigger_refs = {}

FOR index, trigger in triggers:
  IF trigger.name == "Pageview - All Pages":
    trigger._trigger_ref = "all_pages"
  ELSE:
    trigger._trigger_ref = "goal_{index}"

  trigger_refs[trigger._trigger_ref] = {
    name: trigger.name,
    index: index
  }

Log: "Trigger references assigned: {Object.keys(trigger_refs).length}"
```

### Step 4: Validate Tag Firing References

```
FOR each tag in tags:
  FOR each triggerId in tag.firingTriggerId:
    IF triggerId matches "__TRIGGER_REF__*__":
      ref = extract ref from triggerId
      IF ref not in trigger_refs:
        HALT: INVALID_TRIGGER_REF: Tag "{tag.name}" references unknown trigger ref "{ref}"

Log: "Tag firing references validated"
```

### Step 5: Build Desired State Object

For the declined GTM branch only, build the import fidelity carrier before the
desired-state object:

```json
IF mode == "apply" AND decision == "declined" AND container.type == "gtm":
  import_requirements = {
    "applicable": true,
    "clarity_enabled": clarity_enabled,
    "clarity_project_id": clarity_project_id,
    "public_id": gtm_container_public_id
  }
ELSE:
  import_requirements = omitted
```

```json
desired_state = {
  "$schema": "gtm-desired-state-v1",
  "generated": "{ISO timestamp}",
  "project_slug": "{project_slug}",
  "mode": "{mode}",
  "measurement_id": "{measurement_id}",

  "triggers": triggers,
  "tags": tags,
  "variables": variables,
  "conversions": conversions,

  "_metadata": {
    "goals_processed": goals.length,
    "clarity_enabled": clarity_enabled,
    "trigger_refs": trigger_refs,
    "import_requirements": import_requirements  // omitted outside the declined GTM branch
  }
}
```

### Step 6: Return Desired State

```
DESIRED_STATE_GENERATED
=======================
Triggers: {triggers.length}
Tags: {tags.length}
Variables: {variables.length}
Conversions: {conversions.length}
Clarity: {clarity_enabled}

--- DESIRED_STATE ---
{JSON.stringify(desired_state, null, 2)}
--- END DESIRED_STATE ---
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `desired_state` | object | Complete GTM desired state |
| `triggers` | array | GTM trigger payloads |
| `tags` | array | GTM tag payloads |
| `variables` | array | GTM variable payloads |
| `conversions` | array | Events to mark as conversions |

## Trigger Reference System

### Purpose

Trigger references (`__TRIGGER_REF__*__`) allow tags to reference triggers without knowing actual GTM trigger IDs.

### Reference Values

| Reference | Meaning |
|-----------|---------|
| `__TRIGGER_REF__all_pages__` | All Pages trigger |
| `__TRIGGER_REF__goal_0__` | First goal's trigger |
| `__TRIGGER_REF__goal_N__` | Nth goal's trigger (0-indexed) |

### Resolution

- **Desired state**: References remain as placeholders
- **Import file**: `scripts/serialize-gtm-import.js` resolves them to trigger IDs

## Desired State Structure

```json
{
  "$schema": "gtm-desired-state-v1",
  "generated": "2026-01-31T12:00:00Z",
  "project_slug": "my-project",
  "mode": "plan",
  "measurement_id": "G-REAL123456",

  "triggers": [
    {
      "name": "Pageview - All Pages",
      "type": "pageview",
      "_trigger_ref": "all_pages"
    },
    {
      "name": "Dom Ready - Thank You - Contact Form",
      "type": "domReady",
      "_trigger_ref": "goal_0",
      "filter": [
        {
          "type": "matchRegex",
          "parameter": [
            {"type": "template", "key": "arg0", "value": "{{Page Path}}"},
            {"type": "template", "key": "arg1", "value": "^/thank-you/?$"}
          ]
        },
        {
          "type": "contains",
          "parameter": [
            {"type": "template", "key": "arg0", "value": "{{Page URL}}"},
            {"type": "template", "key": "arg1", "value": "form="}
          ]
        }
      ]
    }
  ],

  "tags": [
    {
      "name": "GA4 - Config",
      "type": "dest_ga",
      "parameter": [...],
      "firingTriggerId": ["__TRIGGER_REF__all_pages__"]
    },
    {
      "name": "GA4 - generate_lead",
      "type": "gaawe",
      "parameter": [...],
      "firingTriggerId": ["__TRIGGER_REF__goal_0__"]
    }
  ],

  "variables": [...],
  "conversions": ["generate_lead", "purchase"]
}
```

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `INVALID_TRIGGER_REF` | Unknown trigger ref | `HALT: INVALID_TRIGGER_REF: ...` |
| Mapping errors | From goal-to-gtm | Propagated from mapping |

## Validation

- [ ] All goals processed
- [ ] Pageview - All Pages trigger present
- [ ] GA4 - Config tag present
- [ ] All trigger references valid
- [ ] Clarity tag added if enabled
- [ ] Desired state JSON valid
