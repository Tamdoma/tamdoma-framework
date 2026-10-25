---
name: test-audit-design-impeccable
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Validates Tamdoma design artifacts for generated-interface tells before blueprint progression. It loads the shared impeccable-design-contract library, audits mockups and component libraries, records findings, captures browser evidence through the framework connector, applies waivers after findings, and blocks unwaived hard-fail anti-patterns.
model: claude-opus-5-5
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
      phases/whole-skill-default:
        libraries: []
      phases/rendered-variant-review:
        libraries: []
      phases/composition-slot-audit:
        libraries: []
      phases/rendered-satellite-review:
        libraries: []
      phases/rendered-satellite-variety:
        libraries: []
      repairs/rendered-satellite-repair:
        libraries: []
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Current phase handoff JSON whose declared outputs identify design artifacts."
  optional:
    - key: previous_phase_handoff_path
      type: path
      description: "Previous phase handoff JSON, required only for rules that compare upstream artifacts."
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: ../_shared/libraries/impeccable-design-contract/INDEX.md
      purpose: "Rule index and severity contract for the design audit."
routes:
  default:
    - phases/whole-skill-default
  rendered-variants:
    - phases/rendered-variant-review
  composition-slots:
    - phases/composition-slot-audit
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-design-impeccable "$ARGUMENTS" --page 10`


# Audit Design Impeccable

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/whole-skill-default` | Runs the existing impeccable design audit unchanged for non-variant callers. | `default` route | no | phase_handoff_path, previous_phase_handoff_path | impeccable-audit.json, impeccable-audit.md, log |
| `phases/rendered-variant-review` | Rendered P1 functional + P2 distinctness review of the 3 homepage variants with repairs and summary. | `rendered-variants` route on `mockups-impeccable-audit` | no | variants_dir, plan, briefs_dir | variant-NN.json, repairs.json, summary.json |
| `phases/composition-slot-audit` | Mechanical composition slot checklist with `missing_slots` repairs via the gate-repairs adapter. | `composition-slots` route on `composition-maps-impeccable-audit` | no | phase_handoff_path (compositions dir, manifest) | findings.json, repairs.json, log |
| `phases/rendered-satellite-review` | P1 functional plus P2 distinctness judgment of one rendered satellite site against its peers; writes site-review.json through the records module. | `test-rendered-satellite-batch` units of type `site` | no | spec_path (capture manifest), peers manifests | site-review.json |
| `phases/rendered-satellite-variety` | Pairwise same-design judgment across a network's rendered homepages; writes variety-findings.json through the records module. | `test-rendered-satellite-batch` units of type `homepage-variety` | no | spec_path (variety spec) | variety-findings.json |
| `repairs/rendered-satellite-repair` | Applies an assignment repair through apply-review-repair.ts, then re-judges the site against peers. | `test-rendered-satellite-batch` repair units of kind `assignment` | no | path, spec_path | site-review.json |

## Purpose

Validate design outputs against the shared Impeccable-derived contract before the orchestrator advances past design phases. The skill is a framework quality gate, not a visual refactor tool: it reports findings, applies explicit waivers, emits stable halt codes, and leaves artifact edits to the producing design skills.

## Startup Contract

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema: handoff-v1`.
3. Resolve `handoff.inputs.phase_handoff_path` and optional `handoff.inputs.previous_phase_handoff_path`.
4. Resolve `handoff.outputs.deliverable_dir`, `handoff.outputs.log_path`, and top-level `handoff.phase`.
5. HALT `MISSING_INPUT: <key>` when a required input is absent (a null/absent top-level `phase` halts `MISSING_INPUT: phase`).
6. Run `bun .claude/skills/test-audit-design-impeccable/scripts/allocate-run-dir.ts <deliverable_dir> <phase>` to mint the run directory before writing audit artifacts.

## Execution

This skill resolves a route through `inject-context.ts` and executes the injected subroutine document for that route: `default` runs `phases/whole-skill-default` (the Process below), `rendered-variants` runs `phases/rendered-variant-review`, `composition-slots` runs `phases/composition-slot-audit`. The skill is a leaf executor: it does not spawn sibling skills, infer unrelated workspace state, or edit design artifacts. The execution log records `Route: <resolved-route>`.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `phase_handoff_path` | path | Current phase handoff whose declared outputs identify design artifacts. |
| `previous_phase_handoff_path` | path | Optional previous handoff, only when a rule needs upstream comparison. |

## Rule Contract

Load `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` and every rule where `binds_to_pass == 1`.

Severity tracks the contract verbatim:

| severity | validator behavior |
|---|---|
| `hard-fail` | Any unwaived match blocks. |
| `density-capped` | `requires-calibration` emits non-blocking calibration findings until thresholds are calibrated. |
| `advisory` | Loaded and reported; never blocks. |

The loader validates that each loaded rule exposes `rule_id`, `category`, `severity`, `upstream_band`, `provenance`, `binds_to_pass`, `threshold`, and `failure_output`. Schema drift blocks the phase with `RULE_SCHEMA_MISMATCH`; do not silently skip changed rules.

## Failure Record

```typescript
interface AntiAiDesignSmellFailure {
  target_artifact: string;
  line: number;
  case:
    | "RULE_SCHEMA_MISMATCH"
    | "HARD_FAIL_MATCH"
    | "DENSITY_CAP_EXCEEDED";
  rule_id: string;
  matched_text: string;
  detail: Record<string, string>;
}
```

## Process

1. Run startup and handoff validation, minting the run directory before any artifact work.
2. Load `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`.
3. Load all pass-1 rule files and validate their shape.
4. Load the phase handoff and resolve artifact paths from declared outputs.
5. Run pass 1 over each artifact.
6. Route evidence capture by route: `default` captures 1440px desktop and 390px mobile evidence through `connectors/browser-automation`, or through an existing `browser_packs:` recipe when the blueprint already references one, for audit artifacts written under the run directory; `rendered-variants` captures per-variant rendered evidence through `kit/scripts/review-variants.mjs` per `phases/rendered-variant-review`.
7. Write `<run_dir>/impeccable-audit.json` and `<run_dir>/impeccable-audit.md`. A blocked artifact write ends `VALIDATION_BLOCKED: anti-ai-design-smell: <reason>` and is never `VALIDATION_OK` with JSON embedded in the log.
8. Apply waivers from `.spec/workspaces/<name>/impeccable-exceptions.md` after findings are produced so waived findings remain visible under `waivers`. Then consult the sanctions register for each remaining hard-fail finding: run `node .claude/skills/_shared/libraries/sanctions-register/index.js check --rule-id <impeccable-rule-id> --scope <artifact-path>`; a matched finding downgrades to WARN and is recorded under a `sanctions` array in `impeccable-audit.json` beside `waivers`, staying visible in both JSON and Markdown. `RULE_SCHEMA_MISMATCH` and `MISSING_INPUT` are hard contract errors and are never downgraded. A malformed register (exit 2) halts `VALIDATION_BLOCKED: anti-ai-design-smell: sanctions register invalid`.
9. HALT `VALIDATION_FAIL: anti-ai-design-smell` when any unwaived, unsanctioned blocking pass-1 finding exists (default route only; the `rendered-variants` and `composition-slots` routes report a completed review's fail verdict in the log without HALT so the repairs lane can run).
10. Emit `VALIDATION_OK: anti-ai-design-smell` when no unwaived blocking finding exists.
11. Write the execution log at `handoff.outputs.log_path` with `Route: <resolved-route>` and a `Run directory: <path>` line.
12. Return only:

```text
DONE
Log: [handoff.outputs.log_path]
Run directory: [run_dir]
```

## Output

| File | Description |
|---|---|
| `<run_dir>/impeccable-audit.json` | Structured findings, waivers, and verdict; no per-rule applicability or non-applicable-reason fields are emitted. |
| `<run_dir>/impeccable-audit.md` | Human-readable audit summary for checkpoint and review. |
| `handoff.outputs.log_path` | Execution log with deliverable paths, a `Run directory: <path>` line, and halt/ok result. |

Run directory convention: `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/`.

## Validation Checklist

- [ ] Handoff JSON read before any artifact work.
- [ ] `phase_handoff_path` exists and is parsed before artifact resolution.
- [ ] Phase handoff is the only artifact discovery source.
- [ ] Rule index and every pass-1 rule file are shape-validated before matching.
- [ ] Pass 1 loads only rules where `binds_to_pass == 1`.
- [ ] `hard-fail` rules block on any unwaived match.
- [ ] `requires-calibration` density rules emit non-blocking calibration findings.
- [ ] Browser evidence routes through `connectors/browser-automation` or an existing matching `browser_packs:` entry.
- [ ] Waived findings remain visible in `impeccable-audit.json` and `impeccable-audit.md`.
- [ ] Sanctioned findings downgrade to WARN and remain visible under `sanctions` in `impeccable-audit.json`.
- [ ] `impeccable-audit.json`, `impeccable-audit.md`, and the execution log are written.

## Quality Criteria

Good audit output names the artifact, rule id, severity, upstream band, snippet, waiver status, and whether the finding blocks phase advancement.

Bad audit output silently drops waived findings, treats `requires-calibration` as blocking, invents unlisted rules, or calls raw browser tooling instead of the framework connector.

## HALT Conditions

- `HALT: MISSING_INPUT: <key>`
- `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: sanctions register invalid`
- `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: <reason>`
- `HALT: VALIDATION_FAIL: anti-ai-design-smell` (default route only)
- `VALIDATION_OK: anti-ai-design-smell`
