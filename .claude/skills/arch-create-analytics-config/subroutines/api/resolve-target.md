---
name: api/resolve-target
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Resolves the existing GTM container and GA4 property/stream to operate on,
  translating operator-supplied public IDs to canonical API paths.
  Runs before workspace resolution. Apply only ever configures existing
  resources; info-gathering owns creation of anything missing.
inputs:
  required:
    - key: mode
      type: string
      description: "Execution mode from load-handoff ('plan' or 'apply')"
    - key: api_mode
      type: string
      description: "API availability from check-credentials ('enabled' or 'disabled')"
  optional:
    - key: gtm_container_public_id
      type: string
      description: "Operator GTM container public ID (GTM-XXXX) to configure"
    - key: ga4_measurement_id
      type: string
      description: "Operator GA4 measurement ID (G-XXXX) for stream selection"
    - key: ga4_property_id
      type: string
      description: "Operator GA4 property ID needed to resolve the data stream"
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
    description: "How the target was resolved ('existing-resolved')"
---

# Resolve Target

## Purpose

Resolves the GTM container and GA4 property/stream the apply sequence will
operate on. No existing primitive owns the path from operator-supplied public
IDs to canonical API paths, so this subroutine sits in front of the unchanged
`api/workspace-resolver` and `apply/execute-api-sequence` and feeds them the same
downstream values they already expect.

Apply only ever configures existing resources. A client missing a GTM
container or GA4 property creates it in their Google account during
info-gathering; no apply step creates Google resources.

## When to Use

- Only in `mode=apply` with `api_mode=enabled`
- At the head of Phase 5 (Apply), before `api/workspace-resolver`
- After `api/check-credentials` has confirmed the election and credentials

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `mode` | load-handoff | Execution mode |
| `api_mode` | check-credentials | API availability |
| target IDs | check-credentials / integrations | Operator container/property IDs |

## Skip Conditions

```
IF mode == "plan":
  Log: "Skipping target resolution (plan mode)"
  RETURN: container_path = null

IF api_mode == "disabled":
  Log: "Skipping target resolution (API disabled)"
  RETURN: container_path = null
```

## Process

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
  HALT: TARGET_NOT_FOUND: apply needs a GA4 property_id (and measurement_id)

target_resolution_mode = "existing-resolved"
```

### Converge

```
Returns: container_path, public_container_id, property_name, measurement_id
These feed api/workspace-resolver (container_path) and apply/execute-api-sequence.
```

## Output

| Field | Type | Description |
|-------|------|-------------|
| `container_path` | string | Canonical GTM container path |
| `public_container_id` | string | GTM container public ID |
| `property_name` | string | Canonical GA4 property path |
| `measurement_id` | string | GA4 measurement ID |
| `target_resolution_mode` | string | "existing-resolved" |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `TARGET_NOT_FOUND` | Container/property not resolvable | `HALT: TARGET_NOT_FOUND: ...` |
| `TARGET_AMBIGUOUS` | measurement_id without property_id | `HALT: TARGET_AMBIGUOUS: ...` |
| `ALREADY_CONFIGURED` | Container already Tamdoma-published | `HALT: ALREADY_CONFIGURED: ...` |
| API errors | From gtm-api / ga4-admin-api | Propagated from connector |

## Validation

- [ ] Skip conditions checked (plan / API disabled)
- [ ] Container path resolved from public ID (with list fallback)
- [ ] HALTs on an already Tamdoma-published container
- [ ] Returns container_path, property_name, measurement_id
