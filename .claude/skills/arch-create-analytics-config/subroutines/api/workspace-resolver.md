---
name: api/workspace-resolver
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Resolves the GTM workspace path dynamically.
  Never hardcodes workspace IDs - always queries API.
inputs:
  required:
    - key: container_path
      type: string
      description: "GTM container path from container creation"
    - key: mode
      type: string
      description: "Execution mode from load-handoff ('plan' or 'apply')"
    - key: api_mode
      type: string
      description: "API availability from check-credentials ('enabled' or 'disabled')"
outputs:
  - key: workspace_id
    type: string
    description: "GTM workspace ID"
  - key: workspace_path
    type: string
    description: "Full workspace path for API calls"
  - key: workspace_name
    type: string
    description: "Human-readable workspace name"
  - key: selection_reason
    type: string
    description: "Why this workspace was selected"
---

# Workspace Resolver

## Purpose

Dynamically resolves the GTM workspace to use for creating triggers, tags, and variables. Never hardcodes `workspaces/1` - always queries the API to find the appropriate workspace.

## When to Use

- After container is created/identified
- Before creating triggers, tags, or variables
- Only in `mode=apply` with `api_mode=enabled`

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `container_path` | From container creation | GTM container path |
| `mode` | From load-handoff | Execution mode |
| `api_mode` | From check-credentials | API availability |

---

## Skip Conditions

```
IF mode == "plan":
  Log: "Skipping workspace resolution (plan mode)"
  RETURN: workspace_path = null

IF api_mode == "disabled":
  Log: "Skipping workspace resolution (API disabled)"
  RETURN: workspace_path = null
```

---

## Process

### Step 1: List Workspaces

```
Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {container_path}/workspaces
  method: GET

Parse response for workspace list.

Log: "Found {workspaces.length} workspace(s)"
```

### Step 2: Select Workspace

```
IF workspaces.length == 1:
  # Only one workspace - use it
  selected_workspace = workspaces[0]
  selection_reason = "only workspace available"

ELSE IF workspaces.length > 1:
  # Multiple workspaces - prefer "Default" or lowest ID
  default_workspace = workspaces.find(w => w.name == "Default")

  IF default_workspace:
    selected_workspace = default_workspace
    selection_reason = "workspace named 'Default'"
  ELSE:
    # Sort by workspace ID and take lowest
    sorted = workspaces.sort((a, b) => a.workspaceId - b.workspaceId)
    selected_workspace = sorted[0]
    selection_reason = "lowest workspace ID"

ELSE:
  HALT: NO_WORKSPACE: No workspaces found in container {container_path}

Log: "Selected workspace: {selected_workspace.name} ({selection_reason})"
```

### Step 3: Extract Workspace Path

```
workspace_id = selected_workspace.workspaceId
workspace_path = selected_workspace.path
workspace_name = selected_workspace.name

# Validate path format
IF workspace_path does not match pattern "accounts/*/containers/*/workspaces/*":
  HALT: INVALID_WORKSPACE_PATH: Unexpected workspace path format: {workspace_path}

Log: "Workspace path: {workspace_path}"
```

### Step 4: Return Workspace Info

```
WORKSPACE_RESOLVED
==================
Workspace: {workspace_name} (ID: {workspace_id})
Path: {workspace_path}
Selection: {selection_reason}

--- WORKSPACE ---
workspace_id: {workspace_id}
workspace_path: {workspace_path}
workspace_name: {workspace_name}
selection_reason: {selection_reason}
--- END WORKSPACE ---
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `workspace_id` | string | GTM workspace ID |
| `workspace_path` | string | Full workspace path for API calls |
| `workspace_name` | string | Human-readable workspace name |
| `selection_reason` | string | Why this workspace was selected |

---

## Workspace Selection Priority

1. **Single workspace**: Use it (no choice)
2. **Workspace named "Default"**: Prefer it
3. **Multiple without Default**: Use lowest ID (oldest/original)

---

## Why Dynamic Resolution?

**Never hardcode `workspaces/1`:**

- New containers may have different workspace IDs
- Users may have created additional workspaces
- Workspace IDs are not guaranteed to be sequential
- Container imports may have different workspace numbering

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `NO_WORKSPACE` | Empty workspace list | `HALT: NO_WORKSPACE: No workspaces found...` |
| `INVALID_WORKSPACE_PATH` | Bad path format | `HALT: INVALID_WORKSPACE_PATH: ...` |
| API errors | From gtm-api connector | Propagated from connector |

---

## Validation

- [ ] Skip conditions checked
- [ ] API call successful
- [ ] Workspace selected with clear reason
- [ ] Path format validated
- [ ] Full path returned for downstream use
