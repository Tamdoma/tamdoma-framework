---
name: output/write-deliverables
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Writes all deliverable files to the output directory.
  Assembles content from previous subroutines into final artifacts.
---

# Write Deliverables

## Purpose

Writes all output files to `deliverable_dir`. Assembles content from templates and previous subroutine results into the final deliverable artifacts.

## When to Use

- After all processing is complete
- After API execution (if apply mode)
- Final step before writing execution log

---

## Input

| Input | Source | Description |
|-------|--------|-------------|
| `deliverable_dir` | From load-handoff | Output directory |
| `project_slug` | From load-handoff | Project identifier |
| `mode` | From load-handoff | plan or apply |
| `api_mode` | From check-credentials | enabled or disabled |
| `config` | From all decisions | Complete configuration |
| `desired_state` | From generate-desired-state | GTM payloads |
| `csp_hints` | From security-hints | CSP configuration |
| `api_results` | From execute-api-sequence | API call results (apply mode) |
| `fetched_docs` | From fetch-docs | Documentation content |

---

## Process

### Step 1: Ensure Output Directory Exists

```
IF deliverable_dir does not exist:
  Create directory: deliverable_dir

Log: "Output directory: {deliverable_dir}"
```

### Step 2: Write analytics-config.yaml

```
Using template: kit/templates/analytics-config.yaml.j2
Populate with:
  - created_date: today
  - project_slug: from input
  - mode: from input
  - api_mode: from input
  - container config: from decisions
  - analytics config: from decisions
  - goals: from input (with ga4_event mappings)
  - privacy config: from decisions
  - tracking config: from decisions
  - security config: from security-hints

Write to: {deliverable_dir}/analytics-config.yaml

Log: "Written: analytics-config.yaml"
```

### Step 3: Write gtm-desired-state.json

```
Write desired_state object (from generate-desired-state) to:
  {deliverable_dir}/gtm-desired-state.json

Log: "Written: gtm-desired-state.json"
```

### Step 4: Write client-side-tracking.md

```
Using template: kit/templates/client-side-tracking.md.j2
Populate with:
  - project_slug
  - ecommerce_platform
  - container_type
  - spa_mode
  - goals (for dataLayer events)
  - Platform-specific code examples from libraries/goal-event-mapping.md

Write to: {deliverable_dir}/client-side-tracking.md

Log: "Written: client-side-tracking.md"
```

### Step 5: Write implementation-guide.md

```
Using template: kit/templates/implementation-guide.md.j2
Populate with:
  - Configuration summary
  - Created resources (if apply mode)
  - Environment variables
  - Consent mode setup (from libraries/consent-patterns.md)
  - SPA tracking setup (if spa_mode)
  - Clarity setup (if clarity_enabled)
  - Fetched documentation (from fetch-docs)
  - CSP configuration
  - Verification checklist

Write to: {deliverable_dir}/implementation-guide.md

Log: "Written: implementation-guide.md"
```

### Step 6: Write outputs.json (Apply Mode Only)

```
IF mode == "apply" AND api_results exists:
  Using template: kit/templates/outputs.json.j2
  Populate with:
    - Container IDs from API results
    - Property IDs from API results
    - Data stream IDs from API results
    - Workspace info
    - Version info
    - Created triggers, tags, variables
    - Marked conversions

  Write to: {deliverable_dir}/outputs.json

  Log: "Written: outputs.json"

ELSE:
  Log: "Skipping outputs.json (plan mode or no API results)"
```

### Step 7: Write api-log.md

```
Using template: kit/templates/api-log.md.j2
Populate with:
  - Timestamp
  - Project slug
  - Mode
  - API mode
  - Call counts
  - API call details (if apply mode)
  - Notes about plan mode (if plan mode)

Write to: {deliverable_dir}/api-log.md

Log: "Written: api-log.md"
```

### Step 8: Write notes.md

```
Content:
  # Analytics Config Notes

  Generated: {timestamp}
  Project: {project_slug}
  Skill: arch-create-analytics-config v3.0

  ## Mode

  - Execution Mode: {mode}
  - API Mode: {api_mode}

  ## Decisions Made

  - Container Type: {container.type} (reason: {reason})
  - Consent Default: denied (GDPR-safe)
  - Clarity: {enabled/disabled} (source: {handoff/user})

  ## Assumptions

  {List of assumptions made during execution}

  ## Documentation Status

  {List of fetched docs and any fetch failures}

  ## Follow-up Required

  {Any manual steps needed}

Write to: {deliverable_dir}/notes.md

Log: "Written: notes.md"
```

### Step 9: Return Deliverables Summary

```
DELIVERABLES_WRITTEN
====================
Directory: {deliverable_dir}
Files: {file_count}

--- FILES ---
- analytics-config.yaml
- gtm-desired-state.json
- client-side-tracking.md
- implementation-guide.md
- api-log.md
- notes.md
{IF mode == "apply":}
- outputs.json
{END IF}
--- END FILES ---
```

---

## Output

| File | Purpose | Always Created |
|------|---------|----------------|
| `analytics-config.yaml` | Machine-readable config | Yes |
| `gtm-desired-state.json` | GTM payloads | Yes |
| `client-side-tracking.md` | Developer guide | Yes |
| `implementation-guide.md` | Implementation patterns | Yes |
| `api-log.md` | API call log | Yes |
| `notes.md` | Assumptions and guidance | Yes |
| `outputs.json` | Applied resource IDs | Only if mode=apply |

---

## Template Variables

### analytics-config.yaml.j2

| Variable | Source |
|----------|--------|
| `{created_date}` | Current date |
| `{project_slug}` | Input |
| `{mode}` | Input |
| `{api_mode}` | From credentials check |
| `{container_type}` | From container decision |
| `{container_id_env_var}` | "PUBLIC_GTM_CONTAINER_ID" (gtm) or omit line (ga4-direct) |
| `{measurement_id_env_var}` | "PUBLIC_GA4_MEASUREMENT_ID" |
| `{clarity_enabled}` | From Clarity decision |
| `{goals_yaml}` | Mapped goals array |
| `{consent_mode}` | From config |
| `{consent_default}` | "denied" when consent is required or unknown; "granted" only for confirmed opt-out-only/no-consent-required analytics |
| `{spa_mode}` | From config |
| `{script_src_yaml}` | From CSP hints |
| `{connect_src_yaml}` | From CSP hints |
| `{img_src_yaml}` | From CSP hints |

---

## Error Handling

| Error | Condition | Message |
|-------|-----------|---------|
| Directory creation fails | Permission error | HALT with error |
| File write fails | Disk error | HALT with error |
| Template not found | Missing template | HALT with error |

---

## Validation

- [ ] All 6 required files written
- [ ] outputs.json written only if apply mode
- [ ] No placeholder text in deliverables
- [ ] analytics-config.yaml matches schema
- [ ] gtm-desired-state.json valid JSON
- [ ] All markdown files have required sections
