# Map C: library-tests (blind opening map)

Seat C, 2026-11-12. HEAD `b0af639281`. All runs below are mine, from repo root unless noted, `bun test --isolate`.

## Ground truth first

1. The 11-file claim checks out. `package.json` names only 5 of the 16 top-level `libraries/*.test.ts`: `landing-census` (in `test:landing-census`), `ranked-window` and `provider-ranking` (in `test:satellite-content`), `site-design` and `site-design-constraint` (in `test:homepage-design`). The other 11 appear in no script. Trap for readers: `test:homepage-design` does not run `homepage-design.test.ts`.
2. All 11 pass at HEAD together in the exact shape the leaf would add (one `bun test --isolate` call, 11 named files): 146 pass, 0 fail, 205s.
3. Per file: `page-measure` 142s (42 tests), `page-measure-runtime` 34s (5), `satellite-site-capture` 16s (8), `page-measure-lifecycle` 5.4s (4), `page-measure-full-id` 2.2s (3), and `tree-hash`, `build-record`, `homepage-design`, `static-http`, `chrome-copy`, `satellite-review-records` each under 0.11s (84 tests total).
4. `test:audit-satellite-network` today takes 80s wall, of which its `bun test` part is 0.7s (125 tests). The rest is `run-fixtures.ts`. Adding the 11 makes that one script roughly 285s.
5. Browser and network: the four `page-measure*` files and `satellite-site-capture` launch real headless Chromium through `page-measure.mjs` and blepsis, spawn child processes, use `XDG_RUNTIME_DIR` and `TMPDIR`, and serve pages on `127.0.0.1`. `static-http` only fetches its own local server. I saw no external network call and no required env beyond what the files set themselves (`CDP_BROWSER_BINARY`, `CHROME_PATH`, `BLEPSIS_*` are set and restored inside the tests).

## Forks

1. F1: ship all 11 as-is, or fix one flaky test first.
   - O1: Add all 11 unchanged.
   - O2: Narrow one assertion in `page-measure-runtime.test.ts` in the same leaf, then add all 11.
   - Pick O2. The file failed my first standalone run (4 pass, 1 fail, 34s), then passed a rerun and the combined run. The failing assertion is `expect(tmpPmEntries()).toEqual(before)`, where `tmpPmEntries` scans the shared `/tmp` for `page-measure-*` entries (line 39 of that file). Any other process using page-measure at the same moment breaks it. At merge, `framework:verify:core` runs its scripts with `--parallel`, next to other browser suites, so this failure mode is built in, not rare. What still catches the leak if that assertion goes: the same test's child script already asserts its own link and real dir are gone after `closeBrowser`. The `/tmp` sweep proves nothing extra about its own dirs. Under signpost 3a, a test that encodes the defect is changed with the fix. Excluding the whole file instead would leave the approved scope incomplete and needs a new operator row.
2. F2: name the files, or sweep the folder.
   - O1: List the 11 files by path in the script.
   - O2: Pass the `libraries/` directory to `bun test` (a glob in effect).
   - Pick O1. A directory argument recurses: `libraries/` holds 34 `*.test.ts` in total, 18 nested, including `browser-owner/` (already run in `framework:verify:cheap` with a 240s timeout) and `hosting-ledger/live.test.ts`. That sweep runs files nobody approved, which is a wider change to what blocks than the operator's yes covers, and runs some files twice. A top-level `*.test.ts` glob is narrower but auto-blocks every future file dropped in that folder with no operator row, which signpost 4a forbids. Named files also match house style: `test:satellite-content` and `test:homepage-design` already list library files by path. Cost of O1: the next new test file in that folder is forgotten the same way these were. See F5.
3. F3: home script.
   - O1: Append the 11 to `test:audit-satellite-network` (add the paths to its existing `bun test --isolate` call).
   - O2: New `test:shared-libraries` script added to `framework:verify:core`.
   - Pick O1. INTAKE.md names `test:audit-satellite-network`, and that exact text is what the operator approved. O2 names the contents better (`tree-hash`, `chrome-copy` are not satellite-audit tests) and keeps the audit script at 80s, but it deviates from the approved row and adds a part. If A judges the name mismatch worth it, that is a wording change to take back, not a silent swap. Either way the files land in `framework:verify:core` and run at merge only, since `issues/config.yaml` runs `framework:verify:cheap` per leaf and `framework:verify` at merge.
4. F4: move the 5 already-run files into the same place, or leave them.
   - Pick leave them. One home for all 16 reads better, but it edits `test:landing-census`, `test:satellite-content` and `test:homepage-design`, breaks their group-by-skill shape, and is outside the approved row ("files that no script runs"). No failure is fixed by moving a file that already runs.
5. F5: stop this recurring, or not.
   - O1: A guard check that fails when a top-level `libraries/*.test.ts` is named in no script.
   - O2: Record only.
   - Pick O2 for this chart. O1 is the only option that removes the class (signpost 1a), but it is a new blocking check, so under 4a it needs its own operator row. It is not in the approved scope. My ask to A: put O1 on the needs sheet as a separate row instead of widening this leaf.
6. F6: split fast files to per-leaf `cheap`, slow ones to merge.
   - Pick no split. Six files take under 0.11s each and would catch breakage per leaf, and the 2026-11-12 lesson in `learnings/LESSONS.md` is exactly a sibling test nobody ran. But the approval says merge through `framework:verify:core`, and blocking per leaf is a different change to what blocks. One home, as approved. Worth an operator row only if a second breakage of this shape shows up.
7. F7: the wider class (unrun `*.test.ts` across `.claude/`).
   - Pick stays recorded, out of this chart. There are 758 `*.test.ts` under `.claude/`. I could not reproduce A's count of about 108 unreached: counting only paths named in reachable `bun test` script text gives about 461 unreached, but that overcounts because many `run-fixtures.ts` runners spawn their own tests internally (for example most of `dev-build-emdash/test/`). So the true number needs a runner-aware census before anyone can scope it. Any sweep is also unapproved, and the unknown files have unknown pass, time and live-network behavior (`hosting-ledger/live.test.ts` is the warning shape). If the operator wants it, it starts as a census intake, not a wiring leaf.

## Pitfalls

1. P1: Merge time. The leaf adds about 205 sequential seconds to one script inside a `--parallel` core run, so merge wall time grows only if that script becomes the slowest, but CPU contention with the other browser suites in core (`test:motion-probe`, `test:playback-probe`, `test:port-parallel`) grows either way. Per `.claude/guides/testing.md`, the leaf's plan must paste the sorted `Done in` lines, and the merge owner records the new cost.
2. P2: Shared-machine state in the `page-measure*` files. Beyond the `/tmp` scan in F1, `page-measure-lifecycle.test.ts` and `page-measure.test.ts` scan `ps` output. These pass standalone and in my combined run, but concurrent browser work is their natural environment at merge. First merge runs deserve a flake watch, and a flake there should be fixed as hermeticity (assert only on state the test created), not retried away.
3. P3: Do not add `--parallel` or raise the page-measure files into `hooks:selftest` style flags to buy the time back. File-level parallelism multiplies P2. The files also carry their own per-test timeouts (up to 180s), and two `page-measure` tests genuinely wait out 30s plus timeouts. Cutting those waits is only legal under the cheaper-proof rule in `testing.md`: name a cheaper test and show it failing on a planted defect. Nothing current proves the timeout behavior more cheaply, so pay the 205s at merge.
4. P4: Working directory sensitivity. `chrome-copy.test.ts` builds its schema path from `process.cwd()`. Package scripts run from repo root, so it passes there. It fails with ENOENT when run from any other directory (I proved this by accident). Not a leaf blocker, but nobody should "verify" the leaf by running bun test from inside `libraries/`.
5. P5: Path form matters. `bun test` needs the `./` prefix used by every existing script. Without it, bun treats the paths as name filters and reports zero matching files with exit 1. The leaf's proof should show 146 tests ran, not just a green exit.
6. P6: Renames rot silently. With O1 in F2, renaming or deleting a listed file makes `bun test` fail loudly on a missing path, which is good. Renaming a library so a new test file appears under a new name fails silently (nothing runs it). That is F5's row.

## Anything else I would ask

1. Q1 (for A): F5's guard as a needs-sheet row: one check, named files only for this one folder, so the class dies without a glob deciding what blocks.
2. Q2 (for A): Is 205s at merge acceptable as-is, or do you want the two 30s timeout-wait tests and the 31s launch-failure test named in the leaf as the cost, with any cut following the cheaper-proof rule in a later leaf? My pick: name them, cut nothing now.
3. Q3 (for the leaf proof): run the edited script once at the leaf (`bun run test:audit-satellite-network`, expect the 11 extra files and about 285s), and once more while another browser suite runs, to show F1's fix holds under the parallel condition that broke it.
