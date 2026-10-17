# Design: pages-replay

Moved here from shared-contracts at its handoff review (1a, 2026-10-16). It waits on recording-replay (handed off in shared-contracts) and on this chart's account-check fix ([whoami replacement](../../forks/whoami-replacement.md)). If that fix bumps the Pages pin, the 4.54.0 recordings are re-captured at the new pin first.
Criterion 5 is to be reworded like shared-contracts workers-replay and fleet-replay after their draft review (2026-10-16): every answer starts from the recording, and a test changes it inside the test to inject a fault or a deliberate break, never the recording files. File-writing calls take their content from the test world.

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

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The replay helper is machinery delivered by recording-replay (blocked-by). The offline world is an existing fixture helper. Changing where it gets its Wrangler answers is not new machinery.
- Wrangler is an outside stage. It replays the 2026-10-16 recordings while the Pages scripts and checks run real. No live call happens in this leaf.
- An existing test whose expectation changes only because a real answer replaces an invented one carries a `Test-Change:` trailer citing stub recordings 1a.
- Standing design allows hand-written negative inputs, and stub recordings 4a says an unrecorded argv fails. The offline world prints these failures today with no recording:
  - missing name on `deploy` and `versions upload`;
  - 10007 on `versions upload` and `versions deploy` for an absent Worker;
  - "Version ... not found" on `versions deploy` and `versions view`;
  - "has no deployments" for an existing Worker with zero deployments.
  The shim prints `token:<CLOUDFLARE_API_TOKEN>` on stderr so a test can prove redaction. Which of these stay is decided at the handoff review and named in criterion 5.

## Leaf architecture
Owned surfaces:
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/`: the generated `wrangler` bin's Wrangler answers come from the recordings. The world state (workers, versions, deployments, kill and liveness controls) and the REST preload stay. The `delete` branch goes.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/wrangler-shim.mjs`: answers come from the recordings. The four `pages ...` branches and the invented `whoami --json` JSON go.
- Production code is unchanged in this leaf (see the two flags below).

Consumers of the changed state:
- `assertWhoami` (preflight subroutine) parses `whoami --json` as JSON. Real 4.54.0 exits 1 with "Unknown argument: json". With replay, every non-dry Pages run halts in preflight until satellite-deploy-truth replaces the account check (its open fork `whoami-replacement`). This leaf cannot make criterion 3 pass before that change lands. Flagged for the handoff review as a blocker outside this chart.
- `readActiveDeployment` (`deploy-core.ts`) returns null only when the error text contains "no deployments". Real 4.54.0 answers 10007 "This Worker does not exist on your account" for an absent Worker. The pending record is written before the first `deploy --config`. So a crash between those two steps, followed by a rerun, now throws in reconcile instead of resetting. No existing test reaches this path, because every reconcile test seeds a Worker with a deployment first. Flagged for the handoff review: fix inside this leaf with a red-first test on the replayed 10007, or a separate report.
- `parseWranglerVersion` reads `4.54.0` from the recorded `--version` stdout. `uploadWorkerVersion` finds "Worker Version ID:" in the recorded `versions upload` stdout, and `deployedVersionId` finds "Current Version ID:" in the recorded `deploy` stdout.

Open for the plan:
- Correlated IDs. The world hands out version IDs and the recordings carry captured IDs (for example `1b473161-...`). Follow recording-replay's rule for matching the world's IDs to recorded output.
- The world's `kill_parent_after` control kills the parent after a named argv. It keeps working on replayed answers.
- Removing the shim's `pages ...` branches may leave `site-fixture.ts` helpers that only fed them. Those go too when they have no other caller.
