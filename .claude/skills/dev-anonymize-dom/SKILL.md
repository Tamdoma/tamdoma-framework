---
name: dev-anonymize-dom
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Post-build sanitizer for satellite-network sites. Strips Astro generator fingerprints, hashes Tailwind class names per site, renames asset directories, and re-salts inner content hashes from post-mutation bytes. Emits audit-readable summaries, forensic reports, and distinct failure artifacts while preserving deterministic per-site output.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: dev
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: dist_path
      type: path
      path_class: workspace-artifact-root
      description: "Built dist directory to anonymize."
    - key: site_seed
      type: string
      description: "Deterministic per-site seed."
    - key: network_config_path
      type: path
      description: "Network anonymization configuration."
  optional:
    - key: subroutines
      type: array
      description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/full-pipeline
  diagnostic:
    - targeted/css-classes-only-diagnostic
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-anonymize-dom "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# DOM Anonymizer

## Purpose

Post-process a built site dist into a deterministic anonymized artifact for satellite-network deployment. The skill removes framework fingerprints, rewrites class and asset identifiers, and emits audit artifacts without running cross-site comparison in the hot path.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/full-pipeline` | Run the complete post-build DOM anonymization pipeline. | A built dist needs standard anonymization and artifact emission. | no | dist_path, site_seed, network_config_path | anonymized dist, success or failure artifacts, execution log |
| `targeted/css-classes-only-diagnostic` | Diagnose deterministic CSS class hashing and parser-backed reference rewrites. | CSS class anonymization needs isolated investigation. | yes | dist_path, site_seed, network_config_path | diagnostic findings |
| `validation/post-anonymization` | Validate the anonymized dist and emitted artifacts after mutation. | Post-mutation output requires verification before success is reported. | yes | dist_path, anonymization_artifacts | validation result |

Post-anonymization verification supports inline-only, local-link, and mixed CSS delivery; see `subroutines/validation/post-anonymization.md` for the per-check contracts.

When `handoff.subroutines` is omitted or empty, use `handoff.objective` and resolved `handoff.inputs.*` to choose the best advertised subroutine, run an ordered set, run the whole-skill/default path, or HALT with `NEEDS_CLARIFICATION`. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run Step 0 and startup validation before dispatch. Non-empty `handoff.subroutines` arrays execute exact targets in order, including the length-1 case `subroutines: ["partition/name"]`; never use a singular target field. Omitted or empty targets delegate local planning to this `SKILL.md`; `handoff.mode` does not decide dispatch behavior. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Input

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

Required handoff inputs:
- `dist_path`: Built dist directory to anonymize.
- `site_seed`: Deterministic per-site seed.
- `network_config_path`: Network anonymization configuration.

Optional handoff inputs:
- `subroutines`: Ordered dispatcher targets.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`.
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: handoff_path`.
3. Validate `$schema` is `handoff-v1`.
4. Extract `handoff.inputs.*`.
5. Extract `handoff.outputs.log_path`.
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`.

### Step 1: Validate Inputs (BLOCKING)

Check provided inputs:
- `dist_path`
- `site_seed`
- `network_config_path`
- `handoff.outputs.log_path`

If any required input is missing, halt with `HALT: MISSING_INPUT: [list]`.

### Step 2: Dispatch or Plan

If `handoff.subroutines` is non-empty, load each listed `subroutines/[partition]/[name].md` file in array order and execute inline.

If `handoff.subroutines` is omitted or empty, select the advertised route that matches the objective and resolved inputs.

### Step 3: Run Selected Work

Execute the selected subroutine procedure. Keep subroutine-specific logic inside the subroutine file.

### Final Step: Write Execution Log

Write the execution log exactly to `handoff.outputs.log_path`.

## Output

Runtime outputs are owned by the selected subroutine and the handoff contract. The full pipeline emits anonymization status artifacts, audit-readable summaries, forensic reports, and a log at `handoff.outputs.log_path`.

## Validation Checklist

### Execution
- [ ] Handoff loaded before dispatch.
- [ ] Required inputs verified before mutation.
- [ ] Non-empty `handoff.subroutines` executed exactly in array order.
- [ ] Execution log written to `handoff.outputs.log_path`.

### Anonymization
- [ ] Deterministic output is produced for the same input dist, seed, config, and anonymizer version.
- [ ] A second run returns `ALREADY_ANONYMIZED` without further mutation.
- [ ] Drifted input halts with `DIST_DRIFT_DETECTED`.
- [ ] Failure writes `anonymizer-failure.json` and quarantines dist without writing success artifacts.
- [ ] Pairwise cross-site comparison remains outside this skill hot path.

## Quality Criteria

Good outputs:
- Preserve deterministic per-site anonymization.
- Emit audit-readable artifacts that distinguish success, idempotency, drift, and failure.
- Keep parser-backed rewrites aligned across HTML, CSS, JS, and asset references.

Bad outputs:
- Rewrite only part of a reference graph.
- Hide failure behind success-shaped artifacts.
- Run cross-site pairwise audit work inside the anonymizer hot path.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
