---
name: test-verify
version: "1.0.0"
_schema_version: "3.0.0"
description: |
  Verifies phase outputs against upstream artifacts using narrow cross-reference checks. Confirms extracted data coverage, writer section coverage, component file coverage, rendered HTML coverage, and targeted remediation coverage from a handoff-driven verification pass. Uses explicit subroutines with cited PASS or FAIL outcomes for blueprint QA sub-phases after lossy transformations or fidelity-sensitive builds.
model: sonnet
tools: Read, Glob, Grep, Bash
output-type: log
workspace: testing
context: fork
allowed-tools: [Read, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Handoff JSON for the phase being verified"
  optional:
    - key: previous_phase_handoff_path
      type: path
      description: "Previous phase handoff when verification needs upstream context"
    - key: subroutine
      type: string
      description: "Dispatcher target (verify/name)"
---

# Test Verify

## Purpose

Run one explicit verification subroutine against phase artifacts. This skill is for deterministic cross-references, not open-ended review.

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read the handoff JSON from `$ARGUMENTS`
2. HALT with `HALT: MISSING_INPUT: [handoff_path]` if `$ARGUMENTS` is empty
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.phase_handoff_path`
5. Extract `handoff.inputs.previous_phase_handoff_path` when present
6. Extract `handoff.outputs.log_path`

### Step 1: Load Verification Target

1. Read `phase_handoff_path`
2. Read `previous_phase_handoff_path` when the selected subroutine requires upstream context
3. Resolve the selected verification subroutine from `subroutines/verify/[name].md`
4. If no subroutine is provided, HALT with `HALT: MISSING_INPUT: [subroutine]`

### Step 2: Execute the Selected Cross-Reference

1. Follow the loaded subroutine instructions exactly
2. Read only the artifacts named by the subroutine
3. Run the specified cross-reference
4. Collect line-level or path-level citations for each finding

### Step 3: Write the Verification Log

Write `handoff.outputs.log_path` with:
- Summary
- Deliverables Reviewed
- Coverage Findings
- Final Verdict

The final verdict line in the log must be `PASS` or `FAIL` followed by the supporting citations.

### Return Format

Return only:
```text
PASS
- [citation] ...
```

or

```text
FAIL
- [citation] ...
```

## Subroutines

| Identifier | Purpose | When to Use |
|------------|---------|-------------|
| `verify/content-extraction-coverage` | Cross-reference source markdown sections against extracted data keys | After content extraction or structured data generation |
| `verify/content-writing-coverage` | Cross-reference IA sections against written content sections | After content writing |
| `verify/component-coverage` | Cross-reference composition component refs against component files on disk | After component build or composition mapping |
| `verify/render-coverage` | Build the project and verify rendered HTML contains expected content strings | After rendered page assembly |
| `verify/remediation-coverage` | Cross-reference approved execution-plan entries against on-disk file evidence and rendered build output | After targeted remediation application via `targeted/apply-change` |

### Dispatcher

If `subroutine` is provided:
1. Load `subroutines/[partition]/[name].md`
2. Execute that verification contract
3. Return `PASS` or `FAIL` with citations
