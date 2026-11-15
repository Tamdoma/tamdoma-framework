# Check-shape blind notes: slot B

2026-11-14. Independent position on Q1–Q5. Live checkout HEAD observed as `c511720e62`, TypeScript 5.9.3. The supplied map measured an earlier HEAD, so its counts are not current acceptance criteria. No tracked files edited and no commits made.

## Q1. Compiler settings

**Pick, reason and cost.** Keep the existing base inheritance, ESNext/bundler resolution, `isolatedModules: true` and `forceConsistentCasingInFileNames: true`. Set `types: ["bun"]`. Prefer `lib: ["ES2023", "DOM", "DOM.Iterable"]`: use the hooks project's ECMAScript library level while retaining browser types that actual Playwright callbacks require. Keep target ES2022. Cost: explicit library settings and a program that describes both script and browser-callback environments. This does not prove browser globals are safe outside those callbacks.

**Rejected options.** ES2023 alone removes DOM declarations and creates errors in working browser automation. The base default works in the current measured closure, but keeps the older ES2022 API declaration level and differs from hooks. ESNext adds an unnecessarily moving API surface. Omitting `types` retains the demonstrated self-symlink failure and implicit ambient packages. Disabling either existing compatibility flag solves no measured problem and weakens a useful invariant for Bun's per-file transpilation and cross-platform imports.

**Evidence.** `better-than-training`, inspected 2026-11-14: `tsconfig.base.json:3`, `tsconfig.skills.json:4`, `tsconfig.hooks.json:4`, `dev-build-emdash/scripts/admin-session.ts:219` and `acceptance-labels.playwright.ts:78`. The broad-kit-exclusion baseline reports 91 errors. ES2023 alone reports 182, adding 91 net errors. With both import flags from Q4 and DOM libraries, 76 remain. Disabling isolatedModules in the ES2023/import-flags variant changes no diagnostic count. Official [lib](https://www.typescriptlang.org/tsconfig/lib.html), [types](https://www.typescriptlang.org/tsconfig/types.html), [isolatedModules](https://www.typescriptlang.org/tsconfig/isolatedModules.html), and [casing](https://www.typescriptlang.org/tsconfig/forceConsistentCasingInFileNames.html) documentation checked 2026-11-14. Map M6 supplies the independent symlink observation. The mapped `findLastIndex` example exists at `.claude/workflow/scripts/lib/satellite-trial-ledger.ts:283`, but that file is absent from my current skills closure. I do not claim ES2023 fixes a current TS2550 here.

**Pitfalls and removal.** Copying hooks' library setting without measuring drops browser types. Preserve DOM and DOM.Iterable. Do not repair the local node_modules tree as this chart's fix. Pin ambient types in the project instead.

**Additional question.** None material beyond the fork's compiler-setting choice.

## Q2. Exact exclusions

**Pick, reason and cost.** One category rule expressed in the config's `exclude` array:

```json
[
  "node_modules",
  ".claude/**/test/**",
  ".claude/**/tests/**",
  ".claude/**/*.test.ts",
  ".claude/**/*.spec.ts",
  ".claude/**/fixtures/**",
  ".claude/skills/dev-build-astro/kit/**/pattern-*.ts"
]
```

Include `*.spec.ts`, the conventional test suffix. Do not exclude `*.playwright.ts`: actual launch code imports `setup-claim.playwright.ts`, which creates the real admin session. The pattern glob removes client-site patterns while retaining portable kit modules such as sitemap-builder and section-content. Cost: a stated naming convention for client patterns. Tests and fixtures lose standalone roots as authorized. Exclusion is root selection, not a promise that no matching dependency ever enters the program.

**Rejected options.** Entire `dev-build-astro/kit/**` is wider than the client-pattern population and omits independently usable modules unless imported elsewhere. Every `kit/**` across skills is much wider still. `*.playwright.ts` conflates production browser automation with tests. Test suffixes alone miss test helpers and fixture collisions. Per-file exceptions recreate the fixed list. Ambient stubs and separate fixture-site classification are foreclosed by scope Taken.

**Evidence.** `operator`, N4 and scope Taken, 2026-11-14T08:38:23Z: tests, fixtures and client-site kit patterns out. `better-than-training`, 2026-11-14: `dev-build-emdash/scripts/launch-core.ts:1331` dynamically imports setup-claim, and `spine.ts:48` imports `../test/helpers/index`. TypeScript API measurement with this exact rule gives 522 roots and 628 repository source files, including nine JS/MJS dependencies. No `pattern-*.ts` kit file enters that closure. Portable kit modules remain. Official [exclude documentation](https://www.typescriptlang.org/tsconfig/#exclude) confirms imports can reintroduce excluded paths.

**Pitfalls and removal.** F1: the operator-approved statement that all 20 merge-only roots move into cheap is factually incompatible with the chosen test exclusions. All eight redirect roots are covered. Four of the 12 Workers roots are absent: `dev-cf-workers-deploy/test/live/media-range-live.ts`, its `.test.ts`, and `dev-build-emdash/test/live/cache-proof-live.ts` and `cache-proof-report.ts`. State this explicitly to the operator before handing off the removal. Do not certify 20/20 coverage or silently add four file exceptions. Also, a zero-test-path or zero-kit-path program criterion would fail for valid imports. Check root categories and client-only patterns instead.

**Additional question.** Does the operator accept those four existing test/live roots losing standalone type coverage under the approved exclusions? This resolves the conflict between the two clauses of N4, rather than reopening the chosen test strategy.

## Q3. Shared files and the hooks fixture

**Pick, reason and cost.** Keep `.claude/shared/**/*.ts` in skills include. Its three files retain glob ownership. The hooks `build-slice-technical-pack.ts` loses standalone type coverage under the approved fixture exclusion. Say so directly. Cost: losing an existing fixture-only root. This is the consistent application of the operator's scope, not a claim that hooks now covers it.

**Rejected options.** Removing shared include loses independent coverage of unimported shared modules. Adding the hooks fixture as a named skills root preserves the mistaken placement and contradicts the category rule. Adding a new fixture config or weakening hooks' test exclusion adds machinery for a scope already excluded. Moving or extracting fixture code is outside this question unless a production dependency establishes that need.

**Evidence.** `operator`, scope Taken and N4, 2026-11-14T08:38:23Z. `better-than-training`, 2026-11-14: `tsconfig.skills.json:9`, `tsconfig.hooks.json:18`, and `tsconfig.hooks-tests-fixtures.json` include. The latter owns named state-fixture harness files, not the backlink fixture. Current skills root at `package.json:193` explicitly lists the backlink fixture. Its source at `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts:7` describes recording preparation. The measured new program contains all three shared TS files and omits this hooks fixture.

**Pitfalls and removal.** Map's suggestion to keep the hooks fixture a checker home cannot override the later operator exclusion. Record its actual fate with F1's coverage correction. Do not claim that runtime replay tests restore its static checking.

**Additional question.** Include this fixture's coverage loss in the same operator clarification as F1. No separate test-check project is needed within the settled scope.

## Q4. Untyped imports and TS extensions

**Pick, reason and cost.** Set `allowJs: true` and `allowImportingTsExtensions: true`, retaining the TS-only include patterns and inherited noEmit. Leave checkJs at its default false. Add the maintained dev dependency `@types/babel__traverse` for the untyped external Babel package and record it in package configuration and lockfile during implementation. Cost: nine inferred local JS/MJS dependencies and one maintained dependency. Fix any remaining genuine TS errors at their source.

**Rejected options.** Local hand-written declarations duplicate exports already visible to inference. An empty ambient `declare module` hides the contract. Converting sibling JS files or rewriting valid Bun `.ts` imports changes more files without solving the config mismatch. `checkJs: true` expands this chart into strict JS remediation. `allowJs` is not a replacement for third-party declaration packages. Do not assume it scans every JS file when include still ends in `/**/*.ts`.

**Evidence.** `better-than-training`, 2026-11-14: measured TS7016 drops from nine to one and all seven TS5097 diagnostics disappear. The one remaining TS7016 is `secret-env/scripts/verify-secret-env-index-shared.ts:2`, importing `@babel/traverse`. The compiler itself suggests `@types/babel__traverse`. Installed Babel traverse 7.29.0 has no types/typings field. Local inference uses nine JS/MJS source files, including dist-dir.js, composition helpers and astro-baseline.mjs. The DOM/import-flags variant adds no diagnostic absent from the baseline. Official [allowJs](https://www.typescriptlang.org/tsconfig/allowJs.html) and [allowImportingTsExtensions](https://www.typescriptlang.org/tsconfig/allowImportingTsExtensions.html), checked 2026-11-14, document these roles and the noEmit requirement.

**Pitfalls and removal.** JS inference can still contain permissive types. Treat it as resolving imports, not a proof of JS correctness. Imported external packages are a separate boundary. Install their actual declarations rather than hiding missing types. Package installation and any resulting Babel diagnostics remain implementation work, not a proven green result here.

**Additional question.** None. Keep the distinction between local JS inference and third-party declarations in the implementation contract.

## Q5. ahrefs:typecheck

**Pick, reason and cost.** Remove `ahrefs:typecheck` and `tsconfig.ahrefs.json` when the whole-tree skills check lands. Every non-test root they own is covered by the new skills program. Cost: users lose the old ad hoc shortcut, and its excluded tests lose this standalone checker, consistently with the approved scope. Runtime Ahrefs test commands remain separate functionality.

**Rejected options.** Keeping a dead red config retains duplicate ownership and confusing failure output. Fixing and wiring it adds another check and a new blocker without adding production coverage. A compatibility alias preserves an unnecessary script surface and is not needed by the inspected execution chains.

**Evidence.** `better-than-training`, 2026-11-14: `package.json:169`, `tsconfig.ahrefs.json:10`, and the supplied map M8. Direct `npx --no-install tsc --noEmit --pretty false -p tsconfig.ahrefs.json` exits 2 with eight errors, six TS5097 and two TS2783 duplicate-status errors. Comparing its expanded roots against the selected skills program finds ten missing files, all under test directories, and no missing non-test root. The duplicate-status errors remain real errors in the larger program and must be fixed before switching. No execution-chain caller is shown by the inspected package scripts.

**Pitfalls and removal.** Do not mistake retiring the config for fixing its real errors. Verify the new program includes the Ahrefs production roots and resolves their diagnostics. Do not remove runtime test scripts along with a typecheck command.

**Additional question.** None beyond approval of the explicit retirement option already asked by Q5.

## Measurement record and limits

Identity: local slot B in the main checkout, no outside credentials. Date: 2026-11-14. Compiler: repository `npx --no-install tsc`, version 5.9.3. Scratch directory: `/tmp/skills-check-shape-B-63jcuyk2`, outside the repository. Each config extends the absolute repository tsconfig.skills.json, uses absolute include/exclude paths, and sets `typeRoots` to the repository node_modules/@types plus `types: ["bun"]`. Neither scratch override belongs in the production config.

Commands: `npx --no-install tsc --version`, then `npx --no-install tsc --noEmit --pretty false -p <scratch>/<variant>.json`. Every compiler run exits 2, as expected before the real-error fixes. Broad-kit-exclusion variants: base 91 errors in 4.78 seconds, ES2023 182 in 4.96 seconds, ES2023 plus both import flags 167 in 4.76 seconds, ES2023/DOM/DOM.Iterable plus both import flags 76 in 4.70 seconds, ES2023/import-flags without isolatedModules 167 in 4.47 seconds. The selected narrow pattern exclusion also produces 76 errors in 19 files. TypeScript 5.9.3's readConfigFile, parseJsonConfigFileContent and createProgram APIs supplied the root/program membership comparisons.

Limits: no implementation was applied, no green gate is claimed, no Babel declarations were installed, and these counts describe the observed live checkout rather than the earlier map revision. No external mutations or paid calls. Scratch files and measurement terminals are removed before the done report. The retained artifact is this note only.
