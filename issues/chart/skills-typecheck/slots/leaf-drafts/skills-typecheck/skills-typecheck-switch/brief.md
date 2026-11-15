# Brief: skills-typecheck-switch

## What

Wire the whole-tree skills check into the blocking cheap check and remove the parts it replaces. `package.json` `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json` (the 131-file list goes). `test:migrate-deploy-workers:typecheck` and its entry in `framework:verify:rest-d`, `test:redirect-continuity:tsc` and its entry in `test:redirect-continuity`, and `ahrefs:typecheck` with `tsconfig.ahrefs.json` are deleted. The lesson at `learnings/history/2026-11-13-skills-typecheck-fixed-list.md` retires. Outcome: a new `.claude/skills/**/*.ts` script is type-checked at strict by `framework:verify:cheap` as soon as the file exists, with no list to edit.

Consumes from blocked-by leaf skill-type-fixes: the rewritten `tsconfig.skills.json` and the fixed scripts, on main, under which `tsc --noEmit -p tsconfig.skills.json` exits 0.

## Why

The fixed list is the cause of #621: a script not appended to it ships unchecked, and the list line is a merge hotspot (45 edits since 2026-10-01). The two merge-only checks repeat a flag set over files the new program covers, and `ahrefs:typecheck` is a red check no chain runs over files the new program covers. The operator approved the switch and the removal of the two merge-only checks as a change to what blocks (2026-11-14, "D3 yes").

## Done-criteria

1. `package.json` `skills:typecheck` is `tsc --noEmit -p tsconfig.skills.json`, and `bun run skills:typecheck` exits 0 on the leaf head.
2. A new `.ts` file holding a type error, added under `.claude/skills/<skill>/scripts/` with no edit to `package.json` or any tsconfig, makes `bun run skills:typecheck` exit non-zero with a diagnostic naming that file, and deleting it restores exit 0; the implementation report records both runs and the file is not in the diff.
3. No `package.json` script is named `test:migrate-deploy-workers:typecheck`, `test:redirect-continuity:tsc` or `ahrefs:typecheck`, no script names them, `tsconfig.ahrefs.json` does not exist, and `bun run test:redirect-continuity` runs its fixtures check and exits 0.
4. The `learnings/LESSONS.md` line dated 2026-11-13 that names `learnings/history/2026-11-13-skills-typecheck-fixed-list.md` is removed, and that history file ends with `Applied <YYYY-MM-DD> by package.json (skills:typecheck): skills:typecheck runs tsc -p tsconfig.skills.json, whose include covers every .claude/skills/**/*.ts script`, in the same diff.
