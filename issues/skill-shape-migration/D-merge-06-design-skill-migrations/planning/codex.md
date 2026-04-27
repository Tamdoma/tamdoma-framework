# Position

Codex's planning position is that the design skill migrations should happen after the `dev-build-astro` proof case, and they should be treated as user-facing workflow preservation work, not line-count cleanup.

The live inventory shows:

```text
design-create-components/SKILL.md    769 lines, 8 subroutine files, no required libraries
design-create-mockup/SKILL.md        667 lines, 11 subroutine files, 4 default-loaded libraries
```

These are good second-wave migrations because they are large enough to prove the pattern outside development work, but not as sprawling as `dev-build-astro`.

The planning goal is:

```text
design skill SKILL.md
  universal design rules
  output quality invariants
  startup/handoff checks
  Direct Mode best-fit local planning from advertised design subroutines
  dispatcher/navigation with purpose/use-when catalog
  final verification/log contract

design subroutines
  exact procedures for mockup, components, units, finalization, or target-specific outputs
```

The design outputs must not get worse. A smaller `SKILL.md` is not a win if mockup fidelity, component completeness, visual QA, accessibility, responsive behavior, or deliverable structure regresses.

# Recommended Direction

The implementation plan should migrate these sequentially, not simultaneously. My recommendation:

1. Migrate `design-create-mockup` first.
2. Verify scanner, Direct Mode, and targeted execution.
3. Migrate `design-create-components`.
4. Verify both together.

`design-create-mockup` has required libraries:

- `libraries/design-dna.md`
- `libraries/motion-patterns.md`
- `libraries/gsap-patterns.md`
- `libraries/animation-strategy.md`

Those should remain loaded according to the current context-loading contract unless the separate context-loading issue has already introduced a proven target map. This migration should not quietly demote design methodology.

The implementer should create an obligation table for each skill:

```text
Current obligation | Keep in SKILL.md | Move to subroutine | Verification
```

For `design-create-mockup`, likely universal obligations include:

- design fidelity;
- responsive behavior;
- output path and deliverable contract;
- animation/motion quality rules;
- visual QA requirements;
- Direct Mode behavior;
- final log and verification.

For `design-create-components`, likely universal obligations include:

- component system consistency;
- component map/output structure;
- accessibility and responsiveness;
- token/design-system alignment;
- unit execution behavior;
- final verification.

Target-specific procedures should move into subroutines only when they are coherent execution targets. Do not create tiny subroutines for every design rule. Design quality rules that every output needs should remain universal or be referenced as shared supporting material.

The final verification should include more than scanner success:

- existing subroutine files still resolve;
- any new or moved subroutine is linked from `SKILL.md`;
- design output expectations remain visible;
- Direct Mode still has a clear local planning path that can choose one or multiple helpful advertised design subroutines without orchestrator skill-body reads;
- component and mockup deliverable contracts remain unchanged;
- scanner exceptions are reduced or updated.

# Risks

The main risk is degrading design quality by hiding universal rules too deeply. If every design standard is moved out of `SKILL.md`, the worker may not apply them consistently. Universal design obligations should stay in the main skill or in always-loaded methodology, depending on the active context-loading contract.

The second risk is breaking unit execution. Both skills have subroutine structure; implementation must preserve how units are prepared, executed, and finalized.

The third risk is treating the two design skills as identical. Mockup generation and component creation have different outputs and risks. The migration pattern can be shared, but the obligations must be inventoried separately.

The fourth risk is changing library loading for `design-create-mockup`. This issue should not reduce or conditionalize its four design libraries unless the context-loading issue has already made that safe.

The fifth risk is stale references from blueprints or docs. These design skills are user-facing and likely referenced in workflow docs. Any moved target must leave correct navigation.

The Direct Mode risk is making the orchestrator choose design subroutines. Direct requests should stay lightweight: the orchestrator chooses the design skill, then the spawned skill reads its own catalog and selects the best-fit mockup/component subroutine plan.

# Simpler Alternative

The simpler alternative is to split this into two separate issues, one for mockups and one for components.

That may be wise if the `dev-build-astro` proof case reveals noisy migration steps. As planned, keeping both in one issue is acceptable because they are in the same domain and should share the same shape contract.

The smallest acceptable implementation is to migrate only one design skill and leave the other as an explicit scanner exception, but that should be treated as a scoped-down outcome, not the preferred plan.

# Checklist

- [ ] Confirm issue 05 proof migration is complete or sufficiently validated.
- [ ] Read `design-create-mockup/SKILL.md`.
- [ ] Inventory `design-create-mockup` subroutine files.
- [ ] Inventory `design-create-mockup` libraries and preserve loading behavior.
- [ ] Build mockup obligation relocation table.
- [ ] Preserve mockup fidelity rules.
- [ ] Preserve motion/animation obligations.
- [ ] Preserve responsive and accessibility expectations.
- [ ] Preserve Direct Mode local planning for mockup creation.
- [ ] Ensure mockup `SKILL.md` encourages best-fit advertised subroutine selection when `handoff.subroutines` is omitted or empty.
- [ ] Move target-specific mockup procedures to subroutines.
- [ ] Verify mockup subroutine links and dispatcher.
- [ ] Read `design-create-components/SKILL.md`.
- [ ] Inventory `design-create-components` subroutine files.
- [ ] Build component obligation relocation table.
- [ ] Preserve component output contracts.
- [ ] Preserve design-system/token alignment obligations.
- [ ] Preserve unit execution behavior.
- [ ] Preserve Direct Mode local planning for component creation.
- [ ] Ensure component `SKILL.md` encourages best-fit advertised subroutine selection when `handoff.subroutines` is omitted or empty.
- [ ] Move target-specific component procedures to subroutines.
- [ ] Verify component subroutine links and dispatcher.
- [ ] Run skill-shape scanner.
- [ ] Run runtime target validation where applicable.
- [ ] Run framework verification commands listed in the implementation plan.
- [ ] Update scanner baseline entries for both skills.
- [ ] Avoid migrating unrelated design skills.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Claude's planning position is directionally correct and should substantially sharpen the synthesis. The current brief says the right high-level thing, but Claude is right that it is not yet execution-grade for these two skills. The live tree confirms the important facts: `.claude/skills/design-create-components/SKILL.md` is 769 lines, `.claude/skills/design-create-mockup/SKILL.md` is 667 lines, and the proof-case `.claude/skills/dev-build-astro/SKILL.md` is 290 lines with a `subroutines/phases/whole-skill-default.md` path. Both design skills also still contain singular `subroutine` wording and a no-target `HALT: INVALID_HANDOFF: subroutine required` path, which conflicts with the issue 01 plural `handoff.subroutines` contract.

I agree the synthesized planning brief should add explicit workstreams for:

- line-budget compliance against the 500-line scanner threshold;
- manifest and prose cleanup from singular `subroutine` to plural `subroutines`;
- whole-skill/default Direct Mode paths for omitted or empty `handoff.subroutines`;
- named validation-gate preservation instead of generic "preserve output quality";
- tracker updates for both design rows moving from `oversized` to `migrated` only after scanner evidence supports it.

Claude's strongest correction is the Direct Mode point. My original position said the skill should locally choose best-fit advertised subroutines, but it did not explicitly require a concrete whole-skill/default subroutine for the omitted-target path. The proof case makes that requirement concrete, and the design migration should follow it. For `design-create-components`, one `subroutines/phases/whole-skill-default.md` is the cleanest answer. For `design-create-mockup`, I agree with Claude that two advertised phase defaults are probably safer than one branching default because homepage variant exploration and page mockup composition have different required inputs and failure modes.

I also agree that the planning brief should require a gate inventory by name. "Preserve output quality rules" is too soft for this migration. The implementer should inventory every `HALT:`, `BLOCKING`, `Gate`, `Census`, `Independence Test`, and named coverage check before moving prose. Each item should get a new owner file, and verification should prove none were dropped.

Where I would narrow Claude's recommendation is shared doctrine extraction. A new `_shared/design/aesthetic-doctrine.md` may be the right eventual shape, but it is not necessary to finish issue 06 and it reaches beyond the two named skills if treated as a framework-wide shared asset. The safer planning decision is: relocate doctrine out of each oversized `SKILL.md` into skill-local `libraries/` or `kit/` files during issue 06, deduplicate only when the same text is already shared or when a local shared path exists, and leave broader cross-design consolidation to the later cleanup issue. That keeps this issue focused on the two named migrations while still preventing `SKILL.md` bloat.

I would also soften Claude's "implementation should not need to re-read the legacy `SKILL.md` files" done condition. The implementation plan should contain enough relocation detail to prevent re-deriving the strategy, but the implementer still must read the live legacy files as source material while moving exact procedure, validation language, and manifest fields. The better done condition is that implementation should not need to make new planning decisions after reading those files.

Finally, I would keep the scope boundary firm around blueprint callers. The plan should audit blueprint and kit singular residue that directly references these two skills, and it should fix in-scope references required for the migrated manifests to validate. If a broader blueprint migration is owned by issue 03 or a later cleanup issue, issue 06 should record the dependency or finding rather than expanding into unrelated blueprint rewrites.

Net: Claude's position should win on specificity, scanner-gated acceptance, whole-skill/default paths, and named gate relocation. Codex's original caution should remain as the scope control: migrate the two named design skills, preserve their quality contracts, avoid premature shared-doctrine architecture, and do not turn this into a general design-system cleanup.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal mostly resolves the real differences, and I agree with its net synthesis: use Claude's concrete acceptance grain while keeping Codex's sequencing and scope boundaries. The remaining point worth tightening before synthesis is not a direction dispute; it is how to keep the implementation plan deterministic without making it brittle.

First, I agree that "mockup first" should land as the ordered sequence, but the checkpoint between mockup and components should be evidence-based, not a subjective pause. The planning brief should require the mockup migration to pass `bun run skills:scan --json` for `.claude/skills/design-create-mockup/SKILL.md`, verify no singular residue for that skill, confirm both whole-skill mockup defaults are advertised, and preserve the four existing default-loaded libraries before the component migration starts. That gives the implementer a concrete gate and avoids turning "sequential" into an open-ended review ceremony.

Second, I agree with Claude that named validation gates must be inventoried, but the synthesis should avoid hard-coding a final owner for a gate before the relocation table is built from the live file. For planning, it is enough to require each named gate to have exactly one owner file and one verification method. The likely owners Claude listed are useful defaults, but the implementation plan should allow the relocation table to choose a different existing subroutine when the live procedure shows a tighter owner. The invariant is preservation and verifiability, not the exact guessed destination.

Third, I agree that singular `subroutine` cleanup is in scope, including manifest variants and direct skill-local docs. I would keep the blueprint rule exactly scoped: grep and report every blueprint or workflow reference to these two skills; fix only references that are part of this issue's migrated skill surface or are required for validation; record out-of-scope callers as dependency findings. This prevents the implementation from becoming a delayed issue 03 repair while still avoiding broken navigation.

Fourth, the two-default answer for `design-create-mockup` should be the planning default, but synthesis should phrase it as "use two advertised whole-skill phase defaults unless live inventory proves one existing route already provides equivalent unambiguous mode selection." I do not expect that exception to fire, and Claude's two-file answer is likely right. The reason to preserve the wording is to avoid inventing a duplicate file if an already-existing phase subroutine has exactly the same single-purpose contract after relocation.

Finally, the shared-doctrine decision should be explicit: issue 06 may create skill-local libraries under each named skill, and may reuse an already-existing shared design library if one is already present and in scope. It should not introduce a new framework-wide `_shared/design` abstraction as part of this issue. That keeps the migration focused while leaving a clean consolidation path for issue 08.

With those refinements, I would synthesize the plan as follows: Claude wins on concrete gates, scanner thresholds, whole-skill Direct Mode artifacts, and plural-contract cleanup; Codex wins on sequenced rollout, evidence checkpoints, library-loading preservation, and strict issue scope. There is no remaining user-choice fork from this second round.

## Addendum Log

- 2026-04-27: Added Codex rebuttal-of-rebuttal addendum after the user explicitly requested a deeper rebuttal loop.
- 2026-04-27: Added Codex planning rebuttal against Claude's independent position, accepting the added specificity while narrowing shared-doctrine and blueprint-callout scope.
- Rewritten as a detailed independent planning position for the design skill migrations subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Design `SKILL.md` files should expose useful subroutine catalogs and encourage best-fit Direct Mode selection of one or multiple advertised design subroutines.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Migrated design `SKILL.md` local-planning instructions reference the plural field name. The next consult-issue pass should re-evaluate the design-skill migration plans under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
