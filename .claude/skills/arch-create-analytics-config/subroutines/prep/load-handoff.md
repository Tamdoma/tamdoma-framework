---
name: prep/load-handoff
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Loads and validates handoff JSON from $ARGUMENTS.
  Extracts inputs and output paths for downstream processing.
  BLOCKING: Must execute before any other work.
inputs:
  required:
    - key: handoff_path
      type: path
      description: "Path to handoff JSON file (from $ARGUMENTS)"
outputs:
  - key: project_slug
    type: string
    description: "Project identifier"
  - key: client_name
    type: string
    description: "Display name for GTM/GA4"
  - key: website_url
    type: string
    description: "Website URL for data stream"
  - key: timezone
    type: string
    description: "GA4 property timezone"
  - key: mode
    type: enum
    description: "Execution mode ('plan' or 'apply')"
  - key: goals
    type: array
    description: "Goal definitions"
  - key: ecommerce_platform
    type: enum
    description: "E-commerce platform for implementation hints"
  - key: analytics_requirements
    type: object
    description: "Provider and consent requirements (or null to derive)"
  - key: log_path
    type: path
    description: "Where to write execution log"
  - key: deliverable_dir
    type: path
    description: "Where to write deliverables"
---

# Load Handoff

## Purpose

Parses the handoff JSON file, validates its schema, and extracts all inputs and output paths. This is the BLOCKING first step - no other work proceeds until handoff is successfully loaded.

## When to Use

- Always first step in skill execution
- Dispatcher calls this before any other subroutine

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `$ARGUMENTS` | Skill invocation | Path to handoff JSON file |

---

## Process

### Step 1: Validate Arguments

```
IF $ARGUMENTS is empty OR null:
  HALT: MISSING_INPUT: [handoff_path]
```

### Step 2: Read Handoff File

```
handoff = Read($ARGUMENTS)

IF file not found OR read error:
  HALT: HANDOFF_NOT_FOUND: {$ARGUMENTS}
```

### Step 3: Validate Schema

```
IF handoff.$schema != "handoff-v1":
  HALT: INVALID_HANDOFF: Expected $schema "handoff-v1", got "{handoff.$schema}"
```

### Step 4: Extract Required Inputs

```yaml
# Required inputs (HALT if missing)
project_slug: handoff.inputs.project_slug

IF project_slug is missing:
  HALT: MISSING_INPUT: [project_slug]

# Optional input (derive if missing)
analytics_requirements: handoff.inputs.analytics_requirements

IF analytics_requirements is missing OR empty:
  SET analytics_requirements = null
  Log: "analytics_requirements not provided; will derive from /.spec/shared/business/goals/conversion.md"
```

### Step 5: Extract Optional Inputs

```yaml
# Optional inputs (use defaults if missing)
client_name: handoff.inputs.client_name OR project_slug
website_url: handoff.inputs.website_url OR null
timezone: handoff.inputs.timezone OR "America/Los_Angeles"
goals: handoff.inputs.goals OR []
mode: handoff.inputs.mode OR "plan"
ecommerce_platform: handoff.inputs.ecommerce_platform OR "custom"
subroutine: handoff.inputs.subroutine OR null
```

### Step 6: Extract Output Paths

```yaml
# Required output paths
log_path: handoff.outputs.log_path
deliverable_dir: handoff.outputs.deliverable_dir

IF log_path is missing:
  HALT: MISSING_OUTPUT_PATH: [log_path]

IF deliverable_dir is missing:
  HALT: MISSING_OUTPUT_PATH: [deliverable_dir]
```

### Step 7: Validate Mode

```
IF mode not in ["plan", "apply"]:
  HALT: INVALID_MODE: mode must be "plan" or "apply", got "{mode}"
```

### Step 8: Return Extracted Data

```
HANDOFF_LOADED
==============
Project: {project_slug}
Mode: {mode}
Goals: {goals.length}
Output: {deliverable_dir}
Log: {log_path}

--- INPUTS ---
project_slug: {project_slug}
client_name: {client_name}
website_url: {website_url}
timezone: {timezone}
mode: {mode}
ecommerce_platform: {ecommerce_platform}
goals_count: {goals.length}
subroutine: {subroutine}
--- END INPUTS ---

--- ANALYTICS_REQUIREMENTS ---
IF analytics_requirements is null:
  "(not provided; will derive from /.spec/shared/business/goals/conversion.md)"
ELSE:
  {JSON.stringify(analytics_requirements, null, 2)}
--- END ANALYTICS_REQUIREMENTS ---

--- GOALS ---
{JSON.stringify(goals, null, 2)}
--- END GOALS ---

--- OUTPUT_PATHS ---
log_path: {log_path}
deliverable_dir: {deliverable_dir}
--- END OUTPUT_PATHS ---
```

---

## Output

Returns extracted handoff data for use by subsequent subroutines:

| Field | Type | Description |
|-------|------|-------------|
| `project_slug` | string | Project identifier |
| `client_name` | string | Display name for GTM/GA4 |
| `website_url` | string | Website URL for data stream |
| `timezone` | string | GA4 property timezone |
| `mode` | enum | "plan" or "apply" |
| `goals` | array | Goal definitions |
| `ecommerce_platform` | enum | Platform for implementation hints |
| `analytics_requirements` | object | Provider and consent requirements |
| `log_path` | path | Where to write execution log |
| `deliverable_dir` | path | Where to write deliverables |

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_INPUT` | $ARGUMENTS empty | `HALT: MISSING_INPUT: [handoff_path]` |
| `HANDOFF_NOT_FOUND` | File doesn't exist | `HALT: HANDOFF_NOT_FOUND: {path}` |
| `INVALID_HANDOFF` | Wrong schema | `HALT: INVALID_HANDOFF: Expected $schema...` |
| `MISSING_INPUT` | Required field missing | `HALT: MISSING_INPUT: [field_list]` |
| `MISSING_OUTPUT_PATH` | Output path missing | `HALT: MISSING_OUTPUT_PATH: [field]` |
| `INVALID_MODE` | Mode not plan/apply | `HALT: INVALID_MODE: ...` |

---

## Validation

- [ ] $ARGUMENTS provided and non-empty
- [ ] Handoff file exists and readable
- [ ] Schema is `handoff-v1`
- [ ] `project_slug` present
- [ ] `analytics_requirements` present OR null (will derive)
- [ ] `log_path` present
- [ ] `deliverable_dir` present
- [ ] `mode` is valid enum value
