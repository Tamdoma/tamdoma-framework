---
name: planning/plan-summary
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Generates human-readable plan summary for plan mode output.
  Shows what would be created without making API calls.
---

# Plan Summary

## Purpose

Generates a human-readable summary of what would be created in apply mode. This summary helps users understand the planned configuration before committing to API calls.

## When to Use

- When `mode=plan`
- After desired state is generated
- Before writing deliverables

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `desired_state` | From generate-desired-state | Complete desired state |
| `config` | From analyze-requirements | Configuration decisions |
| `clarity_enabled` | From decisions | Clarity status |
| `goals` | From load-handoff | Original goal definitions |

---

## Process

### Step 1: Count Resources

```
trigger_count = desired_state.triggers.length
tag_count = desired_state.tags.length
variable_count = desired_state.variables.length
conversion_count = desired_state.conversions.length

Log: "Resource counts:"
Log: "  Triggers: {trigger_count}"
Log: "  Tags: {tag_count}"
Log: "  Variables: {variable_count}"
Log: "  Conversions: {conversion_count}"
```

### Step 2: Categorize Tags

```
config_tags = desired_state.tags.filter(t => t.type == "gaawc")
event_tags = desired_state.tags.filter(t => t.type == "gaawe")
html_tags = desired_state.tags.filter(t => t.type == "html")

Log: "Tag breakdown:"
Log: "  GA4 Config: {config_tags.length}"
Log: "  GA4 Events: {event_tags.length}"
Log: "  Custom HTML: {html_tags.length}"
```

### Step 3: List Goals Mapped

```
goal_summary = []

FOR each goal in goals:
  mapping = {
    name: goal.name,
    type: goal.goal_type,
    event: lookup_ga4_event(goal.goal_type),
    is_conversion: is_conversion(goal)
  }
  goal_summary.push(mapping)

Log: "Goals mapped: {goal_summary.length}"
```

### Step 4: Generate Summary

```
PLAN_SUMMARY
============

## What Would Be Created

### GTM Container Resources

| Resource Type | Count |
|---------------|-------|
| Triggers | {trigger_count} |
| Tags | {tag_count} |
| Variables | {variable_count} |

### GA4 Configuration

| Setting | Value |
|---------|-------|
| Measurement ID | {measurement_id} (from resolved public ID sink) |
| Conversions to Mark | {conversion_count} |

### Goals Mapped

| Goal | Type | GA4 Event | Conversion |
|------|------|-----------|------------|
{FOR each g in goal_summary:}
| {g.name} | {g.type} | {g.event} | {g.is_conversion ? "Yes" : "No"} |
{END FOR}

### Triggers to Create

{FOR each trigger in desired_state.triggers:}
- **{trigger.name}** ({trigger.type})
{END FOR}

### Tags to Create

{FOR each tag in desired_state.tags:}
- **{tag.name}** ({tag.type})
{END FOR}

### Additional Features

- Clarity: {clarity_enabled ? "Enabled (Custom HTML tag)" : "Disabled"}
- Consent Mode: {config.consent.mode} (default: {config.consent.default})
- SPA Tracking: {config.tracking.spa_mode ? "Enabled" : "Disabled"}

---

## Next Steps

To create these resources, run the skill with `mode: apply`:

```yaml
inputs:
  mode: apply
  # ... other inputs
```

**Requirements for apply mode:**
- OAuth credentials configured (GOOGLE_OAUTH_*)
- Integrations config at /.spec/shared/business/integrations/google-analytics.yaml
- GTM and GA4 parent account IDs

---

## Review Checklist

Before applying:
- [ ] Goal mappings correct
- [ ] Conversion events identified
- [ ] Consent mode appropriate for target regions
- [ ] CSP hints noted for build skill
```

### Step 5: Return Summary

```
--- PLAN_SUMMARY ---
{summary_content}
--- END PLAN_SUMMARY ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `summary` | string | Human-readable plan summary |
| `resource_counts` | object | Counts of each resource type |
| `goal_mappings` | array | Goal to event mappings |

---

## Plan vs Apply Comparison

| Aspect | Plan Mode | Apply Mode |
|--------|-----------|------------|
| API calls | None | All resources created |
| Trigger IDs | `__TRIGGER_REF__*__` | Real IDs |
| outputs.json | Not created | Created with real IDs |
| Reversible | Yes (no changes made) | No (resources created) |

---

## Validation

- [ ] All resources counted
- [ ] Goals summarized
- [ ] Features listed
- [ ] Next steps included
- [ ] Review checklist provided
