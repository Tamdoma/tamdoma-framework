# Plan: fleet-app-root

## Read-first

- `brief.md`, `design.md` (this folder) — locked scope; the design wins on any conflict (none found).
- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet-runner.ts` — the factory being re-signed.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts` — `resolveSite` already builds `appRoot` from `repo_subdirectory`; no change needed there.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/health-checks.ts` — check 6 `checkWorkerErrors` filter line.
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `readEnvFileValue` at L468-487, registered reads at L768/1180, non-file claim registration at L815.
- `.claude/skills/_shared/libraries/secret-env/index.ts` — `readSecret`/`resolveSecret`/`registerSecret`/`redact` patterns the moved reader follows.
- `.claude/skills/admin-emdash-fleet/test/run-backup.test.ts` — the proven fixture pattern: synthetic client repo, `store-wrangler` shim at `node_modules/.bin/wrangler`, explicit credential env at spawn.
- `.claude/skills/admin-emdash-fleet/test/helpers/store-wrangler.ts` — the replay-backed wrangler stand-in; record cwd logging wraps it.
- `.claude/skills/_shared/scripts/recording-replay.ts` — absolute-pin replay; works from any cwd.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffSchema` export; `type: path` inputs go through `validatePathSecurity` which refuses host-absolute paths.
- `.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts`, `health-checks.test.ts` — test files being extended.
- `issues/chart/emdash-launch-fleet/forks/charting-proofs.md` — P4 status names (`success`, `clientDisconnected`, `scriptThrewException`).

Grounding notes: `akrogon.yaml` declares `grounding.index: docs/reference-index.md`; it is an area-navigation index and names nothing at this leaf's mechanism level. `learnings/LESSONS.md` has no line touching this leaf's mechanisms (checked: runner factories, fixture pins, schema validation). Reported as a gap, nothing invented.

## Decisions

- **D1** `createFleetRunner` signature becomes `createFleetRunner(site: Pick<SiteContext, "account" | "appRoot">, dryRun: boolean)`, internally resolving `projectRoot = site.appRoot` for `createWranglerRunner` and the pin check. Every caller passes `false` for `dryRun` today; the parameter is kept verbatim. Call sites:
  - `health-site.ts`, `write-heartbeat.ts`, `write-health-heartbeat.ts`, `run-setup.ts`, `run-watch-install.ts`, `run-alert-test.ts` — pass the full `SiteContext`/`ctx`/`site` object `resolveSite`/`siteContext` already built (it satisfies the pick), dropping `process.cwd()`/`repoRoot`.
  - `run-restore-drill.ts` — `createFleetRunner(ctx, false)` for the main runner (ctx already satisfies the pick) and `createFleetRunner({ account: ctx.account, appRoot: worktree }, false)` for the drill deploy runner (the `worktree` argument there is already the app directory `<worktree>/<repo_subdirectory>`).
  - `backup-site.ts`, `run-register.ts` — pass the context object in place of `(site.account, false, site.appRoot)`; behavior identical.
  - `test/wrangler-pin.test.ts` (planner, in the test commit) and `test/live-probe.ts` (planner, in the test commit; it is a live script outside any verify lane, type-covered only) — same adaptation.
- **D2** `run-setup` drops `--repo` entirely: `repoRoot = process.cwd()` like the other scripts; `--workspace` stays required. No `values.repo` fallback.
- **D3** The moved reader keeps launch-core's name and contract verbatim: `readEnvFileValue(envPath: string, key: string): string | null` in `_shared/libraries/secret-env/index.ts`, plus registering a found non-empty value with `registerSecret` before returning it (the one behavior addition, per locked decision 1a; empty-string returns stay unregistered). `launch-core.ts` imports it from there and deletes its local copy; its `registerSecret` calls for file-read tokens (claim reconcile L788, email-ready L1185) are deleted as redundant; the fresh-claim registration (L815) stays because that token never came from a file read.
- **D4** health-site reads the token only from `<appRoot>/.env` — no `process.env` lookup. Locked by design ("No fallback: the token comes from one file"), confirmed by the fork's challenge note ("C proposed a `process.env` fallback; dropped") and by `childEnv` stripping parent credentials so production children never carry it. Criterion 2's "with no `EMDASH_TOKEN` in the process env" clause isolates the read source in the fixture; it does not specify an env lookup order. Implementation: in `health-site.ts` `main`, `resolveSecret` is dropped; `readEnvFileValue(path.join(site.appRoot, ".env"), "EMDASH_TOKEN")` and a null/empty result throws `new SecretHalt("MISSING_ENV", "EMDASH_TOKEN", <absolute file path>)`, which prints `MISSING_ENV: EMDASH_TOKEN must be present in <abs path>` naming both the variable and the file.
- **D5** Check 6 allowlist: `checkWorkerErrors` fails on any group whose status is not `success` and not `clientDisconnected` with `sum.requests > 0`. A missing/undefined status fails. The pass message is unchanged.
- **D6** Criterion 1's boundary harness (in `wrangler-pin.test.ts`, the file criterion 1 names):
  - Fixture: temp client repo with `repo_subdirectory: "website"` deploy.yaml (schema-valid, `runtime: emdash`, `emdash.resources.worker_tag`/`d1_database_id` set), registry yaml, wrangler shims at BOTH `<repo>/node_modules/.bin/wrangler` and `<repo>/website/node_modules/.bin/wrangler`. Each shim is `#!/bin/sh` appending `<pwd>|<argv>` to one shared log file (path baked in), then exec'ing `store-wrangler.ts` against a per-case store dir. `website/.env` carries `EMDASH_TOKEN`; a root `.env` is written for realism but unused.
  - Live fakes: a bun `--preload` module `test/helpers/cf-fetch-shim.ts` replaces `globalThis.fetch` inside the child. It answers `api.cloudflare.com/client/v4/graphql` with `{data:{viewer:{accounts:[{workersInvocationsAdaptive:[{dimensions:{status:"success"},sum:{requests:1}}]}]}}}`, `/r2/buckets` with `{success:true,result:[{name:<fixture bucket>}]}`, `/workers/scripts` (exact suffix) with `{success:true,result:[{id:"emdash-fleet-watch",tag:"t"}]}`, `/workers/scripts/emdash-fleet-watch/settings|subdomain|schedules` with the binding/subdomain/cron shapes `run-watch-install` asserts, `/d1/database/` with `{success:true,result:{file_size:1024}}`, and everything else with 404 `not found`. Health-site checks tolerate every one of these (they map to fail/unknown check results, never a halt). On a positive spawn the shim reads `FLEET_SHIM_TOKEN` from the env and the dashboard answer advertises one overdue collection named `posts-<token>`, so a token-bearing `HealthApiError` message flows through the real redaction pipeline; negative spawns omit the variable and get the plain path.
  - Scripts spawn as `bun --preload <shim> <script> --workspace <ws>` with cwd = fixture repo root and env = PATH + the four credential names the registry declares — the same shape `run-backup.test.ts` uses. For `health-site` the criterion-1 spawn also passes `EMDASH_TOKEN` so main reaches wrangler instead of halting in `resolveSecret` (its missing-token halt would otherwise mask the root defect the case exists to expose).
  - Assertion per script: the log holds at least 2 lines, every line's cwd field is exactly `<repo>/website`, and no line's cwd is the repo root (string compare on `<cwd>|`, so `website` cannot pass as root). Post-fix exit is not asserted for `run-setup` (recorded list answers are static and its run halts after the rule-list mismatch — fine, the wrangler cwd observations exist before that) nor for `run-alert-test` (it legitimately parks in its 60-minute delivery poll, so the test polls the log with a hard deadline for the first post-`--version` line and then kills the child; the observations exist by then).
  - Why main is red per script: on main the factory receives the repo root, so `--version` and every real call log `<repo>` cwd — violating assertion two. `run-setup` on main instead dies at `--repo is required` before any wrangler call, so its red there is early-halt shaped; the post-fix green is what carries the regression value, recorded here honestly.
- **D7** Criterion 3's case file is `test/fleet-file-inputs.test.ts`: `validateHandoffSchema` over direct-mode handoffs `{route: backup|health|schedule-install, inputs: {fleet_path: "/srv/agency/emdash-fleet.yaml"}}` and `{route: register, inputs: {workspace: "site-a", EMDASH_FLEET_FILE: "/srv/agency/emdash-fleet.yaml"}}`, asserting `valid === true` and `errors` empty. Live-tree verified during planning: on main exactly one error each — `Invalid path for input fleet_path|EMDASH_FLEET_FILE: must be repo-relative ...` — and nothing else, so after the declaration edits the handoffs validate clean. `log_path` is built as `.spec/administration/logs/admin-emdash-fleet/<YYYY-MM-DD>-<id>.md` with the date computed from the same run's clock (the calendar-time rule).
- **D8** Criterion 4's cases extend `health-checks.test.ts` `worker-errors` describe: inline `{data:{viewer:{accounts:[{workersInvocationsAdaptive: groups}]}}}` graphql io-fakes — (a) `success` + `clientDisconnected` groups with requests pass; (b) `scriptThrewException` fails with `raw_status` that status; (c) an unknown status `exceededResources` fails. These use the exact P4 charting names, replacing nothing existing (the legacy `scriptThrew` cases stay). `clientDisconnected` with zero requests does not fail (guard `sum.requests > 0` unchanged).
- **D9** Doc edits land inside their code's unit, not as a separate wave: subroutine docs and SKILL.md lines are updated in the same commit series as the behavior they describe. `backup.md` needs no edit — it already says Wrangler runs from the app root. Human docs beyond `admin-emdash-fleet`'s own: none.
- **D10** The test commit also carries the call-site adaptations inside `test/wrangler-pin.test.ts` and `test/live-probe.ts` — both are test-surface files in the brief's own list, and the plan-write step owns every test change. Production call sites move in implementation wave 1.
- **D11** Open design questions answered: (1) the moved reader is `readEnvFileValue` verbatim (D3); (2) `skills:scan` and `contracts:verify` read subroutine input declarations only as key+type non-empty shape and never pin `type: path` (verified in `scan-skill-shape.ts` L542-590 and `contracts-verify.ts` L98-121), and `type: string` is a valid `MANIFEST_INPUT_TYPES` member — both accept the changed declarations unchanged.

## Interfaces needed (all exist)

- `resolveSite`/`siteContext` in `libraries/fleet.ts` — build `appRoot` today, unchanged.
- `readSecret`/`registerSecret`/`redact`/`SecretHalt` in `secret-env` — the moved reader joins this module.
- `store-wrangler.ts` + `recording-replay.ts` — wrangler answers from the 4.143.1 emdash recordings, including `p3-version` (`--version` exit 0, `4.143.1`) which the pin gate needs.
- `validateHandoffSchema` export from the handoff hook — criterion 3's boundary.
- Bun `--preload` — the only seam that replaces `fetch` inside a spawned script; verified present in the repo's bun (v1.4.5).

## Waves and units

Config is `implement: subagents`. Wave 1 holds three units (the maximum); wave 2 holds one. Because wave 1 holds more than one unit the run is not serial-solo and the whole plan runs delegated. All paths below are inside `.claude/skills/` unless the repo prefix is given.

### Wave 1 (parallel, no shared test resources, no cross-prerequisites)

- **U1 — runner signature and script call sites.** Owned paths: `admin-emdash-fleet/scripts/libraries/fleet-runner.ts`, `admin-emdash-fleet/scripts/backup-site.ts`, `admin-emdash-fleet/scripts/run-register.ts`, `admin-emdash-fleet/scripts/run-restore-drill.ts`, `admin-emdash-fleet/scripts/run-setup.ts`, `admin-emdash-fleet/scripts/run-watch-install.ts`, `admin-emdash-fleet/scripts/run-alert-test.ts`, `admin-emdash-fleet/scripts/write-heartbeat.ts`, `admin-emdash-fleet/scripts/write-health-heartbeat.ts`, `admin-emdash-fleet/subroutines/phases/setup.md`, `admin-emdash-fleet/SKILL.md`. Decisions: D1, D2, D9 (setup parts). Targeted test command: `bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` (the pin describe proves the factory; script-boundary cases go green only after U4 lands, which U1's report must state). Prerequisite: none.
- **U2 — check 6 allowlist.** Owned paths: `admin-emdash-fleet/scripts/libraries/health-checks.ts` (the `checkWorkerErrors` filter only), `admin-emdash-fleet/subroutines/phases/health.md` (all of it: check 6 line, `EMDASH_TOKEN` line final form, and the one-word `fleet_path` type flip — owned here so no second unit touches this file). Decisions: D5, D9 (health parts), criterion-3 obligation for health.md. Targeted test command: `bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts -t "worker-errors"` plus `bun test ./.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts`. Prerequisite: none.
- **U3 — fleet-file input declarations.** Owned paths: `admin-emdash-fleet/subroutines/phases/backup.md`, `admin-emdash-fleet/subroutines/phases/schedule-install.md`, `admin-emdash-fleet/subroutines/phases/register.md`. Decisions: D9 (declaration parts). Targeted test command: `bun test ./.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts`. Prerequisite: none.

### Wave 2

- **U4 — secret-env reader move and health-site token read.** Owned paths: `_shared/libraries/secret-env/index.ts`, `dev-build-emdash/scripts/launch-core.ts`, `admin-emdash-fleet/scripts/health-site.ts`. Decisions: D3, D4. Targeted test command: `bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` (now fully green), `bun test ./.claude/skills/admin-emdash-fleet/test/register.test.ts` (register harness untouched regression anchor), plus `bun run validators:verify-secret-env` and `bun run validators:verify-secret-env-index` (both cheap-lane verifiers read the edited index; EMDASH_TOKEN stays declared because content-update/run-acceptance/verify-client-acceptance still call `resolveSecret`, so no coverage row is added). Prerequisite: U1 — both edit `health-site.ts`'s call area and U4 adapts that file's `createFleetRunner` call.

## Build metadata

- Implement mode: `subagents` (from `akrogon config`), delegated waves as above; wave 1 launches U1/U2/U3 concurrently.
- Worktree build/setup: `bun install --frozen-lockfile --backend=copyfile` already ran in the leaf worktree (dependencies present; verified by the rehearsal runs).
- Cheap lane: `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify:cheap'\'''` — runs before implement end and covers `skills:typecheck` (which type-checks every edited production file), `skills:scan`, `contracts:verify`, `validators:verify-secret-env(-index)`.
- Criterion proofs: the four `akrogon run-check` commands under Done-criterion proofs, run in listed order after implementation, each green before the leaf moves to check.
- Test sizes: all proof commands are seconds-long. No live runs; no slow-run overlap applies.
- Merge checks (from config): `verify: akrogon verify --attempt <id>`, covering `cheap`.
- Lane gap disclosed: `test:emdash-fleet` is not wired into any `framework:verify` lane today; wiring it is outside this leaf's brief scope, and the criterion proof commands are the leaf's own regression surface.

## Done-criterion proofs

Runner for all: `akrogon run-check --name <label> -- <cmd>` with `<cmd>` a direct `bun test` invocation of the named file(s), cwd the leaf worktree. `bun test` exists on main (the repo's runner); the test files and fixtures may be new in the test commit. Sizes: seconds. Rerun triggers: any change to the exercised files, their helpers, fixtures or config since the last green run.

### Criterion 1 — wrangler cwd for the six scripts

- Mechanical behavior: for a subfolder fixture site, every fleet script that runs wrangler runs it with cwd `<repo>/website`; live REST/GraphQL faked by preload, wrangler recorded by shim.
- State before: scripts pass `process.cwd()` (repo root) to the factory. State after: the log shows only `<repo>/website` cwds.
- Product failure caught: a script resolving wrangler at the repo root — the #892/#906 recurrence — because no binary sitcom can pass: the root stub exists and would log the root cwd, failing the assertion.
- Test: `wrangler-pin.test.ts` extended with six spawned-script cases (helpers `cf-fetch-shim.ts` + inline fixture builder) plus the signature-adapted existing pin cases.
- Command: `akrogon run-check --name c1-wrangler-app-root -- bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts`
- Red on main: violation-red — the violation is main's own behavior; each spawn logs `<repo>` cwd lines (run-setup: early halt, D6).

### Criterion 2 — token from `<appRoot>/.env`, redacted, MISSING_ENV naming file

- Mechanical behavior: positive spawn (no `EMDASH_TOKEN` in spawn env, token only in `<repo>/website/.env`) writes `_runner/health/site-a.json` into the shim store whose overdue-publications observed line contains `<redacted>` where the shim's token-bearing collection slug would embed the token, and never the raw token; negative spawn (no token anywhere) exits non-zero with stderr naming `MISSING_ENV`, `EMDASH_TOKEN` and the absolute `<repo>/website/.env` path.
- Product failure caught: reading the token from the wrong file (#906) — on main the positive case halts `resolveSecret` before any record exists; leaking the token into health output — the redacted-slug assertion fails if registration is dropped; a MISSING_ENV halt that names only `.env` — the negative assertion requires the full path.
- Test: same fixture as criterion 1, in `wrangler-pin.test.ts` (script-boundary token behavior belongs beside the other health-site boundary cases; smallest real boundary is the script since main performs the read).
- Command: `akrogon run-check --name c2-token-env-file -- bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts -t "token"`
- Red on main: violation-red — positive case has no health record (halts at `resolveSecret`), negative stderr names `.env` but not the absolute path.

### Criterion 3 — schema validation admits host-absolute fleet file inputs

- Mechanical behavior: `validateHandoffSchema` returns `valid: true` with empty errors for all four subroutine handoffs carrying `/srv/agency/emdash-fleet.yaml`.
- Product failure caught: a declaration drift back to `type: path` re-introduces exactly the refusal #895 hit (verified live during planning: main's only error is the repo-relative refusal).
- Test: `test/fleet-file-inputs.test.ts` (new).
- Command: `akrogon run-check --name c3-fleet-file-inputs -- bun test ./.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts`
- Red on main: violation-red — every handoff invalid with the refusal error.

### Criterion 4 — check 6 status allowlist

- Mechanical behavior: success+clientDisconnected passes; scriptThrewException fails; unknown status fails.
- Product failure caught: alerting on visitors closing tabs (#907) — the exact regression the leaf exists to kill; the negative cases keep failure sensitivity for real error statuses.
- Test: `health-checks.test.ts` worker-errors describe extended.
- Command: `akrogon run-check --name c4-worker-errors-statuses -- bun test ./.claude/skills/admin-emdash-fleet/test/health-checks.test.ts -t "worker-errors"`
- Red on main: the clientDisconnected case is violation-red. The negative cases are green on main for the wrong reason (main fails everything non-success), so they are proven by the deliberate-break procedure: green rehearsal on the fixed filter, then a temporary edit removing `scriptThrewException`/`exceededResources` discrimination (revert to `!== "success"`), red output recorded, edit discarded.

## Condition tracing (decisions against done-criterion conditions)

- D1 vs criterion 1's "every wrangler call in the app root": value traced — `site.appRoot` is built once in `resolveSite` (fleet.ts L34-44) from `repo_root` + `repo_subdirectory`, passed through `createFleetRunner` into `createWranglerRunner` as the spawn cwd of every invocation including the pin `--version` probe. No later mutation point exists: the runner closes over the string. Conditions that could break between: a caller passing a stale/root object — that is exactly what the six boundary cases observe per script at the script boundary where the decision's kept state lives. Violation present on main → violation-red, no temporary edit needed.
- D4 vs criterion 2's "redacted in the health record": the registration inside `readEnvFileValue` is the single point that can break. Pre-leaf the violation is unrepresentable (the reader does not exist on main), so no temporary edit can rehearse it; recorded here as the one condition whose post-implementation break (deleting the `registerSecret` call inside the moved reader) would turn the positive criterion-2 case red through the token-bearing-slug observation. Every other condition of criterion 2 is violation-red on main.
- D5 vs criterion 4's "must fail on scriptThrewException/unknown": rehearsable — covered by the deliberate-break procedure in criterion 4 above.
- D2/D3/D6/D7/D8: pure mechanical edits whose entire observable result is the criterion's main result; no between-condition exists beyond what the cases above observe.

## Docs checklist

One line each, all inside `admin-emdash-fleet` or the two named libraries: `subroutines/phases/setup.md` (repo_root removed, command line), `subroutines/phases/health.md` (token line, check 6 line, fleet_path type), `subroutines/phases/backup.md` (fleet_path type), `subroutines/phases/schedule-install.md` (fleet_path type), `subroutines/phases/register.md` (EMDASH_FLEET_FILE/fleet_file types), `admin-emdash-fleet/SKILL.md` (setup row). No human doc outside the skill tree is affected.

## Notes for review

- Brief/design conflicts: none found; the design's reading of criterion 2 (file-only token, no env lookup) is adopted per the fork's recorded rebuttal and the no-fallback standing design.
- `run-setup`'s red on main is early-halt shaped (D6), not the root defect; disclosed deliberately.
- `backup.md` already documents the app-root behavior for backup-site and needs no edit.
- Proof-command owners: each criterion's command above is this plan's locked proof; corrections follow the proof-command rule.

## Test-run records

Test commit `d74f3248e5` on the leaf branch, no product code. Records are also in `implementation/` check/capture logs.

**Red on main (violation-red, before implementation):**

- c1-wrangler-app-root, exit 1. Four pre-existing pin cases red with `TypeError: The "paths[0]" property must be of type string, got undefined` — the rehearsed signature adaptation against main's three-parameter factory. Five script-boundary cases red with `expect(entries.every((entry) => entry.cwd === fixture.websiteRoot)).toBe(true)` failing — harness provenance: a manual out-of-check spawn on main logged the full main-shaped sequence `--version`, `r2 object put/get ...` all at the fixture repo root, never `<root>/website`, with exit 0 and correct stdout; a manual health-site spawn produced the complete nine-check flow, alert puts, and a written health record, all wrangler cwds at the repo root. run-setup red on zero log lines: main halts on the removed `--repo` parse before any invocation.
- c2-token-env-file, exit 1. Positive case red on `ENOENT` opening the health record — main reads the token from process env, never writes the record path the fixed script writes. Missing-token case red on stderr missing the absolute `.env` file path: main halts `MISSING_ENV: EMDASH_TOKEN must be present in .env` at `health-site.ts:138` inside `resolveSecret`.
- c3-fleet-file-inputs, exit 1. All four cases red: `Invalid path for input fleet_path: must be repo-relative ...` (and the same for `EMDASH_FLEET_FILE`) — the defect readied by `#906`.
- c4-worker-errors-statuses, exit 1. `clientDisconnected groups pass beside success groups` violation-red: main fails everything non-success. The negative cases pass on main — they are regression anchors, proven discriminating by the deliberate break below.

**Green rehearsals (temporary product edits, discarded after the run — leaf-branch worktree is clean of product edits):**

- rehearsal-green, exit 0, 16 pass 0 fail on `wrangler-pin.test.ts` with the full temporary implementation: new factory signature, all production call sites adapted, run-setup cwd, health-site token read, check-6 allowlist, secret-env reader, launch-core import. This rehearsal additionally proved the fixture deploy shape, the fetch shim routes, the kill-before-poll alert-test discipline and the redaction assertion (`<redacted>` in the overdue observation, token absent from the stored record) all hold against real script code.
- rehearsal-green-c3, exit 0, 4 pass 0 fail on `fleet-file-inputs.test.ts` with the five temporary `type: string` flips.
- c4 green rehearsal: exit 0, 42 pass 0 fail on the full `health-checks.test.ts` with the temporary allowlist edit.

**Criterion-4 deliberate break:** with the temporary allowlist in place, the filter was reverted one notch to `!== "success"` only: `clientDisconnected groups pass beside success groups` went red (`Expected "pass" Received "fail"`) while `scriptThrewException fails` and `an unknown status fails` stayed green — proving both the positive case discriminates the exact production behavior and the negative cases do not depend on it. Break discarded. Log: `implementation/check-c4-deliberate-break-*.log`.

**Deviations from the plan as first written:** bun test requires a `./` path prefix (commands updated above); run-alert-test terminated in 204ms because the shim log fills before the poll engages, so the kill fires almost immediately, not after seconds.

## Implementation notes

- 2026-11-28: the plan's lane-gap disclosure ("wiring is outside this leaf's brief scope") could not hold: `verify-aliases` refuses any new test file the `framework:verify` closure does not reach, so the first `akrogon verify` ran red with exactly `unwired: [fleet-file-inputs.test.ts]` — a failure the leaf's own diff causes. Resolution within the plan's scope: `test:emdash-fleet` (the whole suite, green at 310 pass on the rebased head) joins `framework:verify:rest-d` beside `test:emdash-routes`, wiring the new file and every fleet test with one word. This refines D9/D10's silent assumption that verify wiring was untouched; no locked decision changed.
