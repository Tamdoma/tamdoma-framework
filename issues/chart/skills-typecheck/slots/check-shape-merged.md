# check-shape merged (A, B, C, D), 2026-11-14, HEAD c511720e62, tsc 5.9.3

Sources: check-shape-A.md, check-shape-B.md, check-shape-C.md, check-shape-D.md.

## Evidence (all measured in the main checkout with scratch configs, 2026-11-14)

- E1 Baseline (today's settings + `types: ["bun"]`, tests and fixtures out, kit patterns out): 91 errors in 27 files, about 4.3 to 5 s (A,B,C,D). Today's list run: 3.4 s, 0 errors (D).
- E2 `lib: ["ES2023"]` alone: 182 to 186 errors, about 95 false TS2304/TS2584 on DOM names in browser-callback code (A,B,C,D). `lib: ["ES2023","DOM","DOM.Iterable"]`: same 91 as baseline (A,B,C,D). No current TS2550 in this program; `satellite-trial-ledger.ts` is not in it (B,C,D).
- E3 Without a `lib` line, `findLastIndex`/`toSorted` fail TS2550 while Bun runs them (D, probe). The skills program already reaches about 48 hooks and workflow files by import (D).
- E4 `isolatedModules` and `forceConsistentCasingInFileNames` off: no count change (B,C,D). `forceConsistentCasingInFileNames` defaults to true since TypeScript 5.0 (D, documentation from memory, low confidence on the version).
- E5 `allowJs` (no `checkJs`): TS7016 9 to 1, 0 new errors, exactly 9 import-reached JS/MJS files enter, time unchanged; the map's "391 JS files" does not happen (A,B,C,D). `allowImportingTsExtensions`: all 7 TS5097 go, 0 new (A,B,C,D). Both: 76 errors in 19 files (A,B,C,D).
- E6 Last TS7016: `@babel/traverse` in `_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts:2`; the package ships no types; `@types/babel__traverse` is not installed (A,B,C,D).
- E7 Kit: `dev-build-astro/kit/**/pattern-*.ts` removes 9 files, all 6 failing ones among them, none come back by import (B,D). Whole `dev-build-astro/kit/**` also drops unimported non-pattern kit modules; 4 emdash kit libraries come back by import either way (C).
- E8 `*.spec.ts`: 16 files, 15 already under `test/` or `fixtures/`; `freeze-check.spec.ts` and the two `*.playwright.ts` in `dev-build-emdash/scripts/` are bun-run scripts that import no `@playwright/test` and pass (C,D). No `tests/` folder exists under `.claude/skills` (C,D); 47 `*.test.ts` sit outside `test/` (C,D).
- E9 Files that leave every type check under the approved rule: 37 of the 131 listed roots (35 test files, 1 kit fixtures capture, the hooks fixture file) and 4 of the 12 `test:migrate-deploy-workers:typecheck` roots (`dev-cf-workers-deploy/test/live/media-range-live.ts` and its `.test.ts`, `dev-build-emdash/test/live/cache-proof-live.ts`, `cache-proof-report.ts`); all 8 `test:redirect-continuity:tsc` roots stay (B,C,D). So 16 of the 20 merge-only roots move into cheap, not 20 as the N4 text said (B,D).
- E10 `.claude/shared`: 3 `.ts` files, all reached by import today; the `include` line covers a new shared file before its first importer (C,D).
- E11 Hooks fixture `build-slice-technical-pack.ts`: passes under skills settings (A,C); fails TS1343 under `tsconfig.hooks-tests-fixtures.json` (`module: commonjs`) (A,C,D); run in cheap through `backlink-audit-spine/replay.ts` (D); its 52 sibling fixture files were never checked (D).
- E12 `tsconfig.ahrefs.json`: 8 errors, all inside the backlog; 40 of its 50 files are in the new program, the other 10 are tests; nothing names it but `package.json:169` (B,C,D).
- E13 Consumer reach (A, after the notes): `run-factory-update.ts:291` excludes only `SHARED_ROOT_PATHS` (`root-files.ts:14`: CLAUDE.md, .gitignore, .mcp.json, README.md, package.json, bun.lock) from the generic release apply; the release is the whole tree minus `issues` (`release-build.ts` `RELEASE_DROPS`). So `tsconfig.skills.json` reaches consumers through `framework:update` like any framework file. Consumers on this machine (Stopsol, Arimed, flexadur) hold older copies because they have not updated since.

## Options per question

### Q1 compiler settings
- `lib: ["ES2023","DOM","DOM.Iterable"]` (A,B,D); C adds `DOM.AsyncIterable` (same error set). Reason: browser-callback code needs DOM; ES2023 matches hooks and Bun. Rejected: ES2023 alone, 95 false errors (A,B,C,D); no `lib`, fails later on ES2023 methods (A,C,D); ESNext, diverges from hooks on shared files (B,D).
- `types: ["bun"]` (A,B,C,D).
- `isolatedModules` stays (A,B,C,D). `forceConsistentCasingInFileNames`: stays (A,B,C); drop as a restated default (D).
- `resolveJsonModule` is not needed: `moduleResolution: bundler` sets it (C).

### Q2 exclude rule
- Test globs: `**/*.test.ts` and `**/test/**` (A,B,C,D). `**/tests/**`: name it (A,B); no such folder, a part with no job (C,D). `*.spec.ts`: name it (A,B); do not, it only drops the one bun-run `freeze-check.spec.ts` (C,D). `*.playwright.ts`: do not name (A,B,C,D).
- `**/fixtures/**` (A,B,C,D).
- Kit: `dev-build-astro/kit/**/pattern-*.ts` (B,D), keeps clean kit modules and matches "pattern files"; whole `dev-build-astro/kit/**` (A,C), covers a future non-`pattern-` client file.
- `node_modules` line: stays (A,B,C); drop, no such folder under the include (D).
- Glob scope `.claude/skills/**` (C,D) vs `.claude/**` (A,B).

### Q3 homes
- `.claude/shared/**/*.ts` stays in `include` (A,B,C,D).
- Hooks fixture file: one named `include` line (A,C), it passes and is not redundant; drop it from type checking (B,D), the operator's fixtures-out rule covers it and a named hooks path in the skills config is a one-entry list.

### Q4 TS7016 and TS5097
- `allowJs: true` without `checkJs`, `allowImportingTsExtensions: true`, devDependency `@types/babel__traverse` (A,B,C,D). Rejected: `.d.ts` sidecars, a second record (A,B,C,D); editing the 7 imports, the class returns (A,B,C,D); converting JS to TS, breaks JS importers (C); ambient `declare module`, hides the contract (B,C,D); `checkJs`, starts a JS backlog (B,C,D).
- `@types/babel__traverse` export shape is unmeasured (D): the fix leaf runs the config after install.

### Q5 ahrefs:typecheck
- Delete the script and `tsconfig.ahrefs.json` in the switch leaf (A,B,C,D). Not a change to what blocks, since no chain runs it (C,D).

## Pitfalls and removal steps
- DOM names in Node-side code typecheck but fail at run time: same exposure as today's list, which sets no `lib` (A,C).
- `exclude` does not remove an imported file (map M11): the program-membership proof checks `pattern-*` kit absence and root categories, not "no test or kit path at all" (B,C).
- A future `tests/` or `e2e/` folder enters the program and fails loudly, forcing a ruling (C).
- `allowJs` infers parameters as `any`: return shapes checked, arguments not; same as today or better (B,C,D).
- `types: ["bun"]` does not block a module-scoped `@types` package (C).
- The switch drops 41 checked test and fixture files (E9): name it in the leaf (B,C,D).

## Open questions raised
- Does the operator accept that the approved rule takes 41 test and fixture files out of type checking, and that 4 of the 20 merge-only roots leave rather than move (B,D)? D recommends accept, with a one-line note to the operator.
- Ownership of import-reached errors outside `.claude/skills` (`integrations/_internal/registry.ts`, 3 errors) in the fix leaves (C): backlog-and-leaves Q2.
- Fingerprint stays: cheap runs it and its roots sit mostly outside `.claude/skills` (C).
- Consumer reach (A,D): answered by E13.

## Where slots differ
- `forceConsistentCasingInFileNames`: keep (A,B,C) vs drop (D).
- `**/tests/**` and `*.spec.ts`: name (A,B) vs not (C,D).
- Kit glob: `pattern-*.ts` (B,D) vs whole folder (A,C).
- Hooks fixture file: named include (A,C) vs drop (B,D).
- `node_modules` exclude line: keep (A,B,C) vs drop (D).
