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

Claude's planning position usefully tightens the issue. I agree with the central critique: the current `planning/plan.md` is too abstract for the closure pass. A scanner-driven cleanup plan is only execution-grade if it records the scanner's current target set, the terminal-state rule for every finding, and the tracker updates needed to prove closure.

I verified the live scanner after reading Claude's independent position:

```text
bun run skills:scan
Summary: compliant=14 exempt=0 failures=0 shape_findings=146 regressions=0 orphans=0
```

That output supports Claude's main evidence. The current worklist is not just one oversized skill. It includes `arch-design-landing-wireframe`, multiple partitioned skills with missing catalogs or missing plural `handoff.subroutines` guidance, singular residue in several places, and two leaf-static findings:

- `meta-create-blueprint/subroutines/detection/subroutine-scanning.md` declares subroutine arrays inside a leaf procedure.
- `write-content/subroutines/batch/batch-writer.md` contains a `Task(` call inside a leaf procedure.

Those are not aesthetic cleanup. They are contract-shape findings surfaced by the scanner, and issue 08 cannot honestly close the umbrella while they remain unexplained.

My main refinement to Claude's proposal is on the "user must choose broad close vs narrow close" framing. I agree the plan should make the tradeoff explicit, but I would not block synthesis on a user choice unless the synthesized plan cannot select a default from the already recorded user intent. The intent snapshot says:

```text
No unreviewed oversized SKILL.md files or stale old-shape guidance remain.
Do not chase aesthetic symmetry or migrate already-compliant skills.
```

That points to a default decision: fix every live scanner shape finding that represents stale old-shape guidance or a contract breach, and do not touch already-compliant skills for symmetry. Deferral should be allowed, but only as an exception path for a finding that proves too large or risky during implementation. In other words, "broad close" should be the planned route, and "narrow close" should be an explicit fallback with tracker-owned reasons, not an equal default waiting on a fresh user decision.

I also agree with Claude that `arch-design-landing-wireframe` needs specific treatment. Codex's original position correctly called it out as the likely oversized target, but it under-specified the shape repairs now required by the scanner: the catalog must become a real advertised subroutine table with an `id` column, the plural `handoff.subroutines` Direct Mode local-planning contract must be present, and all four on-disk subroutines must be represented. The implementation plan should name those concrete obligations instead of saying only "migrate if still oversized."

I partly disagree with treating every catalog/plural/surjection item as a "migration" in the same sense as the 533-line skill split. For many INFO-flagged skills, the scanner is asking for contract metadata and local-planning text around existing subroutine files, not necessarily a large content relocation. The synthesis should preserve that distinction so implementation can stay minimal:

```text
oversized skill cleanup
  -> content relocation may be needed

catalog/plural/surjection cleanup
  -> advertise existing subroutines accurately
  -> add Direct Mode local-planning contract
  -> remove singular residue

leaf-static cleanup
  -> remove forbidden leaf declarations or leaf spawning
  -> hoist behavior only if the live procedure truly needs orchestration
```

That distinction matters for scope control. The closure pass should be broad in target coverage but conservative in edit depth. It should not rewrite compliant procedures or redesign skills simply because they appear in the scanner output.

Claude is also right that the tracker currently under-defines umbrella closure. `issues/skill-shape-migration/README.md` says every oversized skill must reach terminal status, but the scanner now reports shape findings beyond size. The planning synthesis should update the issue's required tracker work so closure means every scanner finding is either resolved to COMPLIANT or represented by an explicit `intentionally-deferred` / `exempt` status with a reason and owner. Without that, the tracker can say the umbrella is closed while `skills:scan` still reports unresolved shape findings.

For synthesis, I would merge the positions this way:

- Keep Codex's restraint principle: issue 08 is evidence-driven final cleanup, not an aesthetic sweep.
- Adopt Claude's concrete scanner target list and workstream structure.
- Make broad scanner cleanup the default plan because it best matches "no stale old-shape guidance remains."
- Keep deferral as a controlled exception path, not a primary fork requiring user selection before planning can continue.
- Separate the two leaf-static breaches from catalog cleanup because they may require different implementation decisions.
- Require final evidence from `bun run skills:scan`, `bun run hooks:typecheck`, `bun run framework:verify`, and the umbrella tracker.

The smallest safe planning update is therefore not "migrate `arch-design-landing-wireframe` and update the baseline." It is:

```text
run scanner
resolve every current shape finding that is safely mechanical
repair or explicitly defer higher-risk leaf-static findings
update tracker closure criteria so shape findings cannot be hidden
rerun scanner and framework gates
record the final evidence
```

That keeps the cleanup bounded by evidence while still honoring the user's closure intent.

## Second Rebuttal Addendum

Claude's rebuttal is strongest where it converts the abstract "scanner-driven" principle into a named execution surface. I accept those additions. The synthesis should not leave implementers to rediscover the same scanner inventory from scratch when the live output already shows the relevant buckets:

- one oversized tracker row: `arch-design-landing-wireframe`;
- catalog, plural-field, and surjection findings across partitioned skills;
- singular residue from the `handoff.subroutine` to `handoff.subroutines` contract reversal;
- two leaf-static findings in `meta-create-blueprint` and `write-content`;
- tracker close criteria that currently cover size more clearly than shape.

That specificity improves Codex's original position without changing the underlying constraint: the worklist comes from evidence, not from aesthetic symmetry.

The remaining disagreement is narrower than Claude frames it. I do not dispute that the plan must expose the broad-close versus narrow-close tradeoff. I dispute that this must become a blocking user decision before synthesis can choose a recommended planning default. The existing user intent already says final cleanup should leave no stale old-shape guidance, while also avoiding migration of already-compliant skills for symmetry. That combination points to:

```text
default path: resolve scanner shape findings to COMPLIANT
guardrail: do not rewrite compliant skills just for consistency
escape hatch: explicitly defer only findings that prove too risky or too large
```

Asking the user to choose between broad and narrow closure before synthesis risks turning an evidence-backed planning decision into an avoidable approval fork. The plan can still record the tradeoff, but it should recommend broad scanner cleanup as the default. If implementation discovers that `write-content/batch/batch-writer.md` requires real orchestration redesign, or that a catalog cleanup would exceed the issue's minimal-change posture, the implementer can use the already-defined exception route: tracker-owned `intentionally-deferred` or `exempt` status with reason, owner, and follow-up handle.

I also refine Claude's "leaf violations are unconditional" wording. They are unconditional findings to resolve; they are not unconditional instructions to force a large repair inside issue 08 regardless of discovered blast radius. For `meta-create-blueprint`, the likely repair is small: remove or rephrase leaf-local `subroutines:` arrays so the leaf no longer declares a target manifest. For `write-content`, the `Task(` call may be a true leaf-spawn behavior. If it is, the implementation plan should first attempt the smallest safe hoist or rewrite, then explicitly defer only if that change becomes a separate orchestration refactor. The closure condition should be strict, but the repair path should still obey the user's "remaining cleanup" scope.

Claude is right that the umbrella tracker must be amended. I would phrase the merged rule as "every scanner finding must be terminal," not "every partitioned skill must be tracked." A compliant skill does not need a tracker row merely because it once had an INFO finding. The tracker should record:

- migrated or still-oversized skills already owned by the migration table;
- intentional deferrals or exemptions, because they are residual work;
- final scanner evidence and close criteria.

That keeps the tracker as the issue control surface without turning it into a duplicate inventory of every now-compliant skill. The scanner remains the exhaustive inventory; the tracker records state, decisions, and residue.

On verification, I agree with folding in Claude's named workstreams plus Codex's preservation checks. The synthesized plan should require:

- scanner output after each meaningful cleanup batch, with final `shape_findings=0` unless every residual finding is explicitly terminal;
- `arch-design-landing-wireframe` library preservation for `libraries/conversion-patterns.md` and `libraries/section-library.md`;
- singular-residue grep using the exact contract-reversal pattern;
- stale-doc grep for both direct singular-field residue and older shape-pressure wording;
- runtime target validation for touched dispatch surfaces, either directly or through `framework:verify`;
- tracker update only where state, closure criteria, migration status, or residual work changes.

So my second-round position is:

```text
Claude wins on concrete target enumeration.
Codex wins on synthesis not needing a new user fork.
Merged path wins overall:
  broad scanner cleanup by default,
  strict terminal-state closure,
  explicit deferral only for justified high-risk residue,
  minimal edits inside each affected skill.
```

This should be enough for synthesis. A third debate round would add churn without changing the decision surface.

## Addendum Log

- Rewritten as a detailed independent planning position for the remaining skill cleanup subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Final cleanup must remove stale guidance that shifts Direct Mode subroutine selection into orchestrator context and verify migrated skills expose useful advertised catalogs.
- 2026-04-28: Added Codex rebuttal to Claude's planning position, incorporating live scanner evidence and recommending broad scanner cleanup as the default with explicit deferral only for justified exceptions.
- 2026-04-28: Added second Codex rebuttal responding to Claude's rebuttal addendum after the user explicitly requested a rebuttal-of-rebuttal.
