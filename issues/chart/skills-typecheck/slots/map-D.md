# Map D: skills-typecheck

Slot D, 2026-11-14, framework HEAD `25067ae595`. Read-only. Scratch: `/tmp/claude-1000/skills-typecheck-D/`. TypeScript 5.9.3 (`node_modules/.bin/tsc --version`), `package.json` pins `typescript ^5.9.3`, `@types/bun 1.3.14`.

Disclosure: one `grep -rn tsconfig.skills` printed single-line hits from `issues/chart/mirrored-seeds-617-630/slots/`. I did not open those files and use none of their numbers. Every count below comes from my own commands.

File groups used below: fixture = path contains `/fixtures/`. Test = `*.test.ts` or a `/test/` folder. `.d.ts` = declaration file. Script = the rest.

## Findings

### Reproduction

- F1. The list holds 131 file arguments: 130 under `.claude/skills/` and 1 under `.claude/hooks/tests/fixtures/backlink-audit-spine/`. Flags: `--noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun`. Run as written it exits 0 in 4.4 s. Source: `package.json` `skills:typecheck`, parsed with Python.
- F2. `git ls-files '.claude/skills/**/*.ts'` gives 1106 tracked files: 527 script, 555 test, 22 fixture, 2 `.d.ts`. No untracked `.ts` files. `.claude/shared/` holds 3 more tracked `.ts` files, which only `tsconfig.skills.json` names.
- F3. By name, 976 of 1106 are outside the list: 434 script, 520 test, 21 fixture, 1 `.d.ts`.
- F4. The by-name count overstates the hole, because `tsc` also checks every file the listed files import. `--listFilesOnly` on each configured check shows the real coverage:

  | Scope | Tracked skill `.ts` not checked | Script | Test | Fixture | `.d.ts` |
  |---|---|---|---|---|---|
  | `framework:verify:cheap` (`skills:typecheck`, `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `fingerprint:typecheck`) | 831 | 297 | 512 | 21 | 1 |
  | plus merge-only `test:redirect-continuity:tsc` and `test:migrate-deploy-workers:typecheck` | 790 | 260 | 508 | 21 | 1 |
  | plus `ahrefs:typecheck` and `tsconfig.tests.json`, which no script chain runs | 736 | 216 | 498 | 21 | 1 |

  So the blocking check covers 275 skill files today, not 130. Coverage of an unlisted file depends on whether a listed file happens to import it. The intake's two files (`check-keyword-duplicates.ts`, `map-unit-types.ts`) are in the unchecked set.
- F5. `tsc` with the list's flags over all 1106 files: 819 errors in 155 files, 12.0 s. Zero of them are in files the cheap check already covers.

  | Group | Errors | Files | Main classes |
  |---|---|---|---|
  | Test | 671 | 112 | TS2339 missing property (182), TS2345 argument type (119), TS2322 assignment type (66), TS2769 no overload (62), TS7006 implicit any (51), TS18048 possibly undefined (25) |
  | Script | 108 | 32 | TS18048 (24), TS2307 module not found (13), TS2339 (12), TS2345 (11), TS7016 untyped JS import (9), TS7006 (9) |
  | Fixture | 36 | 9 | TS7031 (8), TS1375 top-level await in non-module (7), TS2451 redeclared variable (6) |
  | Outside skills, pulled in by import | 4 | 2 | `integrations/_internal/registry.ts` (3), `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` TS2550 `findLastIndex` (1) |

  30 skills are affected. One file, `dev-cf-workers-deploy/test/deploy-core.test.ts`, holds 194 of the 671 test errors.
- F6. Script files only (527 scripts plus 2 `.d.ts` as entry files, list flags): 111 errors in 33 files, 5.9 s. That is the 108 script errors plus the 3 in `integrations/_internal/registry.ts`. A scratch config with `include: .claude/skills/**/*.ts` and tests and fixtures excluded gives the same 111 errors in 5.7 s. It loads 530 skill files: 1 test helper (`dev-build-emdash/test/helpers/index.ts`) comes in through an import and 0 fixtures.
- F7. The script errors split in two kinds:
  - Real type errors in framework scripts: about 91 errors in 27 files. Largest: `dev-cf-workers-setup/scripts/setup-core.ts` (30), `_shared/scripts/batch-lane.ts` (11), `_shared/scripts/inject-context.ts` (7).
  - Files that cannot compile in this repo: 20 errors in 6 `dev-build-astro/kit/` pattern files (`pattern-emdash-worker.ts`, `pattern-middleware.template.ts`, `pattern-emdash-middleware.ts`, `pattern-emdash-sitemap-route.ts`, `pattern-content.config.template.ts`, `pattern-live-config.ts`). They import `astro:middleware`, `astro:content`, `@emdash-cms/cloudflare/worker`, `@cloudflare/workers-types` and generated `./emdash/*.json`, which exist only in a consumer site project. 19 tracked `.ts` files sit under `kit/` or `templates/`.
  - TS7016 comes from `.ts` files importing untyped sibling `.js` and `.mjs` files (`dist-dir.js`, `astro-baseline.mjs`, `lib/composition/*.js`) and `@babel/traverse`. The skills tree holds 261 `.js` and 130 `.mjs` files.
- F8. TS2688 is a fault of this checkout, not of the config. `node_modules/@types/@types` is a symlink to `node_modules/@types` itself, dated Oct 28. `tsconfig.skills.json` sets no `types`, so TypeScript loads every folder under `node_modules/@types` and stops on that one. Proof:
  - Main checkout, `tsc -p tsconfig.skills.json`: 1 error, TS2688 "Cannot find type definition file for '@types'", 2.9 s.
  - Main checkout, `tsc -p tsconfig.skills.json --types bun`: 819 errors, same breakdown as F5.
  - Worktree `update-fixture-portability` (own `node_modules`, no such symlink, HEAD `24bdff02b3`), `tsc -p tsconfig.skills.json`: 819 errors, 0 TS2688, 25 implicit type libraries loaded.
  - TypeScript docs, `types` (https://www.typescriptlang.org/tsconfig/types.html, read 2026-11-14): "For versions below TypeScript 6.0, by default all visible `@types` packages are included", "If `types` is specified, only packages listed will be included in the global scope", and "By default `types` is set to `[]`" from 6.0. An explicit `types: ["bun"]` removes the TS2688 exposure and the 6.0 default change in one line.
  - What created the symlink is unknown. It is untracked local state.

### Other configs and scripts

- F9. Checks that already cover some skill files:
  - `hooks:typecheck` (`tsconfig.hooks.json`, in cheap): includes `dev-render-satellite/scripts/ambient.d.ts`, and hook imports pull in 118 skill-tree files.
  - `fingerprint:typecheck` (`tsconfig.fingerprint.json`, in cheap): names `design-create-mockup/scripts/verify-refine-fixtures.ts`, 6 skill-tree files in the program.
  - `hooks:typecheck:state-fixtures` (in cheap): 1 skill-tree file by import.
  - `test:redirect-continuity:tsc` (in `framework:verify:rest-b`, merge only): 8 listed skill files, none in the main list, same flags.
  - `test:migrate-deploy-workers:typecheck` (in `framework:verify:rest-d`, merge only): 12 listed skill files, none in the main list, same flags plus `--resolveJsonModule`.
  - `ahrefs:typecheck` (`tsconfig.ahrefs.json`): globs three skill folders. No other script runs it.
  - `tsconfig.tests.json`: non-strict, hooks only. No script uses it.
- F10. `tsconfig.skills.json` is used nowhere. `git grep 'tsconfig\.skills'` outside `issues/` and `learnings/` returns nothing. There is no root `tsconfig.json` and no `.vscode` folder. Its options differ from the list's flags: it adds `isolatedModules` and `forceConsistentCasingInFileNames` and lacks `types`. `.claude/skills/AREA.md` says "`bun run skills:typecheck` typechecks skill scripts", which is false for 297 scripts.
- F11. The list is a merge hotspot: 45 commits since 2026-10-01 changed the `skills:typecheck` line, out of 177 that touched `package.json` (`git log -G'skills:typecheck'`).
- F12. The same compiler flags are written three times in `package.json` (`skills:typecheck`, `test:redirect-continuity:tsc`, `test:migrate-deploy-workers:typecheck`) and a fourth variant sits in `tsconfig.skills.json`.

### Existing new-file guards

- F13. Patterns in the repo:
  - List-completeness test: `.claude/hooks/tests/prereq-fails.test.ts`, test "test:cf-pages-deploy lists every test file except the smoke file". It walks a folder and asserts every file is named in a `package.json` script.
  - Known-debt list that may only shrink: `.claude/hooks/tests/validate-handoff-schema.test.ts`, `KNOWN_OBJECT_INPUT_DEFECTS` and `KNOWN_REQUIRED_OPTIONAL_CONFLICTS`. A new defect fails, and a listed entry no longer seen fails as stale.
  - Whole-tree scans: `skills:scan` (`scan-skill-shape.ts`, every skill folder, with report-only legacy findings) and `hooks:verify-libraries` (`scan-context-loading.ts --check`).
  - Chart `library-tests` answered the same class for unrun test files by naming 11 files in a script. It added no guard, so that hole can reopen.
- F14. Fit: none of these is needed. A tsconfig `include` glob is the guard, because `tsc` finds new files itself. A completeness test over a list keeps the list and adds a second part. The shrink-only pattern fits the backlog of failing files (Q2).

### Blocking and collisions

- F15. `issues/config.yaml` `checks.cheap` is `bun run framework:verify:cheap`, and `merge_checks.verify` is `bun run framework:verify`, which runs cheap first. `skills:typecheck` is a member of cheap. Any widening of what it checks changes what blocks.
- F16. Open leaves (`akrogon status`, 6 worktrees). Files they change that carry type errors today:
  - `deployed-dilutor-swap` (check.repair): 6 files, among them scripts `write-satellite-content/scripts/dilutor-opener.ts` and `predeploy-dilutor-swap.ts`.
  - `predeploy-topic-stock-refresh` (implement): 2 test files.
  - `liveness-prepass`, `phase-contract-tables`, `update-fixture-portability`, `scriptless-menu`: none. `update-fixture-portability` changes 10 skill `.ts` files.
  - No open leaf changes `package.json`.
- F17. Consumers: `SHARED_ROOT_PATHS` in `admin-factory-update/scripts/root-files.ts` is `CLAUDE.md`, `.gitignore`, `.mcp.json`, `README.md`, `package.json`, `bun.lock`. `package.json` is key-merged into consumers. No file under `admin-factory-update/` contains the string `tsconfig`. I did not establish whether `tsconfig.*.json` files reach consumers. `hooks:typecheck` already depends on `tsconfig.hooks.json`, so the same question already exists there.

## Forks

- Q1. What does the check cover?
  - O1 (recommended): one glob in a tsconfig `include`. New files are covered with no edit. Removes the 131-name list and its merge conflicts (F11).
  - O2: keep the list and add a completeness test (F13 pattern). Two parts, the list keeps conflicting, and every new script needs a list edit.
  - O3: keep the list as is and document "append your file". This is today's state and the cause of #621.
- Q2. What happens to the 33 failing script files (111 errors)?
  - O1 (recommended): fix the roughly 91 real errors in 27 files first, then switch to the glob with no debt list. The 6 kit files are handled by Q5.
  - O2: switch to the glob now with an `exclude` list of the 33 files that may only shrink. New files are covered at once, but `exclude` does not stop a file that another file imports (TypeScript docs, `exclude`, https://www.typescriptlang.org/tsconfig/#exclude, read 2026-11-14: "`exclude` only changes which files are included as a result of the `include` setting"). Excluded files imported elsewhere still fail, so the list cannot be made to work for shared files like `batch-lane.ts` and `inject-context.ts`.
  - O3: per-file `// @ts-nocheck`. Works for imported files too, but hides all future errors in that file and is easy to copy into new files.
  - O4: narrower flags (no `--strict`). Weakens the 275 files that pass strict today.
- Q3. Which place owns the settings?
  - O1 (recommended): `tsconfig.skills.json` with `include`, `exclude` and `types: ["bun"]`, and `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json`. This matches `hooks:typecheck`, `ahrefs:typecheck` and `fingerprint:typecheck`, gives the dead config a job, and fixes TS2688 (F8).
  - O2: flags stay in `package.json` with a shell glob. `tsc` takes no glob argument itself, the shell expansion differs per platform, and `tsconfig.skills.json` stays dead or must be deleted.
  - Sub-question: do `test:redirect-continuity:tsc` and `test:migrate-deploy-workers:typecheck` fold into the one config? Their 20 files pass under the glob run today (0 errors in F6 for them), so both scripts become redundant once the glob lands. Removing them is a removal from merge checks (operator, F15).
  - Sub-question: does `ahrefs:typecheck` fold in as well? It is run by nothing today.
- Q4. Test files and fixtures in or out?
  - Fixtures: out. They include files that are broken on purpose or are not modules (F5).
  - Tests, O1 (recommended): out of this work. 671 errors in 112 files, about 100 files to touch, for code that `bun test` already runs. A later chart can add them with a non-strict config like `tsconfig.tests.json`.
  - Tests, O2: in, non-strict. Count not measured.
  - Tests, O3: in, strict, after a bulk fix of 671 errors.
  - Tests imported by scripts are checked regardless (1 file today).
- Q5. What about `kit/` and `templates/` files that compile only inside a consumer site?
  - O1 (recommended): exclude the 6 failing pattern files by a folder or name rule (`pattern-*.ts` under `dev-build-astro/kit/`), stated once in the tsconfig. They are copied into sites, and nothing in the framework imports them (to be confirmed with `--listFilesOnly` after the exclude).
  - O2: add ambient stubs for `astro:*` and the EmDash modules. Adds declarations that can drift from the real packages.
  - O3: type-check them inside a fixture site project. A new check with its own install.
- Q6. How many leaves?
  - O1 (recommended): two. Leaf 1 fixes the real script errors with no change to any check. Leaf 2 switches config and script, and depends on leaf 1.
  - O2: one leaf doing both. One merge, but a 27-file fix and a blocking change land together and fail together.
  - O3: one leaf with the shrink-only list (Q2 O2), then fix leaves per skill. Blocked by the imported-file limit in Q2 O2.

Questions a practitioner would ask:

- Q7. Should `.claude/shared/**/*.ts` (3 files) and the hooks fixture file in today's list stay in this config? The hooks fixture file has to keep a home if the list goes.
- Q8. Should `integrations/_internal/registry.ts` (3 errors) be fixed in leaf 1? It is outside the skills tree but a skill script imports it, so the glob check fails on it.
- Q9. Should the config add `resolveJsonModule`? `test:migrate-deploy-workers:typecheck` sets it. The scripts-only error count is 111 with and without it.
- Q10. Do consumers receive `tsconfig.skills.json` (F17)? If not, the merged `skills:typecheck` script fails in a consumer that runs it.
- Q11. Should TS7016 imports of untyped `.js` siblings be fixed by typing the import or by `allowJs`? `allowJs` pulls 391 JS files into the program, which was not measured.

## Pitfalls

- P1. Run time. The glob check takes 5.7 s against 4.4 s today, measured alone. `framework:verify:cheap` runs its members with `--parallel`, so wall time changes only if this member becomes the slowest. Including tests raises it to 12 s.
- P2. Import reach. A skill script that imports from `.claude/hooks/`, `.claude/workflow/` or `integrations/` puts those files under the skills flags. `satellite-trial-ledger.ts` fails there on `findLastIndex` because the skills target is ES2022 and `tsconfig.hooks.json` sets `lib: ["ES2023"]`. It appears through a test import today, and a script import would make it block. Setting `lib` to ES2023 in the skills config removes that class.
- P3. A glob check blocks every open leaf the moment it merges if that leaf's branch has an unfixed error. `deployed-dilutor-swap` changes two failing scripts (F16). Leaf 1 must land and open leaves must rebase before leaf 2 merges.
- P4. Leaf 1 collides with any open leaf on the same 27 files. Today that is `deployed-dilutor-swap` only. Fix those two files last or after that leaf merges.
- P5. Type fixes can change behaviour. TS18048 fixes add a branch for `undefined`. Each fix needs the skill's existing tests run, and under the operator's rules must not add a silent fallback.
- P6. Folder-name excludes drift. Tests live in `/test/` today (518 path hits, no `/tests/` or `__tests__`). A new skill using another folder name puts tests under the strict check, which fails loudly. That direction is safe.
- P7. New `kit/` files for consumer sites will fail the glob until excluded. The exclude rule needs one stated place and a naming rule, or each new kit file becomes a config edit.
- P8. TypeScript 6.0 changes the `types` default (F8). An explicit `types` keeps the config stable across that upgrade. Chart `pinned-toolchain` is the neighbour for the version pin.
- P9. The broken `node_modules/@types/@types` symlink stays on this machine. With explicit `types` it no longer matters. Without it, `tsc -p` fails here and passes in worktrees, which reads as a flaky check.
- P10. A bulk test-file fix (Q4 O3) touches about 112 files across 25 or more skills and would collide with most open leaves. Keep it out.
- P11. Deleting the list removes the only typecheck home of `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/build-slice-technical-pack.ts` (Q7).
- P12. `AREA.md` line "typechecks skill scripts" becomes true only after leaf 2. No other doc names the list.

## What changes what blocks (operator, signpost 4a)

- B1. Widening `skills:typecheck` from 275 checked files to every skill script (about 530). Blocks new type errors in 297 scripts that pass unchecked today. This is the report's expected behaviour.
- B2. Excluding kit pattern files and fixtures from the check (Q5, Q4). A stated limit on what blocks.
- B3. Leaving test files out (Q4 O1). No change from today for 512 test files.
- B4. Removing `test:redirect-continuity:tsc` and `test:migrate-deploy-workers:typecheck` from the merge chains once the glob covers their files (Q3). Removes two merge members and moves their coverage from merge to cheap.
- B5. Leaf 1 (fixes only) changes nothing that blocks.

## External operations

None. Both leaves call only local `tsc` and `bun`. No network, no paid call, no secret.

Cheapest real observations before handoff, all local:

- E1. The scratch config run in F6 (111 errors, 33 files, 5.7 s) already proves the glob shape and the error set leaf 1 must clear.
- E2. Negative proof for leaf 2: add a scratch `.ts` file with a type error under a skill's `scripts/` in a worktree, run `bun run skills:typecheck`, see it fail naming the file, then delete it.
- E3. `tsc -p tsconfig.skills.json --listFilesOnly` after the excludes, to confirm no kit pattern file and no fixture is in the program.
- E4. `tsc -p tsconfig.skills.json` in the main checkout with the symlink present, to confirm explicit `types` clears TS2688.

## Proposed split

- L1 `skill-script-type-fixes`: clear the real errors in the 27 script files plus `integrations/_internal/registry.ts`, per-skill units, each verified by the scratch glob command from F6 and the skill's own tests. No check changes. Files held by `deployed-dilutor-swap` go last.
- L2 `skills-typecheck-glob`, depends on L1: `tsconfig.skills.json` gets `types: ["bun"]`, `lib`, the include glob and the excludes for tests, fixtures and kit pattern files. `skills:typecheck` becomes `tsc --noEmit -p tsconfig.skills.json`. The two merge-only tsc scripts and the unused `ahrefs:typecheck` and `tsconfig.ahrefs.json` are removed if the operator says yes to B4. `AREA.md` stays as written. Proofs E2 to E4.
- Not in this chart: type-checking test files (Q4), as new intake if wanted.

Model-knowledge claims, not checked against a source: editors pick up only a file named `tsconfig.json` by default (F10 implication). `tsc` accepts no glob pattern as a file argument (Q3 O2).
