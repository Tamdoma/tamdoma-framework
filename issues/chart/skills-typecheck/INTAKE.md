# Intake: skills-typecheck

## Scope

Tamdoma/tamdoma-framework#621, split out by A at the mirrored-seeds-617-630 opening map (2026-11-13, autopilot; issues/chart/mirrored-seeds-617-630/slots/map-merged.md, Split adopted). `skills:typecheck` checks a fixed list of 130 files, and `tsc -p tsconfig.skills.json` fails on TS2688 before checking anything. Handed by the operator's 2026-11-13T20:29:43Z changed list. Destination and grouping: pending map by fresh A.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#621 (moved from issues/chart/mirrored-seeds-617-630/INTAKE.md, 2026-11-14)
- Operator: 2026-11-13T20:29:43Z, door t3k, changed list (form-delivery signposts `## Needs`, C1)

## Source: Tamdoma/tamdoma-framework#621

# New .claude/skills scripts are type-checked by no configured check: skills:typecheck is a fixed file list

Source: Tamdoma/tamdoma-framework#621
URL: https://github.com/Tamdoma/tamdoma-framework/issues/621

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-13-skills-typecheck-fixed-list.md

Unverified intake.

## Observation

Leaf keyword-duplicates (base `a6f4f7379a`, head `9f9fcb0f10`) added `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` and changed `.claude/skills/write-content/scripts/map-unit-types.ts`. Neither file is type-checked by any configured check. The implementer ran a direct `tsc --strict` on the new file by hand instead.

## Location

`package.json` scripts `skills:typecheck` and `hooks:typecheck` (`tsconfig.hooks.json`), run by `framework:verify:cheap`.

## Reproduction

Add a new `.ts` file under `.claude/skills/<skill>/scripts/` with a type error. Run `bun run framework:verify:cheap`. Not run during review; inferred from the configuration below.

## Expected behavior

Every `.claude/skills/**/*.ts` script is type-checked by a configured check.

## Urgency

No known shipped type error. Impact: a type error in a new or unlisted skill script passes verify silently. Workaround: append the file to the `skills:typecheck` list or run `tsc --strict` on it by hand.

## Suspected cause

`skills:typecheck` passes an explicit file list to `tsc`, and `tsconfig.hooks.json` `include` covers only `.claude/hooks/**/*.ts`, `.claude/workflow/**/*.ts` and one ambient `.d.ts` (and excludes `.claude/**/tests/**`). A new skill script is covered only if someone appends it to the list.
View: agent (check-issue slot B on leaf keyword-duplicates).
Files read: `package.json` (`skills:typecheck`, `hooks:typecheck`, `framework:verify:cheap`), `tsconfig.hooks.json`.
Not inspected: `tsconfig.skills.json` usage (its `include` names `.claude/skills/**/*.ts`, but no configured script was seen invoking it with `-p`). A script running `tsc -p tsconfig.skills.json` in verify would disprove this.
Related reports: Tamdoma/tamdoma-framework#212 (closed; pre-merge checks omitted typechecks entirely, a different scope). Searched Tamdoma/tamdoma-framework, all states, "skills:typecheck file list" (limit 10, none) and "typecheck skills scripts" (limit 10), plus own reports since 2 days back (limit 40).

