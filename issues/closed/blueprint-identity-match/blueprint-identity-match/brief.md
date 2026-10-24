# Brief: blueprint-identity-match

## What

Every hook that compares a handoff's blueprint with the active workspace blueprint uses one identity rule: the two names match when they are equal or resolve to the same blueprint file. The rule already exists as `sameBlueprintIdentity` in `.claude/hooks/validation/validate-handoff-schema.ts`. It moves next to `resolveBlueprint` in `.claude/hooks/infrastructure/blueprint-resolution.ts` and replaces the three other comparisons:

- `blueprintMismatch` in `.claude/hooks/posttool/posttool-core.ts` (strict `!==`)
- `resolveHandoffPhaseDetailed` in `.claude/hooks/infrastructure/handoff-route.ts` (strict `!==`)
- `blueprintNamesMatch` in `.claude/hooks/infrastructure/handoff-resolver.ts` (accepts only bare against qualified), which is deleted

## Why

Batch handoffs from `batch-lane.ts` carry the qualified name (`website/ecommerce-website`, from `normalizeHandoffBlueprint` in `.claude/skills/_shared/scripts/batch-size-fit.ts`), while the workspace state holds the bare name. The schema validator accepts that pair, but the posttool progression check compares strings and blocks with `PROGRESSION_BLOCKED handoff-blueprint-mismatch`, so every design-variant-batch run ends blocked with its unit outcomes `unresolved` although every worker finished (#357). Four copies of one rule disagree. One rule removes the class.

## Done-criteria

1. A design-variant-batch completion whose handoff names the active blueprint in qualified form (`<pkg>/<name>`) while the workspace state holds the bare name passes the posttool progression check and records its units resolved. Shown by a hook test at the posttool boundary with a fixture workspace, failing on main and passing after.
2. The same holds for the bare form against a qualified state value, and for the repo-path form batch-lane copies from a plan manifest, at the handoff-route and handoff-resolver checks.
3. A handoff naming a different blueprint is still refused at every site with its existing error text, including a different name that resolves to no file. Identical strings still match without resolving, as the moved rule does today. (A,B)
4. `blueprintNamesMatch` and the local `sameBlueprintIdentity`/`blueprintFileKey` copies no longer exist. Every blueprint identity comparison in `.claude/hooks/` calls the one exported rule.
