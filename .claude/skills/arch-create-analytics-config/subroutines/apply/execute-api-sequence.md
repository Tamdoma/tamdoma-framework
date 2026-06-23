---
name: apply/execute-api-sequence
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Executes the API call sequence: Variables → Triggers → Tags → Conversions → Publish.
  Single subroutine for tightly-coupled operations with dependencies.
inputs:
  required:
    - key: desired_state
      type: object
      description: "GTM payloads from generate-desired-state (variables, triggers, tags, conversions)"
    - key: workspace_path
      type: string
      description: "GTM workspace path from workspace-resolver"
    - key: container_path
      type: string
      description: "GTM container path from container creation"
  optional:
    - key: property_name
      type: string
      description: "GA4 property path from property creation (needed for marking conversions)"
outputs:
  - key: created_resources
    type: object
    description: "All created resource IDs (variables, triggers, tags, conversions)"
  - key: trigger_id_map
    type: object
    description: "Mapping of trigger_ref to actual GTM trigger ID"
  - key: published_version
    type: string
    description: "Published container version ID"
  - key: previous_version
    type: string
    description: "Previous container version ID"
  - key: api_log
    type: array
    description: "Full API call log with operation, status, and response details"
---

# Execute API Sequence

## Purpose

Executes the full API sequence to create GTM resources and publish the container. These operations are tightly coupled (triggers must exist before tags, tags before publish) so they're kept in a single subroutine.

## When to Use

- Only when `mode=apply` AND `api_mode=enabled`
- After desired state is generated
- After workspace is resolved

---

## Skip Conditions

```
IF mode == "plan":
  Log: "Skipping API execution (plan mode)"
  RETURN: api_results = null

IF api_mode == "disabled":
  Log: "Skipping API execution (API disabled)"
  RETURN: api_results = null
```

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `desired_state` | From generate-desired-state | GTM payloads |
| `workspace_path` | From workspace-resolver | GTM workspace path |
| `container_path` | From container creation | GTM container path |
| `property_name` | From GA4 property creation | GA4 property path |

---

## Process

### Step 1: Initialize Tracking

```
api_log = []
created_resources = {
  variables: [],
  triggers: [],
  tags: [],
  conversions: []
}
trigger_id_map = {}  # trigger_ref → actual GTM trigger ID
```

### Step 1b: List Existing Resources (Idempotency)

`execute-api-sequence` is create-only and HALTs mid-sequence on any create
failure. On a retry-after-HALT — or a configure-existing run against an operator
container — some resources may already exist. Creating them again would mint
duplicates. List existing workspace resources once, up front, so every create
step can match-by-exact-name and skip.

```
Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {workspace_path}/variables
  method: GET
existing_variables = response.variable OR []

Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {workspace_path}/triggers
  method: GET
existing_triggers = response.trigger OR []

Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {workspace_path}/tags
  method: GET
existing_tags = response.tag OR []
```

**create_or_skip(kind, name, existing[]) idempotency rule** — applied before
each create below:

```
matches = existing.filter(r => r.name == name)   # EXACT name match only

IF matches.length > 1:
  HALT: AMBIGUOUS_EXISTING_{KIND}: {matches.length} existing {kind} named "{name}" ({matches.map(m => m.*Id).join(', ')}); cannot safely reuse

IF matches.length == 1:
  Log: "Reusing existing {kind}: {name} (ID: {matches[0].*Id})"
  RETURN { reused: true, id: matches[0].*Id }    # SKIP create

# matches.length == 0
RETURN { reused: false }                          # proceed to create
```

Names are the desired-state names (e.g. "All Pages - Tamdoma", "GA4
Configuration"), which are stable Tamdoma-managed identifiers. Update-in-place of
an existing resource is out of scope: reuse the exact-name match as-is, never
edit it.

### Step 2: Create Variables

```
IF desired_state.variables.length > 0:
  Log: "Creating {desired_state.variables.length} variables..."

  FOR each variable in desired_state.variables:
    check = create_or_skip("variable", variable.name, existing_variables)
    IF check.reused:
      created_resources.variables.push({ id: check.id, name: variable.name })
      api_log.push({ operation: "Reuse Variable", name: variable.name, status: "SKIPPED", response_id: check.id })
      CONTINUE

    Invoke subroutine: _shared/connectors/gtm-api
      endpoint: {workspace_path}/variables
      method: POST
      body: variable

    api_log.push({
      operation: "Create Variable",
      endpoint: "{workspace_path}/variables",
      name: variable.name,
      status: "SUCCESS",
      response_id: response.variableId
    })

    created_resources.variables.push({
      id: response.variableId,
      name: variable.name
    })

    Log: "Created variable: {variable.name} (ID: {response.variableId})"

ELSE:
  Log: "No variables to create"
```

### Step 3: Create Triggers

```
Log: "Creating {desired_state.triggers.length} triggers..."

FOR each trigger in desired_state.triggers:
  check = create_or_skip("trigger", trigger.name, existing_triggers)
  IF check.reused:
    trigger_id = check.id
    IF trigger._trigger_ref:
      trigger_id_map[trigger._trigger_ref] = trigger_id
    created_resources.triggers.push({ id: trigger_id, name: trigger.name, trigger_ref: trigger._trigger_ref })
    api_log.push({ operation: "Reuse Trigger", name: trigger.name, status: "SKIPPED", response_id: trigger_id, trigger_ref: trigger._trigger_ref })
    CONTINUE

  Invoke subroutine: _shared/connectors/gtm-api
    endpoint: {workspace_path}/triggers
    method: POST
    body: trigger (without _trigger_ref field)

  trigger_id = response.triggerId

  # Map trigger_ref to actual ID
  IF trigger._trigger_ref:
    trigger_id_map[trigger._trigger_ref] = trigger_id

  api_log.push({
    operation: "Create Trigger",
    endpoint: "{workspace_path}/triggers",
    name: trigger.name,
    status: "SUCCESS",
    response_id: trigger_id,
    trigger_ref: trigger._trigger_ref
  })

  created_resources.triggers.push({
    id: trigger_id,
    name: trigger.name,
    trigger_ref: trigger._trigger_ref
  })

  Log: "Created trigger: {trigger.name} (ID: {trigger_id}, ref: {trigger._trigger_ref})"

Log: "Trigger ID map: {JSON.stringify(trigger_id_map)}"
```

### Step 4: Resolve Trigger References in Tags

```
Log: "Resolving trigger references in {desired_state.tags.length} tags..."

FOR each tag in desired_state.tags:
  resolved_firing_ids = []

  FOR each trigger_id in tag.firingTriggerId:
    IF trigger_id matches "__TRIGGER_REF__(.+)__":
      ref = extract ref from trigger_id

      IF ref not in trigger_id_map:
        HALT: TRIGGER_REF_NOT_FOUND: Cannot resolve trigger ref "{ref}" for tag "{tag.name}"

      resolved_id = trigger_id_map[ref]
      resolved_firing_ids.push(resolved_id)
      Log: "Resolved {trigger_id} → {resolved_id}"
    ELSE:
      # Already a real ID
      resolved_firing_ids.push(trigger_id)

  tag.firingTriggerId = resolved_firing_ids

Log: "All trigger references resolved"
```

### Step 5: Create Tags

```
Log: "Creating {desired_state.tags.length} tags..."

FOR each tag in desired_state.tags:
  check = create_or_skip("tag", tag.name, existing_tags)
  IF check.reused:
    created_resources.tags.push({ id: check.id, name: tag.name })
    api_log.push({ operation: "Reuse Tag", name: tag.name, status: "SKIPPED", response_id: check.id })
    CONTINUE

  # Remove internal fields before API call
  # Strip explicit fields AND all $-prefixed metadata keys (e.g., $comment, $variable_requirement)
  tag_payload = remove_fields(tag, ["_trigger_ref", "_notes"])
  tag_payload = remove_keys_starting_with(tag_payload, "$")

  Invoke subroutine: _shared/connectors/gtm-api
    endpoint: {workspace_path}/tags
    method: POST
    body: tag_payload

  api_log.push({
    operation: "Create Tag",
    endpoint: "{workspace_path}/tags",
    name: tag.name,
    status: "SUCCESS",
    response_id: response.tagId
  })

  created_resources.tags.push({
    id: response.tagId,
    name: tag.name
  })

  Log: "Created tag: {tag.name} (ID: {response.tagId})"
```

### Step 6: Mark Conversions (Optional)

```
IF desired_state.conversions.length > 0 AND property_name:
  Log: "Marking {desired_state.conversions.length} conversions..."

  FOR each event_name in desired_state.conversions:
    TRY:
      Invoke subroutine: _shared/connectors/ga4-admin-api
        endpoint: {property_name}/conversionEvents
        method: POST
        body: { "eventName": event_name }

      api_log.push({
        operation: "Mark Conversion",
        endpoint: "{property_name}/conversionEvents",
        event: event_name,
        status: "SUCCESS"
      })

      created_resources.conversions.push(event_name)
      Log: "Marked conversion: {event_name}"

    CATCH error:
      # Non-blocking - log warning and continue
      api_log.push({
        operation: "Mark Conversion",
        endpoint: "{property_name}/conversionEvents",
        event: event_name,
        status: "WARNING",
        error: error.message
      })
      Log: "WARNING: Could not mark conversion {event_name}: {error.message}"

ELSE:
  Log: "No conversions to mark (or no property_name)"
```

### Step 7: Create Version

```
Log: "Creating container version..."

version_name = "Goal-based Setup - {date}"
version_notes = "Created by arch-create-analytics-config v3.0"

Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {workspace_path}:create_version
  method: POST
  body: {
    "name": version_name,
    "notes": version_notes
  }

version_id = response.containerVersion.containerVersionId

api_log.push({
  operation: "Create Version",
  endpoint: "{workspace_path}:create_version",
  name: version_name,
  status: "SUCCESS",
  response_id: version_id
})

Log: "Created version: {version_id}"
```

### Step 8: Publish Version

```
Log: "Publishing version {version_id}..."

Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {container_path}/versions/{version_id}:publish
  method: POST

published_version = response.containerVersion.containerVersionId
# Capture previous version if available
previous_version = response.containerVersion.fingerprint OR null

api_log.push({
  operation: "Publish Version",
  endpoint: "{container_path}/versions/{version_id}:publish",
  status: "SUCCESS",
  published_version: published_version,
  previous_version: previous_version
})

Log: "Published version: {published_version}"
```

### Step 9: Return Results

```
API_SEQUENCE_COMPLETE
=====================
Variables Created: {created_resources.variables.length}
Triggers Created: {created_resources.triggers.length}
Tags Created: {created_resources.tags.length}
Conversions Marked: {created_resources.conversions.length}
Published Version: {published_version}

--- API_LOG ---
{FOR each entry in api_log:}
{entry.operation}: {entry.status}
  Endpoint: {entry.endpoint}
  {entry.name ? "Name: " + entry.name : ""}
  {entry.response_id ? "ID: " + entry.response_id : ""}
  {entry.error ? "Error: " + entry.error : ""}
{END FOR}
--- END API_LOG ---

--- CREATED_RESOURCES ---
{JSON.stringify(created_resources, null, 2)}
--- END CREATED_RESOURCES ---

--- TRIGGER_ID_MAP ---
{JSON.stringify(trigger_id_map, null, 2)}
--- END TRIGGER_ID_MAP ---

--- PUBLISH_INFO ---
published_version: {published_version}
previous_version: {previous_version}
--- END PUBLISH_INFO ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `created_resources` | object | All created resource IDs |
| `trigger_id_map` | object | trigger_ref → GTM ID mapping |
| `published_version` | string | Published version ID |
| `previous_version` | string | Previous version ID |
| `api_log` | array | Full API call log |

---

## Execution Order (Critical)

```
1. Variables  ─┐
               ├─► 3. Tags ──► 4. Conversions ──► 5. Version ──► 6. Publish
2. Triggers  ─┘
```

**Dependencies:**
- Triggers must exist before tags (tags reference trigger IDs)
- Tags must exist before version (version captures current state)
- Version must exist before publish

---

## Error Handling

| Error | Condition | Recovery |
|-------|-----------|----------|
| Variable creation fails | API error | HALT - partial state unsafe (retry is idempotent: existing resources are reused, not duplicated) |
| Trigger creation fails | API error | HALT - partial state unsafe (retry-safe via Step 1b list/skip) |
| Tag creation fails | API error | HALT - partial state unsafe (retry-safe via Step 1b list/skip) |
| Ambiguous existing resource | >1 exact-name match | HALT - `AMBIGUOUS_EXISTING_*` with matching IDs; resolve manually |
| Conversion marking fails | API error | Log warning, continue |
| Version creation fails | API error | HALT - nothing published |
| Publish fails | API error | HALT - manual publish needed |
| Trigger ref not found | Missing mapping | HALT - config error |

**Idempotency posture:** create-or-skip on exact name, HALT on ambiguity. No
update-in-place and no rollback machinery. Re-applying a *changed* desired state
against an already-Tamdoma-published container is guarded earlier by
`api/resolve-target` (`ALREADY_CONFIGURED`), not here.

---

## Validation

- [ ] Skip conditions checked
- [ ] All variables created
- [ ] All triggers created
- [ ] Trigger ID map populated
- [ ] All trigger refs resolved
- [ ] All tags created
- [ ] Conversions marked (warnings OK)
- [ ] Version created
- [ ] Version published
- [ ] API log complete
