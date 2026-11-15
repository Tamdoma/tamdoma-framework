# Slot B map: skills-typecheck

Independent opening map. Read no other slot map or mirrored-seeds slot. Observed 2026-11-14 at framework HEAD `25067ae595254ea1b3bd5c7bddaf7d204270800c` (`git log -1`), installed TypeScript 5.9.3. No implementation changes. The requested map is the only repository write.

## Findings

**F1. The omission mechanism is real, but list membership and compiler coverage differ.** `package.json` `skills:typecheck` has **131 file arguments**, comprising **130 skill files and one hook fixture**, `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts`. `git ls-files -- '.claude/skills/**/*.ts'` finds **1,106** tracked files, **976 absent from the list**. The intake's 130 is the skill-only count at this HEAD.

| Mutually exclusive group | Tracked | Listed skill files | Absent from list |
| --- | ---: | ---: | ---: |
| Script / other TS | 510 | 90 | 420 |
| Test | 461 | 32 | 429 |
| Fixture | 133 | 7 | 126 |
| `.d.ts` | 2 | 1 | 1 |
| Total | 1,106 | 130 | 976 |

Classification order: `.d.ts` first, then a `fixture`/`fixtures` path segment or filename containing `fixture`, then a `test`/`tests` segment or `.test.ts`/`.spec.ts` suffix, then other TS. These are reproducible filename groups, not judgments about runtime use. For example, executable fixture verifiers belong to the fixture group.

**F2. Reproduction reveals a substantial backlog, not just configuration repair.** Ran the installed compiler through `node node_modules/typescript/bin/tsc --pretty false` with these arguments:

- Current list: `--noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun` followed by all current file arguments. Exit 0, no diagnostics, 4.766 seconds.
- Unlisted set: the same flags followed by `sorted(tracked skill TS minus listed arguments)`. Exit 2, **820 diagnostics in 156 files**, 10.864 seconds. Counted diagnostic headers, not continuation lines.
- Project: `--noEmit -p tsconfig.skills.json`. Exit 2, **one TS2688**, 3.018 seconds: cannot find type definition file for `@types`, an implicit type-library entry. No source diagnostics were emitted.
- Diagnostic isolation: `--noEmit -p tsconfig.skills.json --types bun`. Exit 2, **819 diagnostics in 155 files**, 11.101 seconds. Explicit ambient selection removes TS2688 but does not make this project usable as a passing gate.

| Diagnostic location group | Unlisted-set errors / files | Project + `--types bun` errors / files |
| --- | ---: | ---: |
| Script / other TS | 108 / 32 | 107 / 31 |
| Test | 621 / 102 | 621 / 102 |
| Fixture | 87 / 20 | 87 / 20 |
| `.d.ts` | 0 / 0 | 0 / 0 |
| Imported files outside skills | 4 / 2 | 4 / 2 |

For the unlisted-set run, leading classes are missing members TS2339 (199), argument incompatibility TS2345 (133), assignment incompatibility TS2322 (72), implicit parameter `any` TS7006 (64), overload mismatch TS2769 (63), possible `undefined` TS18048 (49), unresolved modules TS2307 (33), implicit destructuring `any` TS7031 (25), and missing JS declarations TS7016 (24). There are also top-level-await/non-module TS1375 (14), duplicate globals TS2451 (9) and TS2300 (1), and `.ts` import-extension TS5097 (8).

Examples inspected in compiler output: `_shared/scripts/batch-lane.ts` has assignment/nullability errors, `dev-build-astro/kit/emdash/pattern-emdash-middleware.ts` cannot resolve `astro:middleware`, `dev-build-astro/test/emdash-kit/negative/queries/ID_ARRAY_FILTER/src/lib/api.ts` deliberately lacks a name, and decommission peer-skill fixture scripts collide as globals. The outside files are `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (ES2023 `findLastIndex` under ES2022) and `integrations/_internal/registry.ts` (three type errors). A broad repair must distinguish real producer defects from samples intended for another project or negative tests.

**F3. Other compiler entry points already include skill files.** Used the installed TypeScript API `parseCommandLine` / `parseJsonConfigFileContent`, `createProgram`, and `getSourceFiles` with the current package scripts. Counts below are tracked skill roots / tracked skill files in the import-expanded program. These are inclusion measurements, not claims that each command passes.

| Entry point and owner | Skill roots / expanded skill files | Reach |
| --- | ---: | --- |
| `skills:typecheck`, command flags | 130 / 247 | cheap |
| `hooks:typecheck`, `tsconfig.hooks.json` | 1 / 113 | cheap |
| `hooks:typecheck:state-fixtures`, `tsconfig.hooks-tests-fixtures.json` | 0 / 1 | cheap |
| `fingerprint:typecheck`, `tsconfig.fingerprint.json` | 1 / 6 | cheap |
| `test:migrate-deploy-workers:typecheck`, command flags | 12 / 81 | core, rest-d |
| `test:redirect-continuity:tsc`, command flags | 8 / 10 | core, rest-b, through `test:redirect-continuity` |
| `ahrefs:typecheck`, `tsconfig.ahrefs.json` | 34 / 36 | standalone package script, no package alias references it |
| `tsconfig.tests.json` | 0 / 178 | no repository invocation found |
| `tsconfig.skills.json` | 1,106 / 1,106 | no repository invocation found |

`tsconfig.base.json` supplies shared strict/no-emit options, not a configured command. Hooks explicitly roots only renderer `scripts/ambient.d.ts` under skills, but imports pull in 112 more skill files. State-fixtures imports `_shared/libraries/repo-paths/index.ts`. Fingerprint roots `design-create-mockup/scripts/verify-refine-fixtures.ts` and imports five mockup-coverage library files. Ahrefs includes the client library, backlink audit scripts, and journey Ahrefs runner/test. Deploy's separate list includes deployment, teardown, and live media/cache helpers and adds `resolveJsonModule` to the common flag family. Redirect's eight roots cover redirect producers/verifiers.

The cheap compiler programs together include **275 / 1,106** skill files, leaving **831** outside those programs. All configured package `tsc` programs together include **350**, leaving **756** outside every configured package compiler program. The skills list itself imports 117 further skill files, leaving **859** outside that program. The intake's two examples, `arch-create-ia/scripts/check-keyword-duplicates.ts` and `write-content/scripts/map-unit-types.ts`, are in none of those configured programs. They are roots of the unused skills config. Thus the reported concrete omission remains valid.

Other tracked tsconfigs inside skills are isolated example/consumer projects: `dev-build-astro/test/emdash-kit/site/tsconfig.json` (extends Astro, includes its project tree), `dev-build-emdash/test/negative/write-profile/{ALIAS_DATA_IMPORT,ALIAS_UNRESOLVED,CONVERT_UNFIT}/files/tsconfig.json` (consumer alias mappings with default discovery), and `dev-cf-workers-deploy/test/fixtures/emdash-project/starter/tsconfig.json` (strict `src/**/*.ts`). They do not provide a repository-wide skill check. The Astro package's `astro:middleware` context cannot be assumed for all framework TS.

**F4. `tsconfig.skills.json` currently has no found script, documentation, or editor wiring.** Searched tracked `.ts`, `.md`, `.json`, `.jsonc`, `.yaml`, `.yml`, and `.code-workspace` sources for its exact filename, excluding issue/lesson records and fixture/recording trees. No references found. No repository `.vscode` directory or workspace settings file was found. This establishes no checked-in integration, not the user's editor's live state. Its include also roots three `.claude/shared` files: favicon catalog/drawing and satellite Markdown body-H1. It differs from the passing list by `isolatedModules`, casing consistency, ambient selection, and root selection. Merely swapping the command is a behavior change.

**F5. Existing discovery patterns fit different jobs.** `.claude/hooks/tests/verify-aliases.test.ts` `unwiredNewTests` compares tracked tests against an `AKROGON_BASE` tree and the expanded verify script coverage. It runs from `framework:verify` coverage preservation tests, skips new-file enforcement when no base is supplied, and has an explicit orphan set. Its top-level shared-library test also requires exactly one package test runner. It guards test execution, not TypeScript checking. `.claude/hooks/scripts/scan-skill-shape.ts` `discoverSkills` / `findSubroutines` discover filesystem content directly, with legacy findings and migrated regressions separately classified. `hooks:verify-libraries` runs `.claude/hooks/tests/scan-context-loading.ts --check`, whose `walkSkillFiles` inventories SKILL.md files and `main` rejects library failures or generated coverage drift. Neither scanner enumerates TS coverage.

For this problem, TypeScript's own `include` removes the fixed-root inventory. A second inventory-completeness scanner can work but duplicates discovery and needs its own base/exception/consumer policy. TypeScript documents that `exclude` filters root discovery, while imports can still bring excluded files into a program. See [include and exclude](https://www.typescriptlang.org/tsconfig/#include), read 2026-11-14. This matters for any exclusion-based rollout.

**F6. TS2688 is reproducible in this installed environment.** Installed compiler API automatic ambient discovery returns `@types`; the repository's `node_modules/@types` contains a child named `@types`. No dependency files were changed. Explicit `--types bun`, already used by the passing list, isolates the program from this automatic entry. [TypeScript `types`](https://www.typescriptlang.org/tsconfig/types.html) explains ambient selection, and [TypeScript 5.1 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-1.html) identify TS2688 as type-definition resolution failure, read 2026-11-14. This observation does not prove all clean installs have that directory. [Compiler project selection](https://www.typescriptlang.org/docs/handbook/tsconfig-json.html), read 2026-11-14, confirms command-line file arguments ignore tsconfig discovery.

**F7. Blocking policy is explicitly operator-owned.** `issues/config.yaml` `checks.cheap` is `bun run framework:verify:cheap`. That package alias already contains `skills:typecheck`, hooks, fingerprint, and `skills:scan`, and runs members in parallel. Broadening roots, changing strictness/ambient/compiler flags, excluding currently checked files, adding an omission scanner, adding another alias to cheap, or moving work out of cheap all change what can refuse this blocking check. Each requires the signpost 4a needs-sheet decision before activation. Type repairs without changing a gate's accepted set can precede activation. Core-only/standalone coverage is not equivalent to configured cheap merge coverage.

## Material forks

**Q1. How should new-file discovery work?** Options: TypeScript glob inclusion, maintained root list, or maintained list plus a completeness scan. Prefer one config with inclusion for the selected domain. A list alone retains the defect. A scan catches omissions but keeps two inventories and must decide whether imported files count as covered.

**Q2. What should happen to today's failing files?** Options: repair every intended file before activation, a named exclusion list that may only shrink, per-file opt-out, or narrower checking flags. Prefer repair producers first, then activate. A shrinking list permits staged adoption but requires an operator-approved way to prevent growth and must account for F5's import behavior. Per-file `@ts-nocheck` persists through imports and hides future defects. Narrower flags discard guarantees the current 247-file program already has. Do not fix intentionally broken consumer specimens just to make a framework glob green.

**Q3. Which record owns selection and compiler options?** Options: one `tsconfig.skills.json` with `include`, or flags/file arguments in package.json. Prefer the existing config as sole owner and a short `tsc -p` alias, after reconciling options with the passing command. Do not combine this decision with removing the domain-specific checks until their extra files and flags have been shown redundant.

**Q4. Which TypeScript belongs to the framework program?** Options: all skill TS including tests/fixtures, scripts/libraries/templates plus runnable tests but excluding isolated consumer/negative projects, or runtime scripts only. Prefer classifying consumer/negative specimens by their actual owning project, not dropping every `test` or `kit` directory. Both contain executable framework tools, and fixture verifiers are real code. Decide whether `.claude/shared/**/*.ts` and both ambient declarations remain roots. Removing tests reduces the measured backlog but leaves most current errors outside the check.

**Q5. Which runtime/type environment does the check promise?** Options: preserve current ES2022 + Bun semantics, adopt the skills config's current options with explicit Bun types, or intentionally update libraries/import handling for actual runtime APIs. Decide `lib` versus `target`, `.ts` import extensions, ambient JS module declarations, and Astro/consumer module ownership. A broad `declare module '*'`, disabled strictness, or mocked successful types can hide defects rather than resolve ownership. These are gate-policy choices when they alter accepted code.

**Q6. How many leaves and in what order?** Options: one atomic repair-and-switch leaf, or producer repairs followed by activation, with further repair leaves only for disjoint owners. Prefer two logical stages: L1 scoped producer/config preparation under the existing gate, then L2 approved automatic coverage activation and omission proof. A single leaf is defensible only after scope selection makes the repair small. An all-files choice probably needs separate runtime and test/consumer-ownership repair leaves before the final switch, rather than one 150-plus-file repair colliding with active work.

**Q7. What should installed consumers check?** Options: only the vendored framework domain, or framework plus consumer-added TS under `.claude/skills`. A filesystem glob includes local consumer additions automatically. A git/base-dependent scan assumes a repository and baseline that consumers may not share. `admin-factory-update/scripts/release-build.ts` `RELEASE_DROPS` drops issues and its release workflow, while `root-files.ts` `SHARED_ROOT_PATHS` merges root package.json. Therefore compiler wiring travels to consumers. Validate the chosen config and paths in an isolated installed-consumer checkout before handoff.

## Pitfalls and split

**R1. Imports and independent programs matter.** An exclude is not a hard boundary, imported errors can appear outside the selected roots, and dropping an explicit root can remove its ambient declarations. Inclusion counts in F3 are not a substitute for actually running the chosen compiler command.

**R2. Gate time needs direct measurement after scope is settled.** Current list takes about 4.8 seconds versus about 11 seconds for broad diagnostic runs here, with other agents active. Those are individual compiler timings, not `framework:verify:cheap` wall time. Cheap runs programs in parallel, including overlapping imports, so memory/CPU contention and duplicate work can grow. Do not promise a cheap-stage time from these samples. A leaf should record one real before/after cheap-stage run in its allowed isolated checkout.

**R3. Active leaves collide with bulk fixes.** `akrogon status` shows renderer `scriptless-menu` in planning, live-dilutor `deployed-dilutor-swap` in review and `liveness-prepass` in merge, topic `predeploy-topic-stock-refresh` in planning, updater `update-fixture-portability` in merge, and `phase-contract-tables` in merge. Their inspected `brief.md` What sections touch renderer/package styles, predeploy/republish/liveness code, research/build-pools and ownership, updater test helpers, and workflow contract checks respectively. A mass skill/test repair overlaps these territories and shared package.json. Land active work or give narrow file ownership before repair waves, then refresh diagnostics at the actual implementation base. Do not freeze today's list of errors as permanent truth.

**R4. A second mandatory scanner can recreate maintenance debt.** The existing test guard is base-sensitive and tracked-file-sensitive, with an explicit no-base no-op. Reusing its shape wholesale leaves untracked local code or consumer installs outside its guarantee. A manually reviewed exception list can grow unless retirement is part of the accepted policy. Config discovery avoids this extra mechanism for the selected domain.

**L1. Producer preparation.** After Q2/Q4/Q5 are settled, repair intended producers and usable fixtures without activating new blocking coverage. Preserve deliberately negative samples under their proper test ownership. Prepare the single config if Q3 selects it. Run affected behavior tests and a direct candidate compiler command. Split only along disjoint runtime/test owners if the chosen scope requires it.

**L2. Coverage activation, depends on L1 and operator blocking decision.** Replace the fixed-root command with the selected owner, reconcile ambient/consumer roots, and remove the old redundant list if Q1/Q3 choose inclusion. Prove a newly added intended script with a seeded type error is discovered and fails, its corrected form passes, intended negative consumer fixtures still exercise their failures, and the real cheap gate passes. If a staged exclusion route is chosen, its monotonicity policy belongs in this leaf's reviewed contract, not an implicit promise.

**E1. External operations and cheapest proof.** No deployment, Cloudflare call, browser, credential, remote write, or other external operation is required by either proposed leaf. No live network proof is needed for compiler discovery. The cheapest real observations are the installed compiler compiling a new script without editing a file list, the existing affected behavior tests, and one isolated installed-consumer check. Research used only the named public TypeScript sources above. No unsupported model-knowledge claim is needed for the findings. Recommendations and lifetime risks are practitioner judgments derived from F1–F7.

Evidence outputs: `/tmp/claude-1000/skills-typecheck-B/{inventory.json,tracked.json,listed.json,unlisted.json,groups.json,coverage.json,diagnostic-summary.json,listed.log,unlisted.log,project.log,project-bun.log}`. `git diff --name-only HEAD -- package.json 'tsconfig*.json' .claude/skills` was empty after observation. No full cheap check was run in the shared charting checkout.
