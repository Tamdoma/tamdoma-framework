# 06 Design Skill Migrations

## Inherited Intent Snapshot

**Requested change:** Migrate the large design skills after the dev proof case: `design-create-components` and `design-create-mockup`.

**Execution outcome sought:** Design skills use universal `SKILL.md` files and specific subroutines for prep, build, validation, and finalize work without changing visual/design output obligations.

**Why this implementation matters now:** These skills are large and heavily procedural. They are good second-wave migrations once the pattern is proven by `dev-build-astro`.

**Constraints and exclusions:** Do not change design standards. Do not alter output contracts. Do not merge component and mockup responsibilities.

**Complexity posture:** Migrate one design skill at a time inside this issue, with parity checks after each.

**Execution trigger:** Execute after issue 05 proves the migration pattern.

## Scope

- `.claude/skills/design-create-components/`
- `.claude/skills/design-create-mockup/`
- Related kit/subroutine/library files.
- Any blueprint phase examples that target design subroutines.

## Non-Goals

- Do not migrate `design-create-design-system` unless scanner still requires it.
- Do not redesign visual methodology.
- Do not change component map or mockup output schemas.

## Expected Shape

For `design-create-mockup`, specific targets may include:

- prep/variant-planner
- prep/page-planner
- build/variant-builder
- build/page-builder
- finalize/variant-assembler
- finalize/page-assembler

For `design-create-components`, specific targets should be based on existing unit execution and component extraction procedures. Confirm current files before editing.

## Ordered Execution Plan

1. Read current skill files and existing subroutines.
2. Build migration table for `design-create-mockup`.
3. Move detailed mockup procedures into existing/new subroutines.
4. Slim mockup SKILL.md to universal rules and dispatcher.
5. Verify mockup manifest, logs, and outputs.
6. Build migration table for `design-create-components`.
7. Move detailed component procedures into subroutines.
8. Slim component SKILL.md to universal rules and dispatcher.
9. Verify component manifest, logs, and outputs.
10. Update blueprint examples for exact subroutine targets where needed.

## Regression Checklist

- [ ] Mockup variants still produce expected HTML outputs.
- [ ] Component extraction still produces component library and map.
- [ ] Media/fidelity guidance is preserved.
- [ ] Existing unit execution remains valid.
- [ ] Design principles still load.
- [ ] Handoff/log return format unchanged.

## Verification

- [ ] Run skill registry manifests for both skills.
- [ ] Run scanner from issue 04.
- [ ] Run hooks tests related to parallel/unit execution.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

## Done Means

Both large design skills follow the universal SKILL.md plus subroutine model with no output contract regressions.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the second-wave design migration issue.
