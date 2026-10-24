# Design: go-live-preflight

## Binding decisions, verbatim

### go-live-preconditions (issues/chart/workers-go-live/forks/go-live-preconditions.md)

A's pick under autopilot, 2026-10-21: "1a 2a 3a".

- 1a: `CONFIG_SYNC_SMOKE_REQUIRED` halts in every mode (dry run, unconfirmed, confirmed): remove the `dryRun` return and the `if (confirmed)` guard. Reason: a rehearsal that runs the same check cannot drift from the real run. Rejected 1b (a passing file reads as clean, the #351 failure) and 1c (collector and new error shape for little gain).
- 2a: expected CSP by `worker.runtime`. EmDash reads `header` of `src/emdash/csp-policy.json` from git at HEAD of the project repo before any mutation (committed bytes, never the working tree); static keeps `.build-published.json`. A's reading of the csp-owner carry: for a remotely built EmDash site the completed-build identity is the committed Worker policy at the commit whose build `assertBuildCommit` verifies, which is the explicit Worker header path the lock asks for. A missing or empty file halts `GO_LIVE_CSP_IDENTITY_MISSING` naming the EmDash path and the conversion remedy. Rejected 2b (pre-build source, not the Worker's header path), 2c `.build-published.json` from the remote build (no transport back to the checkout), 2d skip (removes the check).
- 3a: every halt that needs only local inputs and fires after the first external mutation today moves into preflight before `turnReviewModeOff`, in every mode: smoke, expected CSP, EmDash `production_trigger_uuid`, `d1_database_id`, `session_kv_id`, static Wrangler version. `attachEmdashGoLiveConfig` returns its commit; `live_commit_sha` (with `live_commit_at`) is persisted once `assertReadyCustomDomain` passes; any halt after attach carries the deployed commit and build in its failure record; `go_live.completed_at` is set only on full success. DNS restore is unchanged. Rejected 3b (other local halts stay after DNS deletion) and 3c (workers.dev compare against the previous EmDash build falsely halts; B withdrew it).
- No live proof: the leaf adds no new outside operation; its behaviour is ordering, source selection and persistence, proven with the existing fake clients. Standing dissent B recorded under Findings.

Standing dissent B (recorded in the fork): whether committed policy plus a verified build commit satisfies the csp-owner completed-build identity carry needed an explicit decision (recorded above as A's reading); a live disposable remote-built EmDash Worker should prove the committed policy reaches public responses.

### Carried locks

- csp-authority csp-owner Taken (operator 2026-10-06): the go-live check reads the built and served policy of the completed-build identity; EmDash headers are included or explicitly excluded; Worker-generated responses get an explicit header path.
- csp-effective-policy-check binding decision (closed): a missing or wrong published build root is a named input or build error with no fallback to project root, deliverable_dir or a previous phase. For static this leaf keeps `.build-published.json` and adds no fallback; for EmDash the committed Worker policy is the runtime's own identity, selected by `worker.runtime`, never by which file exists.
- dev-cf-workers-deploy SKILL.md invariants: dry run performs zero external mutation; only non-dry-run `bring_up` records smoke.

Excluded here: the sitemap-alias decisions (owner: sitemap-root-alias). Off route: join-mode go-live (`runJoinGoLive`), an age bound on smoke, DNS restore on post-attach CSP halts, migrating MDConsultingNY/see-beyond to the framework's EmDash CSP shape.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each bug fix shows its test red before and green after (criteria 1, 2, 3 and 5). The boundary is `runGoLive` with the existing fake Cloudflare client and `fetchServedCsp` dependency, a temporary git repository for the committed policy, and the existing deploy.yaml and evidence readers; no live run, no outside call, no new machinery. The existing tests "go_live dry run previews domain actions without requiring config-sync completion" and "go_live unconfirmed live preview emits occupied plan without config-sync smoke or mutation" encode the behaviour decision 1a reverses: delete or rewrite their smoke expectation with that reason, and seed valid smoke in the shared fixture helper for the other dry-run tests rather than per test. "go_live dry run records the served-CSP check as skipped without fetching" keeps its no-fetch assertion and gains a valid expected-policy input. Two shared harness changes are in this leaf: `prepareEmdashGoLiveFixture` (`deploy-core.test.ts:6815`) makes the project root a git repository whose HEAD commits `src/emdash/csp-policy.json`, since `createFixture` (`:846`) does no git init; and the `createFixture` Wrangler shim (`:852`, today `exit 0` with no output) prints the pinned Wrangler version, so static `config_declared` dry runs pass the moved version check. (A,C)

## Leaf architecture

- Owned: `runGoLive` preflight order, `assertConfigSyncSmokeSettled`, the expected-CSP reader (today `readPublishedCspHeader`), `attachEmdashGoLiveConfig` return value, the `live_commit_sha` persistence point, failure-record context for post-attach halts, and the go-live tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- Preflight order: zone and domain checks (today), smoke, expected CSP, EmDash resource and trigger presence, static Wrangler version, then client creation and the DNS preview; the dry and unconfirmed modes return their plan evidence after preflight as today.
- EmDash expected policy: `git show HEAD:./src/emdash/csp-policy.json` run in the project root (the `mediaGit` pattern used by `checkMediaRange` is the precedent), JSON `header` normalized with `normalizeServedCspText`. `attachEmdashGoLiveConfig` commits only the Wrangler config through `commitExactFiles`, so the go-live commit carries the same policy bytes. Open for the plan: confirm the go-live commit's parent is the HEAD read in preflight (review-off may commit first) and assert the policy path is unchanged between them, or re-read at the attach commit before the served compare.
- `attachEmdashGoLiveConfig` returns `{ siteUrl, commitSha, buildUuid }`; the EmDash `live_commit_sha` is that `commitSha`. Static keeps `reviewOff.commitSha ?? config.live_commit_sha`.
- Consumers of the changed state: `writeGoLiveEvidence` and `GoLiveEvidence` (unchanged shape; `csp_served_policy.expected_policy` now carries the runtime's policy); `persistLiveCommit` is the existing writer for `live_commit_sha` and `live_commit_at`; `writeFailure` writes `workers-deploy-error.json`. Halts raised inside `attachEmdashGoLiveConfig` after `assertBuildCommit` (today `readBackEmdashSiteUrl` at `deploy-core.ts:3622`) must carry the commit and build too, so caller-only enrichment after the helper returns is not enough (criterion 6). Open for the plan: catch-site enrichment versus context at each halt, within the existing deploy-log schema for failures. Static records carry no build UUID. (A,B)
- The live-commit write after readiness does not touch `go_live.completed_at`. Only the success write at `deploy-core.ts:3946` sets it. Removing it on failure would flip join routing (`deploy-core.ts:1962`) and `deployModeFor` (`libraries/hub-check.ts:129`) to create mode for a hub that is live. (A,B)
- `verifyServedCsp` keeps reading only `content-security-policy`; a Report-Only-only site halts `GO_LIVE_CSP_MISMATCH` after attach, now with the live commit recorded.
- `shouldRestoreAfter` is not changed.
