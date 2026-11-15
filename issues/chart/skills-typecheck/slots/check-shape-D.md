# check-shape blind notes: slot D

HEAD c511720e62, tsc 5.9.3, @types/bun 1.3.14, 2026-11-14. All runs: scratch tsconfig outside the repo, absolute paths, `typeRoots` at the repo's `node_modules/@types`, the repo's `node_modules/.bin/tsc`. Evidence tier "measured" means I ran it today in the main checkout. No tracked file edited.

## Config I would land

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "allowJs": true,
    "allowImportingTsExtensions": true,
    "types": ["bun"]
  },
  "include": [".claude/skills/**/*.ts", ".claude/shared/**/*.ts"],
  "exclude": [
    ".claude/skills/**/*.test.ts",
    ".claude/skills/**/test/**",
    ".claude/skills/**/fixtures/**",
    ".claude/skills/dev-build-astro/kit/**/pattern-*.ts"
  ]
}
```

Measured result of this config (without the `lib` line, which changes no error, see E2): 76 errors in 19 files, 4.4 s. Today's list run: 3.4 s, 0 errors. Program: 629 files, of which 521 `.claude/skills/**/*.ts`, 9 `.js`/`.mjs`, the rest reached by import (hooks 44, workflow 4, workspaces 12, integrations 8, shared 2).

## Evidence

- E1 (measured). Baseline (today's `tsconfig.skills.json` plus `types: ["bun"]`, tests and fixtures excluded): 111 errors in 33 files. Same as map M3.
- E2 (measured). `lib`. No `lib` line: 111. `["ES2022"]`, `["ES2023"]`, `["ESNext"]`: 114 each. The 3 new errors are DOM types in two shipped scripts: `dev-build-emdash/scripts/verify-go-live.ts` (TS2339 `Headers.entries`) and `test-verify/scripts/measure-text-contrast.ts` (TS2488 twice, `HTMLCollection`, `NodeListOf`). `["ES2023","DOM","DOM.Iterable"]`: 111, identical set.
- E3 (measured, probe file outside the repo). With no `lib` line and `types: ["bun"]`, `findLastIndex` and `toSorted` fail TS2550. With `ES2023` plus DOM they pass. `Set.union` and `Object.groupBy` need `ESNext`. Non-test skill scripts use none of these four today (grep: 0).
- E4 (measured). `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (uses `findLastIndex`, line 283) is not in the skills program today. Map M4's TS2550 does not occur in this program.
- E5 (measured). `isolatedModules` on or off: identical 111. `forceConsistentCasingInFileNames`: default `true` since TypeScript 5.0 (tier: documentation, https://www.typescriptlang.org/tsconfig/#forceConsistentCasingInFileNames, from memory, not re-read today, low confidence on the version number only).
- E6 (measured). Kit glob `.claude/skills/dev-build-astro/kit/**/pattern-*.ts` removes 9 files from the program, none stay in by import, and errors drop 111 to 91 (27 files). The 6 failing files carry all 20 errors. 3 clean files go with them: `pattern-page-url.ts`, `pattern-playwright.config.template.ts`, `emdash/pattern-emdash-sitemap-collection-route.ts`. The other 12 `kit/` files in the program (`section-content.ts`, `emdash/adapters.ts`, `admin-emdash-fleet/kit/fleet-watch/*`, others) are clean and stay in.
- E7 (measured). `.spec.ts`: 16 files, 15 under `test/` or `fixtures/` and already out by the folder globs. `.playwright.ts`: 2. The 3 outside test folders are shipped scripts in `dev-build-emdash/scripts/` (`freeze-check.spec.ts` is copied as evidence by `run-upgrade.ts:844`, `acceptance-labels.playwright.ts` is run by `subroutines/launch/acceptance.md:41`). All 3 are in the program and clean.
- E8 (measured). `.test.ts` outside `test/`: 47 files, so both globs are needed. No `tests/`, `__tests__/` folder exists under skills. The 2 `fixture/` (singular) files sit under `test/`.
- E9 (measured). Files in today's lists that the exclude rule drops from every check: 37 of the 131 `skills:typecheck` roots (33 `.test.ts` and `test/` helpers such as `admin-factory-update/test/run-fixtures.ts`, 2 `test-audit-design-impeccable/kit/scripts/lib/*.test.ts`, `test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts`, the hooks fixture file) and 4 of the 12 `test:migrate-deploy-workers:typecheck` roots (`dev-cf-workers-deploy/test/live/media-range-live.ts`, `media-range-live.test.ts`, `dev-build-emdash/test/live/cache-proof-live.ts`, `cache-proof-report.ts`). All 8 `test:redirect-continuity:tsc` roots stay. This corrects map M8 and the N4 text ("their 20 files move into the cheap check"): 16 of 20 move.
- E10 (measured). `.claude/shared`: 3 `.ts` files. All 3 are in the skills program with or without the `include` line (by import), and all 3 are also in the `hooks:typecheck` program. The folder also holds 27 `.mjs`, which no check reads.
- E11 (measured). Hooks fixture file `build-slice-technical-pack.ts`: 79 lines, node built-ins only, run by `backlink-audit-spine/replay.ts:226` (member of cheap through `test:backlink-audit-spine`). Added to `tsconfig.hooks-tests-fixtures.json`: fails TS1343 (`import.meta` under `module: commonjs`). The whole spine folder under that config: 26 errors. `.claude/hooks/tests/fixtures/` holds 53 `.ts` files and only this one is in any list.
- E12 (measured). `allowJs: true` (no `checkJs`): removes 8 of 9 TS7016, adds 0 errors, pulls 9 JS files into the program (the imported ones only, since `include` names `*.ts`). Map's "391 JS files" does not happen. Time unchanged (4.4 s both).
- E13 (measured). `allowImportingTsExtensions: true`: removes all 7 TS5097, adds 0. Convention in non-test skill scripts: 1,585 relative imports with no extension, 8 ending `.ts` in 6 files, 12 `.mjs`, 11 `.js`.
- E14 (measured). The last TS7016 is `@babel/traverse` in `_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts:2`. No `@types/babel__traverse` is installed. The package ships no types.
- E15 (measured). `tsconfig.ahrefs.json`: 8 errors (6 TS5097, 2 TS2783), all inside the 111. Its program is 50 files: 40 are in the new skills program, the other 10 are test files. The only references to it are `package.json:169` and chart files. No doc, hook or chain names it.
- E16 (measured). Repo `tsconfig.skills.json` as is, main checkout: 1 error, TS2688, 2.3 s.

## Q1. Compiler settings

Pick: add `types: ["bun"]` and `lib: ["ES2023", "DOM", "DOM.Iterable"]`, keep `isolatedModules`, drop `forceConsistentCasingInFileNames`.

- `types: ["bun"]`: removes TS2688 here (E16, M6) and matches the list's flag. Cost: none.
- `lib`: identical error set to today (E2), and it is a superset of the `ES2023` in `tsconfig.hooks.json`. The skills program already reaches 48 hooks and workflow files by import. Without it, the first skill script that imports an ES2023-using hooks file such as `satellite-trial-ledger.ts` fails TS2550 on a file that passes `hooks:typecheck` (E3, E4). Cost: one line.
- `isolatedModules` stays: zero errors today (E5), and Bun transpiles each file alone, so the flag reports the constructs that break only at run time (type re-exports without `type`). Cost: none.
- `forceConsistentCasingInFileNames` goes: it restates the default (E5). One part fewer.

Rejected:
- No `lib` line: works today, fails by import later (E3). It also rejects `toSorted` and `findLastIndex`, which Bun runs.
- `["ES2023"]` like hooks: 3 new errors in 2 shipped scripts that use DOM types (E2). Fixing them means casts in correct code.
- `["ESNext", "DOM", "DOM.Iterable"]`: passes everything, but a skill file using `Set.union` would then fail `hooks:typecheck` when a hook imports it. Two programs that share files should share the ES level.

Pitfalls:
- P1. A later TypeScript 6 upgrade changes the `types` default. Removed by the explicit `types` line.
- P2. `lib` drifts from hooks. Removed only by moving `lib` to `tsconfig.base.json`, which changes `fingerprint` and `ahrefs` programs too. I would not do that in this chart.

## Q2. Exclude rule

Pick: the four globs in the config above. Do not name `*.spec.ts` or `*.playwright.ts`.

Reason: `*.test.ts` plus `test/**` covers every test (E8), `fixtures/**` covers all 20 fixture files, and `dev-build-astro/kit/**/pattern-*.ts` is one naming rule that takes out every file that compiles only inside a client site (E6). Cost: 3 clean `pattern-*` files lose the check (E6), and a new kit file that needs `astro:*` must carry the `pattern-` prefix.

Rejected:
- Naming `*.spec.ts` and `*.playwright.ts`: 15 of 18 are already out, and the other 3 are shipped scripts that pass (E7). Naming them drops 3 checked files for nothing.
- Excluding all `kit/**`: drops 12 clean files that client sites import (E6).
- Listing the 6 failing kit files by path: a list again, the next kit pattern file breaks cheap.
- Keeping `node_modules` in `exclude`: no `node_modules` folder exists under `.claude/skills` (find, measured), and the root one is outside `include`.

Pitfalls:
- P3. `exclude` does not hold if a checked script imports a `pattern-*` file (M11). Today none does (E6). Removed by the check itself: it goes red with a TS2307 naming `astro:*`, which points at the import.
- P4. Someone adds a non-test helper under `test/` and expects it checked. Not removed. It is the operator's settled rule.

## Q3. Homes for `.claude/shared` and the hooks fixture file

Pick: keep `.claude/shared/**/*.ts` in `include`. Drop the hooks fixture file from type-checking.

- Shared: the 3 files are reached by import anyway (E10), but the `include` line is what makes a new, not yet imported shared file checked. That is the #621 class. It is already in the file. Cost: none.
- Hooks fixture file: it is a fixture under `tests/`, the operator's rule puts fixtures out, its 52 siblings were never checked, and cheap already runs it through `replay.ts` (E11). Cost: one 79-line file loses static checking.

Rejected:
- Fixture file into `tsconfig.hooks-tests-fixtures.json`: fails TS1343 (E11), so it needs a module change in a config other files depend on.
- Fixture file as an explicit path in `tsconfig.skills.json`: a hooks file in the skills config, and a one-entry list.
- Dropping the shared `include` line: reopens the unlisted-new-file gap for one folder.

Pitfall:
- P5. The fixture file's loss is a change to what blocks. Removed by naming it in the operator line under Q6.

## Q4. TS7016 and TS5097

Pick: `allowJs: true` and `allowImportingTsExtensions: true` in the config, plus `@types/babel__traverse` as a devDependency. No edits to importing files.

Reason: both flags describe what Bun does at run time. Measured: 15 of the 16 errors go, 0 new, 9 JS files enter, no time cost (E12, E13). The backlog drops from 91 to 76 errors in 19 files, 75 of them real strict defects. Cost: two config lines and one devDependency.

Rejected:
- `.d.ts` files next to each `.js` sibling: 6 hand-written declarations that drift from the JS.
- Editing the 7 `.ts`-ending imports: fixes today's 6 files, and the next `.ts` import fails cheap although Bun runs it.
- `declare module "@babel/traverse"` stub: types the whole package as `any` for every script.
- `checkJs: true`: starts a JS backlog this chart did not ask for.

Pitfalls:
- P6. `@types/babel__traverse` not measured: I installed nothing. Its export shape may clash with the cast at line 44 of the importing file. Removed by the fix leaf running the config after install. If it clashes, the fallback is a one-line fix in that file.
- P7. `allowJs` infers types from JS, so a JS edit can now turn a TS importer red. This is correct behavior, and the 9 files are listed in E12's run.

## Q5. `ahrefs:typecheck`

Pick: delete the script and `tsconfig.ahrefs.json`, in the switch leaf.

Reason: no chain runs it, nothing names it (E15), and all 40 of its non-test files are in the new skills program. Its 8 errors are in the backlog and go with Q4's flag (6) and the fix leaf (2). Cost: its 10 test files lose a check that never ran in verify.

Rejected:
- Stays: a red check nobody runs, with a duplicated flag set.
- Fixed and wired: a second program over 40 files the cheap check already covers.

Pitfall:
- P8. Removal is not a change to what blocks, since no chain runs it. State that in the leaf so nobody raises 4a for it.

## Q6. Question the fork does not ask

The operator's "D3 yes" answered a text that said the 20 merge-only files move into the cheap check and did not say listed files lose coverage. Measured: 41 files that pass strict today under a configured check lose it (E9): 37 from the `skills:typecheck` list and 4 `test/live/` roots of `test:migrate-deploy-workers:typecheck`. All are tests, test helpers or fixtures, and the rule the operator approved covers them. Signpost 4a still makes this the operator's to know.

My pick: keep the one rule, and send the operator one line: "The approved rule also drops 41 test and fixture files that are type-checked today (list in check-shape E9). Accept, or keep them checked through a second list?" I recommend accept. A second list is the hotspot this chart removes, and test type errors fail at `bun test`, not in shipped scripts. A seed for a tests typecheck (604 to 671 errors, M5) is the place for the rest.

Also open, smaller:
- Q7. `.claude/skills/AREA.md` Commands says `skills:typecheck` "typechecks skill scripts". After the switch that is true. No edit needed unless it names the list.
- Q8. Map M13 is still unproven: whether `tsconfig.skills.json` reaches consumers through factory update. If consumers get the script and not the config, their `skills:typecheck` breaks. The switch leaf needs one read of `admin-factory-update/scripts/root-files.ts` for `tsconfig`.
