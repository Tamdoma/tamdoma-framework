---
name: test-audit-live-site
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Runs the live-site audit for the seo workspace. Setup runs the free doctor
  and plan-audit's run-folder writer (tasks, fetch list, caps, page captures)
  under an approval_required checkpoint; pull charges the approved serp and
  business-info tasks inside per-command spend caps; analysis writes
  evidence.json, the model's fix-list.json, and a checked fix-list.md.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: seo
inputs:
  variants:
    - when:
        route: setup
      required:
        - key: site_url
          type: string
          description: "Site URL the audit plans tasks and fetches pages for."
        - key: keyword_run
          type: path
          description: "Keyword run folder holding phrases.yaml and answers/ manifests."
        - key: ia_run
          type: path
          description: "IA run folder holding page-plan.yaml."
        - key: business_dir
          type: path
          description: "Business folder holding facts/gbp-profiles.yaml."
        - key: serp_list
          type: path
          description: "SERP locations list JSON path."
    - when:
        route: pull
      required:
        - key: run_dir
          type: path
          description: "Run folder bound from the setup log's run folder: line."
    - when:
        route: analysis
      required:
        - key: run_dir
          type: path
          description: "Run folder bound from the setup log's run folder: line."

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff

routes:
  default:
    - phases/whole-skill-setup
    - phases/whole-skill-pull
    - phases/whole-skill-analysis
  setup:
    - phases/whole-skill-setup
  pull:
    - phases/whole-skill-pull
  analysis:
    - phases/whole-skill-analysis
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-live-site "$ARGUMENTS" --page 10`

# Live Site Audit

## Purpose
Provide the audit-skill destination for the `live-site-audit` blueprint. Setup scope writes the run folder (task files, fetch list, per-command caps, saved pages) and stops at the approval_required checkpoint. Pull scope charges the approved `serp` and `business-info` tasks inside each command's `--max-cost`. Analysis scope writes `evidence.json`, the model's `fix-list.json`, and renders `fix-list.md`.

## When This Skill Is Used
Orchestrator spawns the testing agent with this skill when:
- The `live-site-audit` blueprint enters setup, pull, or analysis scope.
- A live site's local pack, listings, pages and business records need one checked fix list.

## Dispatch
This skill dispatches setup, pull, and analysis through the subroutine table below. The orchestrator binds `run_dir` on pull and analysis handoffs from the setup log's `run folder:` line (see the blueprint `## Handoffs` section). A resolved route with entries still executes exactly as supplied. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Subroutines

| id | purpose | use when | multi-fit |
|---|---|---|---|
| `phases/whole-skill-setup` | Run the free doctor check and plan-audit's run-folder writer, printing the approval content. | The handoff requests `scope=setup` or `route=setup` for the audit preflight. | ordered-only |
| `phases/whole-skill-pull` | Run the approved serp and business-info commands inside per-command caps, reusing answers at $0 on resume. | The handoff requests `scope=pull` or `route=pull` with `run_dir` bound. | ordered-only |
| `phases/whole-skill-analysis` | Write evidence.json, instruct the model's fix-list.json, check it and render fix-list.md. | The handoff requests `scope=analysis` or `route=analysis` with `run_dir` bound. | ordered-only |

When the resolved route carries no entries, look for the best advertised subroutine or ordered set above; `default` is the whole-skill outcome path. Halt with `NEEDS_CLARIFICATION` when no safe plan exists or required inputs are missing.

## Input

### Handoff JSON (CC2.x Pattern)
This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

### Required Inputs (from handoff)
- `site_url`, `keyword_run`, `ia_run`, `business_dir`, `serp_list` - required when `route` resolves to `setup`
- `run_dir` - required when `route` resolves to `pull` or `analysis`; bound from the setup log's `run folder:` line

**Note:** This skill receives resolved inputs. It does not search for missing inputs. If required inputs are missing, it must halt.

## Process

### Step 0: Load Handoff (BLOCKING)
This step runs before any other work.

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: handoff_path`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_dir` (required; the `<site-slug>` audit directory for setup, `run_dir` itself for pull and analysis)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### 1. Load Dispatch Context
Load the resolved handoff payload and check whether the resolved route carries entries.

### 2. Resolve Route
Dispatch is controlled by the resolved route: `handoff.route`, then the blueprint phase's `route:`, then `default`.

### 3. Dispatch
If the resolved route carries entries, read each `subroutines/phases/<name>.md` target in the supplied order and execute it inline with the validated handoff. Do not reorder, skip, replace, or infer sibling targets.

### 4. Write Log Entry
Write the route's execution summary to `handoff.outputs.log_path`: for setup the `run folder:` line and `inventory:` fact, for pull the manifest names and spend lines, for analysis the evidence row count, item count and `fix-list.md` path.

### 5. Return
Return `DONE` without inventing procedure outputs.

## Output

### Deliverable Location
Write only to paths provided by `handoff.outputs.log_path` or `handoff.outputs.deliverable_dir`.

### Return Format

```text
DONE
Log: resolved handoff output path
```

## Validation Checklist

Before completing, verify:

- [ ] Step 0 (Load Handoff) executed first
- [ ] No invented data used for missing inputs
- [ ] Setup prints task files, fetch list and per-command caps before the approval
- [ ] Pull reads each cap from `plan.json`, never a computed product
- [ ] Pull and analysis consume the bound `run_dir`, never a new timestamp
- [ ] Analysis cites evidence row ids; finalize refuses unbacked items
- [ ] Execution log path is recorded

## Handoff Requirements

The receiving agent needs the bound `run_dir` (pull/analysis) or the five setup inputs, the log path, and the deliverable directory.
