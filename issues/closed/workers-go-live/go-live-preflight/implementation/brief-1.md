# Sub-brief 1: go-live preflight ordering and live-commit persistence (unit U1)

## 1. Goal

Implement the plan's decisions D1–D7 inside `runGoLive` and its helpers in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`. The leaf is `go-live-preflight` (issues #351/#352): every halt that needs only local inputs must fire at `validation/preflight` in every mode (dry run, unconfirmed, confirmed), before the Cloudflare client is created; EmDash go-live must read its expected CSP from the committed worker policy; the attach commit must be persisted once domain readiness passes; and post-attach failure records must name the deployed commit and build.

Worktree: `/home/ivan/.akrogon/worktrees/framework/go-live-preflight-u1` (detached at the leaf's committed HEAD, which already contains the planned tests).

## 2. Numbered acceptance criteria

From the leaf's plan; the planned tests in `deploy-core.test.ts` (`describe("go-live preflight gates")`, 24 cases) are the proof. You write and edit NO test — a planned test that is wrong or stays red once your code is correct is a mismatch, return it, never fix the test.

1. `go_live` with `go_live.config_sync_smoke` missing, or a `durability_model`/`workers_dev_post_go_live` mismatch, halts `CONFIG_SYNC_SMOKE_REQUIRED` at `validation/preflight` in dry-run, unconfirmed and confirmed modes, before client creation.
2. Confirmed EmDash `go_live` with no `.build-published.json` and a committed `src/emdash/csp-policy.json` completes: `deploy.yaml` gets `go_live.completed_at`, `live_commit_sha` = the attach commit, `live_commit_at`; evidence `csp_served_policy.expected_policy` equals the committed header; an uncommitted working-tree edit of the policy file does not change `expected_policy`.
3. EmDash `go_live` whose HEAD has no `src/emdash/csp-policy.json` or no usable `header` halts `GO_LIVE_CSP_IDENTITY_MISSING` at `validation/preflight` with `context.path === "src/emdash/csp-policy.json"` and a `context.remedy` naming `write-policy.ts`, in every mode, before `turnReviewModeOff`/DNS/attach; static with no usable `.build-published.json` halts the same code at the same phase.
4. `config_declared` EmDash `go_live` missing `builds.production_trigger_uuid`, `d1_database_id` or `session_kv_id`, and static `config_declared` `go_live` with a Wrangler version mismatch, each halt with their existing codes (`BUILDS_TRIGGER_FAILED`, `INVALID_CONFIG`, `WRANGLER_VERSION_MISMATCH`/`WRANGLER_NOT_INSTALLED`) at `validation/preflight` in every mode, before client creation.
5. Confirmed EmDash `go_live` on a `deploy.yaml` already holding `live_commit_sha` + `go_live.completed_at`, halting after `assertReadyCustomDomain` passed (e.g. `GO_LIVE_CSP_MISMATCH`), leaves `live_commit_sha` = the attach commit and the earlier `completed_at` unchanged; the failure record names `commit_sha` and `build_uuid`. Same halt on a first go-live leaves `completed_at` absent.
6. Confirmed EmDash `go_live` halting `EMDASH_SITE_URL_MISMATCH` inside `attachEmdashGoLiveConfig` after the build is verified names `commit_sha` and `build_uuid` in `workers-deploy-error.json` and leaves `live_commit_sha`/earlier `completed_at` unchanged. A static `config_declared` `go_live` halting after attach names the going-live commit and no `build_uuid`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runGoLive` (:3743), `assertConfigSyncSmokeSettled` (:1065), `attachEmdashGoLiveConfig` (:3558), `readBackEmdashSiteUrl` (:3533), `readPublishedCspHeader` (:3639), `verifyServedCsp` (:3661), `persistLiveCommit` (:1934), `writeFailure` (:244), `checkMediaRange`/`mediaGit` (:1357), `turnReviewModeOff` (:3504), `shouldRestoreAfter` (:1572).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `DeployHalt.context` mutable record (:82), `ReadinessHalt extends DeployHalt` (:96), `halt` (:106).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — `assertWranglerVersion` (:148) already halts at `validation/preflight`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `describe("go-live preflight gates")` for the exact expected shapes.
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` — EmDash policy shape and the `write-policy.ts --out-policy` remedy wording.

## 4. Change list and needed interfaces

Owned paths: `scripts/deploy-core.ts` only. Shared test resource: `test/deploy-core.test.ts` (run, never edited). No other unit's output is consumed; U2 (docs) is independent.

1. `assertConfigSyncSmokeSettled`: drop the `dryRun` parameter and its early return; call it unconditionally in `runGoLive` (remove `if (confirmed)` at :3780).
2. New `readExpectedGoLiveCspHeader(config, projectRoot): Promise<string>`: `(config.worker.runtime ?? "static") === "emdash"` → `spawnSync("git", ["show", "HEAD:./src/emdash/csp-policy.json"], { cwd: projectRoot })` (the `mediaGit` pattern at :1364), `JSON.parse`, `normalizeServedCspText(header)`; any failure (nonzero git, bad JSON, no string `header`, normalize → null/empty) halts `GO_LIVE_CSP_IDENTITY_MISSING` at `validation/preflight` with `{ path: "src/emdash/csp-policy.json", remedy: "<write-policy.ts --out-policy … src/emdash/csp-policy.json command>" }`. Static arm: existing `readPublishedCspHeader`; change its halt phase to `validation/preflight` (keep code/messages).
3. In `runGoLive`, run preflight in this order, all before `readRegistry`/`resolveAccount`/`createCfRestClient`: zone/domain checks (already), `assertConfigSyncSmokeSettled(config)`, `expectedCspHeader = await readExpectedGoLiveCspHeader(config, project_root)`, EmDash `config_declared` id presence (same halts/codes as the ones inside `attachEmdashGoLiveConfig`: `INVALID_CONFIG` for `d1_database_id`/`session_kv_id` with `{ member: … }`, `BUILDS_TRIGGER_FAILED` for `production_trigger_uuid`), then for `config_declared` && `static` the `requiredWranglerVersion("static")` + `assertWranglerVersion` pair moved out of the attach branch.
4. `attachEmdashGoLiveConfig` returns `Promise<{ siteUrl: string; commitSha: string; buildUuid: string }>`; `readBackEmdashSiteUrl` gains a context arg merged into the `EMDASH_SITE_URL_MISMATCH` halt (`{ commit_sha: commitSha, build_uuid: buildUuid }`). Inside attach, wrap the code after `commitSha` exists in try/catch that fills `context.commit_sha ??=` on `DeployHalt` (so `EMDASH_BUILD_FAILED`/`BUILDS_TRIGGER_FAILED`/`EMDASH_SITE_URL_MISMATCH` all carry it). Keep the `build_uuid` values already in the existing halts.
5. After `assertReadyCustomDomain` passes: `liveCommitSha = emdash ? attach.commitSha : (reviewOff.commitSha ?? config.live_commit_sha)`; when defined, `config = await persistLiveCommit(project_config_path, config, liveCommitSha, new Date().toISOString())` — before the served-CSP verify, upload probe and media check. The final success write sets only `go_live.completed_at` (remove the `live_commit_sha`/`live_commit_at` spread from it). `completed_at` is never cleared on failure.
6. Confirmed-path served CSP: for EmDash re-read the committed policy via the same resolver after `attach` returns (HEAD is the attach commit in production; in tests HEAD is the fixture commit). Static reuses the preflight value.
7. Failure-record context: a `deployedContext` `{ commitSha, buildUuid? }` — set `{ commitSha: reviewOff.commitSha ?? config.live_commit_sha }` after `turnReviewModeOff` returns (only when that value is defined), and `{ commitSha: attach.commitSha, buildUuid: attach.buildUuid }` after emdash attach returns. In `runGoLive`'s catch, for any `DeployHalt` (covers `ReadinessHalt`), fill `error.context.commit_sha ??=` and `build_uuid ??=` from `deployedContext` before `shouldRestoreAfter`/`writeFailure`. Static never gets `build_uuid`.

Removed code: the `dryRun` early return in `assertConfigSyncSmokeSettled`, the id halts inside `attachEmdashGoLiveConfig` once they move to preflight (keep the render narrowing working — the resources are still read there; simplest is to keep the `?? halt(...)` expressions OR hoist the ids into locals — pick the smaller diff that keeps preflight halts reachable first), the `assertWranglerVersion` call inside the static attach branch, the `live_commit_sha` spread in the final write, and `readPublishedCspHeader`'s old phase strings.

## 5. Do-not, reasons and exceptions

- Do not write or edit tests; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch `shouldRestoreAfter`, `verifyServedCsp`, `GoLiveEvidence` shape, `writeDone`, `writeFailure`, docs, or any file outside `scripts/deploy-core.ts`. Exception: none — return a mismatch instead.
- Do not add halt codes (schema enum is fixed) or new fallbacks: a missing EmDash policy halts, never falls back to `.build-published.json` or working-tree files. Exception: none.
- Do not read `.env*` or hit real Cloudflare/git remotes; all tests use injected fakes. Exception: none.
- Do not change behavior outside `go_live` (`prep`, `bring_up`, `review_deploy`, join). The `worker.runtime` CSP switch applies only to `runGoLive`. Exception: none.
- Restating: a mismatch with evidence to A is the only allowed deviation; a revised brief from A authorizes anything else.

## 6. Ordered steps

1. Edit `assertConfigSyncSmokeSettled` + its call site (criterion 1). Run the `CONFIG_SYNC_SMOKE_REQUIRED at preflight` filter — dry/unconfirmed should flip green.
2. Add `readExpectedGoLiveCspHeader`, change `readPublishedCspHeader` phase, wire the preflight call (criteria 2–3 partially). Run the `GO_LIVE_CSP_IDENTITY_MISSING at preflight` filter.
3. Move the id/`production_trigger_uuid`/wrangler-version checks into preflight; remove them from `attachEmdashGoLiveConfig`/the static branch (criterion 4). Run the `before any external call` filters.
4. Change `attachEmdashGoLiveConfig` to return `{ siteUrl, commitSha, buildUuid }`, add the in-attach catch and the `readBackEmdashSiteUrl` context (criteria 5–6 partially).
5. Rewire `runGoLive`: post-readiness `persistLiveCommit`, final `completed_at`-only write, post-attach policy re-read for EmDash, `deployedContext` + catch fill (criteria 5–6). Run the whole `go-live preflight gates` filter — all 24 green.
6. Run the broader `go_live` regression filter (section 7). Fix regressions inside your own diff only.
7. Commit on the detached worktree with a conventional message (`fix:` or `feat:`); return the commit id and report.

Advisory size: about 1 file and under 12 turns. Clearly beyond that returns a mismatch with evidence.

## 7. Commands

Inside `/home/ivan/.akrogon/worktrees/framework/go-live-preflight-u1`:

- First, once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Criterion proof (must end green): `akrogon run-check --name 'preflight-gates' -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "go-live preflight gates"`
- Regression sweep: `akrogon run-check --name 'go-live-sweep' -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "go_live|emdash go-live"`
- Lint your file: `bunx biome lint .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (fix only NEW diagnostics your diff introduces).

You run only these targeted commands — never `akrogon verify` or the full `checks` command.

## 8. Done-when, evidence and report

All 24 `go-live preflight gates` cases green; the `go_live|emdash go-live` sweep green (pre-existing failures outside your diff's cause must be named with evidence); one commit on the detached HEAD; report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
