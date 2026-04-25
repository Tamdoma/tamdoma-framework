# 05 Dev Build Astro Migration

## Inherited Intent Snapshot

**Requested change:** Migrate `dev-build-astro` from a very large `SKILL.md` into a universal ruleset plus targeted subroutines.

**Execution outcome sought:** `dev-build-astro/SKILL.md` becomes slim and universal, while detailed procedures move into subroutines, kit files, and libraries with behavior parity.

**Why this implementation matters now:** This is the largest and highest-value proof case. If the contract works for `dev-build-astro`, it can work across the framework.

**Constraints and exclusions:** Do not change the user-facing Direct Mode behavior. Do not remove existing obligations. Do not rewrite the Astro implementation methodology beyond relocating and organizing it.

**Complexity posture:** Prefer extraction and re-linking over rewriting.

**Execution trigger:** Execute after contract, meta-skill enforcement, runtime validation, and scanner guardrails are in place.

## Scope

- Slim `.claude/skills/dev-build-astro/SKILL.md`.
- Move specific procedures into subroutines.
- Keep universal development rules in SKILL.md.
- Preserve input manifest behavior.
- Preserve logging, HALT, verification, and output contracts.
- Update references and tests.

## Non-Goals

- Do not redesign Astro build architecture.
- Do not change existing skill output paths.
- Do not introduce conditional context loading unless that issue has already been approved and implemented.
- Do not migrate other dev skills.

## Target Surfaces

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/**`
- `.claude/skills/dev-build-astro/kit/**`
- `.claude/skills/dev-build-astro/libraries/**`
- `.claude/hooks/tests/test-library-default-load-enforcement.ts` if line counts or library references change
- Docs that reference dev-build subroutine IDs

## Proposed Subroutine Shape

- `phases/environment-check`
- `phases/mockup-analysis`
- `phases/component-library-analysis`
- `phases/content-extraction`
- `phases/page-assembly`
- `analytics/apply-config`
- `targeted/apply-change`
- `finalize/build-verification`

Exact names should be confirmed from existing files before editing.

## Ordered Execution Plan

1. Inventory current `dev-build-astro/SKILL.md` sections and existing subroutine files.
2. Map every current procedure block to one destination:
   - universal SKILL rule
   - existing subroutine
   - new subroutine
   - kit contract/quickref
   - library reference
3. Create a migration table before moving content.
4. Move detailed steps into subroutines with no behavior changes.
5. Keep SKILL.md with:
   - purpose
   - input manifest
   - universal architecture rules
   - startup/handoff/logging/HALT rules
   - dispatcher table
   - verification expectations
6. Update subroutine files to include inputs, outputs, procedure, HALT, and verification.
7. Update any blueprint examples to target exact subroutines where appropriate.
8. Run scanner and ensure `dev-build-astro/SKILL.md` is below threshold or explicitly justified.
9. Run full verification.

## Regression Checklist

- [ ] Direct broad build can still invoke whole skill.
- [ ] Direct targeted change still uses `targeted/apply-change`.
- [ ] Blueprint component/page assembly can target exact subroutines.
- [ ] All previous required inputs remain enforced.
- [ ] Existing default libraries still load until conditional loading is separately migrated.
- [ ] Logs still use handoff output paths.
- [ ] Build verification still runs.

## Verification

- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro`.
- [ ] Run relevant handoff schema tests.
- [ ] Run scanner from issue 04.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

## Done Means

`dev-build-astro` demonstrates the new skill shape with parity: slimmer SKILL.md, explicit subroutines, preserved Direct Mode, preserved Blueprint targeting, and all verification passing.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the first large real migration issue.
