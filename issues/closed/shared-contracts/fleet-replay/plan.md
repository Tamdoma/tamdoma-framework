# Plan: fleet-replay

Slot A synthesis, `debate: no`. Brief: every fleet command checks the project-local Wrangler against the EmDash pin before its first Wrangler call in each project root, and fleet tests answer every Wrangler call from the `emdash/` recordings through the recording-replay helper.

## Decisions

- D1 — Pin check site (answers "Open for the plan"): one fleet runner factory `createFleetRunner(account, dryRun, projectRoot)` in `scripts/libraries/fleet-runner.ts`. It returns `createWranglerRunner`'s runner with every method gated by a memoized `assertWranglerVersion(pin, projectRoot)` promise: the check runs on the first Wrangler call of that runner instance, so no other argv runs before it and it runs once per runner (once per project root — the `deployRunner(worktree)` runner is a separate instance on the worktree root). All nine `createWranglerRunner` call sites (run-setup, run-register, backup-site ×2, run-restore-drill `runner` + `deployRunner`, health-site, run-watch-install, run-alert-test, write-heartbeat, write-health-heartbeat) route through it. Lazy-per-first-call keeps the sync factory signature; eager-at-construction would force async signatures on every `connect`/deps seam for zero timing gain, since each runner is created immediately before its first call anyway.
- D2 — Pin value: export `emdashWranglerPin` from `dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (one-line visibility change) and read it in `fleet-runner.ts`; the pin string lives in exactly one place.
- D3 — Replay contract in `test/helpers/fake-runner.ts`: `respond` changes from `(args) => string` to `(args) => ReplayResult` (exported by `recording-replay.ts`). The helper exports `replay(args, { case?, fileContents?, mutate? })` which calls `replayRecording({ pinFile: EMDASH_PIN, argv: args, case, fileContents })` with `EMDASH_PIN` resolved from `import.meta.dir`; `mutate` post-processes the returned `ReplayResult` for fault injection. On `exit_code !== 0` the fake throws `DeployHalt(failureCode, stderr+"\n"+stdout)` mirroring the real runner, so `objectAbsent`'s `NOT_FOUND` check and every caller's `DeployHalt` catch behave identically. `exportToFile` replays through the same path (recorded `files_written` plus `fileContents` override; `exportBody` becomes the override content). `secretPut` stays a no-op; no fleet argv issues `secret put`.
- D4 — Case selection: ambiguous argv is always resolved by passing `case` explicitly, driven by world state:
  - `r2 object get`: `p3-r2-object-get` when the object is in the world store (with `files/object` override carrying the stored bytes), `p3-r2-object-get-absent` when absent; setup's locked read-back uses `p3-r2-object-get-locked`.
  - `r2 object delete`: `p3-r2-object-delete`; the lock proof uses `p3-r2-object-delete-locked` (recorded exit 0, object survives).
  - `d1 execute`: `p3-d1-execute-ordered` default; `p3-d1-execute-fk-order` via a world knob for criterion 3 (`p3-d1-execute-fk-order-escalated` unused — a second-attempt variant, no fleet caller).
  - `d1 export`: `p3-d1-export` with `fileContents` override (`exportBody` / `knobs.exportBody`); `p3-d1-export-fts5` stays reserved for emdash-fleet-snapshot's export fork — no fleet test selects it.
  - `kv namespace create`: `p3-kv-create` (`p3-kv-create-denied` is a restricted-token capture, not a fleet scenario).
  - `deploy`: `p3-deploy`; watch install: `p3-deploy-config-watch`.
  - Unambiguous argv resolves without `case`: `r2 bucket create|delete|info`, `r2 object put`, `d1 create|delete|time-travel info`, `kv namespace delete`, `delete --name --force`, `r2 bucket lock|lifecycle list|add` (list split configured/empty by world state, so `case` given there too).
- D5 — Fault injection stays test-side, per design: `respond` mutates the returned `ReplayResult` or throws `DeployHalt`. Named injections: restore drill `r2 bucket create` invalid-name refusal, corrupted download in backup-store, the non-`DeployHalt` `TypeError` in backup-store's `objectExists` test, secret-bearing `LEAKY` stdout on `d1 export` answers, `deleteThrows` in setup, `objectGetError` "Access Denied" in restore drill, `deployFail` in watch-install, `r2 bucket info refused` in health.
- D6 — Absent get: `p3-r2-object-get-absent` records `files/readback` (0 bytes), so the replayed get writes a 0-byte `--file` destination. Production never reads the file after a failed get. `backup-store.test.ts`'s `expect(existsSync(fileArg(...))).toBe(false)` flips to `toBe(true)` — expectation change only because a real answer replaces a typed one; commit carries `Test-Change:` citing stub recordings 2a.
- D7 — Wiring tripwire: `wrangler-pin.test.ts` scans `scripts/` (including `libraries/`) and asserts `createWranglerRunner(` appears only inside `fleet-runner.ts`. Removing the `deployRunner(worktree)` check — the criterion-1 deliberate break — or adding a bare runner anywhere fails this test, covering every entrypoint uniformly.
- D8 — Health usage: `r2 bucket info --json` answers with the recorded `object_count: "0"`, `bucket_size: "0 B"`; `health-checks.test.ts` usage assertions change "60"/"2.69 MB" to the recorded values (`Test-Change:`).
- D9 — `emdashWranglerPin`/`assertWranglerVersion`/`parseWranglerVersion` and `proveLock`/`objectAbsent`/`parseLockRules`/`parseLifecycleRules`/`r2 bucket info` raw-text embed are all reused as-is; the recorded outputs already match them (design consumers list verified against live code).
- D10 — Docs: no agent or human doc affected — `admin-emdash-fleet/SKILL.md`, `kit/` and `data/` contain no runner/fake/wrangler-version wording.

## Read-first

1. `.claude/skills/_shared/scripts/recording-replay.ts` — `replayRecording`, `ReplayResult`, `case.json`/`cases.json` contract, `scanRecordingImports`.
2. `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/emdash/cases.json` — argv patterns, `case` names, `file_targets`.
3. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — `WranglerRunner`, `createWranglerRunner`, `assertWranglerVersion`, `parseWranglerVersion`.
4. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` — `emdashWranglerPin` (to export).
5. `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` and each test world's `respond`.
6. `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — `objectAbsent`, `deployRunner`, `d1 execute` argv.
7. `.claude/skills/admin-emdash-fleet/scripts/run-setup.ts` — `proveLock`; `scripts/libraries/backup-store.ts` — `NOT_FOUND`, `readBackupObject`, `objectExists`.

## Interfaces

- `createFleetRunner(account: ResolvedCloudflareAccount, dryRun: boolean, projectRoot: string): WranglerRunner` — new, `scripts/libraries/fleet-runner.ts`.
- `emdashWranglerPin(): Promise<string>` — newly exported, `emdash-profile.ts`.
- `FakeRunnerOptions.respond: (args: string[]) => ReplayResult | Promise<ReplayResult>` — changed; `exportBody` retained as the `d1 export` `fileContents` override.
- `replay(args: string[], opts?: { case?: string; fileContents?: Record<string,string>; mutate?: (r: ReplayResult) => ReplayResult }): ReplayResult` — exported from `fake-runner.ts` for world use.

## File/criterion checklist — one wave, one unit (serial-solo)

Production diff is one cohesive change; tests are committed first (plan.synthesis), then the product code. Single unit ⇒ implement-issue serial-solo.

- U1 (serial): pin-checked fleet runner.
  - New: `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet-runner.ts`.
  - Edit: `dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (export `emdashWranglerPin`).
  - Edit: `admin-emdash-fleet/scripts/{run-setup,run-register,backup-site,run-restore-drill,health-site,run-watch-install,run-alert-test,write-heartbeat,write-health-heartbeat}.ts` — `createWranglerRunner(` → `createFleetRunner(` (backup-site ×2, restore-drill ×2).
  - Docs: none affected (D10).
- Tests already committed by plan.synthesis (U1's proofs): `test/helpers/fake-runner.ts`, `test/wrangler-pin.test.ts` (new), rewrites in `test/{setup,restore-drill,backup-store,backup-site,run-backup,register,health-checks,watch-install}.test.ts`.

## Criterion → observation

- C1 (halt `WRANGLER_VERSION_MISMATCH`/`WRANGLER_NOT_INSTALLED` before first call in each root, incl. worktree): `wrangler-pin.test.ts` runs `createFleetRunner` against temp project roots with a chmod-0755 `node_modules/.bin/wrangler` shim logging its argv — missing bin → `WRANGLER_NOT_INSTALLED`; shim printing `9.9.9` → `WRANGLER_VERSION_MISMATCH`; both with zero non-`--version` calls logged; match → call proceeds and check runs once per runner (second instance = second root re-checks = the worktree case). Plus the D7 wiring scan (deliberate-break tripwire). Command: `bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts`. Size: seconds. Rerun on changes to `fleet-runner.ts`, `wrangler-runner.ts`, or any `scripts/` file touching `createWranglerRunner`.
- C2 (every Wrangler call under test answered from `emdash/` recordings): the rewritten fleet suite passes with `respond` worlds that return only `replay()` results; an unrecorded argv throws `recording-missing` (asserted in `wrangler-pin.test.ts`). Command: `bun test ./.claude/skills/admin-emdash-fleet/test/`. Size: minutes. Rerun on any fleet test or `respond`/`fake-runner` change.
- C3 (FK-order `d1 execute` → `EMDASH_RESOURCE_CREATE_FAILED` + full cleanup read-back): new `restore-drill.test.ts` case selects `p3-d1-execute-fk-order` (recorded exit 1, "no such table: main.media_folders") and asserts the halt plus empty `world.d1`/`buckets`/`kv`/`workers` and evidence cleanup. Command: `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts`. Size: seconds. Rerun on `run-restore-drill.ts` or drill world changes.
- C4 (locked delete → get read-back decides; absent get → gone): `setup.test.ts` locked case (`p3-r2-object-delete-locked` + `p3-r2-object-get-locked` ⇒ `delete_refused: false`, `get_succeeded: true`), `backup-store.test.ts` absent-get read-backs, `restore-drill.test.ts` `stubbornObject`. Commands: `bun test ./.claude/skills/admin-emdash-fleet/test/setup.test.ts ./.claude/skills/admin-emdash-fleet/test/backup-store.test.ts`. Size: seconds. Rerun on `run-setup.ts`/`backup-store.ts` or their worlds.
- C5 (every answer starts from the recording; injection only mutates in-test): `wrangler-pin.test.ts` asserts a replayed answer's bytes equal the case's `stdout.txt` and that mutating a result does not alter what a second replay of the same argv returns. Command: `bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts`. Size: seconds. Rerun on `fake-runner.ts`/`recording-replay.ts` changes.

No `merge_checks` additions; the brief names no whole-suite requirement beyond the leaf's own tests and `checks` (cheap covers the repo typecheck at merge).

## Planned test results at plan.synthesis

- `check criterion-1-pin-check: 1` (implementation/check-criterion-1-pin-check-*.log) — intended red: `Cannot find module '../scripts/libraries/fleet-runner'`; covers C1, C2-deliberate-break and C5 assertions in `wrangler-pin.test.ts`.
- `check criterion-2-recorded-answers: 1` (implementation/check-criterion-2-recorded-answers-*.log) — same intended red; the other 255 tests pass, showing the replay rewrite keeps every existing expectation on recorded answers.
- `check criterion-3-fk-order: 0` — `restore-drill.test.ts` fully green including the new FK-order test (C3).
- `check criterion-4-readback: 0` — `setup.test.ts` + `backup-store.test.ts` fully green (C4, incl. the locked-delete get read-back and absent-get cases).

## Notes for review

- Criterion 1 is proved at the factory + argv-log boundary with a shim binary, not by spawning fleet entrypoints (an entrypoint run needs real registry/config; the D7 scan keeps every entrypoint on the checked path).
- `files/readback` in the absent-get case is the recorded real 0-byte file — real Wrangler leaves it behind; tests may observe it but no production caller reads it (S4).
- `recorded` bookmark `00000000-…` replaces the typed `00000003-aaaa` in backup tests; content is only passed through.

## Implementation notes

- 2026-10-16 check.repair: include the real-child project-local Wrangler shim in run-backup.test.ts in the replay migration and load each fault-path recording before injection, as brief done-criteria 2 and 5 require for every test call and answer (review-B F1/F2).
