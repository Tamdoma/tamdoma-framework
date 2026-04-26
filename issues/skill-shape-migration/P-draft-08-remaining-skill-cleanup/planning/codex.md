# Position

Codex's planning position is that final cleanup should be scanner-driven and evidence-based, not an aesthetic sweep.

This issue happens after the contract, generators, validation, scanner, and named migrations. Its job is to close the loop:

```text
scanner says what remains
  -> each remaining exception is removed, justified, or assigned
  -> stale old-shape docs are corrected
  -> baseline is cleaned
  -> umbrella migration can close
```

The likely remaining large target from the current inventory is:

```text
arch-design-landing-wireframe/SKILL.md    533 lines, 4 subroutine files, 2 default-loaded libraries
```

But this issue should not hard-code only that skill. It should run the scanner after issues 05 through 07 and trust the current output. If other skills grew, stayed excepted, or became stale baseline entries, this is where they are resolved.

The key planning principle is restraint. This is not a chance to refactor every skill for symmetry. It should touch only:

- remaining scanner exceptions;
- stale docs/guides/templates that contradict the new shape;
- stale docs/guides/templates that push Direct Mode subroutine selection into orchestrator context;
- baseline entries that should be removed or justified;
- broken references caused by earlier migrations.

# Recommended Direction

The implementation plan should begin with scanner output, not intuition. The first step should be:

```text
run skill-shape scanner
list every remaining exception
for each exception:
  migrate it
  or justify it
  or create/assign a follow-up owner
```

For each remaining oversized skill, the implementer should apply the same rule as earlier migrations:

```text
do not delete obligations to reduce line count
move target-specific procedures to subroutines
keep universal rules in SKILL.md
preserve Direct Mode local planning from advertised subroutine catalogs
verify links and behavior
```

If `arch-design-landing-wireframe` remains oversized, it should be inspected specifically. It has required libraries:

- `libraries/conversion-patterns.md`
- `libraries/section-library.md`

Those should remain loaded according to the active context-loading contract. The migration should preserve landing wireframe quality rules, conversion logic, section selection behavior, outputs, and verification.

This issue should also search for stale old-shape guidance. Useful searches include:

```text
default_load
SKILL.md exceeds
put in SKILL.md
subroutine required
subroutines
Direct Mode
local planning
overview and navigation
```

The goal is not to rewrite all docs. The goal is to remove contradictions that would teach future implementers the old model after the migration is done.

The cleanup should end by updating the umbrella tracker:

- mark subissues complete or link remaining follow-up;
- remove stale baseline exceptions;
- record final scanner status;
- record verification commands run;
- state whether the skill-shape migration can close.

# Risks

The main risk is scope creep. A cleanup issue can become an unbounded refactor. The scanner should define the worklist.

The second risk is hiding unresolved work. If a skill still exceeds threshold for a valid reason, it should be explicitly justified or assigned to a follow-up. It should not disappear from the baseline without evidence.

The third risk is stale docs. If docs still tell meta-skills or orchestrators to use the old shape, future work will regress even if current skills are fixed.

The Direct Mode cleanup risk is leaving docs that imply the orchestrator should read full skills to choose subroutines. That would pollute orchestrator context and contradict the final contract. Direct Mode selection belongs in the spawned skill's local planning step.

The fourth risk is accidental behavior loss in smaller migrations. A "quick" cleanup of a 533-line skill can still delete important obligations. Use the same obligation-table discipline as earlier issues.

The fifth risk is finalizing before verification. The umbrella should not close until scanner and framework verification evidence exists.

# Simpler Alternative

The simpler alternative is to run the scanner, update the baseline, and leave any remaining oversized skill as a follow-up.

That may be acceptable if a remaining skill has a real blocker. But the preferred plan is to remove all stale exceptions that can be safely removed and leave only explicitly justified residue.

The smallest acceptable implementation is:

```text
run scanner
remove stale baseline entries
fix contradictory docs
resolve or justify every remaining exception
update umbrella tracker
```

# Checklist

- [ ] Confirm issues 05 through 07 are complete or explicitly deferred.
- [ ] Run the skill-shape scanner.
- [ ] Capture every remaining oversized exception.
- [ ] Capture every stale baseline entry.
- [ ] For each exception, decide migrate, justify, or assign follow-up.
- [ ] If `arch-design-landing-wireframe` remains oversized, inventory it.
- [ ] Preserve landing wireframe conversion and section-library obligations.
- [ ] Preserve Direct Mode local planning for any migrated remaining skill.
- [ ] Verify remaining partitioned skills expose advertised subroutine catalogs with purpose/use-when detail.
- [ ] Move only target-specific procedures to subroutines.
- [ ] Avoid migrating already-compliant skills for symmetry.
- [ ] Search workflow docs for stale old-shape guidance.
- [ ] Search meta-skill templates for stale old-shape guidance.
- [ ] Search for stale guidance that makes the orchestrator read full skills to choose Direct Mode subroutines.
- [ ] Fix contradictions without duplicating documentation.
- [ ] Remove baseline entries for skills now under threshold.
- [ ] Keep justified exceptions explicit and owned.
- [ ] Run scanner again after cleanup.
- [ ] Run runtime target validation if touched skills use subroutines.
- [ ] Run framework verification commands listed in the implementation plan.
- [ ] Update the umbrella tracker with final status.
- [ ] Record final scanner status.
- [ ] Record any follow-up issues explicitly.
- [ ] Do not refactor unrelated skill content.
- [ ] Do not change runtime behavior unless required by broken references.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the remaining skill cleanup subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Final cleanup must remove stale guidance that shifts Direct Mode subroutine selection into orchestrator context and verify migrated skills expose useful advertised catalogs.
