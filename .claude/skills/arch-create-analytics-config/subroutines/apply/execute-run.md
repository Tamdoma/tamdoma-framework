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
  - key: google_ads
    type: object
    description: "Declined only: the google_ads record from apply/declined-import (link \"unverified\" for ga4_import); the apply arm records it in outputs.json"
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

## Process

### Step 1: Read the Branch Artifact

```
branch_path = {deliverable_dir}/analytics-apply-branch.json

IF branch_path does not exist:
  HALT: ANALYTICS_APPLY_BRANCH_MISSING: {branch_path}

branch = Read(branch_path)                # schema analytics-apply-branch-v1
decision = branch.decision
```

The branch artifact is written by `api/check-credentials` and is the only
source of the decision and the operator public IDs. Every arm below re-reads it
by its own contract; this read exists to pick the arm.

### Step 2: Dispatch on the Decision

```
IF decision == "apply-elected":   → Step 3
IF decision == "declined":        → Step 4
ELSE:
  HALT: BRANCH_DECISION_UNSUPPORTED: analytics-apply-branch.json decision {decision}
```

### Step 3: Apply-Elected Arm

#### Step 3b: Build and Verify the Container File

```
Invoke subroutine: apply/declined-import
  deliverable_dir: {deliverable_dir}
  analytics_config_path: {analytics_config_path}
  project_slug: {project_slug}
  blueprint: {handoff.blueprint OR null}
→ gtm_container_import_path, applicable
```

`apply/declined-import` receives the handoff's `blueprint` and applies the
blueprint scoping rule: a `native_tags` record applies only on the
advertising-landing-page blueprint (basename match) and is ignored as if
absent on any other blueprint, while `ga4_import`/`none` records apply
unchanged on every blueprint. Its execute-time enforcement halts propagate:
`ADS_CONSENT_MISSING` when an in-scope `native_tags` record lacks the privacy
record's `advertising: on`, and `INVALID_CONFIG` when the container type is
not `gtm`.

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
  --deliverable-dir "{deliverable_dir}" \
  --integrations-path ".spec/shared/business/integrations/google-analytics.yaml" \
  --blueprint "{handoff.blueprint}"
```

`--blueprint` passes the handoff envelope's blueprint value verbatim: the CLI
applies the same Step 2b scoping as the import builder (basename matching
inside, same as the builder), so the effective `google_ads` record agrees on
both arms. Omit the flag only outside blueprint mode — a null blueprint
matches no scope, and a `native_tags` record is then ignored as absent.

The script reads `analytics-apply-branch.json`, `gtm-container-import.json` and
`gtm-desired-state.json`, configures the existing container and GA4 property,
publishes, reads the live version back, writes `{deliverable_dir}/outputs.json`
and appends the apply note to `api-log.md`. Rerun behavior and halt codes live in the
script header. No rollback exists.

Before any change the script reads the `google_ads` record of the
integrations file through the same Step 2b blueprint scoping. For `method: ga4_import` it lists the GA4 property's Google
Ads links (`GET properties/{property}/googleAdsLinks`) and matches
`customer_id`; no match HALTs `ADS_LINK_MISSING`. For `method: native_tags` it
reads no Ads links: instead it checks the import file's Ads tags agree with the
record before any write (`ADS_IMPORT_MISMATCH` — missing or duplicate
`dest_aw`/`gclidw`, wrong AW ID or digits, wrong label, wrong trigger, extra
parameter key) and halts `DUPLICATE_GOOGLE_TAG` when a foreign unpaused config
tag (`dest_aw`/`googtag`) for the record's AW ID or a foreign unpaused `awct`
with the same conversion ID and label already exists in the container.
For `ga4_import` or `none`, or an absent effective record (no `google_ads`
record in the file, or a `native_tags` record scoped out by the blueprint),
any `dest_aw`, `awct`, or `gclidw` in the import
file also halts `ADS_IMPORT_MISMATCH` before any write. After switching
methods, rebuild the import from the current record to clear stale Ads tags.
`outputs.json` records `google_ads` as the matched link (`ga4_import`), the
record echo `{method: "native_tags", conversion_id, labels}` (`native_tags`),
the operator `source` (`none`), or `null` when the file has no record.

The `googleAdsLinks` check runs only on this API arm. The declined arm makes no
Google call, so `apply/declined-import` Step 6 logs the manual GA4-Ads link and
key-event import (`ga4_import`) or the signed-import caveat (`native_tags`)
and returns `google_ads` with `link: "unverified"` or the native record echo.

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
returns `gtm_container_import_path` and `google_ads`.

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
| `google_ads` | object/null | Declined arm only: same shape as outputs.json `google_ads`, with `link: "unverified"` for ga4_import |

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| `ANALYTICS_APPLY_BRANCH_MISSING` | Branch artifact absent | `HALT: ANALYTICS_APPLY_BRANCH_MISSING: {path}` |
| `BRANCH_DECISION_UNSUPPORTED` | Decision is neither apply-elected nor declined | `HALT: BRANCH_DECISION_UNSUPPORTED: analytics-apply-branch.json decision {value}` |
| `APPLY_NEEDS_GTM_CONTAINER` | Apply elected on a non-GTM container | `HALT: APPLY_NEEDS_GTM_CONTAINER: ...` |
| `ADS_LINK_MISSING` | `google_ads.method` ga4_import and no GA4 Google Ads link for `customer_id` | `ADS_LINK_MISSING: properties/{id} has no Google Ads link for customer {customer_id} ...` |
| `ADS_IMPORT_MISMATCH` | `google_ads.method` native_tags and the import file's Ads tags disagree with the record (missing or duplicate `dest_aw`/`gclidw`, wrong AW ID or digits, wrong label, wrong trigger, extra parameter key) | Propagated from scripts/apply-gtm-api.ts before any write; remedy: rebuild the import through the documented steps or fix the record |
| `ADS_IMPORT_MISMATCH` | `google_ads.method` is `ga4_import` or `none` or the effective record is absent (no `google_ads` record, or `native_tags` scoped out by blueprint) and the import file contains `dest_aw`, `awct`, or `gclidw` | Rebuild the import from the current record so it contains no Ads tags, then rerun |
| `DUPLICATE_GOOGLE_TAG` (AW) | `google_ads.method` native_tags and a foreign unpaused config tag (`dest_aw`/`googtag`) for the record's AW ID, or a foreign unpaused `awct` with the same conversion ID and label, exists | Propagated from scripts/apply-gtm-api.ts before any write; remedy: remove the foreign tag in Tag Manager, then rerun |
| `ADS_CONSENT_MISSING` | `google_ads.method` `native_tags` applies on the advertising-landing-page blueprint and the freshly read privacy record lacks `advertising: on` | Propagated from `apply/declined-import` before any emission or write; remedy: amend the privacy-context record or switch the method with an operator source |
| `INVALID_CONFIG` | `google_ads.method` `native_tags` applies on the advertising-landing-page blueprint and the container type is not `gtm` | Propagated from `apply/declined-import` before the applicability gate; remedy: `container.type` `gtm`, or switch the method with an operator source |
| `ADS_EVENT_MISSING` | `google_ads.method` native_tags and a label's event has no goal/`gaawe` tag | Planning/emission halt, propagated from generate-desired-state through `apply/declined-import` |
| Any `scripts/apply-gtm-api.ts` halt | Propagated | stderr verbatim; fixes in `google-oauth.md` Troubleshooting |
| `MISSING_IMPORT_INPUT` / `INVALID_TRIGGER_REF` | Propagated | From `apply/declined-import` |

## Validation

- [ ] Branch artifact read first; missing file HALTs `ANALYTICS_APPLY_BRANCH_MISSING`
- [ ] Apply arm builds and verifies gtm-container-import.json before any Google call
- [ ] scripts/apply-gtm-api.ts wrote outputs.json with readback.matched true
- [ ] `google_ads.method` ga4_import: outputs.json `google_ads` names the matched GA4 Google Ads link
- [ ] `google_ads.method` native_tags: outputs.json `google_ads` echoes `{method: "native_tags", conversion_id, labels}` and no Ads-link readback runs
- [ ] `google_ads.method` native_tags: `ADS_IMPORT_MISMATCH` and the AW `DUPLICATE_GOOGLE_TAG` fire before any write on disagreement or foreign duplicates
- [ ] The handoff's `blueprint` is passed into `apply/declined-import` and as `--blueprint` into scripts/apply-gtm-api.ts (omitted only outside blueprint mode); a `native_tags` record applies only on the advertising-landing-page blueprint and is ignored as if absent elsewhere
- [ ] `ADS_CONSENT_MISSING` (missing `advertising: on`) and `INVALID_CONFIG` (container type not `gtm`) propagate from `apply/declined-import` for an in-scope `native_tags` record before emission and writes
- [ ] Declined arm runs declined-import inline with zero API calls
- [ ] Declined arm with `google_ads.method` ga4_import: api-log.md names the manual GA4-Ads link and the `generate_lead` / `phone_call` import, and `google_ads` returns `link: "unverified"`
- [ ] Unknown decision HALTs `BRANCH_DECISION_UNSUPPORTED` naming the value
