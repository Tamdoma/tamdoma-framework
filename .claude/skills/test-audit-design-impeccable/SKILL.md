---
name: test-audit-design-impeccable
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Validates Tamdoma design artifacts for generated-interface tells before blueprint progression. It loads the shared impeccable-design-contract library, audits mockups and component libraries, records pass-1 findings, captures browser evidence through the framework connector, applies waivers after findings, and blocks unwaived hard-fail anti-patterns.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: testing
context: fork
context_loading:
  mode: conditional
  always:
    libraries:
      - ../_shared/libraries/impeccable-design-contract/INDEX.md
  targets:
    full:
      libraries: []
    subroutines:
      validation/anti-ai-design-smell:
        libraries: []
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Current phase handoff JSON whose declared outputs identify design artifacts."
    - key: run_root
      type: path
      description: "Directory where impeccable-audit.json and impeccable-audit.md are written."
  optional:
    - key: previous_phase_handoff_path
      type: path
      description: "Previous phase handoff JSON, required only for rules that compare upstream artifacts."
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: ../_shared/libraries/impeccable-design-contract/INDEX.md
      purpose: "Rule index and severity contract for pass-1 and pass-2 design audit behavior."
routes:
  default:
    - validation/anti-ai-design-smell
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Audit Design Impeccable

## Purpose

Validate design outputs against the shared Impeccable-derived contract before the orchestrator advances past design phases. The skill is a framework quality gate, not a visual refactor tool: it reports findings, applies explicit waivers, emits stable halt codes, and leaves artifact edits to the producing design skills.

## Startup Contract

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema: handoff-v1`.
3. Resolve `handoff.inputs.phase_handoff_path`, `handoff.inputs.run_root`, and optional `handoff.inputs.previous_phase_handoff_path`.
4. Resolve `handoff.outputs.log_path`.
5. HALT `MISSING_INPUT: <key>` when a required input is absent.
6. Create the run root before writing audit artifacts.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `validation/anti-ai-design-smell` | Runs the two-pass design anti-smell contract against artifacts resolved from a phase handoff. | Blueprint design audit phases and direct audit requests. | no | phase_handoff_path, run_root, previous_phase_handoff_path | impeccable-audit.json, impeccable-audit.md, halt code |

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`

When `handoff.subroutines` is non-empty, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When `handoff.subroutines` is omitted or empty, local-plan from `handoff.objective` plus resolved inputs. Choose `validation/anti-ai-design-smell` when the objective asks to audit design artifacts and both required inputs are present. Halt with `NEEDS_CLARIFICATION` when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["validation/anti-ai-design-smell"]
  rationale: "Design audit requested with phase handoff and run root."
```

## Process

1. Run startup and handoff validation.
2. Load `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`.
3. Dispatch `validation/anti-ai-design-smell`.
4. Write execution log at `handoff.outputs.log_path`.
5. Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```

## Output

| File | Description |
|---|---|
| `<run_root>/impeccable-audit.json` | Structured pass-1 findings, pass-2 applicability, waivers, and verdict. |
| `<run_root>/impeccable-audit.md` | Human-readable audit summary for checkpoint and review. |
| `handoff.outputs.log_path` | Execution log with deliverable paths and halt/ok result. |

## Validation Checklist

- [ ] Handoff JSON read before any artifact work.
- [ ] `phase_handoff_path` exists and is parsed before artifact resolution.
- [ ] Rule index and every pass-1 rule file are shape-validated before matching.
- [ ] Pass 1 loads only rules where `binds_to_pass == 1`.
- [ ] `hard-fail` rules block on any unwaived match.
- [ ] `requires-calibration` density rules emit non-blocking calibration findings.
- [ ] Pass 2 HALTs unless structured-output enforcement is available.
- [ ] Browser evidence routes through `connectors/browser-automation` or an existing matching `browser_packs:` entry.
- [ ] Waived findings remain visible in `impeccable-audit.json`.
- [ ] `impeccable-audit.json`, `impeccable-audit.md`, and the execution log are written.

## Quality Criteria

Good audit output names the artifact, rule id, severity, upstream band, snippet, waiver status, and whether the finding blocks phase advancement.

Bad audit output silently drops waived findings, treats `requires-calibration` as blocking, invents unlisted rules, or calls raw browser tooling instead of the framework connector.
