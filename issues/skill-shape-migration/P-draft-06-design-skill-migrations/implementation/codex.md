# Position

Codex recommends migrating the design skills only after `dev-build-astro` proves the extraction pattern. `design-create-mockup` and `design-create-components` are output-sensitive skills: small instruction drift can change visual structure, component IDs, composition assumptions, media handling, and downstream dev-build fidelity. They should not be used as the first proof case.

This issue can contain both design skills, but implementation must be sequential:

```text
Migrate design-create-mockup
Verify it
Then migrate design-create-components
Verify it
```

If the first migration reveals unexpected complexity, split the second skill into a new issue rather than pushing through.

# Recommended Direction

Start with `design-create-mockup` because it already has visible prep/build/finalize subroutine naming in the existing skill text. Then migrate `design-create-components`, using its unit execution structure and existing subroutines as the guide.

For `design-create-mockup`:

- Read `SKILL.md`, `kit/**`, `libraries/**`, and `subroutines/**`.
- Preserve the input manifest and unit execution settings.
- Keep universal visual standards and handoff/log/HALT rules in `SKILL.md`.
- Move detailed procedures into:
  - `prep/variant-planner`
  - `prep/page-planner`
  - `build/variant-builder`
  - `build/page-builder`
  - `finalize/variant-assembler`
  - `finalize/page-assembler`
- Preserve media handling, variant naming, output locations, and validation requirements.

For `design-create-components`:

- Confirm existing subroutine layout before naming anything.
- Keep universal component extraction rules in `SKILL.md`.
- Move specific procedures for analysis, extraction, validation, and unit execution into subroutines.
- Preserve component ID conventions, component map schema, `_component-library.html`, `_component-map.json`, and `_component-notes.md` obligations.
- Preserve any fidelity rules that downstream `dev-build-astro` depends on.

Do not merge these skills conceptually. Mockup creation and component extraction are separate framework capabilities and should remain separate.

# Risks

1. Visual standards get fragmented.

Universal design principles and visual quality bars should remain in `SKILL.md` or category principles, not buried in one build subroutine.

2. Component schema drift.

`design-create-components` produces artifacts consumed downstream. The migration must preserve exact output names and schemas.

3. Unit execution regression.

Both design skills have partitioned or unit execution behavior. Moving text can accidentally invalidate batch/parallel assumptions. Run relevant parallel/unit tests.

4. Fidelity guidance gets scattered.

HTML fidelity and media handling must remain discoverable by the worker. If moved, it must be referenced from the universal dispatcher or exact subroutine.

5. Doing both at once hides regressions.

If both skills are migrated before verification, failures become hard to attribute. Verify between skills.

# Simpler Alternative

Split this into two issues: one for mockup, one for components. Codex prefers this if `dev-build-astro` migration was noisy or if scanner output shows both skills require deep restructuring. If kept combined, use an explicit stop gate between the two migrations.

# Checklist

- [ ] Confirm `dev-build-astro` migration is complete and verified.
- [ ] Inventory `design-create-mockup` headings and existing subroutines.
- [ ] Build mockup migration table.
- [ ] Move mockup prep procedures.
- [ ] Move mockup build procedures.
- [ ] Move mockup finalize procedures.
- [ ] Keep universal mockup rules in SKILL.md.
- [ ] Verify mockup manifest and outputs.
- [ ] Run scanner after mockup migration.
- [ ] Stop and inspect verification before touching components.
- [ ] Inventory `design-create-components` headings and existing subroutines.
- [ ] Build components migration table.
- [ ] Move component extraction details into subroutines.
- [ ] Preserve component map schema and output file names.
- [ ] Preserve unit/parallel execution behavior.
- [ ] Verify component registry manifest.
- [ ] Run relevant handoff/unit/parallel tests.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
