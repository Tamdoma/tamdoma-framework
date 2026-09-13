# Brief: manifest-lint

## What
Lint input manifests for object-typed required inputs, required-vs-optional conflicts and runner key drift.

## Why
Intake A64, A71, A98. `object` is a valid required input type, subroutine-required inputs can be skill-optional without error, and runners read keys the manifest never declares.

## Done-criteria
1. `test-input-manifest-vocabulary.ts` rejects `type: object` on required inputs, rejects a subroutine input marked required while the owning skill marks it optional, and checks each runner's read keys against the skill manifest.
2. The four live `type: object` offenders in `arch-create-analytics-config`, `_shared/subroutines/prep/unit-spec-generation.md` and `write-content/subroutines/prep/extract-unit-specs.md` are retyped so the lint passes.
3. hooks:selftest passes.
