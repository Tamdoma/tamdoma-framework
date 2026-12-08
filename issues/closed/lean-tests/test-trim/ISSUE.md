# Issue: test-trim

- [deploy-cause-fixes](deploy-cause-fixes/brief.md): Land the three committed flaky-cause fixes of the retired deploy-test-audit.
- [site-build-trim-1](site-build-trim-1/brief.md): site-build tests, part 1 (started before the re-cut by function; kept).
- site-build-trim-2: retired 2026-12-06 (failed at implement, zero commits: its 60-minute cap expired during the repo pause). Its 14 unjudged files are `site-build-trim-area`'s under criterion 1, with their criterion 5 sweep: [Required scope for site-build-trim-rest](../../../chart/lean-tests/retired/site-build-trim-2/implementation/report.md).
- [satellite-content-trim-area](satellite-content-trim-area/brief.md): satellite-content tests (38 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [deploy-trim-area](deploy-trim-area/brief.md): deploy tests (66 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [site-build-trim-area](site-build-trim-area/brief.md): site-build tests (60 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [hook-cli-trim-area](hook-cli-trim-area/brief.md): hook-cli tests (99 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [hook-lane-trim-area](hook-lane-trim-area/brief.md): hook-lane tests (49 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [shared-workflow-trim-area](shared-workflow-trim-area/brief.md): shared-workflow tests (95 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [satellite-plan-trim-area](satellite-plan-trim-area/brief.md): satellite-plan tests (57 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [satellite-chain-trim-area](satellite-chain-trim-area/brief.md): satellite-chain tests (38 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [satellite-render-trim-area](satellite-render-trim-area/brief.md): satellite-render tests (80 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [emdash-trim-area](emdash-trim-area/brief.md): emdash tests (97 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [n1-released-trim-area](n1-released-trim-area/brief.md): n1-released tests (12 files), one leaf by function under the 2026-12-05 keep rule, no time cap.
- [hook-guard-trim-area](hook-guard-trim-area/brief.md): hook-guard tests (69 files), one leaf by function under the 2026-12-05 keep rule, carrying the retired hook-guard-test-audit's two commits; eight files left to lean-check-classes.
- [heavy-out](heavy-out/brief.md): take every build, boot and browser test and runner out of the merge run at once, without deleting them, right after verify-area-lanes lands (forks/cut-order.md).
- slow-case-cut-landed, slow-case-cut-emdash, slow-case-cut-satellite: retired 2026-12-06 (lean-tests forks/scoped-verify.md Taken Q3), re-cut as the cut-heavy leaves below.
- [cut-heavy-hooks-shared](cut-heavy-hooks-shared/brief.md): delete every build, boot or browser test and every case or runner of 5 s or more in hooks, `_shared`, test-verify, design-impeccable, factory-update and lens connector; goes first.
- [cut-heavy-astro-deploy](cut-heavy-astro-deploy/brief.md): the same cut for dev-build-astro and dev-cf-workers-deploy, after hooks-shared.
- [cut-heavy-emdash](cut-heavy-emdash/brief.md): the same cut for dev-build-emdash, emdash spine included, after verify-area-lanes.
- [cut-heavy-satellite](cut-heavy-satellite/brief.md): the same cut for the satellite render, network, audit and plan skills, after hooks-shared, emdash and the satellite trims.
- [verify-area-lanes](verify-area-lanes/brief.md): Split the emdash and satellite-network verify scripts into area lanes and the heavy chain, timed before and after (supersedes verify-lane-split).
- verify-area-collapse: superseded 2026-12-06 by verify-scoped-collapse (lean-tests forks/scoped-verify.md Taken Q3).
- [verify-scoped-collapse](verify-scoped-collapse/brief.md): flat area lanes with no heavy chain, the K1 tool refusal, K2 10 s case limit and K3 test-count lock, and the #1015 rerun fix.
- [verify-scope-gate](verify-scope-gate/brief.md): a log-only gate that records which area lanes a merge could skip, skipping nothing.

Superseded 2026-12-05 (lean-tests lane-shape Q1 (a)): `verify-lane-split` and `verify-collapse` named in the briefs above read as `verify-area-lanes` and `verify-area-collapse`; a leaf that deletes a test file named in a serial script removes that path in the same diff.

Read as (lean-tests forks/seat-full-verify.md Taken, 2026-12-06): a seat never runs a full `framework:verify` or `framework:verify:core`. A criterion asking for a full run, core or whole-verify wall time, or a before/after full pair is met by land runs (the latest green land matching the leaf's base, and the leaf's own land), read by the door after the land. In the seat, run each needed script alone, one at a time.

Also read as (lean-tests forks/seat-full-verify.md correction, 2026-12-06): no seat starts a CPU load generator (busy loops, `stress`, hog processes in a scope) to force contention. A leak ran 6 hogs at about 83% CPU each for 3h26m (watch t1xw, hook-lane-trim-area seat). To force CPU scarcity for a flaky-cause proof, the seat limits the test's own run instead: `systemd-run --user --scope -p CPUQuota=<n>% -- <one test file>` inside `akrogon run-check`, with a `timeout`, so nothing outlives the run.

Also read as (lean-tests forks/seat-full-verify.md correction, 2026-12-06): a seat runs only the test files it changes or that read what it changes, named one by one, one command at a time, with at most 4 workers (`--parallel=4` or less). A whole area root or lane (for example `bun test ./.claude/skills/dev-render-satellite/test/`) counts as a full run, so the seat never runs one. Two test commands never run at once in one seat. A proof that needs a whole lane is read from the land log by the door.

heavy-out reads as (lean-tests forks/cut-order.md correction, 2026-12-06): no blocker. Do every area outside emdash and satellite-network first. Take the emdash and satellite-network heavy files out only after verify-area-lanes has landed, rebased onto it. Do not enter merge before verify-area-lanes has landed.
- Reads as (2026-12-07, operator "fixed without lifecycle"): the remaining test-trim leaves run implement then merge, with no plan or review pass. Order and merge holds are in chart/lean-tests/forks/cut-order.md (correction 2026-12-07).
- [blueprint-walk](blueprint-walk/brief.md): one table-driven essentials walk per blueprint, with the driver plus the website and satellite rows (blocked by verify-scoped-collapse).
- [blueprint-walk-rows](blueprint-walk-rows/brief.md): the other blueprints as data rows (blocked by blueprint-walk).
- Reads as (2026-12-07, blueprint-essentials Taken Q4 and cut-order correction): verify-scoped-collapse also (1) takes the four reduced spines (schema, csp, composition, media-intake) off `verify-on-demand.txt` and wires them into merge verify, and (2) adds the three factory-update paths (`admin-factory-update/test/run-fixtures.ts`, `root-lock.fixtures.ts`, `root-lock-staged.fixtures.ts`) to its K1 proof list.
