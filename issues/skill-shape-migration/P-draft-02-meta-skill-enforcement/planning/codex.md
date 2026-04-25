# Position

Codex's planning position is that meta-skill enforcement is the "stop making the problem worse" issue. Before migrating the current large skills, the framework must stop generating new oversized or old-shape skills.

This issue should update generation-time behavior, not runtime behavior. The target is every framework surface that creates or updates skill-shaped artifacts:

- `meta-create-skill`
- `meta-update-skill-subroutines`
- `meta-create-blueprint`
- `_template/SKILL.md`
- meta-skill kit templates and examples
- shared boilerplate that new skills copy
- any generation checklist that still treats huge `SKILL.md` bodies as normal

The meta-skills should encode the contract from issue 01:

```text
create a skill
  -> SKILL.md gets universal rules + dispatcher + navigation
  -> specific procedures go into subroutines when the work has distinct targets
  -> Direct Mode remains supported for broad/default execution

add a subroutine
  -> subroutine file gets exact procedure + inputs + outputs + HALT + verification
  -> SKILL.md table/dispatcher is updated
  -> optional target selection remains external

create a blueprint
  -> phases select skill + optional exact subroutine
  -> blueprint does not stuff custom execution procedure into the skill
```

This should not force every new skill to have subroutines. A small single-purpose skill can still be a skill-only artifact. The enforcement should be shape-aware, not subroutine-maximalist.

The main planning principle is that generated artifacts should default to the new mental model without adding a new user mental model. The user should still ask for a skill, subroutine, or blueprint. The meta-skills should handle placement and structure behind the scenes.

# Recommended Direction

The implementation plan should start by updating `meta-create-skill`. It is the highest-leverage generator because it creates the initial shape.

`meta-create-skill` should change its decision tree from "put the process in SKILL.md unless unit execution is needed" to:

```text
Is this a small single-purpose skill?
  yes -> SKILL.md may contain the full universal procedure if it remains compact
  no  -> SKILL.md gets universal rules and dispatcher; target procedures become subroutines

Does the skill have repeated units, branches, phases, or target-specific procedures?
  yes -> create subroutines and route them through a table
  no  -> keep whole-skill Direct Mode
```

The generated `SKILL.md` should include:

- semantic frontmatter
- required inputs and variants
- startup/handoff validation
- Direct Mode behavior
- universal rules
- subroutine table when present
- dispatcher instructions
- final log/output contract
- references to supporting files

It should not include:

- long reference manuals
- every target-specific step
- duplicated template prose
- branch-specific instructions that belong in `subroutines/`

`meta-update-skill-subroutines` should become the canonical way to add exact targets. Its spec should require:

- `subroutine_id`
- target skill path/name
- purpose
- required inputs
- outputs written
- HALT conditions
- verification
- whether Direct Mode or whole-skill behavior changes
- required updates to the SKILL.md table and input variants
- context/library binding if the framework has context-loading metadata active

This subissue should not implement the full context-loading issue, but it should avoid blocking it. If the repo already has `context_loading` support, the meta-skill templates should preserve that field and require explicit bindings where applicable.

`meta-create-blueprint` should be updated to generate phase plans that can select a precise target without forcing one. The blueprint guidance should say:

```text
phase has broad work
  -> skill: name
  -> omit subroutine

phase has exact target
  -> skill: name
  -> subroutine: partition/name
```

If the blueprint lists `subroutines`, it should be clear whether that is a catalog of available targets or the exact selected target. The selected target should be singular when execution is intended.

The template update should remove stale examples that duplicate `default_load: true`, encourage huge SKILL bodies, or treat libraries and subroutines as optional afterthoughts. Templates should show the new shape once, clearly.

# Risks

The main risk is making generators too rigid. If `meta-create-skill` forces subroutines for every skill, the framework becomes harder to use. The generator should support both compact whole-skill artifacts and partitioned skills.

The second risk is leaving one generator behind. Updating `meta-create-skill` but not `meta-update-skill-subroutines` means future edits can still degrade the shape. Updating both but not `meta-create-blueprint` means blueprint phases may target ambiguous internals.

The third risk is creating duplicate rules across templates. If the same contract is copied into five places, it will drift. The implementation should prefer shared boilerplate or short references where the repo already has that pattern.

The fourth risk is mixing this with current skill migrations. This issue should not slim `dev-build-astro` or `meta-create-skill` as a migrated skill. It updates the generator behavior of `meta-create-skill`; the later migration issue can slim its own large body.

The fifth risk is under-specifying verification. Generated artifacts must be testable by the scanner and runtime validation issues. The meta-skill checklists should tell the generator to run or satisfy those checks, not just produce nice-looking files.

# Simpler Alternative

The simpler alternative is to update only `_template/SKILL.md` and trust future skill creation to follow it.

That is not enough because the meta-skills contain their own examples, decision trees, and checklists. If those remain old-shape, they will override or muddle the template.

The smallest acceptable implementation is to update `meta-create-skill`, `meta-update-skill-subroutines`, `meta-create-blueprint`, and `_template/SKILL.md` in one pass, with minimal edits to shared boilerplate only where needed.

# Checklist

- [ ] Read the finalized contract from issue 01 before implementation.
- [ ] Update `meta-create-skill` creation decision tree.
- [ ] Preserve compact whole-skill generation for simple skills.
- [ ] Add partitioned-skill generation for multi-target or large workflows.
- [ ] Ensure generated `SKILL.md` contains universal rules, startup, dispatcher, and navigation.
- [ ] Ensure generated target-specific procedures go into `subroutines/`.
- [ ] Remove or fix examples that duplicate `default_load: true`.
- [ ] Remove language that implies every crucial detail belongs inline in `SKILL.md`.
- [ ] Update `_template/SKILL.md` to show the agreed shape.
- [ ] Update `meta-update-skill-subroutines` spec requirements.
- [ ] Require subroutine files to include inputs, outputs, HALT conditions, and verification.
- [ ] Require SKILL.md table/dispatcher updates when subroutines are added.
- [ ] Preserve Direct Mode behavior when adding subroutines.
- [ ] Update `meta-create-blueprint` to distinguish catalogs from selected targets.
- [ ] Use singular `subroutine` for exact phase target selection.
- [ ] Use plural `subroutines` only for available target lists.
- [ ] Avoid touching existing skill migrations in this issue.
- [ ] Add verification expectations for generated artifacts.
- [ ] Keep edits DRY by referencing shared boilerplate where possible.
- [ ] Confirm later scanner/runtime issues can validate the generated shape.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the meta-skill enforcement subissue.
