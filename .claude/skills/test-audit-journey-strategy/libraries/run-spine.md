---
version: "1.0.0"
skill: test-audit-journey-strategy
---

# Journey Strategy Producer Run Spine

Every producer leaf follows this shared spine.

## Procedure

1. Validate the selected scope, `client_slug`, resolved `run_path`, and scope-specific inputs before writing output.
2. Read the canon-loaded `../_shared/libraries/journey-strategy-methodology.md` and `../_shared/libraries/journey-strategy-canon.md`.
3. Read the method libraries listed in the selected leaf.
4. Read upstream audit parts already present in `run_path` when the selected scope depends on them.
5. Produce only the selected audit part under `run_path`. A leaf may additionally write machine side-artifacts beside its part only when its catalog row in `SKILL.md` advertises them.
6. Write the handoff/log in canon order with the produced path, source libraries read, upstream inputs consumed, and next expected scope.

## Output Shape

Each audit part is markdown with these sections:

- `# <Scope Title>`
- `## Inputs Read`
- `## Method Sources`
- `## Findings`
- `## Evidence Gaps`
- `## Handoff`

Use `unknown - to gather in R0 intel` only for genuine R0 intake gaps described by the R0 method. Do not use placeholders, invented evidence, or future-fill language.

## HALT Conditions

- `HALT: MISSING_INPUT: [input]`
- `HALT: INVALID_SCOPE: [scope]`
- `HALT: MISSING_UPSTREAM: [path]`
- `HALT: METHOD_LIBRARY_MISSING: [path]`
- `HALT: OUTPUT_PATH_INVALID: [path]`
