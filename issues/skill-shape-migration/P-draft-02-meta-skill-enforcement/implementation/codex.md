# Position

Codex recommends implementing `02-meta-skill-enforcement` before any current skill migration. This is the "stop the bleeding" issue. If `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint` keep generating old-shape artifacts, the migration will become a treadmill: every cleanup pass can be undone by the next generated skill or blueprint.

This issue should update generation rules, templates, and validation language, but it should not migrate existing production skills. Its success criterion is that new framework-owned artifacts are created in the new shape by default:

```text
new skill:
  slim SKILL.md + kit + libraries + optional subroutines

new subroutine:
  exact procedure + inputs + outputs + HALT + verification + context needs

new blueprint phase:
  skill only when broad
  skill + subroutine when specific
```

The implementation must be careful not to force partitioning on simple skills. A single-purpose skill can still have a slim `SKILL.md` and no subroutines.

# Recommended Direction

Update the three meta surfaces as one coherent generation pipeline.

1. `meta-create-skill`

Target files:

- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-create-skill/kit/skill-template.md`
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`
- `.claude/skills/meta-create-skill/kit/quickref-template.md`
- `.claude/skills/meta-create-skill/kit/contracts-template.md`
- `.claude/skills/meta-create-skill/kit/unit-subroutine-template.md`

Required changes:

- Make the default generated `SKILL.md` a universal contract and dispatcher.
- Add a decision gate: single-purpose skill versus partitioned skill.
- For partitioned skills, require a `## Subroutines` table and files under `subroutines/[partition]/[name].md`.
- Move long procedure bodies into subroutine templates, not SKILL templates.
- Fix duplicated `default_load` examples while editing.
- Add a line-budget reminder that `SKILL.md` should target under 500 lines.

2. `meta-update-skill-subroutines`

Target files:

- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`
- `.claude/skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md`
- `.claude/skills/meta-update-skill-subroutines/subroutines/spec/validate-schema.md`
- `.claude/skills/meta-update-skill-subroutines/subroutines/writer/subroutine-file.md`
- `.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md`

Required changes:

- Add required spec fields for context needs and verification expectations.
- Ensure writer output includes purpose, inputs, outputs, procedure, HALT conditions, and verification.
- Ensure table updater only catalogs subroutines. It must not imply execution order.
- When target skill is conditional-context capable in the future, require context binding. Until that exists, record the expected future field in the spec without wiring runtime behavior here.

3. `meta-create-blueprint`

Target files:

- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`
- `.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md`
- `.claude/skills/meta-create-blueprint/subroutines/analysis/skill-gap.md`

Required changes:

- Teach blueprint creation to use singular `subroutine` as execution target when phase scope is specific.
- Preserve whole-skill phases for broad or naturally single-purpose work.
- Clarify that plural `subroutines` is only a catalog/allowlist if retained.
- Make skill-gap analysis recommend subroutine creation when an existing skill is close but lacks a specific target, instead of always recommending a brand-new skill.

4. Guides

Target files:

- `.claude/guides/creating-skills.md`
- `.claude/docs/creating-components.md`

Required changes:

- Update shape guidance and examples.
- Remove language that encourages long SKILL.md bodies.
- Point detailed procedure authors to subroutines.

# Risks

1. Partial pipeline update.

Updating only `meta-create-skill` creates skills that blueprints do not target. Updating only `meta-create-blueprint` creates blueprint targets that skill templates do not generate. These three meta surfaces must be updated together.

2. Simple skill over-partitioning.

The templates must preserve the single-purpose path. Otherwise every new skill becomes ceremony.

3. Stale prose overriding templates.

These meta-skills are mostly instruction files. If the template says one thing and the SKILL process says another, the model may follow the process text. Update both.

4. Premature runtime promises.

This issue should not claim hook validation exists before issue `03` implements it. Wording should say "generate the field" and "ready for validation," not "runtime blocks" unless that is already true.

5. Context-loading scope creep.

The user also discussed conditional context loading. Do not implement that here. Add fields only if they are generation metadata needed later; keep runtime behavior out.

# Simpler Alternative

Only update `meta-create-skill` templates. Codex does not recommend this because blueprint generation and subroutine updates would remain old-shape. If scope must be reduced, update `meta-create-skill` and `meta-update-skill-subroutines` first, then leave blueprint creation as a follow-up, but record that `03-runtime-validation` should wait.

# Checklist

- [ ] Read the contract from issue `01` before editing.
- [ ] Update `meta-create-skill/SKILL.md` generation process.
- [ ] Update `skill-template.md` to produce slim universal SKILL.md.
- [ ] Update `partitioned-skill-template.md` to move procedure detail into subroutines.
- [ ] Update `unit-subroutine-template.md` with exact inputs/outputs/HALT/verification sections.
- [ ] Fix duplicated `default_load` examples in meta templates.
- [ ] Add single-purpose versus partitioned decision gate.
- [ ] Update `meta-update-skill-subroutines/SKILL.md`.
- [ ] Update `subroutine-spec-template.yaml` with context and verification fields.
- [ ] Update spec validator guidance.
- [ ] Update subroutine writer template.
- [ ] Update skill-table updater guidance to avoid hidden sequencing.
- [ ] Update `meta-create-blueprint/SKILL.md` phase/subroutine guidance.
- [ ] Update `blueprint-quickref.md` for singular `subroutine` target.
- [ ] Update `subroutine-scanning.md` to catalog targets, not sequence them.
- [ ] Update skill-gap analysis to prefer subroutine extension where appropriate.
- [ ] Update guides that describe skill creation.
- [ ] Run `rg -n "default_load|subroutine|Subroutines|SKILL.md" .claude/skills/meta-create-skill .claude/skills/meta-update-skill-subroutines .claude/skills/meta-create-blueprint`.
- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts selftest`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). The position above includes "Teach blueprint creation to use singular `subroutine` as execution target" and "Update `blueprint-quickref.md` for singular `subroutine` target" — under plural-on-handoff, blueprints emit `subroutines:` (plural ordered array) per phase, and the quickref shows a single field that doubles as catalog and execution-target list (orchestrator carries verbatim into the first spawn handoff). The next consult-issue pass should re-evaluate the implementation plan under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
