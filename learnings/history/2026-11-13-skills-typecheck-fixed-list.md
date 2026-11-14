# skills:typecheck fixed list misses new skill scripts

## Case

Leaf keyword-duplicates (base `a6f4f7379a`, head `9f9fcb0f10`) added `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` and changed `.claude/skills/write-content/scripts/map-unit-types.ts`.

## Evidence

- `package.json` `skills:typecheck` runs `tsc --noEmit --strict ...` over an explicit list of files. Neither file is in it.
- `tsconfig.hooks.json` `include` is `.claude/hooks/**/*.ts`, `.claude/workflow/**/*.ts` and one ambient `.d.ts`.
- The implementation report records that U1 ran a direct `tsc --strict` on the new file because no configured check covers it.

## Learning

A new skill script is not type-checked by `framework:verify:cheap` unless it is appended to the `skills:typecheck` list. Either add it to the list in the same leaf or record a direct `tsc --strict` run. A glob over `.claude/skills/**/*.ts` (or a check that every skill `.ts` is listed) would stop the mechanism.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/621

Applied 2026-11-14 by package.json (skills:typecheck): skills:typecheck runs tsc -p tsconfig.skills.json, whose include covers every .claude/skills/**/*.ts script
