# Intake: skill-shape-typecheck

## Scope
One issue, one leaf: correct the two `makeFinding` arguments in `checkSubroutineInputShape` so hooks typecheck passes.

## Provenance
- Operator: 2026-09-14 chart-issues invocation, screenshot of a consumer repo framework-update report

## Source: operator 2026-09-14
Two things that did not clear

1. A typecheck error in scan-skill-shape.ts. It is an upstream bug, identical in the framework repo. No update fixes it; the framework itself needs the fix.
2. A schema confirmation. One schema went up a minor version and four changed without a version bump. The update wants one yes from you to accept them. It does not block the work.

Still need from you before deployment prep

## Agent findings
- `bun run hooks:typecheck` fails in framework at `.claude/hooks/scripts/scan-skill-shape.ts` lines 641 and 648: `Argument of type 'Skill' is not assignable to parameter of type 'string'`.
- `makeFinding(skillName: string, root, kind, message, filePath, line)` takes the skill name. `checkSubroutineInputShape` passes the `Skill` object; the other 11 call sites pass `skill.skill`.
- Introduced by commit e5569101b (frontmatter-evidence-inputs), 2026-09-14.
- Bun runs the file without typechecking, so at runtime the two findings would carry an object in their `skill` field instead of a name.
- The registered akrogon `checks` (`hooks:parity`, `contracts:verify`) do not run `hooks:typecheck`, which is why the merge lane did not catch it.
- Item 2 of the report is a consumer-side confirmation step, not a framework defect.
