# Map D: library-tests (opening map, blind)

Seat D, 2026-11-12. Written before reading any other seat's map. All commands ran at HEAD b0af639281 in the main checkout.

## Evidence

- E1. A's count holds. A script walked every `package.json` script reachable from `framework:verify` (180 scripts) and matched file and directory arguments against all 758 `.claude/**/*.test.ts`. Unreached at the top level of `.claude/skills/_shared/libraries/`: the same 11 A listed. Reached: landing-census (`test:landing-census`, in `framework:verify:rest-c`), ranked-window and provider-ranking (`test:satellite-content`, rest-d), site-design and site-design-constraint (`test:homepage-design`, rest-c).
- E2. Wider class holds: 108 `*.test.ts` unreached from `framework:verify`, 51 of them named by no script at all. Largest groups: 54 in `dev-build-emdash/test`, 23 under `_shared/libraries` (the 11 here plus 12 in subfolders), about 20 in `.claude/workflow/scripts`.
- E3. All 11 pass at HEAD, each run alone with `bun test --isolate`: tree-hash 2 tests 14ms, page-measure 42 tests 142s, page-measure-runtime 5 tests 34s, page-measure-full-id 3 tests 2.3s, page-measure-lifecycle 4 tests 5.5s, homepage-design 7 tests 48ms, static-http 11 tests 41ms, build-record 16 tests 73ms, satellite-site-capture 8 tests 15s, chrome-copy 16 tests 47ms, satellite-review-records 32 tests 79ms.
- E4. All 16 in one call, `bun test --isolate ./.claude/skills/_shared/libraries/*.test.ts`: 227 pass, 0 fail, 206s. The shell glob expands to exactly the 16 top-level files. It does not enter subfolders.
- E5. Five files launch a real Chromium through `launchIsolatedBrowser` in `page-measure.mjs` (line 561 resolves `@playwright/test` chromium): page-measure, page-measure-runtime, page-measure-full-id, page-measure-lifecycle, satellite-site-capture. They serve local fixtures with `serveStatic`. I saw no outside network call and no secret env. `page-measure.test.ts` reads `XDG_RUNTIME_DIR`, which `issues/config.yaml` `pass_env` already passes. The other six are pure and take under 0.1s each.
- E6. `test:audit-satellite-network` today: `run-fixtures.ts && bun test --isolate <skill test dir>`. Measured 83s wall, of which the 12 test files take 0.7s. Appending all 11 makes it about 285s run in sequence.
- E7. `framework:verify:core` runs its entries with `bun run --parallel`. A logged core run took 481s wall (a `verify-stage` line quoted under `issues/`). So 285s fits under the current longest entry only if no other entry is slowed by five more browser launches running beside it.
- E8. Importers of the libraries (non-test files): tree-hash and build-record are used mostly by `dev-cf-pages-deploy`. chrome-copy by `write-satellite-content` and `dev-render-satellite`. page-measure by `test-audit-design-impeccable`, `test-verify`, `test-audit-satellite-network`. satellite-review-records by `test-audit-satellite-network` (10 files). Only two of the 11 belong mainly to the audit skill.
- E9. `test:landing-census`, `test:homepage-design` and `test:satellite-content` are named nowhere in `.claude/` or `docs/` outside `package.json`.
- E10. `.claude/guides/testing.md` section "Cheaper-proof rule": a leaf that raises a heavy suite's time must paste the sorted `Done in` lines into its plan.

## Forks

### F1. Which of the 11 run at merge

- O1. All 11. Pick.
- O2. Only the six fast pure files. Leave the five browser files unrun.
- O3. All 11, but first cut or split `page-measure.test.ts`.

Pick O1. Reason: all pass (E3), so nothing needs fixing, cutting or deleting. The browser files guard the capture code three audit skills depend on (E8), and nothing else in `framework:verify` runs these assertions. O2 keeps the exact failure the lesson of 2026-11-12 describes for the files most likely to break. O3 is new work with no failing evidence behind it. It could be a later leaf if E7's cost shows up in a real merge run.

### F2. Name the files or use a glob

- O1. Shell glob `./.claude/skills/_shared/libraries/*.test.ts`. Pick.
- O2. List the 11 by name.
- O3. Pass the directory.

Pick O1. Reason: signpost 1a. A list fixes today's 11 and the next new file is unrun again. The glob removes that class for this folder. E4 proves it works and stays at the top level. O3 is out: a directory argument also runs the 18 subfolder files, 12 of them unreached today, which widens what blocks beyond the approval.

What the glob invites: any future top-level test file blocks merge the day it lands, including a slow one. I read that as inside the approval, since the intake names the class and not a list. A should confirm that reading, because 4a makes it the operator's call if not.

### F3. The five files other scripts already run

- O1. Take them out of `test:satellite-content` and `test:homepage-design`, delete `test:landing-census` and its entry in `framework:verify:rest-c`. Pick, if F2 is O1.
- O2. Leave them. They run twice at merge.
- O3. Glob only the unreached ones (not expressible as a glob, so this falls back to F2 O2).

Pick O1. Reason: 3a, one owner per file and one script fewer. Nothing outside `package.json` names the three scripts (E9), so nothing breaks. Cost: a worker who runs `test:homepage-design` alone no longer runs the site-design library tests. The same five files still block merge, so this changes where they run and not what blocks.

### F4. Home script

- O1. A new script, for example `test:shared-libraries`, holding only the glob, added to `framework:verify:core`. Pick.
- O2. Append to `test:audit-satellite-network`, as the intake words it.

Pick O1. Reasons: only two of the 11 belong to the audit skill (E8). In O2 the `&&` after `run-fixtures.ts` means a fixture failure hides every library result. O2 also turns an 83s entry into a 285s one (E6). And a worker who changes `tree-hash` has no reason to guess the audit script, which is the lookup problem the lesson describes. O1 blocks on the same files as O2, so it is the same change to what blocks. It does differ from the operator-approved wording, so A should decide whether that needs a row. If A holds to the intake wording, O2 works: append the glob to the existing `bun test` call.

### F5. The wider 108

- O1. Record only. Pick.
- O2. Fold into this chart.

Pick O1. Reason: the lock. The approval covers the top-level library files. The other 97 include 54 emdash tests and about 20 workflow-script proofs whose pass state and cost nobody has measured here. Put the E2 numbers on the needs sheet as a new optional row.

## Pitfalls

- P1. Merge time. The leaf adds about 206s of sequential work (E4) to a parallel stage. By E10 the plan must paste the sorted `Done in` lines of a full `framework:verify` run, before and after.
- P2. Browser contention. Five more Chromium launches run beside the other browser suites in `framework:verify:core`. `page-measure.test.ts` carries 39 custom timeouts. I ran it only on a quiet machine. The leaf's proof should be a full `framework:verify`, not the script alone, and `akrogon flaky` should be read at the next merges.
- P3. Proof of the wiring. Passing output does not show the files ran. The check is the `Ran N tests across 16 files` line, or a planted failing assertion in one file that turns the script red.
- P4. `bun test --isolate` with no `--timeout` uses the 5s default. The slow files set their own timeouts and passed in E4, so add no flag.
- P5. Chromium comes from the machine's Playwright install (E5), not from `bun install`. Other verify suites already need it, so this adds no new prerequisite.
- P6. The leaf branch carries `package.json` only. Nothing under `issues/`.

## Questions for A

- Q1. Does the glob's self-admission of future files sit inside the approval (F2)?
- Q2. Does a new script name, blocking on the same files, sit inside the approval (F4)?
- Q3. Should the wider-class numbers (E2) go on the needs sheet as an optional row (F5)?
