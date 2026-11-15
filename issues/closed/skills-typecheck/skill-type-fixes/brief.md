# Brief: skill-type-fixes

## What

Fix every real strict type error in the skill-script program that `tsconfig.skills.json` defines, at its source, and rewrite `tsconfig.skills.json` to the settled whole-tree shape so `tsc --noEmit -p tsconfig.skills.json` exits 0. On 2026-11-14 (HEAD 10d79e7a75) that program reports 76 errors in 19 files: 75 real errors in 18 files (`dev-cf-workers-setup/scripts/setup-core.ts` 30, `_shared/scripts/batch-lane.ts` 11, `_shared/scripts/inject-context.ts` 7, `_shared/scripts/inject-schema-facts.ts` 4, `arch-plan-satellite-network/scripts/network-plan.ts` 3, `write-satellite-content/scripts/predeploy-dilutor-swap.ts` 3, `dev-build-emdash/scripts/write-profile.ts` 3, `integrations/_internal/registry.ts` 3 by import, `dev-build-astro/scripts/extract-template-family.ts` 2, and one each in nine more files) plus one TS7016 for `@babel/traverse`, which the new devDependency `@types/babel__traverse` targets. The count moves with main; the leaf fixes what its base reports.

`tsconfig.skills.json` stays unwired in this leaf: `package.json` `skills:typecheck` keeps its file list, so nothing that blocks changes. Leaf skills-typecheck-switch wires the config next.

## Why

`skills:typecheck` checks a fixed list of 131 files, so a new skill script ships with no type check (#621). None of the 19 failing files is in that list's program today, roots or imports, so these errors are reported by no command. The operator approved replacing the list with the whole-tree config and fixing the real errors before the switch with no exclusion list (2026-11-14, "D3 yes"). This leaf delivers the green program the switch consumes.

## Done-criteria

1. `tsconfig.skills.json` holds the settings, include and exclude in this leaf's design, and `tsc --noEmit -p tsconfig.skills.json` exits 0 on the leaf head.
2. `tsc --noEmit -p tsconfig.skills.json --listFilesOnly` lists `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` and `.claude/skills/write-content/scripts/map-unit-types.ts`, and lists no file matching `.claude/skills/dev-build-astro/kit/**/pattern-*` and no `*.test.ts` file.
3. `package.json` `devDependencies` and `bun.lock` hold `@types/babel__traverse`, and `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts` type-checks against it with no ambient `declare module` for `@babel/traverse`.
4. The leaf's diff adds no `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `as unknown as`, non-null assertion (`!`), or `any` in any position (annotation, cast or type argument) in the files it changes.
