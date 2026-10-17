# Design: workers-replay

## Binding decisions, verbatim
Source chart: issues/chart/shared-contracts (CHART.md, INTAKE.md, no GitHub identity). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from the fork dates (2026-10-10, 2026-10-16), and the plan locates each place by function name.

Exclusions for this leaf: stub recordings 2a (the fleet pin assert) belongs to fleet-replay. 3a (no Pages pin move) constrains the Pages wiring, which moved to satellite-deploy-truth (handoff review 1a). The capture command and helper (capture plan 1a, 3a) belong to recording-replay. In 4a, the fleet `d1` argv belong to fleet-replay and the Pages seam `delete` to the Pages wiring.

### Fork: stub recordings (issues/chart/shared-contracts/forks/stub-recordings.md)

#### Taken
2026-10-10, operator: "1a | 2a - Keep in mind we're gonna move to CFCLI very soon. Look it up online. It's just been released reently. So this is just temporary until we fix everything, but make sure it works. | 3a | 4a | 5a"

1. 1a: recordings sit beside each pin file, `<skill>/data/recordings/<tool>-<pin>/<case>/`. A case holds argv, scenario preconditions and relevant non-secret invocation context, exit code, stdout, stderr, files written, and meta (capture date, capture command, identity label, normalization, and the delegated Wrangler version when the tool delegates). Cases are selected by argv plus declared scenario, so one export argv has separate success and FTS5-refusal cases. Captured streams and files are sanitized before commit: no secrets, presigned URLs or private data, disposable synthetic data only, consumed structure and correlated IDs preserved. Each pin file maps to its own directory: Pages `wrangler-version.txt`, Workers `wrangler-version.txt` and `wrangler-emdash-version.txt`. The layout is keyed by tool name, so a later `cf` pin uses the same layout, replay helper and pin check. One shared replay helper in `_shared` serves both deploy skills and replaces the Workers Bun.spawn `{}` fake. Blocking findings: `recording-pin-stale`, `recording-missing`, and production code importing a recordings path. Foreclosed: 1b shared corpus under the Pages seam.
4. 4a: done means every Wrangler argv a production caller issues and a fake answers today has recordings for its success case and each reported failure case. That includes the fleet `d1 create`, `d1 execute --remote --file ... --yes` and `d1 delete` (run-restore-drill.ts:216, faked at restore-drill.test.ts:150-160) now, and the export sequence once emdash-fleet-snapshot settles it. Fake branches with no production caller, such as `delete` in the Pages seam (offline-cloudflare/index.ts:219-226), are removed, not recorded. REST answers in the fetch preload are excluded under systemic structure 3a. Unrecorded argv fails. Foreclosed: 4b first cases only.
5. 5a: a failed owning live test opens a finding at that chart. Re-capture is one repair, run by the operator, and replaces a recording only when the new real answer differs. Foreclosed: 5b automatic re-record.
Binding: replay preserves exit codes exactly, and callers decide delete success by read-back, not exit code, since `cf` reports exit 0 on an aborted delete.

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 3 only
3. 3a: real reports choose test conditions; fakes of version-pinned outside tools replay recorded real answers keyed to the pin and re-recorded on a bump. Binding: what a recording cannot prove gets a real test at its owning chart. Foreclosed: 3b scenarios only, 3c recordings for every fixture.

### Fork: systems review (issues/chart/shared-contracts/forks/systems-review.md), item 1 only
1. 1a: the recordings and their one capture run go ahead now; the file-check parts stop here. Reason: no slot disputes the recordings, and they stop tests passing on invented answers. Binding: the recordings keep their strict `recording-missing` check, since commands run exactly as written; the capture run still needs its own operator approval with the needs sheet, the recorded grant and the restricted token (capture plan 2a, pending, owner operator). Foreclosed: 1b pause the whole chart.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The replay helper is machinery delivered by recording-replay (blocked-by). This leaf builds no machinery. It points the existing Workers tests at the helper.
- Wrangler is an outside stage. Its answers replay output recorded from one real run (2026-10-16), and the Workers scripts, runner and checks run real. No live call happens in this leaf.
- Criteria 2 to 4 are existing behavior now shown on real answers. Each has one deliberate break. An existing test whose expectation changes only because a real answer replaces `{}` carries a `Test-Change:` trailer citing stub recordings 1a.
- Standing design allows hand-written negative and edge inputs. Stub recordings 4a says an unrecorded argv fails. Handoff review 2026-10-16 and the draft review: every answer starts from the recording, and a test changes it in the test to inject a fault or a deliberate break (criterion 5). Today's version mismatch (`wrangler 0.0.1`) and secret echo become such injections. The go-live custom-domain attach and its "attach rejected" failure stay typed, labelled as unrecorded (3a). (A,B,C)
- A test's injected answer is matched before the helper in the spawn dispatcher. The secret redaction case echoes the live stdin value it received, not the recorded placeholder, so the proof cannot pass on the recording alone. `secret put` for any configured name selects `p3-secret-put` through the helper's secret-name position. (A,B,C)

## Leaf architecture
Owned surfaces:
- Workers test spawn fakes in `.claude/skills/dev-cf-workers-deploy/test/`: `installWranglerDeploySuccess`, `installWranglerDeployFailure`, the spawn part of `installLiveBringUpStubs`, the Wrangler half of `installUploadSpawnStub`, and the EmDash profile `installSpawnStub` where it answers Wrangler argv. Non-Wrangler spawns (git through the captured real spawn, openssl, build commands) keep their current handling.
- Production code is unchanged. These parse points were checked against the recordings and match:
  - `translateAllocationFailure` maps code 10000, and the recorded denial's stderr contains `[code: 10000]`.
  - `parseDryRunGzipSize` matched the recorded dry run (report S11).
  - `parseLifecycleRules` skips "Default Multipart Abort Rule" (its action is "Abort incomplete multipart uploads after 7 days") and finds `expire-30d` with prefix `(all prefixes)` in the configured list.
  - `parseWranglerVersion` reads `4.143.1` from the recorded `--version` stdout.

Consumers of the changed state:
- `createWranglerRunner` (`dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts`) is unchanged. A dry run returns `"{}"` without spawning, so dry-run tests make no Wrangler call to replay.
- The fleet and dev-build-emdash import this runner but are not touched here. Fleet wiring belongs to fleet-replay. dev-build-emdash is filed as Tamdoma/tamdoma-framework#275.

Report findings that touch this leaf:
- F4 not reproduced. Wrangler 4.143.1 auto-provisions a missing SESSION KV namespace and deploys with exit 0. No Workers code or test assumes the old provisioning prompt. Allocation creates the SESSION namespace itself (`allocateEmdashResources`), and the deployed-config check halts `EMDASH_ENTRY_PROOF_FAILED` on a KV binding without an id before `wrangler deploy` (`bindingPresent`, `assertEmdashDeployedConfig`). So no production path reaches the `p3-deploy-missing-session` cases, and this leaf adds no test for them.
- S10: recorded stdout carries an update notice and a telemetry notice. The parsers ignore unlabelled lines.

Open for the plan:
- Argv for `--outdir` and `--config` carry test temp paths. They match per recording-replay's matching rule.
- Tests whose config declares uploads, ratelimits, images or send_email replay `deploy --config` or `deploy`. Their recorded stdout lists other bindings. Production ignores `deploy` stdout, so only argv and scenario selection matter.
- Go-live custom-domain attach (`deploy --config <temp>` in the custom-domain attach step) has no recording. It keeps its typed answer, labelled as the unrecorded exception, until a custom-domain capture is approved (handoff review 3a).
