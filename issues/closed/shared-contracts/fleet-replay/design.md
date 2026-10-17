# Design: fleet-replay

## Binding decisions, verbatim
Source chart: issues/chart/shared-contracts (CHART.md, INTAKE.md, no GitHub identity). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from the fork dates (2026-10-10, 2026-10-16), and the plan locates each place by function name.

Exclusions for this leaf: stub recordings 3a (no Pages pin move) constrains the Pages wiring in satellite-deploy-truth (handoff review 1a). The capture command and helper (capture plan 1a, 3a) belong to recording-replay. In 4a, the Pages seam `delete` belongs to that Pages wiring. The export sequence waits for emdash-fleet-snapshot, as 4a says.

### Fork: stub recordings (issues/chart/shared-contracts/forks/stub-recordings.md)

#### Taken
2026-10-10, operator: "1a | 2a - Keep in mind we're gonna move to CFCLI very soon. Look it up online. It's just been released reently. So this is just temporary until we fix everything, but make sure it works. | 3a | 4a | 5a"

1. 1a: recordings sit beside each pin file, `<skill>/data/recordings/<tool>-<pin>/<case>/`. A case holds argv, scenario preconditions and relevant non-secret invocation context, exit code, stdout, stderr, files written, and meta (capture date, capture command, identity label, normalization, and the delegated Wrangler version when the tool delegates). Cases are selected by argv plus declared scenario, so one export argv has separate success and FTS5-refusal cases. Captured streams and files are sanitized before commit: no secrets, presigned URLs or private data, disposable synthetic data only, consumed structure and correlated IDs preserved. Each pin file maps to its own directory: Pages `wrangler-version.txt`, Workers `wrangler-version.txt` and `wrangler-emdash-version.txt`. The layout is keyed by tool name, so a later `cf` pin uses the same layout, replay helper and pin check. One shared replay helper in `_shared` serves both deploy skills and replaces the Workers Bun.spawn `{}` fake. Blocking findings: `recording-pin-stale`, `recording-missing`, and production code importing a recordings path. Foreclosed: 1b shared corpus under the Pages seam.
2. 2a: admin-emdash-fleet asserts `dev-cf-workers-deploy/data/wrangler-emdash-version.txt` before the first Wrangler call in each project root the runner executes in, including the restored worktree in run-restore-drill.ts:338-339, and reads that pin's recordings. The operator treats this as temporary until the move to `cf`, and it must work now: the Wrangler cases are captured live before handoff. Foreclosed: 2b record each consumer's version.
4. 4a: done means every Wrangler argv a production caller issues and a fake answers today has recordings for its success case and each reported failure case. That includes the fleet `d1 create`, `d1 execute --remote --file ... --yes` and `d1 delete` (run-restore-drill.ts:216, faked at restore-drill.test.ts:150-160) now, and the export sequence once emdash-fleet-snapshot settles it. Fake branches with no production caller, such as `delete` in the Pages seam (offline-cloudflare/index.ts:219-226), are removed, not recorded. REST answers in the fetch preload are excluded under systemic structure 3a. Unrecorded argv fails. Foreclosed: 4b first cases only.
5. 5a: a failed owning live test opens a finding at that chart. Re-capture is one repair, run by the operator, and replaces a recording only when the new real answer differs. Foreclosed: 5b automatic re-record.
Binding: replay preserves exit codes exactly, and callers decide delete success by read-back, not exit code, since `cf` reports exit 0 on an aborted delete.

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 3 only
3. 3a: real reports choose test conditions; fakes of version-pinned outside tools replay recorded real answers keyed to the pin and re-recorded on a bump. Binding: what a recording cannot prove gets a real test at its owning chart. Foreclosed: 3b scenarios only, 3c recordings for every fixture.

### Fork: systems review (issues/chart/shared-contracts/forks/systems-review.md), item 1 only
1. 1a: the recordings and their one capture run go ahead now; the file-check parts stop here. Reason: no slot disputes the recordings, and they stop tests passing on invented answers. Binding: the recordings keep their strict `recording-missing` check, since commands run exactly as written; the capture run still needs its own operator approval with the needs sheet, the recorded grant and the restricted token (capture plan 2a, pending, owner operator). Foreclosed: 1b pause the whole chart.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The replay helper is machinery delivered by recording-replay (blocked-by). The fleet `fakeRunner` test helper and the restore drill's world are existing fixture helpers. Pointing them at recordings is not new machinery.
- Wrangler is an outside stage. It replays the 2026-10-16 recordings while the fleet scripts, `export-tool.py` and checks run real. No live call happens in this leaf.
- Criterion 1 is new behavior with one deliberate break. Criteria 3 and 4 are existing behavior shown on real answers. An existing test whose expectation changes only because a real answer replaces a typed one carries a `Test-Change:` trailer citing stub recordings 2a or 4a.
- Standing design allows hand-written negative inputs, and stub recordings 4a says an unrecorded argv fails. Handoff review 2026-10-16 and the draft review: every answer starts from the recording, and a test changes it in the test to inject a fault or a deliberate break (criterion 5). The existing fault cases stay as such injections: the restore drill's `r2 bucket create` invalid-name failure, the corrupted download and the non-halt error in `backup-store.test.ts`, and the secret-bearing export output in `restore-drill.test.ts`. (A,B)

## Leaf architecture
Owned surfaces:
- Fleet entrypoints that build a runner with `createWranglerRunner`: run-setup, run-register, backup-site, run-restore-drill (including the `deployRunner(worktree)` factory), health-site, run-watch-install, run-alert-test, write-heartbeat and write-health-heartbeat. The pin check uses `assertWranglerVersion` from the Workers runner library with the content of `wrangler-emdash-version.txt`. It runs once per project root before the first Wrangler call in that root.
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` and the tests' `respond` worlds: Wrangler answers come from the `emdash/` recordings. World state (buckets, D1, KV, objects, knobs such as a stubborn D1 delete) stays, and it supplies the content of file-writing calls: the backup manifest, the export SQL with the real media columns and the object bytes. Exit codes and streams come from the recordings. The recorded `p3-d1-export` SQL and `p3-r2-object-get` bytes are synthetic capture data and are not used as backup content. (A,B)

Consumers of the changed state:
- `assertWranglerVersion` (Workers runner library) is reusable as is. It halts `WRANGLER_NOT_INSTALLED` when the project-local binary is missing and `WRANGLER_VERSION_MISMATCH` on a different version. It reads `4.143.1` from the recorded `--version` stdout.
- `proveLock` (run-setup) already decides the lock proof from the get read-back, and its comment says the delete output proves nothing under a lock. `objectAbsent` (run-restore-drill) counts absence only on a not-found get, matched by `NOT_FOUND` (`backup-store.ts`), and the recorded stderr "The specified key does not exist." matches it. Both are reusable as is under the Binding.
- `parseLockRules` and `parseLifecycleRules` (Workers `r2-lifecycle.ts`) match the recorded configured lists (`backups-30d`, prefix `sites/`, "after 30 days"; `expire-31d`, prefix `sites/`, "Expire objects after 31 days"). They skip the default multipart abort rule on a new bucket (report S2).
- The backup bookmark read: the recorded `d1 time-travel info --json` prints pure JSON `{"bookmark": ...}`, which the backup test already uses.
- `r2 bucket info --json` reports `object_count` as a string (report S3). The health message embeds the raw text and does not parse it.
- dev-build-emdash `run-upgrade.ts` uses the same runner and fakes `d1 time-travel info` and `d1 export` with typed text. It is outside this leaf, filed as Tamdoma/tamdoma-framework#275 (handoff review 5a).

Report findings that touch this leaf:
- F5 not reproduced. Both FK-order files answered "no such table: main.media_folders: SQLITE_ERROR" with exit 1, not `{"D1_RESET_DO":true}`. No code under `.claude/` matches `D1_RESET_DO`. The name appears only in chart records (emdash-cms operations fork, emdash-fleet-backup draft brief). The restore drill maps any `d1 execute` failure to `EMDASH_RESOURCE_CREATE_FAILED`, and `export-tool.py` reorders tables before execute. So nothing in code needs remapping, and criterion 3 replays the real answer.

Open for the plan:
- Where the per-root pin check sits: inside each entrypoint, or in one fleet runner factory that every entrypoint and the worktree `deployRunner` use.
- `r2 object get --file` on an absent key exits 1 and leaves a 0-byte file (report S4). The replay writes no file for that case unless the case records one. Callers must not read the file after a failed get.
