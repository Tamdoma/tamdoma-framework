# Brief: impeccable-pass-two

## What
Remove the anti-AI-smell pass 2 subroutine and its halt from the impeccable audit.

## Why
Intake A61, A81. Pass 2 always HALTs `VALIDATION_BLOCKED` by contract and has never produced a finding.

## Done-criteria
1. `test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` is deleted; `SKILL.md`, `impeccable-design-contract/INDEX.md:228-234` and `caveat.md` no longer reference pass 2 or its halt.
2. The audit phase and pass 1 run unchanged; a fixture audit run completes with pass 1 findings only and no blocked status.
3. hooks:verify and skill contract checks pass.
