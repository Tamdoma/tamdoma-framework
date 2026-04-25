# 08 Remaining Skill Cleanup

## Inherited Intent Snapshot

**Requested change:** Finish the migration by resolving remaining scanner exceptions and normalizing smaller skills where needed.

**Execution outcome sought:** The framework has no unreviewed oversized `SKILL.md` files and no stale old-shape guidance after the major migrations are complete.

**Why this implementation matters now:** The migration is not complete until exceptions are either removed or explicitly justified. This issue prevents the umbrella from ending with permanent drift.

**Constraints and exclusions:** Do not perform broad refactors. Do not migrate already-compliant skills just for aesthetic consistency.

**Complexity posture:** Use scanner output to drive exact cleanup targets.

**Execution trigger:** Execute after issues 05-07 and scanner baseline updates.

## Scope

- Any remaining scanner exceptions.
- Likely candidate: `arch-design-landing-wireframe` if still over threshold.
- Smaller skills whose SKILL.md contains detailed procedures that should be subroutines.
- Stale docs/guides that still describe old skill shape.
- Final scanner baseline removal or shrinkage.

## Non-Goals

- Do not reopen migrated skills unless scanner or tests show a problem.
- Do not chase perfect symmetry across all skills.
- Do not change skill outputs.

## Ordered Execution Plan

1. Run the scanner from issue 04.
2. List all remaining exceptions.
3. For each exception, decide:
   - migrate now;
   - justify permanent exception;
   - defer with explicit reason and owner.
4. Migrate remaining oversized skills one at a time.
5. Remove resolved skills from scanner baseline.
6. Search docs/templates for stale old-shape language.
7. Update reference index if files moved or new docs were added.
8. Run full verification.

## Regression Checklist

- [ ] Scanner baseline has no stale entries.
- [ ] Remaining exceptions have explicit rationale.
- [ ] No docs tell meta-skills to generate old oversized shape.
- [ ] Existing workflows still pass.
- [ ] Direct Mode remains unaffected.

## Verification

- [ ] Run skill size scanner.
- [ ] Run `rg -n "default_load: true|SKILL.md|subroutine|Subroutines" .claude/skills .claude/docs .claude/workflow`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

## Done Means

The umbrella migration can close: current skills are compliant or explicitly justified, future generation is enforced, runtime validation exists, and scanner verification protects against regression.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the final cleanup issue for skill-shape migration.
