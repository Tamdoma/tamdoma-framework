# 2026-09-12 mockup-reference-contract: routed subroutine manifests replace the skill manifest

## Case

The leaf added a `one_of` `exactly_one` input constraint to `design-create-mockup/SKILL.md`. The plan scoped the change to SKILL.md plus docs and explicitly listed `prep/*`, `finalize/*`, `targeted/*`, and `phases/whole-skill-mockup-refine` as do-not-touch. The implementer discovered that `resolveEffectiveInputManifest` (validate-handoff-schema.ts:1160) builds the effective manifest for a routed handoff by flatMapping only the routed subroutines' `inputs:` frontmatter — a subroutine that declares its own `inputs:` replaces the skill manifest entirely for that route. Without replicating `optional` + `one_of` into every routed subroutine manifest, the constraint would be silently unenforced on `mockup-refine`, `targeted`, `landing-variants`, `variant-planner`, and `default` routes.

## Evidence

`resolveEffectiveInputManifest` maps each route entry through `loadSubroutineInputs(skill, entry) || skillManifest` and flatMaps `required`/`optional`/`variants`/`one_of`; `validateRouteContracts` supplies the entries from `skill.routes[route]` for both blueprint and direct mode. The implementer added the frontmatter to all six input-declaring subroutines; review A verified the fixture fails on `exactly_one` via the `default` route's `phases/whole-skill-page-mockups` manifest.

## Learning

When a leaf adds an input constraint (`one_of`, required/optional keys) to a skill with `routes:`, the constraint must be replicated into every routed subroutine that declares its own `inputs:` frontmatter — the skill manifest is not consulted for those routes. Plans should enumerate routed subroutine manifests in the change list; do-not lists that exempt them produce a contract that exists on paper but is never enforced.
