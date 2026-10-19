# Plan: pages-replay

Slot A synthesis, `debate: "no"` — planned directly from the brief, the locked design and the live checkout. Every Wrangler answer the Pages deploy tests emit starts from a `data/recordings/wrangler-4.54.0/` case through `replayRecording`, with the offline world supplying the correlated values (version/deployment ids, attempt tag/message, `created_on`s, worker name) substituted into the recorded correlated slots. The world stays the causal state machine; recordings stay untouched; injections happen inside tests.

Sibling precedent: workers-replay's `test/wrangler-replay.ts` dispatcher and fleet-replay's world-driven `case` selection + `mutate` injection (closed leaves, same chart). The Pages twist is that both fakes are real spawned binaries (a generated stub `bin/wrangler` and `wrangler-shim.mjs`), so the dispatcher is a shared test helper both binaries import.

## Decisions

- **D1 — one dispatcher, two binaries.** New `test/_helpers/wrangler-replay.ts` exports `answerWrangler(argv, ctx)` wrapping `replayRecording` on the Pages pin `.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt`. The generated `wrangler` stub (offline world) and `test/_helpers/wrangler-shim.mjs` both call it and print `{exit_code, stdout, stderr}`. `ctx` carries `statePath`/`controlsPath` (stub only) so the shim runs the same code path stateless.
- **D2 — resolution table.** `answerWrangler` resolves argv to `(case, derivation)`:
  - `["--version"]` → `p1-version`, verbatim.
  - `["deploy","--config","{config}"]` → `p1-deploy-first` when the world has no worker named in config, else `p1-deploy-existing`. On success the world gains version+deployment rows for that worker (fresh deterministic ids `ver-<seq>`/`dep-<seq>`; `created_on = new Date().toISOString()`). Without `statePath` (shim) the case comes from `ctx.select(argv)` which the shim binds to `process.env.WRANGLER_REPLAY_CASE ?? "p1-deploy-first"`; no world update.
  - `["versions","upload","--config","{config}","--tag","{tag}","--message","{message}"]` → `p1-versions-upload`; world appends a version row `{id: ver-<seq>, tag: --tag, message: --message}` to the worker (created if absent, matching old `ensureWorker`). Substitution: recorded upload id `1b473161-…` and tag/message literal `7a14e99a-…` → new row id / argv values.
  - `["versions","deploy","{id}@100%","--name","{n}","--yes","--message","{m}"]` → `p1-versions-deploy` only when the world worker holds that version id (else `recording-missing`); world appends a deployment at 100%. Substitution: prior-active id `812cb61d-…` → world's latest deployment id before the call, target id `1b473161-…` → argv id, tag/message literal → the world row's tag + argv `--message`, worker name `probe-20261016-c1-pages` → argv name.
  - `["versions","view","{id}","--name","{n}","--json"]` → `p1-versions-view` only when the id exists in the world (stateless shim: any id); JSON-patch substitute `id`, `metadata.created_on`, `annotations.workers/tag`, `annotations.workers/message` from the world row.
  - `["deployments","status","--name","{n}","--json"]` → `p1-deployments-status-absent` (verbatim, worker absent or zero deployments — the `Worker … does not exist [code: 10007]` answer, name substituted) else `p1-deployments-status-deployed` with JSON-patch `id`, `created_on`, `versions[0].version_id`, `annotations.workers/message` from the world's latest deployment.
  - Anything else — `whoami` (any argv, including the recorded `whoami --json`), `delete`, every `pages …` argv, `d1 …`, unknown argv — throws `recording-missing`; the binaries print it to stderr, exit 3. `whoami --json`'s recorded refusal is kept as regression evidence inside the recordings (covered by `recording-replay.test.ts`) but is unreachable under test because it has no production caller.
  - Stateless shim, world-dependent cases (`deploy`, `deployments status`, `versions deploy|view`): verbatim replay of `ctx.select`'s case; no world means no existence checks.
- **D3 — test-side overrides.** `OfflineControls` gains `wrangler_answers?: { argv: string[]; replace?: Record<string,string>; set?: { exit_code?: number; stdout?: string; stderr?: string } }[]`. Resolution: replay+derive → `replace` (string `replaceAll` on each stream) → `set` field overwrite. `setOfflineControls` persists them in `controls.json` (reread per call, same as `kill_parent_after`), so overrides can be staged between runs. This is the criterion-5/4 injection seam: a fault or deliberate break derives from the resolved recorded answer; recordings are never edited.
- **D4 — shim env contract kept.** `WRANGLER_DEPLOY_FAIL_ALWAYS|FAIL_ONCE|QUOTA|NO_ID` derive from the recorded answer (`set` fields; `NO_ID` drops the `Current Version ID:` line only), `WRANGLER_SHIM_STATE` keeps the fail-once counter, and the `token:<CLOUDFLARE_API_TOKEN>` stderr line is prepended to the final stderr on non-`--version` calls (the one hand-written answer criterion 5 keeps). `WRANGLER_REPLAY_CASE` is new; the `whoami` and four `pages …` branches are deleted. `site-fixture.ts` shutdown fixture gains `WRANGLER_REPLAY_CASE=p1-deploy-existing` in its wrapper; the satellite fixture keeps the default (`p1-deploy-first`). No site-fixture helper loses its last caller.
- **D5 — `kill_parent_after` preserved.** The stub kills the parent only when the resolved command's recorded final exit code is 0 and `controls.kill_parent_after` names that command (`deploy`/`versions upload`/`versions deploy`). `readOfflineWorkers`/`readOfflineCalls`/`installOfflineCloudflare` signatures unchanged; `controls.json` gains the optional `wrangler_answers` key. `run-satellite-update-replay.ts` keeps working: AC8's "tagged attempt version active, no second upload/deploy" holds because `versions view` derives its tag from the world row, which the upload wrote with the production `attempt_id` in `--tag`.
- **D6 — `readActiveDeployment` recognizes 10007.** In `deploy-core.ts` (~:592) the catch clause treats a `DeployHalt` whose message contains `[code: 10007]` the same as "no deployments": return null. The recorded absent-Worker stderr (`This Worker does not exist on your account. [code: 10007]`) is the only absent signal real 4.54.0 emits; "no deployments" stays for the empty-worker shape no current recording can carry. A status failure of any other kind (auth, timeout, other code) still propagates — that half is already true and stays.
- **D7 — reconciles resolve to recorded answers; existing tests stay.** With the world as derivation source, `redeploy-reconcile.test.ts` semantics hold verbatim: attempt tags flow through `--tag` argv into world rows, `pending.previous_version_id`/`uploaded_version_id` are world ids, and `mutateWorkerState`/`activateVersion` still arrange active-version scenarios. No pending-file rewriting, no production patching.
- **D8 — docs.** No agent or human doc affected: `SKILL.md`/`kit/quickref.md` document production behavior (unchanged); the recordings `README.md` already describes replay. `test/_helpers/wrangler-replay.ts` carries its own header comment.
- **D9 — env.** `akrogon status` shows no `Missing:` entries and `env_names` is empty; tests set `CF_TEST_ACCOUNT_ID`/`CF_TEST_API_TOKEN` in-process. No grants needed: all work is offline replay.

## Implementation notes

- 2026-10-18: `answerWrangler` dispatches on the exact production argv shape (flag set and count). A probe argv missing a production flag fails `recording-missing` rather than fuzz-matching — the self-test kill probe's `versions upload` gained `--message` for this reason.
- 2026-10-18: the stateless shim wrapper assigns `WRANGLER_REPLAY_CASE` via `${WRANGLER_REPLAY_CASE:-default}` so a test's own `WRANGLER_REPLAY_CASE` env overrides the fixture default.

## Read-first

1. `.claude/skills/_shared/scripts/recording-replay.ts` — `replayRecording`, `ReplayResult`, `case`/`argv` resolution, `recording-missing` message shape.
2. `.claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/cases.json` + per-case `case.json`/`stdout.txt`/`stderr.txt` — patterns and recorded literals (`1b473161-…` upload id/tag `7a14e99a-…`, `812cb61d-…` prior id, deployment `c5190c1f-…`, worker `probe-20261016-c1-pages`).
3. `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts` — sibling dispatcher (select/inject/proc shape) to mirror.
4. `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` — `WRANGLER_STUB` source, state/controls/calls files, `installOfflineCloudflare`/`setOfflineControls`/`readOfflineWorkers`.
5. `.claude/skills/dev-cf-pages-deploy/test/_helpers/wrangler-shim.mjs` and `_helpers/site-fixture.ts` (`writeWranglerWrapper` consumers, shutdown wrapper).
6. `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — production argv sites: `:268` deploy, `:274` versions upload, `:285` versions deploy, `:586` deployments status, `:598` versions view, `:517` `attempt_id`, `:592` the "no deployments" catch; `scripts/libraries/wrangler-runner.ts` (spawn env, `redact`, `assertWranglerVersion` direct `--version` spawn, `parseWranglerVersion`).
7. `.claude/skills/dev-cf-pages-deploy/test/{network-deploy,redeploy-reconcile,deploy-core,shutdown-core}.test.ts` + `test/_helpers/network-fixture.ts` — consumer assertions and `mutateWorkerState`/`writePending` seams.
8. `.claude/workflow/scripts/run-satellite-update-replay.ts` — the fourth offline-world consumer (AC8 tag assertions).

## Needed interfaces

```ts
// test/_helpers/wrangler-replay.ts
import type { ReplayResult } from "../../_shared/scripts/recording-replay";

export type OfflineAnswer = {
  argv: string[];                              // prefix match, e.g. ["versions","deploy"]
  replace?: Record<string, string>;            // literal replaceAll per stream
  set?: { exit_code?: number; stdout?: string; stderr?: string };
};

export type ReplayCtx = {
  statePath?: string;                          // stub: world state; shim: absent
  controlsPath?: string;                       // stub: kill_parent_after + wrangler_answers
  env?: NodeJS.ProcessEnv;                     // shim: WRANGLER_REPLAY_CASE, WRANGLER_DEPLOY_* 
  select?: (argv: string[]) => string | undefined; // case picker for world-dependent argv
};

export type WranglerAnswer = { result: ReplayResult; command: string | null };

export const PAGES_PIN = ".claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt";
export const answerWrangler = (argv: string[], ctx: ReplayCtx): WranglerAnswer;
// resolution order: dispatch table → world derivation/case pick → controls/env
// overrides → recorded {exit_code,stdout,stderr}; unknown argv throws
// `recording-missing`; `command` names the kill_parent_after key (deploy,
// versions upload, versions deploy) or null.
```

`OfflineControls.wrangler_answers?: OfflineAnswer[]` — additive to `test/offline-cloudflare/index.ts`.

## File/criterion checklist — waves

### Wave 1

**U1 — shared replay helper + offline stub rewire + controls override.**
Owns: `test/_helpers/wrangler-replay.ts` (new), `test/offline-cloudflare/index.ts` (`WRANGLER_STUB` dispatch, `OfflineControls`, `setOfflineControls` passthrough), `test/offline-cloudflare/self-test.test.ts` (whoami/delete assertions → `recording-missing`; `Test-Change:`), `test/wrangler-replay.test.ts` (new, criterion proofs).
Shared test resource: none beyond read-only recordings.
- Stub: append call record first (unmatched when argv is not a production shape), dispatch table per D2, world updates on exit 0, `kill_parent_after` after printing a successful answer.
- Covers criteria 1, 2, 5 proofs; makes the new test file green and keeps `self-test`/`network-deploy`/`redeploy-reconcile`/`run-satellite-update-replay` green.
- Depends on: nothing (uses only committed recordings and helpers).

### Wave 2 — depends on U1 (helper contract)

**U2 — shim rewire.**
Owns: `test/_helpers/wrangler-shim.mjs`, `test/_helpers/site-fixture.ts` (shutdown wrapper env `WRANGLER_REPLAY_CASE=p1-deploy-existing`; satellite wrapper gains explicit `WRANGLER_REPLAY_CASE=p1-deploy-first`).
- All argv → `answerWrangler` stateless; env faults derive from the recorded answer per D4; `token:` stderr retained; `whoami`/`pages …` branches deleted.
- Keeps `deploy-core.test.ts`, `shutdown-core.test.ts`, `renderer-deploy-contract.test.ts` green (shim answers identical argv from recordings).
- Depends on: U1.

### Wave 3 — depends on U1+U2 (the offline world must emit the recorded 10007 answer)

**U3 — `readActiveDeployment` 10007 + criterion-3/4 proofs.**
Owns: `scripts/deploy-core.ts` (one expression in the `readActiveDeployment` catch), `test/redeploy-reconcile.test.ts` (new criterion-3 test; new criterion-4 deliberate-break test; strengthened assertions).
- New case: pending first deploy, world has no worker → recorded 10007 → reset → live. Sibling case: `wrangler_answers` override `set:{exit_code:1, stderr:"Authentication error [code: 9109]"}` on `deployments status` → halt propagates, site stays `deploying`, pending kept.
- New deliberate break: `wrangler_answers` `set:{exit_code:1}` on `versions deploy` → run halts `WRANGLER_DEPLOY_FAILED`, `deploy_pending.json` holds the recorded upload id.
- Depends on: U1 (recorded 10007 answer, override seam).

## Criterion → proof map

1. **C1 — every Wrangler call under test is answered from a 4.54.0 recording; a production argv with no recording fails `recording-missing`.** Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/wrangler-replay.test.ts` asserts the recorded bytes (banner, `Worker Version ID:`, `wrangler 4.54.0`) on each production argv through both binaries, and `wrangler deployments list`/`wrangler unknown-cmd` fail `recording-missing` (deliberate break). Observation: spawn the stub/shim binaries, read streams. Size: seconds. Rerun: any change to the dispatch table, recordings, or production argv set.
2. **C2 — fakes answer no argv without a production caller.** Proof: same file — `whoami`, `whoami --json`, `delete --name x`, `pages project list --json`, `pages deploy` through both binaries all fail `recording-missing` (the `p1-whoami-json` refusal recording is unreachable). Old binaries' `whoami`/`delete` successes make this red. Size: seconds. Rerun: dispatch table or production argv changes.
3. **C3 — pending first deploy whose Worker was never created reconciles on rerun via recorded 10007; other status failures still halt.** Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts -t "pending first deployment"`. Red on head: old stub's "has no deployments" reset (exit 0) hides the bug — assertions "status stderr carries `[code: 10007]`" and "denied override halts" both fail before U1+U3. Green: absent → reset → deploys once → live + pending removed; denied → exit 1, `NETWORK_INCOMPLETE`, site `deploying`, pending kept. Observation: spawned `run-network.ts` exit code, ledger state, pending file, `deploy_error.json` invocations. Size: seconds. Rerun: `readActiveDeployment`, stub status derivation, or reconcile changes.
4. **C4 — tagged redeploy reads version id from recorded `versions upload`, activates it, reads status/view from recordings; a changed `versions deploy` exit code halts with pending holding the upload id.** Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts -t "redeploy deploys only the open-cycle site|recorded versions deploy failure"`. Happy: `versions deploy` argv carries the id the recorded upload stdout printed; kill-after-activation reconcile reads recorded-shaped status/view. Break: override `exit_code:1` → run exit 1, `deploy_pending.json.uploaded_version_id` nonempty = world upload id (red: old stub ignores override, exits 0). Size: seconds. Rerun: versions pipeline or override seam changes.
5. **C5 — every answer starts from a recording; faults derive inside the test; `token:` stderr kept.** Proof: `bun test ./.claude/skills/dev-cf-pages-deploy/test/wrangler-replay.test.ts -t "starts from a recording|token|does not mutate"`. Asserts recorded literals (`probe-20261016-c1-pages`, `wrangler 4.54.0`, banner `⛅️`) appear in both binaries' answers, `token:` stderr survives on non-version calls, and a controls override does not alter recording files or a later replay of the same argv. Size: seconds. Rerun: helper/shim/stub changes.
6. **Suite regression (not a criterion; keeps the harness honest):** `bun test --timeout=60000 ./.claude/skills/dev-cf-pages-deploy/test/` must be green after rewiring; `bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/` green. `test:cf-pages-deploy` covers the former inside `framework:verify:rest-b` at merge. Size: minutes. Rerun as the implement-phase gate.

## Observed red evidence (committed 7cb5a489c, before product code)

- `check pages-replay-new-tests: 1` (`implementation/check-pages-replay-new-tests-1792283432250-3093724.log`) — 27 of 29 fail: every recorded-answer and `recording-missing` assertion fails on the invented answers (criteria 1, 2, 4-break, 5); the shim token line and the declared-cases guard pass on head.
- `check pages-replay-selftest: 1` (`implementation/check-pages-replay-selftest-1792283435590-3095002.log`) — the whoami and delete expectations fail: old stub answers both instead of `recording-missing` (criterion 2); the other four self-tests pass.
- `check pages-replay-reconcile: 1` (`implementation/check-pages-replay-reconcile-1792283443511-3095495.log`) — all 17 pre-existing tests stay green (the model preserves them); the three new cases fail: absent-Worker status prints "has no deployments" not `[code: 10007]` (criterion 3), the denied-status override exits 0 (criterion 3 halt half), the `versions deploy` exit-1 override exits 0 (criterion 4 deliberate break).
- `check pages-replay-suite: 1` (`implementation/check-pages-replay-suite-1792283457288-3099230.log`) — 108 pass / 32 fail, all failures inside the three files above; no other file regressed.
- `Test-Change:` trailers cite stub recordings 1a on `self-test.test.ts` (whoami/delete expectations) and `redeploy-reconcile.test.ts` (two assertion strengthenings).

## Restart boundaries

None: the suite is unit/fixture tests, not a slow-run leaf.

## Notes for review

- Correlated substitution is the leaf's one deviation from byte-verbatim answers, and it is exactly the design's "Open for the plan" resolution: recorded correlated literals (`1b473161-…`, `7a14e99a-…`, `812cb61d-…`, `c5190c1f-…`, `probe-20261016-c1-pages`, `2026-10-16T10:02:00.728637Z`) are replaced by world values; everything else (banner, prose shape, exit codes, JSON structure, error text) is the recording. `versions upload`'s preview URL embeds a *truncated* `1b473161` prefix that is not substituted — no production reader consumes it.
- `whoami --json` cannot replay: the recorded refusal exists only as regression evidence inside the recordings dir (brief: "recording stays as regression evidence"; `recording-replay.test.ts` already proves it).
- Shim `deploy --config` defaults to `p1-deploy-first`: every `runPerSiteDeploy`/`runPerPitchDeploy` site is new; the shutdown fixture sets `WRANGLER_REPLAY_CASE=p1-deploy-existing` because its worker already exists.
- Dependency `account-access` is landed (head `dc1c6286a`): no `whoami` production caller exists, so no whoami recording is re-captured.
