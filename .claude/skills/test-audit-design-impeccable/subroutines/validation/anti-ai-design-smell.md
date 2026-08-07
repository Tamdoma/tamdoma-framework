---
name: "validation/anti-ai-design-smell"
parent_skill: test-audit-design-impeccable
version: "1.0.0"
subroutine_kind: "validation"
description: |
  Blocking design validator that loads the shared impeccable-design-contract
  pass-1 rules, audits artifacts resolved from a phase handoff, records
  waivers, and keeps pass 2 in capability-based HALT mode until structured
  output enforcement exists.
inputs:
  required:
    - key: "phase_handoff_path"
      type: "path"
      description: "Current phase handoff whose outputs identify design artifacts."
    - key: "run_root"
      type: "path"
      description: "Run root where audit artifacts are written."
  optional:
    - key: "previous_phase_handoff_path"
      type: "path"
      description: "Previous phase handoff, only when a rule needs upstream comparison."
outputs_written:
  - path: "[run_root]/impeccable-audit.json"
    description: "Structured design audit findings, waivers, pass-2 applicability, and verdict."
  - path: "[run_root]/impeccable-audit.md"
    description: "Human-readable design audit report."
outputs: []
---

# Subroutine: validation/anti-ai-design-smell

## Purpose

Hard-fail design phases when generated-interface tells appear in source artifacts. The validator is a leaf executor: it does not spawn sibling skills, infer unrelated workspace state, or edit design artifacts.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `phase_handoff_path` | path | Current phase handoff whose declared outputs identify design artifacts. |
| `run_root` | path | Current run root where audit artifacts are written. |
| `previous_phase_handoff_path` | path | Optional previous handoff, only when a rule needs upstream comparison. |

## Pass 1 Contract

Load `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` and every rule where `binds_to_pass == 1`.

Pass 1 severity tracks the contract verbatim:

| severity | validator behavior |
|---|---|
| `hard-fail` | Any unwaived match blocks. |
| `density-capped` | `requires-calibration` emits non-blocking calibration findings until thresholds are calibrated. |
| `advisory` | Not loaded by pass 1. |

The loader validates that each loaded rule exposes `rule_id`, `category`, `severity`, `upstream_band`, `provenance`, `binds_to_pass`, `pass_2_applicability`, `threshold`, and `failure_output`. Schema drift blocks the phase with `RULE_SCHEMA_MISMATCH`; do not silently skip changed rules.

## Pass 2 Contract

Pass 2 runs only when the pass-2 handoff can enforce the structured-output schema. The current implementation surface satisfying the guard is `disable-model-invocation: true` in the parent skill frontmatter, so model invocation is unavailable and pass 2 must HALT:

```text
HALT: VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output
```

Replacing HALT-mode fixture proof with runtime-capture proof is future work.

## Pass 2 Prompt

Use this prompt only after a runtime can enforce the structured output schema:

```text
You are validating a finished design artifact for generated-interface residue.
Return only structured findings that match the schema. Judge the artifact as a
professional UI deliverable, not as a generic code sample.

Look for:
- repeated SaaS hero scaffolding that makes unrelated products feel identical;
- decorative gradients, glass, glows, or icon tiles used as defaults;
- layout symmetry that hides weak hierarchy;
- typography choices that look converged rather than intentional;
- section patterns repeated because they are easy to generate.

Do not flag:
- brand-mandated patterns with explicit evidence;
- accessibility-focused restraint;
- simple layouts that are intentionally utilitarian;
- low-severity polish issues that do not make the design feel generated.
```

Structured output schema:

```typescript
interface Pass2Finding {
  rule_id?: string;
  category:
    | "hero-scaffold"
    | "decorative-default"
    | "flat-hierarchy"
    | "typographic-convergence"
    | "repeated-section-pattern"
    | "other-design-smell";
  severity: "low" | "medium" | "high";
  source_location: string;
  reason: string;
  suggested_revision?: string;
}

interface Pass2Verdict {
  target_artifact: string;
  findings: Pass2Finding[];
}
```

## Failure Record

```typescript
interface AntiAiDesignSmellFailure {
  target_artifact: string;
  line: number;
  case:
    | "RULE_SCHEMA_MISMATCH"
    | "HARD_FAIL_MATCH"
    | "DENSITY_CAP_EXCEEDED"
    | "PASS_2_MEDIUM_HIGH"
    | "PASS_2_STRUCTURED_OUTPUT_INVALID"
    | "PASS_2_NON_APPLICABLE_INVALID_REASON";
  rule_id: string;
  matched_text: string;
  detail: Record<string, string>;
}
```

## Procedure

1. Validate `phase_handoff_path` and `run_root`; otherwise HALT `MISSING_INPUT: <key>`.
2. Load `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`.
3. Load all pass-1 rule files and validate their shape.
4. Load the phase handoff and resolve artifact paths from declared outputs.
5. Run pass 1 over each artifact.
6. Capture 1440px desktop and 390px mobile evidence through `connectors/browser-automation`, or through an existing `browser_packs:` recipe when the blueprint already references one.
7. Run the pass-2 capability check. When structured-output enforcement is unavailable, record `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`.
8. Write `impeccable-audit.json` and `impeccable-audit.md`, including `pass_2_applicability` per rule and `pass_2_non_applicable_reason` whenever `pass_2_applicability` is `non_applicable`.
9. Apply waivers from `.spec/workspaces/<name>/impeccable-exceptions.md` after findings are produced so waived findings remain visible under `waivers`.
10. HALT `VALIDATION_FAIL: anti-ai-design-smell` when any unwaived blocking pass-1 finding exists.
11. Emit `VALIDATION_OK: anti-ai-design-smell` when no unwaived blocking finding exists.

## Shared Promotion Note

Keep this validator local until a second caller appears. Promotion to `_shared/subroutines/` routes through `meta-update-skill-subroutines` in a future issue.

## Outputs

Returns nothing. Writes `impeccable-audit.json` and `impeccable-audit.md`.

## Verification

- [ ] Phase handoff is the only artifact discovery source.
- [ ] Pass 1 loads only `binds_to_pass == 1` rules.
- [ ] Rule schema drift halts before matching.
- [ ] Hard-fail matches block unless waived.
- [ ] `requires-calibration` findings are non-blocking.
- [ ] Pass 2 starts in HALT mode when structured output enforcement is unavailable.
- [ ] Waived findings remain visible in JSON and Markdown.
- [ ] Browser references stay on `connectors/browser-automation` or registered `browser_packs:`.

## HALT Conditions

- `HALT: MISSING_INPUT: <key>`
- `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`
- `HALT: VALIDATION_FAIL: anti-ai-design-smell`
