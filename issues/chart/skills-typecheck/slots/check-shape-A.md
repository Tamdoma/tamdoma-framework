# check-shape notes, slot A (2026-11-14, HEAD c511720e62, tsc 5.9.3)

Measured with scratch configs under the session scratchpad (absolute include paths, `typeRoots` at the repo's `node_modules/@types`), include `.claude/skills/**/*.ts` and `.claude/shared/**/*.ts`.

| config | errors | files | time |
|---|---|---|---|
| lib ES2023, no DOM | 186 | 45 | 4.2 s |
| lib ES2023+DOM+DOM.Iterable | 91 | 27 | 4.3 s |
| lib ES2022+DOM+DOM.Iterable | 91 | 27 | — |
| ES2023+DOM, plus `allowJs`, `allowImportingTsExtensions` | 76 | 19 | 4.4 s |

Program size with exclude rule below: 544 skill files.

## Q1 compiler settings

Pick: `lib: ["ES2023", "DOM", "DOM.Iterable"]`, `types: ["bun"]`, keep `isolatedModules` and `forceConsistentCasingInFileNames`. Reason: skill scripts hold browser-evaluated code (`_shared/patterns/a11y-utilities.ts`, `shadow-dom-shell.ts`, `_shared/libraries/form-delivery/verify-form-delivery.ts` page callbacks) that needs DOM names; `lib: ["ES2023"]` alone, as in `tsconfig.hooks.json`, adds 95 false errors (63 TS2304, 17 TS2584 among them). ES2023 matches the hooks config and Bun's runtime, and covers `findLastIndex` in `.claude/workflow/scripts/lib/satellite-trial-ledger.ts`, reached by import (map M4). `types: ["bun"]` removes TS2688 from the self-symlink and pins behavior across TypeScript 6.0's `types` default (map M6). Cost: none measured.

Rejected: base default lib (ES2022 + DOM): same count today, but leaves ES2023 methods red the day a script uses one, while Bun runs them. `lib: ["ES2023"]` without DOM: 95 false errors. Dropping `isolatedModules`: Bun transpiles each file alone, so the flag matches the runtime; it passes today.

Evidence: better-than-training, the scratch runs above (2026-11-14); TypeScript `lib` default includes DOM when `lib` is unset (https://www.typescriptlang.org/tsconfig/#lib, read 2026-11-14).

Pitfalls: a DOM name used in Node-side code typechecks but fails at run time; removed by nothing in tsc, the same exposure the list has today (its flags set no `lib`, so DOM is in).

## Q2 exclude rule

Pick: `exclude: ["node_modules", ".claude/**/*.test.ts", ".claude/**/*.spec.ts", ".claude/**/test/**", ".claude/**/tests/**", ".claude/**/fixtures/**", ".claude/skills/dev-build-astro/kit/**"]`. Reason: this is the operator's "tests, fixtures and dev-build-astro kit pattern files out" as globs; `*.spec.ts` are Playwright test files (`dev-build-emdash/scripts/freeze-check.spec.ts`), so the test rule names them. `*.playwright.ts` (`dev-build-emdash/scripts/acceptance-labels.playwright.ts`) is a runnable bun script, not a test: it stays in.

Rejected: listing each kit file: a list again. Excluding all `kit/` folders: other kit folders (`admin-emdash-fleet/kit/fleet-watch`, `test-audit-design-impeccable/kit/scripts`, `dev-build-emdash/kit/placeholder-worker`) pass and are shipped scripts.

Pitfall: `exclude` does not remove an imported file (map M11), so a script importing a test helper still checks it; accepted, as that helper is then product code's dependency.

## Q3 homes

Pick: `.claude/shared/**/*.ts` stays in `include` (already there; 3 files, pass). `build-slice-technical-pack.ts` gets one named entry in `include`. Reason: it passes (0 errors) under the skills settings; `tsconfig.hooks-tests-fixtures.json` uses `module: commonjs` and fails it on `import.meta` (TS1343, measured); `tsconfig.hooks.json` excludes `tests/**`. Cost: one named path in the config, which is not the hotspot list (it never grows from new skill scripts).

Rejected: drop it: loses a check it has today, and it is not redundant. Glob `.claude/hooks/tests/fixtures/*/scripts/**/*.ts`: 31 files, 16 errors, widens scope past #621.

## Q4 TS7016 and TS5097

Pick: `allowJs: true` (no `checkJs`) and `allowImportingTsExtensions: true`, plus devDependency `@types/babel__traverse` for `@babel/traverse`. Reason: two flags remove 15 of 16 errors with no file edits; `allowJs` pulls in only the 9 `.js`/`.mjs` files reached by import (`dev-build-astro/scripts/lib/dist-dir.js`, `composition/*.js`, `kit/astro-baseline.mjs`, `_shared/scripts/hero-render-scan.js`, `binding-resolution/index.js`, `workspaces/seo/satellite-network/lib/satellite-tokens.mjs`), not every JS file, and time is unchanged; `allowImportingTsExtensions` is legal with `noEmit` and Bun resolves `.ts` imports. `@babel/traverse` ships no types; `@types/babel__traverse` is its DefinitelyTyped package.

Rejected: hand-written `.d.ts` sidecars: a second record per JS file that drifts. Editing 7 import lines: works too but the next `.ts` import goes red with no value. Converting the JS files to TS: outside #621.

Pitfall: `allowJs` types imported JS by inference, so a JS export typed `any` stays loose; accepted, same as today's runtime.

## Q5 ahrefs:typecheck

Pick: remove `ahrefs:typecheck` and `tsconfig.ahrefs.json`. Reason: every non-test file it includes sits inside the new program; its red errors (TS5097 x6, TS2783 x2) are fixed or flagged away under Q4 and the backlog; no chain runs it, so removal changes nothing that blocks. Its one test file (`test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts`) falls under the operator's tests-out rule.

Rejected: keep it: a second config over the same files. Fix and wire it: duplicates the skills check.

## Questions the fork does not ask

- `.claude/skills/AREA.md` Commands line ("typechecks skill scripts") stays true; nothing to change. The lesson LESSONS.md line 291 and its history file retire in the switching leaf.
- Does any consumer run `skills:typecheck` (map M13)? package.json scripts are key-merged by factory update; `tsconfig.skills.json` reaching consumers is unproven. `hooks:typecheck` has the same dependency today.
