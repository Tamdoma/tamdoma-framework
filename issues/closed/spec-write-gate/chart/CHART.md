# Chart: spec-write-gate

## Destination
admin-select-blueprint writes `/.spec/schema.md` as a derived blueprint copy through the canonical Write/Edit path, with no cp workaround and no loss of the placeholder gate for authored deliverables.

## Forks taken
- [mechanism](forks/mechanism.md): exclude the exact canonical `/.spec/schema.md` from the deliverable placeholder mode at `validate-placeholders.ts:133`; own leaf, independent of the skill-lane fix.

## Forks open
None.

## Fog
None.

## Off route
- Typed derived-output metadata consumed by the gate: foreclosed by mechanism (no such metadata exists, one artifact).
- Bash-rule change at `classify-spec-bash-mutation.ts:976`: intended behavior, not a defect.
- The `cp` workaround in the report: consumer-side, not a framework change.
- Skill-lane argument handling: ../skill-lane-argument-kind, same root, separate mechanism.

## Territory map
See INTAKE.md agent findings.

Handed off 2026-09-16
