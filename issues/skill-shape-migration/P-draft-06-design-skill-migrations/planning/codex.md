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
- [ ] Ensure mockup `SKILL.md` encourages best-fit advertised subroutine selection when `handoff.subroutine` is omitted.
- [ ] Move target-specific mockup procedures to subroutines.
- [ ] Verify mockup subroutine links and dispatcher.
- [ ] Read `design-create-components/SKILL.md`.
- [ ] Inventory `design-create-components` subroutine files.
- [ ] Build component obligation relocation table.
- [ ] Preserve component output contracts.
- [ ] Preserve design-system/token alignment obligations.
- [ ] Preserve unit execution behavior.
- [ ] Preserve Direct Mode local planning for component creation.
- [ ] Ensure component `SKILL.md` encourages best-fit advertised subroutine selection when `handoff.subroutine` is omitted.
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

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the design skill migrations subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Design `SKILL.md` files should expose useful subroutine catalogs and encourage best-fit Direct Mode selection of one or multiple advertised design subroutines.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Migrated design `SKILL.md` local-planning instructions reference the plural field name. The next consult-issue pass should re-evaluate the design-skill migration plans under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
