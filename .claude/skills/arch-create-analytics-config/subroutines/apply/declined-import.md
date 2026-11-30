---
name: apply/declined-import
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Rebuilds gtm-desired-state.json and serializes gtm-container-import.json on
  both execute arms. The declined arm hands the file to the operator for the
  console import; the apply-elected arm pushes the same file through the API.
inputs:
  required:
    - key: deliverable_dir
      type: path
      description: "Deliverable directory holding analytics-apply-branch.json and receiving the import artifacts"
    - key: analytics_config_path
      type: path
      description: "Path to analytics-config.yaml (container type, goals, Clarity)"
    - key: project_slug
      type: string
      description: "Project identifier (kebab-case)"
  optional:
    - key: blueprint
      type: string
      description: "Blueprint name from the handoff envelope, passed through apply/execute-run; null outside blueprint mode. Gates native_tags scoping."
outputs:
  - key: gtm_container_import_path
    type: path
    description: "Path to gtm-container-import.json (written on the apply-elected and declined GTM branches)"
  - key: applicable
    type: boolean
    description: "True when the GTM branch applied and the import was written"
  - key: google_ads
    type: object
    description: "Declined only: google_ads in the outputs.json shape — link \"unverified\" for ga4_import, the record echo {method: \"native_tags\", conversion_id, labels} for native_tags; null when the record is absent"
---

# Declined Import

## Purpose

Writes `gtm-container-import.json`, the one container definition both execute
arms use. On the declined branch it is the operator's console-import file. On
the apply-elected branch `scripts/apply-gtm-api.ts` pushes the same file
through the API, so the two paths can never build different containers and the
operator always keeps the import file as a backup. This subroutine rebuilds
`gtm-desired-state.json` from the already-written `analytics-config.yaml`
goals and runs the serializer. It makes no API call.

## When to Use

- Called by `apply/execute-run` on the apply-elected and declined branches
- Only when `container.type=gtm`

## Skip Conditions

The entry ends as not applicable (logged, no files written) when the branch
artifact records a decision other than `apply-elected` or `declined`, or the
config container type is not `gtm`.

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `deliverable_dir` | Handoff | Deliverable directory |
| `analytics_config_path` | Handoff | Path to the written analytics-config.yaml |
| `project_slug` | Handoff | Project identifier |

## Process

### Step 1: Read the Branch Artifact

```
branch = Read({deliverable_dir}/analytics-apply-branch.json)   # schema analytics-apply-branch-v1
decision = branch.decision
gtm_container_public_id = branch.existing_targets.gtm_container_public_id
ga4_measurement_id = branch.existing_targets.ga4_measurement_id
```

### Step 2: Read the Analytics Config and the Google Ads Record

```
config = Read(analytics_config_path)
container_type = config.container.type
goals = config.goals[]
clarity_enabled = config.analytics?.clarity?.enabled OR config.clarity?.enabled OR false
clarity_project_id = config.analytics?.clarity?.project_id OR config.clarity?.project_id

google_ads = ParseYAML(Read("/.spec/shared/business/integrations/google-analytics.yaml")).google_ads   # file missing = record absent (null)
```

The record read runs on both arms (apply-elected and declined), the same idiom
as `prep/load-handoff` Step 6b; the native generator step in Step 4 and the
Step 6 output both consume the scoped record of Step 2b. A missing file or a
file without a `google_ads` record means null, not a halt: blueprint
validation already requires the record on the advertising-landing-page
blueprint.

The nested `analytics.clarity` form is canonical; the top-level `clarity`
form is the fallback for older configs.

### Step 2b: Scope the Record by Blueprint and Enforce Native Prerequisites

Blueprint scoping: a `native_tags` record applies only when the execution runs
for the advertising-landing-page blueprint. Match by basename so both
`advertising-landing-page` and `landing-pages/advertising-landing-page` forms
work; on any other blueprint, or when the handoff carries no blueprint, the
record is ignored exactly as if it were absent. `ga4_import`/`none` records
apply unchanged on every blueprint.

```
blueprint_name = basename(blueprint)   # null blueprint = no match
native_applies = (google_ads?.method == "native_tags") AND (blueprint_name == "advertising-landing-page")

IF native_applies:
  # These checks run before the Step 3 applicability gate, because a native
  # record makes the execute non-optional.
  privacy_context = ParseYAML(Read("/.spec/shared/business/legal/privacy-context.yaml"))   # fresh read at execute time
  IF privacy_context.advertising != "on":
    HALT: ADS_CONSENT_MISSING: google_ads.method native_tags emits Google Ads conversion tags (conversion_id {google_ads.conversion_id}), but /.spec/shared/business/legal/privacy-context.yaml lacks advertising: on. Amend the privacy-context record, or set google_ads.method none with an operator source.
  IF container_type != "gtm":
    HALT: INVALID_CONFIG: google_ads.method native_tags requires a gtm container (container.type gtm), got "{container_type}". Set container.type to "gtm", or set google_ads.method none with an operator source.
ELSE IF google_ads?.method == "native_tags":
  google_ads = null   # out of scope: not the advertising-landing-page blueprint, ignored as if absent
```

The execute-time enforcement mirrors `prep/analyze-requirements` Step 6
exactly but runs against the fresh record and privacy context at execute
time, closing the plan-to-execute window. `ga4_import`/`none` records skip the
scoping and the halts: they apply unchanged on every blueprint.

### Step 3: Applicability Gate

```
IF decision != "declined" AND decision != "apply-elected":
  Log: "Not applicable: decision is {decision} — the import is built only on the apply-elected and declined branches"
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

Then apply `subroutines/planning/generate-desired-state.md` Steps 2-6 against
that mapping result, unchanged:

- Step 2 (add the Clarity tag from `kit/gtm-templates/clarity-tag.json` when `clarity_enabled`)
- the `native_tags` Google Ads step (when the Step 2 record's method is `native_tags`, emit the signed Google Ads tags from the record — `Google Ads - Config` `dest_aw`, one `Google Ads - Conversion Linker` `gclidw` and one `awct` per record label, each `awct` on the trigger of the `gaawe` tag whose event equals its label key; `HALT: ADS_EVENT_MISSING` propagates when a label's event has no goal/`gaawe` tag)
- Step 4 (assign `_trigger_ref` values)
- Step 5 (validate every `__TRIGGER_REF__*__` resolves; `HALT: INVALID_TRIGGER_REF` propagates)
- Step 6 (build the desired-state object) with `mode: "apply"`,
  `decision: {decision from Step 1}`, `project_slug` from the handoff, and:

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

### Step 6: Append the No-API-Call Note (Declined Only)

The apply-elected arm skips this step; `scripts/apply-gtm-api.ts` appends its
own apply note.

```
IF decision == "apply-elected": SKIP to Step 7
IF {deliverable_dir}/api-log.md does not exist:
  Write it with an "# API Log" header for {project_slug}
    and the header lines "Mode: apply" and "API Mode: disabled"
ELSE:
  Rewrite its header lines to "Mode: apply" and "API Mode: disabled"
    (the plan-mode header still says "Mode: plan")

Append:
  "## Declined GTM import ({ISO timestamp})"
  "- No API calls were made: the apply/decline branch artifact records decision=declined."
  "- gtm-container-import.json was generated for manual import via the Tag Manager console."

google_ads = the record read in Step 2 (null when absent)
IF google_ads.method == "ga4_import":
  Append:
    "- Google Ads: unverified. Link GA4 property {ga4.property_id} to Google Ads customer {google_ads.customer_id} and import the key events generate_lead and phone_call in Google Ads manually."
  google_ads_output = {method: "ga4_import", customer_id: {customer_id digits}, link: "unverified"}
ELSE IF google_ads.method == "native_tags":
  Append:
    "- Google Ads: unverified. gtm-container-import.json already holds the skill-signed Google Ads tags for native_tags (Google Ads - Config dest_aw {google_ads.conversion_id}, Conversion Linker, one awct per label); whether the console import adds a second, unsigned dest_aw config tag is unproven — after importing, check the container in Tag Manager and remove any unsigned duplicate."
  google_ads_output = {method: "native_tags", conversion_id: {google_ads.conversion_id}, labels: {google_ads.labels}}
ELSE IF google_ads.method == "none":
  google_ads_output = {method: "none", source: {google_ads.source}}
ELSE:
  google_ads_output = null
```

The `googleAdsLinks` readback runs only on the apply-elected arm
(`scripts/apply-gtm-api.ts`). `google_ads_output` has the same shape as
`outputs.json` `google_ads` and is returned, not written to a file.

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
- Writes `outputs.json` (the apply script writes it on the apply-elected branch)

## Output

| Field | Type | Description |
|-------|------|-------------|
| `gtm_container_import_path` | path/null | Path to the written import, null when not applicable |
| `applicable` | boolean | Whether the GTM branch applied |
| `google_ads` | object/null | Declined only: `google_ads_output` from Step 6 |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `ADS_CONSENT_MISSING` | Blueprint-scoped `native_tags` record applies and the privacy-context record lacks `advertising: on` | `HALT: ADS_CONSENT_MISSING: google_ads.method native_tags ... lacks advertising: on ...` before any emission or write |
| `INVALID_CONFIG` | Blueprint-scoped `native_tags` record applies and container type is not `gtm` | `HALT: INVALID_CONFIG: google_ads.method native_tags requires a gtm container ...` before the applicability gate |
| `MISSING_IMPORT_INPUT` | Required public value missing | Propagated verbatim from serialize-gtm-import.js naming all missing fields |
| `INVALID_TRIGGER_REF` | Unknown trigger ref | Propagated from generate-desired-state Step 5 |
| `ADS_EVENT_MISSING` | `native_tags` record and a label's event has no goal/`gaawe` tag | Propagated from the `native_tags` Google Ads step of generate-desired-state |
| `DESIRED_STATE_PARSE_ERROR` / serializer failures | Malformed desired state or unresolved references | Propagated from serialize-gtm-import.js |

## Validation

- [ ] Branch artifact read; decision checked before any write
- [ ] Entry ends as not applicable (logged) when decision is neither apply-elected nor declined, or container is not gtm
- [ ] gtm-desired-state.json rebuilt via goal-to-gtm plus generate-desired-state Steps 2-6
- [ ] _metadata.import_requirements carries applicable, clarity_enabled, clarity_project_id (enabled only), public_id
- [ ] Serializer run via the exact write-deliverables Step 4 command
- [ ] api-log.md gained one no-API-call note and the header lines `Mode: apply` / `API Mode: disabled` (declined only)
- [ ] `google_ads.method` ga4_import on the declined arm: the note names the manual GA4-Ads link and `generate_lead` / `phone_call` import, and `google_ads` returns `link: "unverified"`
- [ ] `google_ads.method` native_tags on the declined arm: the note names the signed Ads tags already in the import file and the unsigned-duplicate caveat, and `google_ads` returns `{method: "native_tags", conversion_id, labels}`
- [ ] The `google_ads` record is read from the fixed integrations path on both arms (null when absent)
- [ ] A `native_tags` record applies only on the advertising-landing-page blueprint (basename match); on any other blueprint it is ignored as if absent, while `ga4_import`/`none` records apply unchanged on every blueprint
- [ ] An in-scope `native_tags` record halts `ADS_CONSENT_MISSING` when the freshly read privacy-context record lacks `advertising: on`, before any emission or write
- [ ] An in-scope `native_tags` record halts `INVALID_CONFIG` when the container type is not `gtm`; both halts run before the applicability gate
- [ ] No outputs.json written; no decision/fetch-docs/rewrite side effects
