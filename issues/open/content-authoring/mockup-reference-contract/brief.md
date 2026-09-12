# Brief: mockup-reference-contract

## What
design-create-mockup takes the reference site as an input and treats it as a constraint.

## Why
Intake A52-A54. The mockup skill has no `reference_site_path`/`reference_url` input, no rule that the reference is a constraint, and no step mapping every reference section.

## Done-criteria
1. `design-create-mockup/SKILL.md` declares `reference_site_path` and `reference_url` inputs and states the reference is a constraint, not inspiration.
2. A build subroutine maps every reference section to a mockup section before writing; unmapped sections are findings.
3. Skill contract checks pass; a fixture handoff without the inputs fails validation.
