# Brief: verify-area-collapse

## What

Rewire what survived into area lanes. `framework:verify:cheap` holds the objective checks plus a new static wiring check, a 512 KB test-data size check and a proof-runner check. `framework:verify` runs cheap, then `framework:verify:core`, which holds:
- one light root per area: `bun test` over `./`-prefixed folder prefixes or `./` file paths, ignoring `**/*.spec.*`;
- the heavy chain from `verify-area-lanes`, extended to every area: the one `--sequential` member, whose direct children are one serial script per area, holding that area's surviving tests that start a browser, a server or a build (chosen by script), one test at a time;
- each surviving custom runner as a direct member named for its area, not in a shared list;
- `hooks:selftest` as one unsplit member; surviving hook tests that start a server (for example `client-handover.test.ts`, `port-contract.test.ts`) move to a hooks serial script in the heavy chain, and its ignore list changes only for those files and the replaced wiring test;
- the renderer sweep gate.

The wiring check replaces `verify-aliases.test.ts` and keeps its staged-runner cases. `framework:rerun` reruns a `suite > (unnamed)` setup failure by its owning file (Tamdoma/tamdoma-framework#1015).

Consumes:
- from `verify-pin-unlock`, the on-demand list;
- from `renderer-sweep-trigger`, the sweep gate;
- from `seo-planning-spine-trim`, `client-voice-spine-trim`, `backlink-spine-trim`, `site-build-spine-trim`, `satellite-spine-trim`, `walk-replay-fixture-trim` and `technical-seo-spine`, the trimmed spines, their kept entries and trimmed fixtures;
- from `scripted-class-cut`, `emdash-test-audit`, `satellite-chain-test-audit`, `satellite-render-test-audit`, `satellite-plan-test-audit`, `satellite-content-test-audit`, `site-build-test-audit` and `hook-guard-test-audit`, the surviving test files, custom runner commands, trimmed fixtures and any files over 512 KB reported with a waiting reader;
- from `deploy-cause-fixes` and every `*-trim-*` leaf of `test-trim`, the same;
- from `verify-area-lanes`, the area scripts and the heavy chain, kept as split.

Supersedes `verify-collapse` (unstarted).

## Why

Supersedes `verify-collapse`. Lane-shape 2026-12-05 Q1 (a): the operator chose V3 (verify-input-cache), which keys each direct child of the core stage and of the one `--sequential` member inside it. A few folder roots, one serial group or one runner list would be single keys that re-run on most lands. Today 236 scripts and a 1,260-line wiring test must be edited for every test change (89 `package.json` commits in 30 days). Wiring 1a puts one collapse last so it rewires only what survives. Regrowth 2a adds the size and proof-runner brakes. #1015: an unnamed beforeAll failure makes the automatic merge retry exit before any rerun.

## Done-criteria

1. The new wiring check exits 1 on each of four scratch copies:
   - a tracked test file in no area lane or on-demand list;
   - a file in two;
   - a named kept end-to-end entry that resolves to no executing lane or custom command;
   - a file the heavy-test rule flags sitting in a light root.

   It exits 0 on the tree. It runs no tests.
2. No verify command carries `--pass-with-no-tests`, every root path starts with `./`, and parallel roots ignore `**/*.spec.*`. A root matching no file fails the run through Bun's own exit (a deliberate empty root is recorded). The report records, from one full run, that every root executed at least one non-skipped case (a matching file holding no test passes Bun, proof `zerofile`).
3. These still exist: `framework:verify`, `framework:verify:cheap`, `framework:verify:core`, `framework:rerun`, `hooks:typecheck`, `hooks:selftest` and `hooks:verify`. `rest-a..d` and `core-lane-a..c` are gone. A scratch release build writes a consumer `framework:verify:cheap` without `test:stop-census` (recorded).
4. `framework:rerun` reruns one named failure from a light area root and one from a serial area script. For a failure named `<suite> > (unnamed)` from a failing beforeAll, it reruns that suite's file instead of exiting 1. The unnamed case is shown red before the fix and green after (#1015).
5. The new size check exits 1 on a planted 600 KB data file under a test-data folder (`fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/`) outside `issues/`, and exits 0 on the tree.
   - Not counted: test source files (`*.test.*`, `*.spec.*` and other code files) and built or deployed assets (`renderers/`, site images, video).
   - The exception list holds only the walk-control transcripts over 512 KB and the files the cut and spine leaves reported with a waiting reader, each with that reader, until lean-walk-control (N1 is closed).
6. The new proof-runner check exits 1 on a planted unreferenced `run-x-proof.ts`. It exits 0 for a `run-*-proof.ts` that a kept recording's stamp names as its capture command, or that a kept test imports (cut-rule D4 correction). Any other exception a surviving reader needs is named to the operator for decision before the check is enabled.
7. In the same diff, the `learnings/LESSONS.md` line pointing to `history/2026-12-04-rerun-unnamed-setup.md` is removed, and that history file ends with `Applied <date> by <file:line>: <what stops it>` (retires the #1015 lesson).
8. Every surviving test case that read a removed script name from `package.json` is edited to the new wiring or deleted, with one `Test-Change` line each (B C3).
9. Lane shape:
   - `framework:verify:core` holds exactly one `--sequential` member, the heavy chain; `core-lane-a..c`, `rest-a..d` and the `--sequential` `test:meta-content-coverage` are regrouped into area lanes;
   - the chain's direct children are one serial script per area that has surviving browser, server or build tests, each running one test at a time (no `--parallel` above 1);
   - each light area root, each custom runner and `hooks:selftest` is a direct member of `framework:verify:core`, and each custom runner is named for its area;
   - light roots use `./` folder prefixes; no script uses a computed file list.
