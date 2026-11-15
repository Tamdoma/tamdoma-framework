# Map merged: skills-typecheck (#621)

HEAD 25067ae595, tsc 5.9.3, 2026-11-14. Sources: map-A.md, map-B.md, map-C.md, map-D.md. Slot counts differ by file-group cut; each line names whose cut it uses.

## Findings

- M1 Reproduced (A,B,C,D). `skills:typecheck` passes 131 explicit files (130 skill files plus `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts`) with `--strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun`; passes in 4.3 to 6.2 s. Neither intake file is in any configured tsc program (B,C,D).
- M2 Real coverage is the import closure: the cheap tsc programs together reach 275 of 1,106 tracked `.claude/skills/**/*.ts` files (B,C,D); 831 are outside every cheap program (B,D).
- M3 Script-only error set (tests, `test/`, `fixtures/` cut out): 111 errors in 33 files (C,D: 108 skill plus 3 in `integrations/_internal/registry.ts` by import); A's wider cut that kept `test/` helpers: 267 in 65. A scratch config with include `.claude/skills/**/*.ts` and tests and fixtures excluded gives the same 111 in 5.7 s (D).
- M4 Two populations in the script errors (A,C,D): real strict defects in about 27 files, about 91 errors (setup-core.ts 30, `_shared/scripts/batch-lane.ts` 11, `_shared/scripts/inject-context.ts` 7, inject-schema-facts.ts 4, write-profile.ts 4, network-plan.ts 3); and program-definition mismatches: 6 `dev-build-astro/kit/` pattern files importing `astro:*`, `@emdash-cms/*`, `@cloudflare/workers-types` and consumer-generated JSON (20 errors), TS5097 `.ts`-extension imports in `test-audit-backlink-portfolio` (7, C), TS7016 untyped `.js` sibling imports (9, C,D), TS2550 ES2023 `findLastIndex` in `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` reached by import (B,C,D).
- M5 Tests: 604 to 671 strict errors in 101 to 112 test files (A,B,C,D); one file, `dev-cf-workers-deploy/test/deploy-core.test.ts`, holds 194 (D). Fixtures include deliberately broken and non-module files whose globals collide (TS1375, TS2451) (B,C,D).
- M6 TS2688 is local to this checkout (A,B,C,D): `node_modules/@types/@types` is a symlink to its own folder; with no `types` set, tsc loads every `@types` folder. A worktree with its own install has no such symlink and gives 819 errors with no TS2688 (D). `types: ["bun"]` removes the exposure and pins behavior across TypeScript 6.0's change of the `types` default (D; https://www.typescriptlang.org/tsconfig/types.html read 2026-11-14). The same symlink makes `hooks:typecheck` red in this main checkout today (C), not in leaf worktrees (D).
- M7 `tsconfig.skills.json` is used by no script, doc or editor setting (A,B,C,D); it differs from the list by `isolatedModules`, `forceConsistentCasingInFileNames`, no `types`, and includes `.claude/shared/**/*.ts` (3 files) (B,C,D). `.claude/skills/AREA.md` Commands says `skills:typecheck` "typechecks skill scripts" (C,D).
- M8 Duplicated flag sets (B,C,D): `test:migrate-deploy-workers:typecheck` (12 roots, rest-d, merge only, adds `resolveJsonModule`) and `test:redirect-continuity:tsc` (8 roots, rest-b, merge only); their 20 files pass under the scratch glob run (D). `ahrefs:typecheck` is run by no chain and is red (8 errors) (C).
- M9 The list line is a merge hotspot: 45 commits since 2026-10-01 changed it (D), and the lesson tells every leaf to append to it (C).
- M10 Existing new-file guards (B,C,D): `verify-aliases.test.ts` `unwiredNewTests` (base-relative, merge only), `prereq-fails.test.ts` list completeness for one folder, `validate-handoff-schema.test.ts` shrink-only known-defect lists, `skills:scan` staged rollout. All reconcile two records; a tsconfig `include` removes the second record instead (A,B,C,D).
- M11 `exclude` does not keep an imported file out of the program (B,C,D; https://www.typescriptlang.org/tsconfig/#exclude read 2026-11-14), so an exclusion list cannot park shared failing files such as batch-lane.ts.
- M12 Collisions (A,B,C,D): open leaf `deployed-dilutor-swap` edits `write-satellite-content/scripts/predeploy-dilutor-swap.ts` and `dilutor-opener.ts`, both with errors; `predeploy-topic-stock-refresh` touches 2 failing test files (D). No open leaf edits package.json (D).
- M13 Consumers: package.json `scripts` are key-merged into consumers by factory update (B,C,D: `admin-factory-update/scripts/root-files.ts`); whether `tsconfig.*.json` reaches consumers is unproven (D), and `hooks:typecheck` already has the same dependency (D).
- M14 Lesson trace: the source names `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`; the leaf removing the list owns the complete stop and needs a retirement criterion naming it (A).
- M15 No external operation (A,B,C,D). Proofs are local tsc runs: a planted type error in a new script fails the check and its removal passes (C,D); `--listFilesOnly` shows no kit pattern file or fixture in the program (D); the main-checkout run with the symlink present shows no TS2688 (D).

## Options per fork

- Coverage and owner: one `tsconfig.skills.json` with `include`, `types: ["bun"]`, `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json`, list deleted (A,B,C,D). List plus completeness test rejected: two records, hotspot stays (A,B,C,D). Shell glob rejected: flags stay duplicated, platform expansion (A,C,D). `lib` ES2023 to match hooks (C,D raise; A open).
- Tests: out of this chart (A,C,D); B asks to classify by owning project rather than drop every `test/` folder, and notes tests hold most of today's errors.
- Fixtures and kit pattern files: excluded by one stated rule in the config (A,C,D); ambient stubs rejected as drifting (D); B: classify consumer specimens by owning project.
- Today's errors: fix the real ones, no exclusion list (A,B,C,D); shrink-only list breaks on imported files (M11) (C,D); `@ts-nocheck` hides future errors (A,B,C,D); weaker flags lower the bar for 275 files (B,C,D).
- TS7016 and TS5097: config or declaration work, not file edits (C); `allowJs` pulls 391 JS files in, unmeasured (D).
- Duplicates: fold `test:migrate-deploy-workers:typecheck` and `test:redirect-continuity:tsc` into the one config (D; C asks; removal is a merge-check change); `ahrefs:typecheck` fate open (C,D).
- Leaves: two, fixes with no check change then the switch (B,D; C splits fixes by cluster); one leaf (A). P6 (C): between the fix landing and the switch, new errors arrive, so the switch lands right after.
- Hooks fixture file in today's list keeps a home (C,D).

## Pitfalls and removal steps

- Casting to green hides defects: fixes at the source, casts only at parsed outside shapes (A,B,C,D).
- Type fixes change behavior (TS18048 adds a branch): each fixed skill's existing tests stay green, no silent fallback (A,D).
- The switch blocks open leaves carrying an unfixed error: the switch merges after deployed-dilutor-swap settles (C,D).
- A glob reads untracked files written mid-run by parallel cheap members: first check if the widened run flakes (C, not observed).
- New `kit/` files need the exclude naming rule in one place (D).

## Differences

- Leaf count: one (A) vs two (B,D) vs cluster fix leaves plus a wiring leaf (C).
- Scope of tests and specimens: path rule (A,C,D) vs owning-project classification (B).
- C treats the local symlink's red `hooks:typecheck` as a blocker for any "cheap passes" proof in this checkout; D shows worktrees are clean, so leaf proofs in worktrees are unaffected.

## Block changes (signpost 4a, operator)

Widening `skills:typecheck` to every skill script (275 reached today, about 530 after) (A,B,C,D); excluding tests, fixtures and kit patterns by rule (B,D); removing the two merge-only tsc scripts once covered (C,D). Type fixes alone change nothing that blocks (B,C,D).
