---
name: api/resolve-target
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Resolves the GTM container and GA4 property/stream to operate on.
  Greenfield creates new resources; configure-existing resolves operator-supplied
  public IDs to canonical API paths. Runs before workspace resolution.
inputs:
  required:
    - key: mode
      type: string
      description: "Execution mode from load-handoff ('plan' or 'apply')"
    - key: api_mode
      type: string
      description: "API availability from check-credentials ('enabled' or 'disabled')"
    - key: target_mode
      type: string
      description: "Resource target shape from check-credentials ('greenfield' or 'existing')"
  optional:
    - key: gtm_container_public_id
      type: string
      description: "Operator GTM container public ID (GTM-XXXX) for configure-existing"
    - key: ga4_measurement_id
      type: string
      description: "Operator GA4 measurement ID (G-XXXX) for configure-existing"
    - key: ga4_property_id
      type: string
      description: "Operator GA4 property ID for configure-existing"
    - key: gtm_parent_account
      type: string
      description: "GTM parent account ID for greenfield container creation"
    - key: ga4_parent_account
      type: string
      description: "GA4 parent account ID for greenfield property creation"
    - key: client_name
      type: string
      description: "Display name for created GTM/GA4 resources (greenfield)"
    - key: website_url
      type: string
      description: "Website URL for the GA4 data stream (greenfield)"
outputs:
  - key: container_path
    type: string
    description: "Canonical GTM container path (accounts/*/containers/*)"
  - key: public_container_id
    type: string
    description: "GTM container public ID (GTM-XXXX)"
  - key: property_name
    type: string
    description: "Canonical GA4 property path (properties/*)"
  - key: measurement_id
    type: string
    description: "GA4 measurement ID (G-XXXX)"
  - key: target_resolution_mode
    type: string
    description: "How the target was resolved ('greenfield-created' or 'existing-resolved')"
---

# Resolve Target

## Purpose

Resolves the GTM container and GA4 property/stream the apply sequence will
operate on. No existing primitive owns the path from operator-supplied public
IDs to canonical API paths, so this subroutine sits in front of the unchanged
`api/workspace-resolver` and `apply/execute-api-sequence` and feeds them the same
downstream values they already expect.

## When to Use

- Only in `mode=apply` with `api_mode=enabled`
- At the head of Phase 5 (Apply), before `api/workspace-resolver`
- After `api/check-credentials` has set `target_mode`

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `mode` | load-handoff | Execution mode |
| `api_mode` | check-credentials | API availability |
| `target_mode` | check-credentials | "greenfield" or "existing" |
| existing-target IDs | check-credentials / integrations | Operator container/property IDs |
| parent accounts | check-credentials / integrations | Greenfield create IDs |

---

## Skip Conditions

```
IF mode == "plan":
  Log: "Skipping target resolution (plan mode)"
  RETURN: container_path = null

IF api_mode == "disabled":
  Log: "Skipping target resolution (API disabled)"
  RETURN: container_path = null
```

---

## Process

### Branch A: target_mode == "existing" (configure-existing)

```
# 1. Resolve the GTM container path from the public ID
Invoke subroutine: _shared/connectors/gtm-api
  endpoint: accounts/containers:lookup?tagId={gtm_container_public_id}
  method: GET

container_path = response.path           # accounts/*/containers/*
public_container_id = response.publicId

IF lookup returns no container:
  # Fallback: enumerate the operator's accounts and filter by publicId
  FOR each account in (GET accounts).account:
    Invoke subroutine: _shared/connectors/gtm-api
      endpoint: {account.path}/containers
      method: GET
    match = containers.find(c => c.publicId == gtm_container_public_id)
    IF match: container_path = match.path; BREAK

IF container_path is empty:
  HALT: TARGET_NOT_FOUND: GTM container {gtm_container_public_id} not found under authorized accounts

# 2. Idempotency guard at the container level: refuse to clobber a prior
#    Tamdoma publish. Create-step idempotency (execute-api-sequence) handles
#    partial/retry state; this guard handles the already-fully-configured case.
Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {container_path}/version_headers
  method: GET

IF a published/live version exists whose notes match the Tamdoma signature
   ("Created by arch-create-analytics-config"):
  HALT: ALREADY_CONFIGURED: {gtm_container_public_id} already carries a Tamdoma-published version. Re-apply with a changed desired state is not supported in this pass.

# 3. Resolve the GA4 property/stream
IF ga4_property_id is present:
  Invoke subroutine: _shared/connectors/ga4-admin-api
    endpoint: properties/{ga4_property_id}/dataStreams
    method: GET
  stream = streams.find(s => s.webStreamData.measurementId == ga4_measurement_id) OR streams[0]
  property_name = "properties/{ga4_property_id}"
  measurement_id = stream.webStreamData.measurementId
ELSE IF ga4_measurement_id is present:
  HALT: TARGET_AMBIGUOUS: ga4.measurement_id given without ga4.property_id; add property_id to resolve the stream
ELSE:
  HALT: TARGET_NOT_FOUND: configure-existing needs a GA4 property_id (and measurement_id)

target_resolution_mode = "existing-resolved"
```

### Branch B: target_mode == "greenfield" (create new)

```
# Create the container (needs gtm_parent_account)
Invoke subroutine: _shared/connectors/gtm-api
  endpoint: {gtm_parent_account}/containers
  method: POST
  body: { "name": client_name, "usageContext": ["web"] }

container_path = response.path
public_container_id = response.publicId

# Create the property + web data stream (needs ga4_parent_account)
Invoke subroutine: _shared/connectors/ga4-admin-api
  endpoint: properties
  method: POST
  body: { "parent": "accounts/{ga4_parent_account}", "displayName": client_name, ... }
property_name = response.name

Invoke subroutine: _shared/connectors/ga4-admin-api
  endpoint: {property_name}/dataStreams
  method: POST
  body: { "type": "WEB_DATA_STREAM", "webStreamData": { "defaultUri": website_url }, "displayName": client_name }
measurement_id = response.webStreamData.measurementId

target_resolution_mode = "greenfield-created"
```

### Converge

```
Both branches return: container_path, public_container_id, property_name, measurement_id
These feed api/workspace-resolver (container_path) and apply/execute-api-sequence.
```

---

## Output

| Field | Type | Description |
|-------|------|-------------|
| `container_path` | string | Canonical GTM container path |
| `public_container_id` | string | GTM container public ID |
| `property_name` | string | Canonical GA4 property path |
| `measurement_id` | string | GA4 measurement ID |
| `target_resolution_mode` | string | "greenfield-created" or "existing-resolved" |

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `TARGET_NOT_FOUND` | Container/property not resolvable | `HALT: TARGET_NOT_FOUND: ...` |
| `TARGET_AMBIGUOUS` | measurement_id without property_id | `HALT: TARGET_AMBIGUOUS: ...` |
| `ALREADY_CONFIGURED` | Container already Tamdoma-published | `HALT: ALREADY_CONFIGURED: ...` |
| API errors | From gtm-api / ga4-admin-api | Propagated from connector |

---

## Validation

- [ ] Skip conditions checked (plan / API disabled)
- [ ] Existing branch resolves container_path from public ID (with list fallback)
- [ ] Existing branch HALTs on an already Tamdoma-published container
- [ ] Greenfield branch creates container + property + stream
- [ ] Both branches return container_path, property_name, measurement_id
