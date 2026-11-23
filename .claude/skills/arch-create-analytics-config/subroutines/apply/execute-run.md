---
name: apply/execute-run
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Single receiving procedure for the execute route. Reads the recorded apply
  branch and runs the elected arm. Both arms build and verify
  gtm-container-import.json. Apply-elected then pushes that file through the
  API with scripts/apply-gtm-api.ts, publishes, reads the live version back and
  writes outputs.json; declined stops at the file with zero API calls.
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
    description: "Container definition on both GTM branches (console-import file on declined, API source on apply-elected)"
  - path: "[deliverable_dir]/outputs.json"
    description: "Apply results and live readback written by scripts/apply-gtm-api.ts, apply-elected branch only"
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
    description: "Path to gtm-container-import.json (both GTM branches)"
---

# Execute Run

## Purpose

The execute route has to run from dispatch-time values only: the deliverable
directory, the config path, the project slug and the mode. Everything the apply
arm needs beyond that is produced inside the run. This procedure is the single
entry the route lists. It reads the branch artifact the preflight recorded and
dispatches to one of the two real arms.

## When to Use

- The `analytics-apply-execute` phase of the website blueprints, route `execute`, the only entry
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

This is the first step of the arm. It runs before the API script and
before any connector call, so a stale desired state is rejected without
credentials being used and without a container being touched.

#### Step 3b: Build and Verify the Container File

```
Invoke subroutine: apply/declined-import
  deliverable_dir: {deliverable_dir}
  analytics_config_path: {analytics_config_path}
  project_slug: {project_slug}
  offer_slug: {offer_slug}
→ gtm_container_import_path, applicable
```

```bash
node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js \
  --deliverable-dir "{deliverable_dir}"
```

A non-zero exit HALTs with the verifier's findings verbatim before any Google
call. `applicable = false` (container type not `gtm`) HALTs
`APPLY_NEEDS_GTM_CONTAINER`: the API arm configures GTM containers only.

#### Step 3c: Apply Through the API

```bash
bun .claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts \
  --deliverable-dir "{deliverable_dir}"
```

The script reads `analytics-apply-branch.json`, `gtm-container-import.json` and
`gtm-desired-state.json`, configures the existing container and GA4 property,
publishes, reads the live version back, writes `{deliverable_dir}/outputs.json`
and appends the apply note to `api-log.md`. Rerun behavior and halt codes live in the
script header. No rollback exists.

The content check proves Google stored what the file says. It does not prove
the tags send events: real GA4 event receipt is not checked.

A non-zero exit HALTs with stderr verbatim. OAuth values come from the
project-root `.env` through Bun and never appear in output.

### Step 4: Declined Arm

Run the Step 3b `apply/declined-import` invocation and stop. `applicable = false`
ends the procedure as not applicable.

### Step 5: Return

```
EXECUTE_RUN_COMPLETE
====================
Decision: {decision}
```

Apply arm returns `outputs_path` and `gtm_container_import_path`; declined arm
returns `gtm_container_import_path`.

## Exclusions

This procedure never:

- Re-runs `api/check-credentials` or rewrites `analytics-apply-branch.json`
- Runs `api/fetch-docs` or `planning/generate-desired-state` on the apply arm
- Writes `outputs.json` on the declined branch (no API results exist there)

## Output

| Field | Type | Description |
|-------|------|-------------|
| `branch_decision` | string | Decision read from the branch artifact |
| `outputs_path` | path/null | outputs.json path on the apply arm, null on declined |
| `gtm_container_import_path` | path/null | gtm-container-import.json path on both GTM arms |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `ANALYTICS_APPLY_BRANCH_MISSING` | Branch artifact absent | `HALT: ANALYTICS_APPLY_BRANCH_MISSING: {path}` |
| `DESIRED_STATE_UNREADABLE` | Desired state missing or malformed | `HALT: DESIRED_STATE_UNREADABLE: {path}` |
| `DESIRED_STATE_MISMATCH` | Desired-state measurement_id differs from the branch, or the branch value is null/empty | `HALT: DESIRED_STATE_MISMATCH: ...` naming both values |
| `BRANCH_DECISION_UNSUPPORTED` | Decision is neither apply-elected nor declined | `HALT: BRANCH_DECISION_UNSUPPORTED: analytics-apply-branch.json decision {value}` |
| `APPLY_NEEDS_GTM_CONTAINER` | Apply elected on a non-GTM container | `HALT: APPLY_NEEDS_GTM_CONTAINER: ...` |
| Any `scripts/apply-gtm-api.ts` halt | Propagated | stderr verbatim; fixes in `google-oauth.md` Troubleshooting |
| `MISSING_IMPORT_INPUT` / `INVALID_TRIGGER_REF` | Propagated | From `apply/declined-import` |

## Validation

- [ ] Branch artifact read first; missing file HALTs `ANALYTICS_APPLY_BRANCH_MISSING`
- [ ] Desired-state guard runs before any credential, token, or API step
- [ ] Mismatch HALTs `DESIRED_STATE_MISMATCH` naming both measurement IDs
- [ ] Apply arm builds and verifies gtm-container-import.json before any Google call
- [ ] scripts/apply-gtm-api.ts wrote outputs.json with readback.matched true
- [ ] Declined arm runs declined-import inline with zero API calls
- [ ] Unknown decision HALTs `BRANCH_DECISION_UNSUPPORTED` naming the value
