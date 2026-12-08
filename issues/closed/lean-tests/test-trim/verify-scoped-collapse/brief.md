# Brief: verify-scoped-collapse

## What

Rewire what survived the cuts into flat area lanes, and add three locks so build, boot and browser tests and test growth cannot come back. `framework:verify:cheap` holds the objective checks plus a static wiring check, a 512 KB test-data size check, a proof-runner check, the K2 timeout check and the K3 test-growth check. `framework:verify` runs cheap, then `framework:verify:core`, which holds:
- one lane per area: `bun test` over `./`-prefixed folder prefixes or `./` file paths, with `--timeout=10000`, ignoring `**/*.spec.*`. The area roots of `verify-area-lanes` become lanes, and its serial scripts fold into their area's lane;
- each surviving custom runner as a direct member named for its area, run under `timeout`;
- `hooks:selftest` as one unsplit member.

No `--sequential` heavy member remains.

K1: the Bun test preload (`bunfig.toml` preload `.claude/hooks/tests/harness/spec-sandbox-preload.ts`) puts stub `astro`, `wrangler`, `workerd`, `playwright`, `chromium`, `vite` and `lighthouse` commands first on PATH, each exiting 1, and sets one flag. Under the flag the shared launchers (`browser-owner`, `startLocalEmDash`, `startProductionEmDash`, the kit copy under `dev-build-astro/test/emdash-kit/site` if it survives, and the astro build wrapper) refuse before any side effect. `run-verify-stages.ts` sets the same PATH and flag for custom runners, which the preload does not reach.

The wiring check replaces the wiring cases of `.claude/hooks/tests/verify-aliases.test.ts`. That file, trimmed to its staged-runner cases (`:1049-1120` on main), is the one surviving test file that holds them, and `verify-scope-gate` adds its cases there. `framework:rerun` reruns a `suite > (unnamed)` setup failure by its owning file (Tamdoma/tamdoma-framework#1015).

Consumes:
- from `cut-heavy-emdash`, `cut-heavy-astro-deploy`, `cut-heavy-satellite` and `cut-heavy-hooks-shared`, the surviving test files, custom runner commands, trimmed fixtures and any files over 512 KB reported with a waiting reader;
- from `verify-area-lanes`, the area scripts;
- from the leaves `verify-area-collapse` consumed, which land before the cut leaves, the same.

Supersedes `verify-area-collapse` (unstarted). The log-only scope gate is `verify-scope-gate`, which is blocked by this leaf.

## Why

Operator, 2026-12-06, verbatim (lean-tests forks/scoped-verify.md): "find the best possible solution to permamently getting rid of the testing slop that's been going on for too long. The consultants must find the permanent solution and make sure the tests no longer build up to this. No full rebuilds. The e2e tests happen only when we're doing something for the first time, and then the smaller tests keep the most crucial deterministic components safe."

Scoped-verify Taken Q3: `verify-area-collapse` is superseded by this leaf, which wires flat area lanes with no heavy chain, the K1-K3 locks and the #1015 rerun fix. Taken Q4: K1 refuses at the tool, K2 is one 10 s limit per case, K3 makes every rise in an area's test count carry a reason, and the correction moves K1 into the Bun test preload so it holds in every `bun test` run, seats included. Carried from `verify-area-collapse`: 236 scripts and a 1,260-line wiring test are edited for every test change (89 `package.json` commits in 30 days). Regrowth 2a adds the size and proof-runner brakes. #1015: an unnamed beforeAll failure makes the automatic merge retry exit before any rerun.

## Done-criteria

1. The new wiring check exits 1 on each of three scratch copies:
   - a tracked test file in no area lane or on-demand list;
   - a file in two;
   - a named kept spine (its fast stages after the cuts) that resolves to no executing lane.

   It exits 0 on the tree. It runs no tests.
2. No verify command carries `--pass-with-no-tests`, every root path starts with `./`, and parallel roots ignore `**/*.spec.*`. A root matching no file fails the run through Bun's own exit (a deliberate empty root is recorded). After the land, the door reads from this leaf's own land log that every root executed at least one non-skipped case (no seat runs a full verify, forks/seat-full-verify.md) (a matching file holding no test passes Bun, proof `zerofile`).
3. These still exist: `framework:verify`, `framework:verify:cheap`, `framework:verify:core`, `framework:rerun`, `hooks:typecheck`, `hooks:selftest` and `hooks:verify`. `rest-a..d`, `core-lane-a..c` and the `verify-area-lanes` serial scripts are gone. A scratch release build writes a consumer `framework:verify:cheap` without `test:stop-census` (recorded).
4. `framework:rerun` reruns one named failure from each of two area lanes. For a failure named `<suite> > (unnamed)` from a failing beforeAll, it reruns that suite's file instead of exiting 1. The unnamed case is shown red before the fix and green after (#1015).
5. The new size check exits 1 on a planted 600 KB data file under a test-data folder (`fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/`) outside `issues/`, and exits 0 on the tree.
   - Not counted: test source files (`*.test.*`, `*.spec.*` and other code files) and built or deployed assets (`renderers/`, site images, video).
   - The exception list holds the walk-control transcripts over 512 KB and the files the cut and spine leaves reported with a waiting reader, each with that reader, until lean-walk-control.
   - It also holds, as a permanent exception with no end date, the four technical-SEO link CSVs, each with its readers (technical-seo-cap correction): `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/all_inlinks.csv` and `all_outlinks.csv`, and `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/raw/all_inlinks.csv` and `all_outlinks.csv`.
6. The new proof-runner check exits 1 on a planted unreferenced `run-x-proof.ts`. It exits 0 for a `run-*-proof.ts` that a kept recording's stamp names as its capture command, or that a kept test imports (cut-rule D4 correction). Any other exception a surviving reader needs is named to the operator for decision before the check is enabled.
7. In the same diff, the `learnings/LESSONS.md` line pointing to `history/2026-12-04-rerun-unnamed-setup.md` is removed, and that history file ends with `Applied <date> by <file:line>: <what stops it>` (retires the #1015 lesson).
8. Every surviving test case that read a removed script name from `package.json` is edited to the new wiring or deleted, with one `Test-Change` line each.
9. Lane shape:
   - `framework:verify:core` holds no `--sequential` member. `core-lane-a..c`, `rest-a..d`, the `--sequential` `test:meta-content-coverage` and the `verify-area-lanes` serial scripts are regrouped into area lanes;
   - each area lane, each custom runner and `hooks:selftest` is a direct member of `framework:verify:core`, and each custom runner is named for its area;
   - area lanes use `./` folder prefixes, and no script uses a computed file list.
10. K1, on scratch tests under `bun test`:
   - each call spelling the cut leaves recorded is planted: `node node_modules/astro/bin/astro.mjs build`, `bun run build`, `npm run build`, `bunx astro build`, `wrangler dev` and an in-process browser launch through `browser-owner`. Each is shown refused, or named in the report as not covered, with K2 as its net;
   - each shared launcher refuses under the flag before any side effect, shown with a spawn spy, not by timeout: `startLocalEmDash` and `startProductionEmDash` (`kit/emdash/local-dev.ts:293`), the kit copy under `dev-build-astro/test/emdash-kit/site` if it survives, `browser-owner` and the astro build wrapper;
   - one custom runner started by `run-verify-stages.ts` sees the same stubs and flag.

   No seat runs a full verify. After the land, the door reads from this leaf's own land log that verify ran green with K1 active and that every root ran a non-skipped case. The scratch-run logs are in the report.
11. K2: every `bun test` lane carries `--timeout=10000`. Cheap exits 1 on a scratch copy whose `package.json` holds a `--timeout=` above 10000 or a `bun test` lane with no `--timeout=`, and exits 0 on the tree. A planted 11 s case turns its lane red. Cheap also exits 1 on a scratch copy holding a per-case timeout number above 10000 in a tracked test file (an 11 s case ending `}, 60000)`). Any such override left in a file no cut leaf owned is cut or reduced in this diff. K2 has no exception list. Every custom runner runs under `timeout`, and the report records each runner's limit.
12. K3: cheap compares each area's tracked test file count and test line count at `HEAD` with the merge base (`AKROGON_BASE`). A rise needs a reason file named for the leaf in the same diff, one file per leaf, so parallel leaves never conflict. A fall needs nothing, so a cut stays cut. Shown: exit 1 on a scratch copy with a rise and no reason file of its own, even when an older reason file exists, exit 0 on a scratch copy with a fall, a printed skip of the rise check when the base is unset, and exit 0 on the tree. The census runs over the source tree, and the stripped release's consumer cheap still passes (`release-drop.test.ts`).
13. A surviving test that fails on the tree under K1 or K2 is cut or reduced under the cut leaves' rule in this diff, with the only-catcher duty and a `Test-Change` line, and the report names the cut leaf that missed it.
