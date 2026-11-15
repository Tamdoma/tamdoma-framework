# Blind notes: check-shape (skills-typecheck, #621), slot C

HEAD c511720e62, tsc 5.9.3, 2026-11-14. My measurements: scratch configs in /tmp/skills-tc-C, absolute `include` for `.claude/skills/**/*.ts` plus `.claude/shared/**/*.ts`, `typeRoots` at the repo `node_modules/@types`, run with the repo `tsc`. The settled-shape baseline (Q1 pick minus `lib`, Q2 pick, `types: ["bun"]`) gives 91 errors in 27 files in about 5 s, program holds 518 skill `.ts` files. All counts below are against that baseline unless named otherwise.

## Q1 Compiler settings

### Pick

Add `lib: ["ES2023", "DOM", "DOM.Iterable", "DOM.AsyncIterable"]` and `types: ["bun"]`. Keep `isolatedModules` and `forceConsistentCasingInFileNames`.

Reason: skill scripts use DOM names in browser-context code (`window`, `document`, WebAuthn types) and run on Bun, which supports ES2023 array methods. This set preserves today's default API surface (target ES2022 default lib includes DOM) and adds the ES2023 surface the runtime already has. Measured error set is identical to baseline. `types: ["bun"]` kills the TS2688 exposure and pins which globals load. `isolatedModules` matches how Bun transpiles these files one at a time when they run as scripts. Cost: one `lib` line the leaf must maintain, and DOM globals stay visible to server scripts (already true today via the default).

### Rejected

- `lib: ["ES2023"]` copied from `tsconfig.hooks.json`: 186 errors in 38 files, 95 more than baseline, mostly TS2304/TS2584 for `window`, `document`, `CSS`, WebAuthn names. Hooks code avoids DOM. Skill scripts do not.
- No `lib` (base default): works today at 91 errors, but the DOM dependence stays hidden, the surface moves if `target` ever moves, and an ES2023 call such as `findLastIndex` in a skill script fails against the checker while Bun runs it. Hooks already hit that split (map M4).
- No `types`, or a wider `types`: with `types` removed, this checkout stops on one TS2688 and checks nothing. Wider `types` loads globals no script asked for.
- Dropping `isolatedModules` or `forceConsistentCasingInFileNames`: toggling either off changes nothing today (91 errors either way), so removal buys nothing and loses the single-file transpile check plus case-mismatch detection. Both also stay in the sibling bundler configs (`tsconfig.fingerprint.json`, `tsconfig.ahrefs.json`).

### Evidence

- Measured, scratch tsc variants, 2026-11-14: baseline 91 errors / 27 files. `lib: ["ES2023"]` alone 186 / 38. `lib` pick above 91, identical set. `isolatedModules: false` 91. `forceConsistentCasingInFileNames: false` 91. No `types` 1 error, TS2688, in this checkout.
- Measured, `tsc --listFilesOnly` and `--showConfig`, 2026-11-14: default lib for this config loads `lib.es2022.full` (includes `lib.dom`); with `lib: ["ES2023"]` no DOM lib loads. No non-test skill script uses `findLast`, `findLastIndex`, `toSorted`, `toReversed`, `toSpliced` or `.with(` today (grep, 2026-11-14), and baseline has zero TS2550.
- Source, the five `tsconfig*.json` files, read 2026-11-14: hooks has `lib: ["ES2023"]` and `moduleResolution: node`. Skills, fingerprint and ahrefs share the bundler shape. Only skills lacks `types`.
- Map M6, map-merged.md, 2026-11-14: `types: ["bun"]` removes the local-symlink TS2688 exposure.

### Pitfalls

- P1 Copying the hooks `lib` line by eye breaks the check with 95 false errors. Removed by the pick naming DOM parts, and by the leaf proof running the real config before wiring it.
- P2 A future `target` bump silently changes the default surface. Removed by the explicit `lib`.

### Question the fork does not ask

Does the config need `resolveJsonModule` spelled out, since the retiring `test:migrate-deploy-workers:typecheck` needed it as a CLI flag? Measured answer: no. `moduleResolution: bundler` already sets it true (`--showConfig`, 2026-11-14), baseline has zero TS2732, and the JSON-importing deploy files are in the program. Record it so the leaf does not re-add it.

## Q2 Exclude rule

### Pick

`exclude`: `node_modules` (stays), `.claude/skills/**/test/**`, `.claude/skills/**/*.test.ts`, `.claude/skills/**/fixtures/**`, `.claude/skills/dev-build-astro/kit/**`. Do not name `*.spec.ts` or `*.playwright.ts`. Do not widen `kit/` beyond dev-build-astro.

Stated rule: a file is a test if it sits under a `test/` folder or is named `*.test.ts`. Fixtures sit under `fixtures/`. Client-site pattern files are `dev-build-astro/kit/` as a whole folder. Reason: each glob pays for itself in errors kept out, and the kit glob names the one folder whose files compile inside a client site. Kit library files that real scripts import come back through the import closure, which is the correct split. Cost: the rule is four globs, and a future `tests/` (plural) folder or a spec file under `scripts/` enters the program and fails loudly until someone rules on it.

### Rejected

- Naming `*.spec.ts` and `*.playwright.ts`: every true Playwright spec already sits under `test/`. The name globs would drop exactly two real standalone Bun scripts, `dev-build-emdash/scripts/acceptance-labels.playwright.ts` and `freeze-check.spec.ts` (measured `--listFilesOnly` diff). The third, `setup-claim.playwright.ts`, stays anyway because `launch-core.ts` and `spine.ts` import it and `exclude` does not block imports. The suffix is not the test marker in this repo.
- Broad `.claude/skills/**/kit/**`: drops 4 files the narrow glob keeps, including `admin-emdash-fleet/kit/fleet-watch/plan-watch.ts` and `worker.ts`, which are in today's 131-file list and pass, plus `dev-build-emdash/kit/placeholder-worker/index.ts` and `test-audit-design-impeccable/kit/scripts/check-review-summary.ts`. Other skills use `kit/` for checked code.
- Naming only `pattern-*.ts` inside dev-build-astro's kit: a future client-site file not named `pattern-*` becomes a program root and fails on `astro:*` imports. The whole-folder glob plus import pullback covers both populations with one rule.
- Dropping any one of the four globs: measured, removing one at a time from baseline adds errors. No `**/*.test.ts` gives 134, no `**/test/**` gives 246, no `**/fixtures/**` gives 107, no kit glob gives 111. The `*.test.ts` glob is not redundant: 47 tracked `*.test.ts` files sit outside any `test/` folder, mostly under `_shared/libraries/`.
- Adding `**/tests/**` or `**/fixture/**` now: zero `tests/` folders and two `fixture/` TypeScript files under skills today, and both `fixture/` files already sit under `test/`. Rules for folders that do not exist are parts with no job.

### Evidence

- Measured, scratch tsc, 2026-11-14: baseline 91. Single-glob removals above. Broad-kit and spec/playwright variants both still show 91 errors, so error count alone hides their coverage loss. The loss shows only in `--listFilesOnly` diffs (4 files and 2 files).
- Measured, `--listFilesOnly` on baseline, 2026-11-14: five files match the excluded shapes but are in the program through imports. Four are `dev-build-astro/kit/emdash/` libraries (`schema-slug.ts`, `adapters.ts`, `local-dev.ts`, `worker-redirects.ts`) imported by dev-build-emdash scripts. One is `dev-build-emdash/test/helpers/index.ts`. No `pattern-*` kit file is in the program.
- Source, `git ls-files` inventory, 2026-11-14: 1,109 tracked skill `.ts` files. 374 `*.test.ts`, 521 under `test/`, 20 under `fixtures/`, 17 under dev-build-astro `kit/`, 16 `*.spec.ts` (all under `test/` or `fixtures/` except `freeze-check.spec.ts`), 2 `*.playwright.ts` (both in `dev-build-emdash/scripts/`).
- Source, headers and call sites, 2026-11-14: `freeze-check.spec.ts` and `acceptance-labels.playwright.ts` are `bun scripts/...` commands. `run-upgrade.ts` copies and spawns `freeze-check.spec.ts`. Neither imports `@playwright/test`. The specs under `dev-build-astro/test/` do.
- Map M5 and M11, map-merged.md, 2026-11-14: test error volume, and `exclude` not blocking imported files.

### Pitfalls

- P1 Reading the kit glob as "no kit file is checked" is wrong for the 4 imported libraries. Removed by stating the rule as program roots, and by the leaf proof naming `pattern-*` absence (map M15 wording), not kit absence.
- P2 The switch is not a pure widening: 37 of today's 131 listed files leave the program. 35 are test files, 1 is a kit fixtures capture, 1 is the Q3 hooks fixture file (measured list-vs-program diff, 2026-11-14). Removed by naming that drop in the leaf. It is the settled tests-out choice, stated once, not discovered later.
- P3 A glob written as `**/test*/**` would hit the `test-*` skill names themselves. Removed by exact-segment `/**/test/**`.

### Question the fork does not ask

Which check catches a new test-shaped folder name (`tests/`, `e2e/`) appearing under a skill? My pick lets it enter the program and fail visibly, which forces a ruling at that time. The fork should say whether that loud failure is the accepted mechanism.

## Q3 Shared files and the hooks fixture file

### Pick

Two answers. `.claude/shared/**/*.ts` keeps its `include` line in `tsconfig.skills.json`. The hooks fixture file `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts` gets one named `include` line in `tsconfig.skills.json`, so it stays checked by the same program that checks it today.

Reason, shared: the 3 shared `.ts` files are skill-facing libraries (favicon marks, satellite markdown). They enter the program through imports today, but the include line is what covers a new shared file before its first importer exists. That gap is #621 in miniature. Cost: one line, and the same 3 files are also pulled into `hooks:typecheck` by imports, so cheap checks them twice in parallel.

Reason, fixture: the file passes clean under the skills settings today and its job is running a skill script (`build-page-inventory.ts`) to build a fixture pack. One named file is a stable record, not a growing list. Cost: a skills config naming one hooks-test path looks odd, and the second such file must not be appended the same way (see P2).

### Rejected

- Dropping the shared `include` and trusting imports: measured identical today (same 91 errors, same file list with the line removed), because all 3 files have importers. It reopens the fixed-reach hole for the next shared file.
- Moving shared coverage to `tsconfig.hooks.json` only: hooks already reaches all 3 by import, but hooks checks with `moduleResolution: node` and `lib: ["ES2023"]` (no DOM). A shared file could pass there and fail under the bundler settings its skill importers run with, or the reverse. Wrong owner, wrong settings.
- Adding the fixture file to `tsconfig.hooks-tests-fixtures.json`: right area by path, wrong shape. That config uses `module: commonjs`, under which the fixture fails TS1343 on `import.meta`. Fixing that means changing a second config's module settings for one file. I measured its 5 listed files plus the fixture under bundler settings and all pass, so the change is possible, but it widens the leaf into a harness config whose stated job is state fixtures, not spine scripts.
- Adding the fixture to `tsconfig.hooks.json` through `files`: passes under hooks settings (measured), but hooks excludes `.claude/**/tests/**` as its stated rule. A `files` entry fights that rule inside one config.
- Leaving the fixture unchecked: a straight coverage loss against today. Capture and replay run it under Bun, which catches syntax and runtime errors, not type errors.

### Evidence

- Measured, scratch tsc, 2026-11-14: baseline without the shared include has an identical error set and file list. All 3 shared files appear through imports. Settled config plus the fixture as an `include` line: still 91 errors, zero in the fixture. Fixture alone under `module: commonjs, moduleResolution: node` (hooks-tests-fixtures shape): TS1343 at its `import.meta.dir` line. Fixture alone under hooks shape (`module: es2022, moduleResolution: node, lib: ES2023`) and under skills shape: clean both.
- Measured, `--listFilesOnly` on `tsconfig.hooks.json`, 2026-11-14: the hooks program already contains all 3 shared files and does not contain the fixture file.
- Source, `git ls-files` and file headers, 2026-11-14: `.claude/shared` holds exactly 3 `.ts` files, the rest is `.mjs`. The fixture's header names it a one-shot pack writer run as `bun build-slice-technical-pack.ts <workspaceRoot>`. `capture-audit.ts` and `replay.ts` in the same folder spawn it. No file imports it.
- Map M7 and M1, map-merged.md, 2026-11-14: shared include already in the unused config. The fixture is the one non-skill file in today's list.

### Pitfalls

- P1 Double-checking the 3 shared files in two cheap programs costs seconds in parallel and can in theory give two different verdicts under two settings sets. Removed by accepting it as the status quo. The skills verdict is the one that matches how the importers run.
- P2 The named fixture line becoming a new append-to list. Removed by a stated trigger in the leaf: a second hooks-fixture script needing checks moves both to a hooks-side home instead of appending.

### Question the fork does not ask

`integrations/_internal/registry.ts` (3 of the 91 errors) and several `.claude/workflow` and `integrations/lens` files are in the skills program only through imports. Who owns their fixes in the fix leaves, and is import-only coverage for them accepted on the same reasoning as shared, or do they need include lines too?

## Q4 TS7016 and TS5097

### Pick

Split by cause. TS5097: set `allowImportingTsExtensions: true`. TS7016 for sibling `.js`/`.mjs` files: set `allowJs: true` (leave `checkJs` off). TS7016 for `@babel/traverse`: add `@types/babel__traverse` as a devDependency.

Reason: both flags are one line each and remove the whole error class for future files. Bun runs `.ts`-extension imports natively, so the checker should accept what the runtime accepts. The sibling JS files must stay JS (below), so deriving their types from source beats hand-copying them into declaration files that nothing checks against the JS. `@babel/traverse` ships no types, its parser sibling does, and the used surface is a real typed API where a maintained `@types` package gives checking a local cast cannot. Total measured result: 76 errors, all remaining ones real defects for the fix leaves. Cost: JS parameter types stay `any` (same as today under TS7016), `allowImportingTsExtensions` requires `noEmit` to stay (already in base, and this config only ever type-checks), and the leaf gains a `package.json` plus `bun.lock` change for one `@types` package.

### Rejected

- Editing the 7 `.ts`-extension imports in 5 files to extensionless: works under bundler resolution, but the class returns with the next Bun-style import. The flag costs one line and zero file edits in two skills.
- Hand-written declaration files for the 5 untyped JS modules (`dist-dir.js`, 3 composition files, `astro-baseline.mjs`): the repo has this pattern already (`.d.mts` siblings for `page-measure`, `static-http`, `browser-owner`, and one ambient file in dev-render-satellite), so it is a live option. Still rejected. Each declaration is a second record of the JS exports with no check tying the two, so a JS signature change leaves a green checker and a wrong type. `allowJs` reads the one record. The existing declaration files stay valid and keep priority for their modules.
- Converting the JS modules to TypeScript: `dist-dir.js` is CommonJS imported by many plain `.js` verify scripts in dev-build-astro, and the composition files are imported by `.js` files in two more skills. Conversion breaks JS importers to fix a checker setting.
- A local ambient declaration for `@babel/traverse`, or the `createRequire` plus cast pattern `unchanged-output.ts` uses for `@babel/parser`: both type the one call site as roughly `any`. The traverse visitor payloads are exactly where types pay. If a new devDependency is refused, this is the fallback, priced as losing that checking in `verify-secret-env-index-shared.ts`.
- Lowering `noImplicitAny` or adding `// @ts-nocheck` at importers: hides the class by lowering the bar for every file, against the settled fix-real-errors direction.

### Evidence

- Measured, scratch tsc, 2026-11-14: baseline 91 errors holds 9 TS7016 and 7 TS5097. `allowImportingTsExtensions` alone: 84, TS5097 zero. `allowJs` alone: 83, TS7016 drops to 1 (the `@babel/traverse` one), zero new errors. Both flags: 76 in 19 files. Runtime stays about 4 to 5 s.
- Measured, `--listFilesOnly` under `allowJs`, 2026-11-14: exactly 9 JS files join the program, all import-reached (5 in dev-build-astro, `astro-baseline.mjs`, 2 in `_shared`, `satellite-tokens.mjs`). The map raised "pulls 391 JS files in, unmeasured" (M-options). Measured answer is 9, because `include` names only `**/*.ts`.
- Measured, probe file importing `assertDistRoot` from `dist-dir.js` under `allowJs`, 2026-11-14: return type infers as a useful discriminated union (assigning it to `string` errors), parameter types infer as `any` (wrong argument types do not error). So `allowJs` gives return-shape checking, not call-argument checking.
- Source, 2026-11-14: TS5097 sites are 6 imports in `test-audit-backlink-portfolio` scripts plus 1 in `write-review-copy/scripts/check-review-edit.ts`. TS7016 sites name `dist-dir.js` (4 importers), `dev-build-astro/scripts/lib/composition/*.js` (3), `kit/astro-baseline.mjs` (1), `@babel/traverse` (1). `node_modules/@babel/traverse/package.json` has no `types` field. `@babel/parser` ships `typings/babel-parser.d.ts`. No `babel__*` package is in `bun.lock` today.
- Source, grep, 2026-11-14: most relative imports in non-test skill code are extensionless or `.mjs`. The 7 `.ts` imports are the whole population, so the flag changes no existing file's behavior.
- Map M4, map-merged.md, 2026-11-14: same error populations from the four map slots.

### Pitfalls

- P1 `allowJs` silently covering a future imported JS file at `any`-parameter quality. Accepted against today, where the same import is an error or unchecked. A future JS module that needs argument checking can still get a sibling declaration file, which takes priority.
- P2 `types: ["bun"]` mistaken as blocking `@types/babel__traverse`. It limits global `@types` loading only. Module-scoped `@types` still resolve per import. Removed by the leaf proof showing the traverse TS7016 gone with the package installed.
- P3 `allowImportingTsExtensions` plus a future emit step in this config would fail fast. Fine: the config is `noEmit` by design, and the failure is loud, not silent.

### Question the fork does not ask

Should `checkJs` ever turn on for the 9 import-reached JS files? My pick says no for this chart: it would surface an unmeasured error set inside files that must stay JS. The fork should record that JS internals stay unchecked, same as today.

## Q5 ahrefs:typecheck

### Pick

Delete `ahrefs:typecheck` and `tsconfig.ahrefs.json` in the same wiring leaf that retires the two settled merge-only scripts.

Reason: no chain runs it, it is red today, and every non-test file in its program is already in the settled skills program under the same flags. Its config is the skills config plus `types: ["bun"]`, which Q1 adds anyway. After the switch it checks a subset of what cheap checks, later and only by hand. Cost: one hand-run command disappears, and its 10 test files lose a type-check nobody runs (tests are settled out of this chart).

### Rejected

- Fix it and wire it into a chain: its 8 errors are a subset of the 91 (6 TS5097 in the same backlink files, 2 TS2783 in the same two files), so wiring adds a second program over files cheap already covers. Wiring also changes what blocks, which needs its own operator sheet under signpost 4a, for zero new coverage.
- Keep it as-is: a red, unwired config that drifts. It is red today and nobody noticed, which is the measured proof that keeping it buys nothing.
- Keep the script but point it at `tsconfig.skills.json`: a second name for the same check. A part with no separate job.

### Evidence

- Measured, repo tsc on `tsconfig.ahrefs.json`, 2026-11-14: exit 2, 8 errors, all in `test-audit-backlink-portfolio` scripts, all present in the baseline 91.
- Measured, `--listFilesOnly` set difference, 2026-11-14: ahrefs program holds 50 repo files. The only ones not in the settled skills program are 10 files under `test/` folders (9 `*.test.ts` plus one test helper). Zero non-test files are unique to it.
- Source, `package.json`, 2026-11-14: `ahrefs:typecheck` is referenced by no other script. `skills:typecheck`, `hooks:typecheck` and `fingerprint:typecheck` are the tsc members of `framework:verify:cheap`. Outside `package.json` and closed issue records, nothing in the repo names `ahrefs:typecheck` or `tsconfig.ahrefs.json` (grep, 2026-11-14).
- Map M8, map-merged.md, 2026-11-14: run by no chain, red at 8 errors.

### Pitfalls

- P1 Someone running it by hand from habit. Searched above: no doc, skill or script names it. Removed by naming the deletion in the leaf so the removal is on record.
- P2 Deleting it inside this chart without flagging that D3 (b) named only the two merge-only scripts. Removed by stating in the leaf that this deletion changes nothing that blocks, since no chain runs it, so it rides with the wiring change rather than needing a new block-change sheet. If A reads signpost 4a wider, it becomes a one-line operator question, not a reason to keep a red orphan.

### Question the fork does not ask

`fingerprint:typecheck` has the same config shape and stays. The difference that saves it is that cheap runs it and its roots (`shared/**`, `integrations/lens/**`) sit mostly outside `.claude/skills`. The fork should state that difference once, so deleting ahrefs is not read as a precedent for fingerprint.
