# Subroutine: phases/whole-skill-default

## Purpose

Route Direct Mode or omitted-target invocations to the canonical content-quality validation procedure.

## Procedure

Use the local plan recorded by `SKILL.md` to run `validation/run-content-quality` for the resolved content root. Keep the executable procedure in that validation subroutine so the whole-skill route has no second copy of the validation steps.
