---
name: apply/execute-run
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Single receiving procedure for the execute route. Reads the recorded apply
  branch and runs the elected arm: apply-elected guards the desired state
  against the branch, resolves the target and workspace, runs the API
  sequence, and writes outputs.json; declined rebuilds and serializes
  gtm-container-import.json with zero API calls.
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Deliverable directory holding analytics-apply-branch.json, analytics-config.yaml, and receiving the run artifacts"
    - key: analytics_config_path
      type: path
      description: "Path to analytics-config.yaml (container type, goals, Clarity)"
    - key: project_slug
      type: string
      description: "Project identifier (kebab-case)"
    - key: mode
      type: string
      description: "Execution mode from load-handoff ('plan' or 'apply'); the execute route is apply"
  optional:
    - key: offer_slug
      type: string
      description: "Offer slug carried on the handoff; declared for input parity only, unused outside the declined arm"
outputs_written:
  - path: "[deliverable_dir]/gtm-container-import.json"
    description: "Manual console-import file, written only on the declined GTM branch"
  - path: "[deliverable_dir]/outputs.json"
    description: "Apply results rendered from kit/templates/outputs.json.j2, written only on the apply-elected branch"
  - path: "[deliverable_dir]/api-log.md"
    description: "Appended apply note (apply-elected) or no-API-call note (declined)"
outputs:
  - key: branch_decision
    type: string
    description: "Decision read from analytics-apply-branch.json ('apply-elected' or 'declined')"
  - key: outputs_path
    type: path
    description: "Path to outputs.json (apply-elected only; null on the declined branch)"
  - key: gtm_container_import_path
    type: path
    description: "Path to gtm-container-import.json (declined GTM branch only; null on apply-elected)"
---

# Execute Run

## Purpose

The execute route has to run from dispatch-time values only: the deliverable
directory, the config path, the project slug and the mode. Everything the apply
arm needs beyond that is produced inside the run. This procedure is the single
entry the route lists. It reads the branch artifact the preflight recorded and
dispatches to one of the two real arms, so the handoff never has to supply
`desired_state`, `workspace_path` or `container_path`.

## When to Use

- Landing blueprint `analytics-apply-execute` phase, route `execute`, the only entry
- `analytics-apply-branch.json` exists in `deliverable_dir`

## Skip Conditions

None. The procedure always ends on one of its three arms: apply-elected,
declined, or `BRANCH_DECISION_UNSUPPORTED`.

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `deliverable_dir` | Handoff | Deliverable directory |
| `analytics_config_path` | Handoff | Path to the written analytics-config.yaml |
| `project_slug` | Handoff | Project identifier |
| `mode` | Handoff | Execution mode (apply on this route) |
| `offer_slug` | Handoff (optional) | Passed to the declined arm for parity; unused elsewhere |

## Process

### Step 1: Read the Branch Artifact

```
branch_path = {deliverable_dir}/analytics-apply-branch.json

IF branch_path does not exist:
  HALT: ANALYTICS_APPLY_BRANCH_MISSING: {branch_path}

branch = Read(branch_path)                # schema analytics-apply-branch-v1
decision = branch.decision
```

The branch artifact is written by `api/check-credentials` (or
`apply/offer-import-preflight` on the offer-import branch) and is the only
source of the decision and the operator public IDs. Every arm below re-reads it
by its own contract; this read exists to pick the arm.

### Step 2: Dispatch on the Decision

```
IF decision == "apply-elected":   → Step 3
IF decision == "declined":        → Step 4
ELSE:
  HALT: BRANCH_DECISION_UNSUPPORTED: analytics-apply-branch.json decision {decision}
```

`offer-import` and any other value is unsupported here: the landing
offer-import walk owns that branch through `apply/offer-import`.

### Step 3: Apply-Elected Arm

#### Step 3a: Desired-State Guard (before any credential, token, or API step)

```
desired_state_path = {deliverable_dir}/gtm-desired-state.json

IF desired_state_path missing or unparseable:
  HALT: DESIRED_STATE_UNREADABLE: {desired_state_path}

desired_state = Read(desired_state_path)
state_measurement_id = desired_state.measurement_id
branch_measurement_id = branch.existing_targets.ga4_measurement_id

IF state_measurement_id != branch_measurement_id OR branch_measurement_id is null/empty:
  HALT: DESIRED_STATE_MISMATCH: {desired_state_path} measurement_id {state_measurement_id} != analytics-apply-branch.json existing_targets.ga4_measurement_id {branch_measurement_id}
```

This is the first step of the arm. It runs before `api/resolve-target` and
before any connector call, so a stale desired state is rejected without
credentials being used and without a container being touched.

#### Step 3b: Resolve the Target

```
Invoke subroutine: api/resolve-target
  mode: {mode from handoff}
  api_mode: branch.api_mode
  target_mode: branch.target_mode
  gtm_container_public_id: branch.existing_targets.gtm_container_public_id
  ga4_measurement_id: branch.existing_targets.ga4_measurement_id
  ga4_property_id: branch.existing_targets.ga4_property_id
→ container_path, public_container_id, property_name, measurement_id
```

`mode` comes from the handoff because it is a dispatch value. `api_mode`,
`target_mode` and the public IDs come from the branch artifact, which is where
the preflight recorded what it observed.

#### Step 3c: Resolve the Workspace

```
Invoke subroutine: api/workspace-resolver
  container_path: {container_path from Step 3b}
  mode: {mode from handoff}
  api_mode: branch.api_mode
→ workspace_path, workspace_id
```

#### Step 3d: Run the API Sequence

```
Invoke subroutine: apply/execute-api-sequence
  desired_state: {desired_state object from Step 3a}
  workspace_path: {workspace_path from Step 3c}
  container_path: {container_path from Step 3b}
  property_name: {property_name from Step 3b}
→ created_resources, published_version, previous_version, trigger_id_map, api_log
```

Each output feeds the next call inside this procedure. The handoff never carries
any of them.

#### Step 3e: Write outputs.json

Render `kit/templates/outputs.json.j2` and write it to
`{deliverable_dir}/outputs.json`. Populate every placeholder from the values
this arm produced:

| Placeholder | Value |
|-------------|-------|
| `generated_timestamp` | ISO timestamp of this run |
| `project_slug` | `project_slug` from the handoff |
| `container_id` | GTM container ID parsed from `container_path` |
| `container_path` | `container_path` from Step 3b |
| `public_container_id` | `public_container_id` from Step 3b |
| `property_id` | GA4 property ID parsed from `property_name` |
| `property_name` | `property_name` from Step 3b |
| `stream_id` | GA4 data stream ID resolved with the property |
| `measurement_id` | `measurement_id` from Step 3b |
| `workspace_id` | `workspace_id` from Step 3c |
| `workspace_path` | `workspace_path` from Step 3c |
| `published_version` | `published_version` from Step 3d |
| `previous_version` | `previous_version` from Step 3d |
| `triggers_created_json` | `created_resources.triggers` as JSON |
| `tags_created_json` | `created_resources.tags` as JSON |
| `variables_created_json` | `created_resources.variables` as JSON |
| `conversions_marked_json` | `created_resources.conversions` as JSON |

Then append the apply note to `{deliverable_dir}/api-log.md`, creating it with a
`# API Log` header for `project_slug` when absent:

```
"## Apply elected ({ISO timestamp})"
"- Target resolved: {target_resolution_mode} ({public_container_id})"
"- Workspace: {workspace_id}"
"- Published version: {published_version}"
```

### Step 4: Declined Arm

```
Invoke subroutine: apply/declined-import
  deliverable_dir: {deliverable_dir}
  analytics_config_path: {analytics_config_path}
  project_slug: {project_slug}
  offer_slug: {offer_slug}
→ gtm_container_import_path, applicable
```

Runs inline in this procedure with zero API calls. It rebuilds
`gtm-desired-state.json` from the written config through
`_shared/mapping/goal-to-gtm`, serializes `gtm-container-import.json`, and
appends the no-API-call note to `api-log.md`. When it returns
`applicable = false` (container type not `gtm`), no import file is written and
this procedure ends with `applicable = false`.

### Step 5: Rerun Behavior

A rerun after a partial apply stays on the same workspace: `api/resolve-target`
rejects an already Tamdoma-published container (`ALREADY_CONFIGURED`) and
`apply/execute-api-sequence` reuses existing resources by exact name
(create-or-skip, HALT on ambiguity). No rollback and no update-in-place exists
in this procedure.

### Step 6: Return

```
EXECUTE_RUN_COMPLETE
====================
Decision: {decision}
```

Apply arm returns `outputs_path`; declined arm returns
`gtm_container_import_path`.

## Exclusions

This procedure never:

- Re-runs `api/check-credentials` or rewrites `analytics-apply-branch.json`
- Runs `api/fetch-docs` or `planning/generate-desired-state` on the apply arm
- Edits `api/resolve-target`, `api/workspace-resolver` or `apply/execute-api-sequence`
- Writes `outputs.json` on the declined branch (no API results exist there)

## Output

| Field | Type | Description |
|-------|------|-------------|
| `branch_decision` | string | Decision read from the branch artifact |
| `outputs_path` | path/null | outputs.json path on the apply arm, null on declined |
| `gtm_container_import_path` | path/null | gtm-container-import.json path on the declined arm, null on apply |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `ANALYTICS_APPLY_BRANCH_MISSING` | Branch artifact absent | `HALT: ANALYTICS_APPLY_BRANCH_MISSING: {path}` |
| `DESIRED_STATE_UNREADABLE` | Desired state missing or malformed | `HALT: DESIRED_STATE_UNREADABLE: {path}` |
| `DESIRED_STATE_MISMATCH` | Desired-state measurement_id differs from the branch, or the branch value is null/empty | `HALT: DESIRED_STATE_MISMATCH: ...` naming both values |
| `BRANCH_DECISION_UNSUPPORTED` | Decision is neither apply-elected nor declined | `HALT: BRANCH_DECISION_UNSUPPORTED: analytics-apply-branch.json decision {value}` |
| `TARGET_NOT_FOUND` / `TARGET_AMBIGUOUS` / `ALREADY_CONFIGURED` | Propagated | From `api/resolve-target` |
| `NO_WORKSPACE` / `INVALID_WORKSPACE_PATH` | Propagated | From `api/workspace-resolver` |
| `TRIGGER_REF_NOT_FOUND` / `AMBIGUOUS_EXISTING_*` | Propagated | From `apply/execute-api-sequence` |
| `MISSING_IMPORT_INPUT` / `INVALID_TRIGGER_REF` | Propagated | From `apply/declined-import` |

## Validation

- [ ] Branch artifact read first; missing file HALTs `ANALYTICS_APPLY_BRANCH_MISSING`
- [ ] Desired-state guard runs before any credential, token, or API step
- [ ] Mismatch HALTs `DESIRED_STATE_MISMATCH` naming both measurement IDs
- [ ] resolve-target → workspace-resolver → execute-api-sequence run in that order, outputs threaded in-procedure
- [ ] outputs.json rendered from kit/templates/outputs.json.j2
- [ ] Declined arm runs declined-import inline with zero API calls
- [ ] Unknown decision HALTs `BRANCH_DECISION_UNSUPPORTED` naming the value
