---
name: test-audit-journey-strategy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Dispatches the strategy workspace Journey Strategy audit producers from one scoped handoff. It records R0 intelligence, places the measured diffusion curve, builds each R1-R7 audit part, renders the client report, and declares post-approval shared promotion for audit/journey-strategy through scope-keyed leaf subroutines with explicit deliverable paths.
model: claude-opus-5-5
effort: high
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: test
inputs:
  required:
    - key: scope
      type: enum
      values: [intake, harvest, recon, sweep, keywords, substrate, diffusion-curve, reach, relevance, relatability, manifesto, identity, nurture, crm, reliance, reality-pr, reality-audit, report, promote, distill]
      description: "Blueprint or extension phase scope: one of the 19 Journey Strategy audit producers, or `distill` for the extension-context consumable transform."
    - key: client_slug
      type: string
      description: "Client slug for .spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/."
  optional:
    - key: run_path
      type: path
      description: "Resolved Journey Strategy audit run directory. Defaults to .spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/ when omitted."
    - key: client_brief_path
      type: path
      description: "Resolved client brief or intake source used by intake and downstream R0 producers."
    - key: approval_path
      type: path
      description: "Operator approval evidence required by promote."
    - key: report_path
      type: path
      source: deliverable
      description: "Report path declared by the report-build handoff and required by promote."
    - key: strategy_output_path
      type: path
      description: "Target folder for the distilled business-strategy consumables. Used by distill only; defaults to .spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/ built from the active workspace plus client_slug when omitted. HALTs MISSING_INPUT when client_slug is missing."

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff

kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: ../_shared/libraries/journey-strategy-methodology.md
      purpose: Shared Journey Strategy methodology spine and canonical term table.
    - path: ../_shared/libraries/journey-strategy-canon.md
      purpose: Shared R0-R7 journey order, checkpoints, and canon laws.
context_loading:
  mode: conditional
  always:
    libraries:
      - ../_shared/libraries/journey-strategy-methodology.md
  targets:
    full:
      libraries:
        - ../_shared/libraries/journey-strategy-canon.md
    subroutines:
      finalize/distill-business-strategy:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      finalize/promote-deliverable:
        libraries: []
      phases/build-crm:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-diffusion-curve:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-identity:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-manifesto:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-nurture:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-reach:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-reality-audit:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-reality-pr:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-relatability:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-relevance:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      phases/build-reliance:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      r0/extract-keywords:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      r0/harvest-surfaces:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      r0/pull-ahrefs-data:
        libraries: []
      r0/recon-category:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      r0/record-intake:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      r0/sweep-signals:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      r0/synthesize-substrate:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
      report/build-report:
        libraries:
          - ../_shared/libraries/journey-strategy-canon.md
routes:
  default: []
  intake:
    - r0/record-intake
  harvest:
    - r0/harvest-surfaces
  recon:
    - r0/recon-category
  sweep:
    - r0/sweep-signals
  keywords:
    - r0/extract-keywords
  substrate:
    - r0/synthesize-substrate
  diffusion-curve:
    - phases/build-diffusion-curve
  reach:
    - phases/build-reach
  relevance:
    - phases/build-relevance
  relatability:
    - phases/build-relatability
  manifesto:
    - phases/build-manifesto
  identity:
    - phases/build-identity
  nurture:
    - phases/build-nurture
  crm:
    - phases/build-crm
  reliance:
    - phases/build-reliance
  reality-pr:
    - phases/build-reality-pr
  reality-audit:
    - phases/build-reality-audit
  report:
    - report/build-report
  promote:
    - finalize/promote-deliverable
  distill:
    - finalize/distill-business-strategy
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-journey-strategy "$ARGUMENTS" --page 10`


# Journey Strategy Audit

## Purpose
Provide the `test-audit-journey-strategy` destination for the `journey-strategy-audit` blueprint. The skill dispatches each producing `scope` token to exactly one advertised leaf subroutine, writes the scoped audit part under the strategy workspace run path, and declares the approved `audit/journey-strategy` pack for shared promotion.

## When This Skill Is Used
Orchestrator spawns this skill when the strategy workspace enters a `journey-strategy-audit` phase with `skill: test-audit-journey-strategy`. The two coverage checks stay owned by `test-verify`; the report review stays manual.

## Dispatch
This skill dispatches 20 scopes — the 19 blueprint producer scopes plus the extension-context `distill` — through the table below. A resolved route with entries still executes exactly as supplied. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

Scope dispatch map: `intake -> r0/record-intake`; `harvest -> r0/harvest-surfaces`; `recon -> r0/recon-category`; `sweep -> r0/sweep-signals`; `keywords -> r0/extract-keywords`; `substrate -> r0/synthesize-substrate`; `diffusion-curve -> phases/build-diffusion-curve`; `reach -> phases/build-reach`; `relevance -> phases/build-relevance`; `relatability -> phases/build-relatability`; `manifesto -> phases/build-manifesto`; `identity -> phases/build-identity`; `nurture -> phases/build-nurture`; `crm -> phases/build-crm`; `reliance -> phases/build-reliance`; `reality-pr -> phases/build-reality-pr`; `reality-audit -> phases/build-reality-audit`; `report -> report/build-report`; `promote -> finalize/promote-deliverable`; `distill -> finalize/distill-business-strategy`.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `finalize/distill-business-strategy` | Distill the completed Journey Strategy audit run into the nine business-strategy consumables (eight purpose-named files plus `SOURCE.md`). | `scope=distill` in `journey-strategy-buildout` extension context after the audit excursion completes. | ordered-only | client_slug, run_path, strategy_output_path | nine strategy consumables + SOURCE.md |
| `finalize/promote-deliverable` | Declare the approved Journey Strategy audit run as shared-owned for infrastructure promotion. | `scope=promote` after manual report approval. | ordered-only | client_slug, run_path, approval_path, report_path | shared promotion declaration |
| `phases/build-crm` | Build the R5 CRM audit part. | `scope=crm`. | ordered-only | client_slug, run_path | crm.md |
| `phases/build-diffusion-curve` | Build the measured adoption-curve placement part (mechanism + offer bands per market) and its machine verification bundle. | `scope=diffusion-curve`. | ordered-only | client_slug, run_path, client-declared markets | diffusion-curve.md + diffusion-curve-bundle.json |
| `phases/build-identity` | Build the R4 resonance identity audit part. | `scope=identity`. | ordered-only | client_slug, run_path | identity.md |
| `phases/build-manifesto` | Build the R4 resonance manifesto audit part. | `scope=manifesto`. | ordered-only | client_slug, run_path | manifesto.md |
| `phases/build-nurture` | Build the R5 nurture audit part. | `scope=nurture`. | ordered-only | client_slug, run_path | nurture.md |
| `phases/build-reach` | Build the R1 reach audit part. | `scope=reach`. | ordered-only | client_slug, run_path | reach.md |
| `phases/build-reality-audit` | Build the R7 category reality audit part. | `scope=reality-audit`. | ordered-only | client_slug, run_path | reality-audit.md |
| `phases/build-reality-pr` | Build the R7 reality PR audit part. | `scope=reality-pr`. | ordered-only | client_slug, run_path | reality-pr.md |
| `phases/build-relevance` | Build the R2 relevance and IA audit part. | `scope=relevance`. | ordered-only | client_slug, run_path | relevance.md |
| `phases/build-relatability` | Build the R3 relatability audit part. | `scope=relatability`. | ordered-only | client_slug, run_path | relatability.md |
| `phases/build-reliance` | Build the R6 reliance audit part. | `scope=reliance`. | ordered-only | client_slug, run_path | reliance.md |
| `r0/extract-keywords` | Extract keyword and demand signals for R0. | `scope=keywords`. | ordered-only | client_slug, run_path | keywords.md |
| `r0/harvest-surfaces` | Harvest owned surfaces and prior assets for R0. | `scope=harvest`. | ordered-only | client_slug, run_path | harvest.md |
| `r0/pull-ahrefs-data` | Pull real Ahrefs authority or keyword data for R0 via the shared Ahrefs client. | Ahrefs-mode step inside `r0/sweep-signals` or `r0/extract-keywords`, or direct named-route targeting. Refuses without an ahrefs source choice. | ordered-only | operation, client_slug, run_path | ahrefs/authority-snapshot.json or ahrefs/keyword-surfaces.json + pull-log.json |
| `r0/record-intake` | Record the client brief in Journey Strategy intake form. | `scope=intake`. | ordered-only | client_slug, client_brief_path, run_path | intake.md |
| `r0/recon-category` | Gather competitive and category context. | `scope=recon`. | ordered-only | client_slug, run_path | recon.md |
| `r0/sweep-signals` | Sweep gathered sources for marketing-health signals. | `scope=sweep`. | ordered-only | client_slug, run_path | sweep.md |
| `r0/synthesize-substrate` | Synthesize the audience-concept substrate. | `scope=substrate`. | ordered-only | client_slug, run_path | substrate.md |
| `report/build-report` | Build the client-facing Journey Strategy audit report from all parts. | `scope=report`. | ordered-only | client_slug, run_path | report.md |

## Input

### Handoff JSON
This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema` is `handoff-v1`.
3. Extract `handoff.inputs.scope`, `client_slug`, `run_path`, `client_brief_path`, `approval_path`, and `report_path`.
4. Extract `handoff.outputs.log_path` and any explicit deliverable path or directory.
5. HALT if `$ARGUMENTS` is empty or the handoff is invalid.

## Process

### Step 0: Load Handoff (BLOCKING)
Run handoff loading before dispatch. If `$ARGUMENTS` is empty, return `HALT: MISSING_INPUT: handoff_path`. If the handoff schema or required output path is invalid, return `HALT: INVALID_HANDOFF`.

### Step 1: Input Validation (BLOCKING)
See: `/.claude/skills/_shared/common-boilerplate.md#input-validation`

Required inputs:
- `scope`: one of the 20 scopes (19 producers plus `distill`).
- `client_slug`: client slug for the Journey Strategy audit run.
- `client_brief_path`: required when `scope == intake`.
- `approval_path` and `report_path`: required when `scope == promote`.

Resolve `run_path` from the handoff or from `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/`. For `scope == distill`, resolve `strategy_output_path` from the handoff or default it to `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/` built from the active workspace plus `client_slug`. HALT `MISSING_INPUT` when `client_slug` is missing; do not invent source material.

### Step 2: Dispatch
If the resolved route carries entries, read each target in array order and execute only those targets inline.

If the resolved route carries no entries, route `scope` through the dispatch map above. Read the selected `subroutines/<partition>/<name>.md` file and execute it inline with the validated handoff.

### Step 3: Write Log Entry
Write `handoff.outputs.log_path` with the resolved scope, chosen subroutine plan, run path, produced audit part or promotion declaration, and any HALT returned by the selected leaf.

## Output

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] Step 0 ran before dispatch.
- [ ] `scope` is one of the 20 tokens (19 blueprint producers plus `distill`).
- [ ] Every blueprint `test-audit-journey-strategy` scope maps to exactly one catalog row.
- [ ] Resolved route entries executed exactly as supplied.
- [ ] The selected leaf read `libraries/run-spine.md` and its mapped method library.
- [ ] The output landed under `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/` (producer scopes) or under the resolved `strategy_output_path` (`distill`).
- [ ] This skill carries no verifier subroutines; `substrate-coverage` is a registered `test-verify` route owned by the substrate-verify-route work and `report-coverage` remains on `test-verify`.
- [ ] `report-review` remains manual.
- [ ] No invented audit data or placeholder output remains.

## Handoff Requirements

The receiving agent needs the resolved `scope`, `client_slug`, `run_path`, `handoff.outputs.log_path`, and any scope-specific input named in the selected leaf.
