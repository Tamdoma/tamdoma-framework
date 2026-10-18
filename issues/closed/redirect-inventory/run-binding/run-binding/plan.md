# Plan: run-binding

Debate off (`debate: no`). Synthesized directly from `brief.md` and `design.md`. Design states nothing is open for the plan; the pull output contract is fixed by the brief (B F1).

## Scope

Two real seams, one consumer:

- The ssh adapter's `stream` mode (`integrations/_internal/ssh.ts`, sole caller `runRemoteCrawl` in `integrations/seo-spider/shared.ts:819`) must route remote stdout and stderr to the parent's stderr while retaining captured buffers in the `remote-exit` outcome, so `seo-spider pull`'s stdout carries only the runner's result JSON (`integrations/_runner.ts` `console.log`).
- `build-redirect-inventory.ts` must refuse unapproved `--profile`, forward `pull --config <name>`, bind to the returned `crawl.runId`/`crawl.path`, read an existing run by `--run-id`, and check the run's `manifest.json` for `run_id`, `site`, `config_profile`, `config_sha256` (digest case-insensitive). `latest.json` is never read.

## Read-first

- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — current latest.json reader, DI shape, CLI.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — every inventory test lives here; all `writeCrawl`/`runInventory`/`buildInventory` call sites move to run-id binding.
- `integrations/_internal/ssh.ts` — `stream` branch (`runAttempt`, `SshExecOutcome`).
- `integrations/seo-spider/shared.ts` — `RuntimeHooks`, `executeCrawlAndFetch`, `runRemoteCrawl`, `getSeoSpiderSettings` (`approvedProfiles`), `getSeoSiteArtifactRoot`, `siteSlugFromUrl`, `sshParamsFromContext`.
- `integrations/seo-spider/commands/pull.ts` — result shape `crawl.runId`, `crawl.path` (workspace-relative `seo/<slug>/crawls/<runId>`).
- `integrations/seo-spider/config.yaml:23-24` — `settings.approved_profiles` (`technical-audit-v1` → sha256, lowercase).
- `integrations/tests/seo-spider.test.ts` — `setSeoSpiderRuntimeForTests`, `makeContext`, `remoteExit` conventions.
- `issues/chart/redirect-inventory/recordings/modernmedicalfl-2026-10-18/{manifest.json,internal_all.csv,pull-result.json}` (main checkout; untracked — must be copied into the commit) — criterion-3 replay source and criterion-1 recorded result values.
- `integrations/tests/fixtures/seo-spider/sd-controlled/internal_all.csv` — minimal provenance manifests convention.
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` — subroutine text naming the flags and `latest.json`.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — already sources run facts from the C1 pull result; no change.
- `integrations/_internal/profiles.ts` — ambient env overrides `.env` values (test can inject `SEO_SPIDER_SSH_*`).

## Decisions

- D1: `stream: true` pipes both child streams instead of inheriting them; each chunk is written to `process.stderr` and appended to retained buffers, and `runAttempt` returns the real captured `stdout`/`stderr` in the `remote-exit` outcome. Attempts stay 1. Only `runRemoteCrawl` uses `stream`, so no other SSH caller changes behavior, and `Remote crawl failed` errors gain the real remote output they currently lose.
- D2: A name not in `settings.approved_profiles` is refused by `createRedirectInventory` before the crawl runner is invoked, whether or not `--run-id` is also passed. The inventory loads `approved_profiles` itself from `integrations/seo-spider/config.yaml` via `js-yaml` + `getSeoSpiderSettings` (same map `executeCrawlAndFetch` validates digests against).
- D3: Fresh-crawl binding is the pull result's `crawl.path` resolved under the repo workspace artifact root (`<repoRoot>/seo/…`), with a containment check; `crawl.runId` is the bound id. The pull subprocess fails the inventory with its full `stdout` and `stderr` attached when exit ≠ 0 or the stdout JSON lacks nonempty `crawl.runId`/`crawl.path`.
- D4: `runSeoSpiderCrawl` stays a real `Bun.spawn`/`spawnSync` of `bun run integration seo-spider pull --url <target> --config <profile>` and becomes a dependency (`runCrawl: (targetUrl, profile) => PullCrawlRef`), letting criterion 2 prove "runner not called" and criterion 5 feed malformed results; `resolveRunDir: (runId) => dir` replaces `resolveSiteRoot` so a temp crawl root backs `--run-id` tests.
- D5: `--run-id <id>` resolves `<siteRoot>/crawls/<runId>` for the CLI and performs no crawl, no fetch and no fallback. `--crawl-root` survives as an undocumented test override that points `--run-id` resolution at an explicit local run folder; it is a `resolveRunDir` injection, not a third mode.
- D6: Manifest checks, evaluated on the bound run before projection: `run_id === boundId`; `new URL(manifest.site).origin === new URL(targetUrl).origin`; `manifest.config_profile === approvedName`; `manifest.config_sha256` equals `approvedProfiles[profile]` case-insensitively (manifest stores uppercase, config lowercase). Each mismatch fails naming the field plus expected and found values; a missing run folder fails naming the folder path.
- D7: `buildInventory`/`buildInventoryReport` take `(runDir, schemaPath, binding)` where `binding = { runId, site: targetUrl, configProfile, approvedProfiles }`; `createRedirectInventory` options gain `runId?` and drop `crawlRoot`. `resolveCrawlSiteRoot`/`siteSlugFromUrl` stay exported (existing assertions keep them).
- D8: The untracked recording `issues/chart/redirect-inventory/recordings/modernmedicalfl-2026-10-18/` is copied to `integrations/tests/fixtures/seo-spider/modernmedicalfl-2026-10-18/` (three files: `manifest.json`, `internal_all.csv`, `pull-result.json`) and committed with the tests — the chart path's untracked bytes cannot serve a portable test otherwise.
- D9: Criterion-1 proof is two real processes: a `bun run integration seo-spider pull` child whose only stub is the external `ssh`/`scp` binaries (PATH shim scripts in a temp `bin/`; `ssh` prints recorded progress on stdout and stderr, `scp` writes the recorded `internal_all.csv` and a `provenance.json` whose `run_id` is parsed from its remote path), then the real inventory run through `createRedirectInventory` binding `crawl.runId` with `latest.json` overwritten to a decoy run. `crawl_timestamp` distinguishes bound run from decoy.
- D10: All five criterion tests plus the existing-test adaptations land in `verify-redirect-continuity-fixtures.ts` (its CLI convention already covers this script); the ssh stream-routing unit test lands in `integrations/tests/seo-spider.test.ts` beside the other `sshExec` cases.

## Interfaces

- `PullCrawlRef = { runId: string; crawlPath: string }` — `runCrawl` return, parsed from pull stdout.
- `RedirectInventoryDependencies = { runCrawl?: (targetUrl: string, profile: string) => Promise<PullCrawlRef>; resolveRunDir?: (runId: string, ctx: { siteRoot: string }) => string; env?: NodeJS.ProcessEnv }`; `runCrawl` defaults to `runSeoSpiderCrawl`, `env` defaults to `process.env` so tests can place the stub `bun` on the spawned pull's PATH.
- `RedirectInventoryOptions`: `{ targetUrl; outputPath; schemaPath; runId?; crawlRoot? }`.
- CLI: `--target-url <url> --output <path> [--profile <name=technical-audit-v1>] [--run-id <id>] [--crawl-root <dir>]`; `--profile` with `--run-id` names the profile the run must carry; `--crawl-root` is the test-only run-dir override.
- `sshExec` unchanged signature; `stream` mode's outcome now carries captured buffers (D1).

## Implementation units

Serial-solo run: every wave holds one unit.

### Wave 1 — U1: ssh stream routing

- Owns: `integrations/_internal/ssh.ts`, `integrations/tests/seo-spider.test.ts`.
- Change: per D1 — `runAttempt` streams remote stdout/stderr to `process.stderr` while buffering; `remote-exit` outcome carries the buffers.
- Depends on: none.

### Wave 2 — U2: inventory run binding

- Owns: `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`, `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`, `integrations/tests/fixtures/seo-spider/modernmedicalfl-2026-10-18/` (copied recording, D8), `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`.
- Change: per D2–D7 — profile refusal, `runCrawl`/`resolveRunDir` DI, pull-result parsing and validation, `--run-id` local read, manifest binding checks, `latest.json` code deleted, existing fixture call sites migrated, `writeCrawl` gains `run_id`/`config_profile`/`config_sha256`/`site` provenance fields, prep subroutine renamed to describe run binding and the new flags.
- Depends on: U1 (criterion-1 test asserts remote progress on the pull child's stderr).
- Shared test resource: none beyond U1's landed change; `seo/` site roots used by tests use unique slugs (`run-binding-ref.test`, `modernmedicalfl-com`) and clean up.

## Done-criteria → proof

### C1 — fresh crawl binds pull's run (B F1)

- Intended red (check redirect-continuity-fixtures log `check-redirect-continuity-fixtures-1792309762781-651529.log`): "remote progress on both remote streams should reach the parent stderr, got … remote stderr progress only" — the ssh stream branch still inherits stdout into the pull's stdout contract.

- Observation: `bun run integration seo-spider pull --url https://run-binding-ref.test/ --config technical-audit-v1` child process with `ssh`/`scp` shimmed; then `createRedirectInventory({ targetUrl })` with default `runCrawl` replaced by replaying the captured pull stdout; `seo/run-binding-ref-test/latest.json` overwritten to `crawls/decoy`.
- Before: inventory bound `latest.json`; pull's remote progress shared stdout with the result JSON.
- After: child stdout parses as one result object (`crawl.runId`, `crawl.path` = recorded values); remote progress appears on child stderr; decoded `-EncodedCommand` names `technical-audit-v1.seospiderconfig`; `crawl_timestamp` equals the pulled run's `crawl_end`, not the decoy's.
- Product failure caught: stream inherit merging progress into stdout; reading `latest.json` (decoy wins and timestamp mismatches).
- Proof command: `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (test "pull result binds the inventory to its own run even when latest.json points elsewhere").
- Size: seconds. Rerun trigger: any edit to `ssh.ts` stream branch, `runRemoteCrawl`, `_runner.ts` output, or the binding code.

### C2 — unapproved profile refused before the runner

- Intended red (same log): "default profile should reach the crawl runner as technical-audit-v1, got [\"http://localhost:18765 undefined\"]" — `runCrawl` receives no profile argument today.

- Observation: `createRedirectInventory` with a `runCrawl` spy that records invocation, plus CLI exit code; input `--profile not-approved`.
- Before: no `--profile` existed; any crawl ran unconfigured.
- After: rejection names `not-approved` and the approved set; spy call count is 0; CLI exits nonzero with the same refusal on stderr.
- Product failure caught: profile gate placed after crawl start.
- Proof command: same fixture file (test "profile refusal precedes the crawl runner").
- Size: seconds. Rerun trigger: edits to argument parsing or the approval check.

### C3 — `--run-id` replays the recorded crawl

- Intended red (same log): exit 1, "SEO Spider crawl failed … exitCode 42" — `--run-id` is unknown to the old CLI so it crawls and hits the failing `bun` stub.

- Observation: CLI `bun …/build-redirect-inventory.ts --target-url https://modernmedicalfl.com/ --run-id 2026-10-18T06-33-38Z-6fcb2760 --output <tmp>/inventory.json` with a `bin/` PATH dir whose `ssh` and `scp` stubs exit 42 immediately (any crawl attempt fails the run).
- Before: no existing-run read existed; `--crawl-root` bypassed binding.
- After: exit 0; `inventory.json` has `origin https://modernmedicalfl.com`, `crawl_timestamp 2026-10-18T06-38-43Z` and 152 raw rows summarized; no `ssh`/`scp`/`bun run integration` spawned.
- Product failure caught: falling back to a crawl or a remote fetch on `--run-id`.
- Proof command: same fixture file (test "`--run-id` replays the recorded crawl without any network or crawl").
- Size: seconds. Rerun trigger: edits to run resolution or the CLI.

### C4 — manifest field mismatches fail naming the field

- Intended red (same log): "run_id mismatch should name field, expected and found, got \"run-id reads must not crawl\"" — the run-id path and binding checks do not exist.

- Observation: five subcases over the recorded run — `run_id`, `site`, `config_profile`, `config_sha256` each mutated; run folder absent.
- Before: only `status`/`files`/`crawl_end` were checked; provenance went unverified.
- After: each mutation fails with the field name, expected and found values (`config_sha256` compared case-insensitively, so the recorded uppercase digest passes unmutated); missing folder fails naming the folder path.
- Product failure caught: swapped profile bytes or wrong-site crawl attached silently.
- Proof command: same fixture file (test "manifest binding mismatches fail naming field, expected and found").
- Size: seconds. Rerun trigger: edits to the manifest checks.

### C5 — malformed pull stdout fails with streams attached (B F1)

- Intended red (same log): "mode not-json failure should keep the streams … dependencies.runCrawl is not a function" — pull stdout is never parsed or validated.
- Stream-routing unit red (check seo-spider-stream log `check-seo-spider-stream-1792309767141-658357.log`): outcome `stdout`/`stderr` are `""` — stream mode discards remote buffers today.
- TSC red is expected and co-planned (check redirect-continuity-tsc log `check-redirect-continuity-tsc-1792309770704-661052.log`): new options/deps fields do not exist on the old types.

- Observation: `runCrawl` spawns a stub script emitting `not-json`, then JSON missing `crawl.runId`, then JSON missing `crawl.path` (progress lines on stderr in all modes); a fourth mode exits nonzero.
- Before: pull stdout was never parsed; `latest.json` silently substituted.
- After: each mode rejects with a message containing the full stub stdout and stderr.
- Product failure caught: JSON.parse dropping the operator-visible output needed to debug the remote crawl.
- Proof command: same fixture file (test "pull output without usable crawl binding fails keeping stdout and stderr").
- Size: seconds. Rerun trigger: edits to pull-output parsing.

No criterion requires new proof machinery: `verify-redirect-continuity-fixtures.ts`, `integrations/tests/seo-spider.test.ts`, `spawnSync`, PATH shims and temp dirs all exist. `checks.cheap` (`bun run framework:verify:cheap`) and `test:redirect-continuity` (`tsc` + fixtures) already run these files.

## Docs affected

- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` — rewritten command block (`--profile`, `--run-id`), run-binding and failure wording (U2).
- No agent doc touched; `whole-skill-crawl.md` and `integrations/seo-spider/README.md`/`docs` need no change (`latest.json` is still written by pull for its other consumers; pull usage line unchanged).

## Blockers

None. `env_names` empty; `Missing:` lines absent in `akrogon status run-binding`. The sole live-crawl proof (G2) is recorded in `readiness.yaml`; no new operator grant is needed for this leaf's tests.

## Notes for review

- `state.yaml` still lists `blocked-by: inventory-projection`, but inventory-projection's commits are on `origin/main` (this worktree's HEAD) — the dependency is already satisfied.
- D8 deviates from the brief's literal chart path for the recording: the chart copy is untracked and excluded from this worktree's sparse checkout, so the test reads a committed copy under `integrations/tests/fixtures/seo-spider/`. The bytes are identical.

## Implementation notes

- 2026-10-18: criterion-1's decoy `latest.json` must be written after the inventory's own `pull` resolves — `executeCrawlAndFetch` rewrites the pointer before returning — so the proof plants it inside the `runCrawl` wrapper. Refines D9's "latest.json overwritten to a decoy run" without changing the decision.
