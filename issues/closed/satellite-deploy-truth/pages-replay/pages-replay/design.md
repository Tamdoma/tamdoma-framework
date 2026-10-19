# Design: pages-replay

## Binding decisions, verbatim

Source chart: issues/chart/shared-contracts (CHART.md, INTAKE.md, no GitHub identity). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from the fork dates (2026-10-10, 2026-10-16), and the plan locates each place by function name.

Exclusions for this leaf: stub recordings 2a (the fleet pin assert) belongs to fleet-replay. The capture command and helper (capture plan 1a, 3a) belong to recording-replay. In 4a, the fleet `d1` argv belong to fleet-replay.

### Fork: stub recordings (issues/chart/shared-contracts/forks/stub-recordings.md)

#### Taken
2026-10-10, operator: "1a | 2a - Keep in mind we're gonna move to CFCLI very soon. Look it up online. It's just been released reently. So this is just temporary until we fix everything, but make sure it works. | 3a | 4a | 5a"

1. 1a: recordings sit beside each pin file, `<skill>/data/recordings/<tool>-<pin>/<case>/`. A case holds argv, scenario preconditions and relevant non-secret invocation context, exit code, stdout, stderr, files written, and meta (capture date, capture command, identity label, normalization, and the delegated Wrangler version when the tool delegates). Cases are selected by argv plus declared scenario, so one export argv has separate success and FTS5-refusal cases. Captured streams and files are sanitized before commit: no secrets, presigned URLs or private data, disposable synthetic data only, consumed structure and correlated IDs preserved. Each pin file maps to its own directory: Pages `wrangler-version.txt`, Workers `wrangler-version.txt` and `wrangler-emdash-version.txt`. The layout is keyed by tool name, so a later `cf` pin uses the same layout, replay helper and pin check. One shared replay helper in `_shared` serves both deploy skills and replaces the Workers Bun.spawn `{}` fake. Blocking findings: `recording-pin-stale`, `recording-missing`, and production code importing a recordings path. Foreclosed: 1b shared corpus under the Pages seam.
3. 3a: this fork does not move the Pages pin. A Pages version bump and the move to `cf` are separate decisions, each with its own live test. Foreclosed: 3b switch first.
4. 4a: done means every Wrangler argv a production caller issues and a fake answers today has recordings for its success case and each reported failure case. That includes the fleet `d1 create`, `d1 execute --remote --file ... --yes` and `d1 delete` (run-restore-drill.ts:216, faked at restore-drill.test.ts:150-160) now, and the export sequence once emdash-fleet-snapshot settles it. Fake branches with no production caller, such as `delete` in the Pages seam (offline-cloudflare/index.ts:219-226), are removed, not recorded. REST answers in the fetch preload are excluded under systemic structure 3a. Unrecorded argv fails. Foreclosed: 4b first cases only.
5. 5a: a failed owning live test opens a finding at that chart. Re-capture is one repair, run by the operator, and replaces a recording only when the new real answer differs. Foreclosed: 5b automatic re-record.
Binding: replay preserves exit codes exactly, and callers decide delete success by read-back, not exit code, since `cf` reports exit 0 on an aborted delete.

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 3 only
3. 3a: real reports choose test conditions; fakes of version-pinned outside tools replay recorded real answers keyed to the pin and re-recorded on a bump. Binding: what a recording cannot prove gets a real test at its owning chart. Foreclosed: 3b scenarios only, 3c recordings for every fixture.

### Fork: systems review (issues/chart/shared-contracts/forks/systems-review.md), item 1 only
1. 1a: the recordings and their one capture run go ahead now; the file-check parts stop here. Reason: no slot disputes the recordings, and they stop tests passing on invented answers. Binding: the recordings keep their strict `recording-missing` check, since commands run exactly as written; the capture run still needs its own operator approval with the needs sheet, the recorded grant and the restricted token (capture plan 2a, pending, owner operator). Foreclosed: 1b pause the whole chart.

### Other satellite-deploy-truth decisions
Excluded: owned by the sibling leaves account-access, dilutor-liveness, url-serving.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Moved here from shared-contracts at its handoff review (1a, 2026-10-16). recording-replay is closed, so the helper and recordings are on main. account-access removes the only whoami caller, so no recording is re-captured.
- Wrangler is an outside stage. It replays the 2026-10-16 recordings while the Pages scripts and checks run real. No live call happens in this leaf (`proofs` holds the capture record).
- An existing test whose expectation changes only because a real answer replaces an invented one carries a `Test-Change:` trailer citing stub recordings 1a.
- The offline world's invented failures (missing name on `deploy` and `versions upload`, 10007 on `versions upload` and `versions deploy`, "Version ... not found", "has no deployments" for an existing Worker) are derived inside the test from a recording when a test still needs them, and dropped otherwise (A's pick in autopilot).
- Criterion 3 is a proven product bug: its red-first reproduction is the leaf's one added test.

## Leaf architecture
Owned surfaces:
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/`: the generated `wrangler` bin's answers come from the recordings. World state (workers, versions, deployments, kill and liveness controls) and the REST preload stay. The `whoami` and `delete` branches go.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/wrangler-shim.mjs`: answers come from the recordings. The `whoami` and four `pages ...` branches go.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` `readActiveDeployment` only: recognize the recorded 10007 absent-Worker answer.
- `site-fixture.ts` helpers that only fed removed branches go when they have no other caller.

Literal interfaces: `parseWranglerVersion` reads `4.54.0` from the recorded `--version` stdout. `uploadWorkerVersion` finds "Worker Version ID:" in the recorded `versions upload` stdout, and `deployedVersionId` finds "Current Version ID:" in the recorded `deploy` stdout.

States and their consumers: none new.

Exclusions: the Pages pin, the `cf` move, REST answers, Workers and fleet replays (other shared-contracts leaves), the account check (account-access).

Dependencies: account-access.

Open for the plan:
- Correlated IDs. The world hands out version IDs and the recordings carry captured IDs, and production writes a random `attempt_id` (`.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:517`) that reconcile compares with the recorded `versions view` tag (`:675`). The test-side correlation supplies deterministic attempt tag and timestamp inputs alongside version and deployment IDs, keeps successful recorded streams verbatim and the pending record a real write. The kill-after-activation case (`test/redeploy-reconcile.test.ts:182`) still finishes on rerun without a second upload or deploy, and an unrelated active version is still refused. Production is not patched to recognize captured IDs. (A,B F7)
- The world's `kill_parent_after` control keeps working on replayed answers.
