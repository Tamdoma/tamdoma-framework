# Skills still talk about a field that no longer exists. What do we do with that text?

## Question
handoff.subroutines is rejected by the validator (validate-handoff-schema.ts:1228) but 40 SKILL.md files still mention it and 10 declare `subroutines` under `inputs` (test-verify/SKILL.md:29, test-audit-technical-seo/SKILL.md:65, arch-create-wireframe/SKILL.md:115). Pure validation: `inputs.subroutines` is accepted and ignored. skills:scan is clean because singular_residue (scan-skill-shape.ts:461) only catches the singular spelling.

### Carries
slots/map-merged.md, INTAKE.md.

## Findings
(both) residue is live and misleading. (A) scanner gap. (B) the nested key is accepted and never read by the route resolver (subroutine-registry.ts:131).

## Resolution
Operator 2026-09-13: "1a". Strip the stale text and `inputs.subroutines` declarations from every skill, add a blocking plural-residue rule to skills:scan, and make the validator reject `inputs.subroutines` naming the route contract. Foreclosed: strip-only without a guard; restoring any handoff-level subroutine field (epic decision).
