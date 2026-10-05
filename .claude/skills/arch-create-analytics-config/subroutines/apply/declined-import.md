---
name: apply/declined-import
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Rebuilds gtm-desired-state.json on the declined GTM branch and serializes
  gtm-container-import.json for the manual console import path.
inputs:
  required:
    - key: deliverable_dir
      type: string
      description: "Deliverable directory holding analytics-apply-branch.json and receiving the import artifacts"
    - key: analytics_config_path
      type: path
      description: "Path to analytics-config.yaml (container type, goals, Clarity)"
    - key: project_slug
      type: string
      description: "Project identifier (kebab-case)"
  optional:
    - key: offer_slug
      type: string
      description: "Offer slug carried on the handoff; declared for input parity only, unused on the declined branch"
outputs:
  - key: gtm_container_import_path
    type: path
    description: "Path to gtm-container-import.json (written only on the declined GTM branch)"
  - key: applicable
    type: boolean
    description: "True when the declined apply-mode GTM branch applied and the import was written"
---

# Declined Import

## Purpose

Writes `gtm-container-import.json` for the declined apply-mode GTM branch: the
operator elected to ship un-configured, so no API call creates the container
resources and the import file is the manual console-import path. This
subroutine performs the one narrow written step on that branch: it rebuilds
`gtm-desired-state.json` from the already-written `analytics-config.yaml`
goals and runs the serializer.

## When to Use

- Landing blueprint `analytics-apply-execute` phase, route `execute`, second entry
- Only on the declined apply-mode GTM branch (`decision=declined` and `container.type=gtm`)

## Skip Conditions

The entry ends as not applicable (logged, no files written) when the branch
artifact records a decision other than `declined` or the config container type
is not `gtm`.

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `deliverable_dir` | Handoff | Deliverable directory |
| `analytics_config_path` | Handoff | Path to the written analytics-config.yaml |
| `project_slug` | Handoff | Project identifier |
| `offer_slug` | Handoff (optional) | Declared for input parity; unused here |

## Process

### Step 1: Read the Branch Artifact

```
branch = Read({deliverable_dir}/analytics-apply-branch.json)   # schema analytics-apply-branch-v1
decision = branch.decision
gtm_container_public_id = branch.existing_targets.gtm_container_public_id
ga4_measurement_id = branch.existing_targets.ga4_measurement_id
```

### Step 2: Read the Analytics Config

```
config = Read(analytics_config_path)
container_type = config.container.type
goals = config.goals[]
clarity_enabled = config.analytics?.clarity?.enabled OR config.clarity?.enabled OR false
clarity_project_id = config.analytics?.clarity?.project_id OR config.clarity?.project_id
```

The nested `analytics.clarity` form is canonical; the top-level `clarity`
form is the fallback for older configs.

### Step 3: Applicability Gate

```
IF decision != "declined":
  Log: "Not applicable: decision is {decision} — declined-import only runs on the declined branch"
  RETURN: applicable = false, gtm_container_import_path = null

IF container_type != "gtm":
  Log: "Not applicable: container type {container_type} — no GTM import applies"
  RETURN: applicable = false, gtm_container_import_path = null
```

### Step 4: Rebuild gtm-desired-state.json

Rebuild the desired state from the persisted config instead of re-running
decision subroutines. Invoke the shared mapping inline, the same pointer
convention as `subroutines/planning/generate-desired-state.md` Step 1:

```
Invoke subroutine: _shared/mapping/goal-to-gtm
  goals: {goals from Step 2}
  measurement_id: {ga4_measurement_id from Step 1}

Parse result to extract: triggers[], tags[], conversions[], variables[]
```

Then apply `subroutines/planning/generate-desired-state.md` Steps 2-5 against
that mapping result, unchanged:

- Step 2 (add the Clarity tag from `kit/gtm-templates/clarity-tag.json` when `clarity_enabled`)
- Step 3 (assign `_trigger_ref` values)
- Step 4 (validate every `__TRIGGER_REF__*__` resolves; `HALT: INVALID_TRIGGER_REF` propagates)
- Step 5 (build the desired-state object) with `mode: "apply"`,
  `decision: "declined"`, `project_slug` from the handoff, and:

```json
_metadata.import_requirements = {
  "applicable": true,
  "clarity_enabled": clarity_enabled,
  "clarity_project_id": clarity_project_id,   // include only when clarity_enabled
  "public_id": gtm_container_public_id
}
```

Write the rebuilt object to `{deliverable_dir}/gtm-desired-state.json`, replacing
the plan artifact.

### Step 5: Serialize the Import

Run the serializer exactly as `output/write-deliverables.md` Step 4 prescribes
(delete-first, then the command, no hand-authoring):

```bash
rm -f {deliverable_dir}/gtm-container-import.json
node .claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js \
  --desired-state "{deliverable_dir}/gtm-desired-state.json" \
  --output "{deliverable_dir}/gtm-container-import.json"
```

The serializer removes any prior output itself. When it exits non-zero with
`MISSING_IMPORT_INPUT`, propagate the HALT verbatim: it names every missing
required field (`measurement_id`, `public_id`, enabled-Clarity
`clarity_project_id`) and no import file is left behind.

```
Log: "Written: gtm-container-import.json"
```

### Step 6: Append the No-API-Call Note

```
IF {deliverable_dir}/api-log.md does not exist:
  Write it with an "# API Log" header for {project_slug}

Append:
  "## Declined GTM import ({ISO timestamp})"
  "- No API calls were made: the apply/decline branch artifact records decision=declined."
  "- gtm-container-import.json was generated for manual import via the Tag Manager console."
```

### Step 7: Return

```
DECLINED_IMPORT_COMPLETE
========================
Import: {deliverable_dir}/gtm-container-import.json
Clarity: {clarity_enabled}
```

## Exclusions

This step never:

- Re-runs decision subroutines (`decisions/*`) or credential election (`api/check-credentials`)
- Runs `api/fetch-docs`
- Rewrites `analytics-config.yaml`, `client-side-tracking.md`, or `implementation-guide.md`
- Writes `outputs.json` (no API results exist on the declined branch)

## Output

| Field | Type | Description |
|-------|------|-------------|
| `gtm_container_import_path` | path/null | Path to the written import, null when not applicable |
| `applicable` | boolean | Whether the declined GTM branch applied |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `MISSING_IMPORT_INPUT` | Required public value missing | Propagated verbatim from serialize-gtm-import.js naming all missing fields |
| `INVALID_TRIGGER_REF` | Unknown trigger ref | Propagated from generate-desired-state Step 4 |
| `DESIRED_STATE_PARSE_ERROR` / serializer failures | Malformed desired state or unresolved references | Propagated from serialize-gtm-import.js |

## Validation

- [ ] Branch artifact read; decision checked before any write
- [ ] Entry ends as not applicable (logged) when decision is not declined or container is not gtm
- [ ] gtm-desired-state.json rebuilt via goal-to-gtm plus generate-desired-state Steps 2-5
- [ ] _metadata.import_requirements carries applicable, clarity_enabled, clarity_project_id (enabled only), public_id
- [ ] Serializer run via the exact write-deliverables Step 4 command
- [ ] api-log.md gained one no-API-call note
- [ ] No outputs.json written; no decision/fetch-docs/rewrite side effects
