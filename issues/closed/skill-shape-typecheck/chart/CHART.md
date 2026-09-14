# Chart: skill-shape-typecheck

## Destination
`bun run hooks:typecheck` passes in the framework repo, and the `subroutine_input_shape` findings emitted by scan-skill-shape carry the skill name string like every other finding.

## Forks taken
- [finding-skill-argument](forks/finding-skill-argument.md): pass `skill.skill` to `makeFinding` at the two `subroutine_input_shape` call sites, matching the other 11 call sites.

## Forks open
none

## Fog
none

## Off route
- Adding `hooks:typecheck` to the akrogon `checks` for this repo so the merge lane catches TS errors. Reason: config change outside a leaf, and a separate decision from this defect.
- The consumer repo's schema confirmation prompt. Reason: consumer-side acceptance step, not a framework defect.
- Propagating the fix to the consumer repo. Reason: the consumer picks it up through its next framework update.

Handed off 2026-09-14
