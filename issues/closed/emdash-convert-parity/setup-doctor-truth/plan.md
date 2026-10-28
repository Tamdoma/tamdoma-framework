# Plan: setup-doctor-truth

## Decisions

- D1 — cf-transport envelope carries `result_info`. `CfEnvelope<T>` gains optional `result_info?: { page?: number; per_page?: number; count?: number; total_count?: number; total_pages?: number }` (binding "optional"). `requestCf` dry-run returns `{ success: true, result: dryRunResult, result_info: { page: 1, total_pages: 1 } }` — the same paginated envelope shape for every caller. No other transport change; all other callers read only `result` and ignore the new field.
- D2 — `listZones` paginates on `result_info.total_pages`. Path per page: `/zones?account.id=<enc>&per_page=50&page=<N>`. Every page's `result_info` must be an object whose `total_pages` is a positive integer, checked on every page (binding 2a); the loop bound is the latest page's `total_pages`. Violations throw `new CfTransportError("api_error", JSON.stringify({ page, result_info: result_info ?? null }), operation, null)`. Answers the design's open question on status: `status: null` — the failure is not an HTTP-layer failure, and `mapTransport` emits no `status` context for null. The per-page `operation` is `connectors/cf-zone-list?page=<N>` for both `mapTransport` and `requestCf`, so every halt phase identifies the zone-list operation and the requested page; provider bodies stay verbatim in `error.body`. Results concatenate in provider page order; `zoneItems` keeps `zones[0]` semantics. The function returns only on success — a partial list is unreachable.
- D3 — app probe deleted. Remove `githubAppItems`, its call inside `githubProbeItems`, types `GithubInstallations`/`GithubInstallationRepositories`, and `cloudflareGithubAppSlug` (nothing else reads them). The `cloudflare-github-app` doc-anchor item remains via `docAnchorItems` untouched.
- D4 — one boundary resolution. `parseHandoff(handoffPath)` resolves the argument path itself through `resolveRepoPathField` before `readJsonFile`, then returns `{ handoff, declared }`: `declared` is a `structuredClone` taken before resolution; `handoff` carries every binding-listed filesystem field resolved — `inputs.registry_path`, `outputs.log_path`, `outputs.readiness_path`, `outputs.env_template_path`, `outputs.operator_guidance_path`, `smoke.project_root`, `smoke.project_config_path`, `smoke.prep_handoff_path`, `smoke.bring_up_handoff_path`, the same four on `provision`, and `inputs.deploy_handoff_path`. All other fields and `readJsonFile` are untouched. `resolveRepoPathField` already preserves foreign absolute paths (`/tmp/...`) and routes `/.spec/...` through `TAMDOMA_TEST_SPEC_ROOT`.
- D5 — generated handoff contents keep declared forms. `runSmokeHandoff` and `runProvisionHandoff` pass `declared` project objects (plus the resolved target paths) to `writePrepHandoff`, so `project_root`, `project_config_path`, `registry_path` and the derived `outputs.log_path` (dirname of the declared setup `log_path`) are written verbatim as declared. Reason, answers the design's open question and resolves a binding conflict: deploy's `resolveDeployPathField` (deploy-core.ts:172) refuses native absolute local paths, so embedding resolved absolutes would produce deploy handoffs the deploy runner rejects; embedding declared `/.spec/...` forms is what deploy resolves itself. Setup's own reads/writes use the resolved view: `provisionRepository` gets the resolved `project_root`, `writeJsonAtomic` targets are resolved.
- D6 — guarded smoke. `runGuardedSmoke` reads `inputs.deploy_handoff_path` through the resolved path, then spawns `["bun", resolveInRepo(script), declared.inputs.deploy_handoff_path]` with `cwd: repoRoot()`. The runner argument is the declared path (D5 reasoning: a resolved absolute is refused by deploy's resolver; deploy resolves `/.spec/...` itself). Runner script chosen by `deploy_action` exactly as today.
- D7 — serial-solo. All units touch `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`; U2 and U3 also share `setup-core.ts`. Every wave holds one unit, so implement-issue's rule has A implement the plan itself with no workers.
- D8 — test substrate. Subprocess proofs spawn `[process.execPath, <repo>/.claude/skills/dev-cf-workers-setup/scripts/run-setup.ts, <handoff arg>]` with `cwd: <repo>/.claude` (a repository subdirectory) and env `TAMDOMA_TEST_SPEC_ROOT=<tmp>/.spec`, `CLAUDE_PROJECT_DIR` unset — `walkUpFind` then binds the real repo root naturally, matching production. A separate in-process `Bun.spawn` stub asserts the deploy runner's script path, argument form, and `cwd: repoRoot()` (cwd is unobservable in a subprocess). Nothing is added: `repo-paths`, atomic write, and the existing fixture pattern supply all machinery.

## Read-first

- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — `parseHandoff`, `githubProbeItems`/`githubAppItems`, `runGuardedSmoke`, `runSetup`, `writePrepHandoff`, `runSmokeHandoff`, `runProvisionHandoff`.
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts` — `listZones`, `mapTransport`.
- `.claude/skills/_shared/libraries/cf-transport/index.ts` — `CfEnvelope`, `requestCf`, `CfTransportError`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `resolveInRepo`, `repoRoot`, `TEST_SPEC_ROOT_ENV`, `REPO_ROOT_MARKERS`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `resolveDeployPathField` (:172) refuses native absolute paths; `parseHandoff` (:181) resolves `/.spec/...` itself.
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — existing fixtures, `mockCloudflareSuccess`.
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/setup-contracts.ts` — `SetupHandoff` shape.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` fixture binding and `Bun.spawn` stub precedents.

## Interfaces needed

- `resolveRepoPathField(inputPath: string): string` — existing, `../../_shared/libraries/repo-paths` from `scripts/` (same depth as the `atomic-write` import).
- `resolveInRepo(...segments): string` and `repoRoot(): string` — same module.
- No new shared machinery; `structuredClone` for the declared copy.

## Ordered checklist (serial-solo)

| # | File / action | Criterion |
|---|---------------|-----------|
| 1 | `.claude/skills/_shared/libraries/cf-transport/index.ts`: optional `result_info` on `CfEnvelope`; dry-run envelope `{page: 1, total_pages: 1}` | 1, 2, 3 |
| 2 | `.claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts`: `listZones` page loop and metadata validation per D2 | 1, 2, 3 |
| 3 | `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: delete `githubAppItems` + types per D3 | 4 |
| 4 | `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: `parseHandoff` boundary resolution per D4 | 5, 6 |
| 5 | `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: `writePrepHandoff`/`runSmokeHandoff`/`runProvisionHandoff` declared-content forms per D5 | 5 |
| 6 | `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: `runGuardedSmoke` resolved read + repo-root spawn per D6 | 6 |
| 7 | `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`: planned tests below (test commit lands before product code, with `Test-Change:` trailer) | all |

Docs affected: none — SKILL.md, `doc-anchors.json`, and repo docs contain no reference to the deleted probe, zone paging, or handoff path forms.

## Criterion proofs

Each criterion is proven at the real boundary: `buildReadiness`/`listZones` with a mocked `fetch`/`ghApi` for criteria 1–4 (provider contract is the recorded live call P1/P2 in the fork); the real `run-setup.ts` as a subprocess for criteria 5–6. All proofs: `akrogon run-check --name <label> -- bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` (repo configured toolkit `bun:test`), size seconds, rerun trigger: any change to the owned files, the transport/resolver libraries, or the test file.

- C1 (three pages, every zone): test `doctor pages every zone page for a 150-zone account` — mocked `fetch` returns pages 1–3 of 50 zones each with `result_info.total_pages: 3`; asserts the three `/zones` request URLs carry `account.id`, `per_page=50`, `page=1..3` and `zone_discovery.derived_value` names all 150 zones. Catches the #443 regression (first page only). Condition check: "after requests for pages 1,2 and 3 carrying account.id, page, per_page=50" — D2 could break this by wrong URL params, wrong count of requests, or dropping zones; the test asserts URL set and zone names, shown red at HEAD (single-request `listZones`).
- C2 (single page; empty stays blocked): test `doctor requests one zones page when total_pages is one` — 50-zone single page, asserts exactly one `/zones` request. Catches over-fetching a second page (a real account with `total_pages: 1` would get a useless second request — the defect D2's bound prevents). Naturally green at HEAD (HEAD makes one request); shown red at planning by a temporary edit forcing a second page fetch, output recorded below, edit discarded before the test commit. Existing test `doctor blocks when Cloudflare zone discovery returns no zones` (fixture gains `result_info: {page:1,total_pages:1}`) proves the empty case — a condition case against D2's validation (an empty `result` with absent metadata must not halt); shown green naturally on HEAD and re-run.
- C3 (halt paths): test `doctor halts PROVIDER_ACCESS_FAILED on unusable zone pages` — three sub-cases against `runSetup`: later page HTTP failure (403 on page 2), page without `result_info`, `total_pages: 0`; each asserts `SetupHalt.code === "PROVIDER_ACCESS_FAILED"`, `phase` names `cf-zone-list` and the page, the message retains `result_info` or the provider body, and no readiness file is written (no partial list, no pass item). Catches a silently truncated zone list and a mapping regression. Shown red at HEAD (no paging/metadata handling).
- C4 (probe deleted): test `doctor emits no github_app_installation item and never calls user/installations` — `buildReadiness` with a `ghApi` runner that throws on `user/installations`, run for `dryRun` false and true; asserts no `github_app_installation` item exists and `doc_anchor.cloudflare-github-app` remains `pass`. Catches any reintroduced impossible probe and a wrong deletion that removes the doc anchor. Shown red at HEAD (probe runs and emits the item).
- C5 (boundary resolution): test `run-setup resolves /.spec/... handoff paths under TAMDOMA_TEST_SPEC_ROOT` — subprocess `doctor` dry-run with every path field declared `/.spec/...` asserts outputs land under `<tmp>/.spec/` and `!existsSync("/spec")`; a second handoff variant with `registry_path` as a real absolute `<tmp>/...` path proves absolute used as given. Subprocess `smoke_handoff` variant asserts the generated prep and bring-up handoffs exist at the resolved `/.spec/` targets and their contents carry the declared `/.spec/`/`/.temp/` strings verbatim. Catches the filesystem-root write and a contents-regression that would make generated handoffs unloadable by deploy. Shown red at HEAD (mkdir under `/spec` fails).
- C6 (guarded smoke): test `guarded_smoke spawns the deploy runner from the repo root` — in-process `Bun.spawn` stub asserts `cmd = ["bun", <repo>/.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts, "/.spec/setup/deploy-prep.json"]` and `cwd === repoRoot()`. Subprocess `guarded_smoke` sub-cases: `/.spec/...` `go_live` handoff → exit nonzero with `HALT: GO_LIVE_REFUSED` in the setup log (proves resolved read), and a `/.spec/...` prep handoff with deliberately invalid contents → child stderr contains `INVALID_HANDOFF` (proves the real runner script started from the repo root and resolved its `/.spec/...` argument). Catches the cwd-relative script path and unresolved handoff arg. Shown red at HEAD (relative script path + raw arg).

### Red records (filled at planning)

`akrogon run-check` log: `check plan-red-setup-tests-4: 1 <leaf>/implementation/check-plan-red-setup-tests-4-1793161435171-3484997.log` (bun test on the leaf test file at HEAD, 8 fails).

- C1 — `doctor pages every zone page for a 150-zone account`: `expect(zoneRequests).toHaveLength(3)` — Expected 3, received 1 (HEAD issues one `/zones` request, the #443 defect).
- C2 (single page) — green at HEAD as expected; deliberate-break shown red via a temporary `listZones` edit fetching `page=2` past `total_pages` (edit discarded before commit): `check plan-red-c2-single-page: 1 <leaf>/implementation/check-plan-red-c2-single-page-1793161396647-3481264.log` — `expect(zoneRequests).toHaveLength(1)` — Expected 1, received 2. The empty-zones condition case is the existing `doctor blocks when Cloudflare zone discovery returns no zones` (green at HEAD and stays green; its fixture gained `result_info`).
- C3 — `doctor halts PROVIDER_ACCESS_FAILED on unusable zone pages`: variant `later-page-http-failure` — `expect(error.phase).toContain("2")` — received `"connectors/cf-zone-list"` (single request, no per-page identity); later variants hit `runSetup resolved unexpectedly`.
- C4 — `doctor emits no github_app_installation item and never calls user/installations`: `expect(...includes("github_app_installation")).toBe(false)` — the item exists at HEAD; `doctor derives GitHub owner and private repo through gh api probes` also shows `+ "user/installations"` in the recorded endpoints.
- C5 — `run-setup resolves /.spec/... handoff paths under TAMDOMA_TEST_SPEC_ROOT`: subprocess exits 1 with `ENOENT: no such file or directory, open '/.spec/setup/doctor-spec.json'` (filesystem-root read, the handoff defect); the `smoke_handoff` test fails the same way on `/.spec/setup/smoke.json`.
- C6 — `guarded_smoke spawns the deploy runner from the repo root with the declared handoff path`: in-process `ENOENT` on `/.spec/setup/guarded-prep.json`; subprocess form: `guarded.log` never written (`ENOENT` on the fixture log), same unresolved-path defect.

## Notes for review

- D5 resolves the design's open question against literal binding: the binding lists `project_root`/`project_config_path` among resolved fields, but embed-resolved values are native absolute paths that deploy's `resolveDeployPathField` refuses (`INVALID_HANDOFF`), so declared contents are kept verbatim and resolution applies to the handoff object setup itself consumes. Deploy also rejects a resolved absolute `deploy_handoff_path` argument — the declared string is passed to the runner.
- Closed decision changed on evidence (design): `readiness-semantics` Taken "App installation probe reports but does not block" — the item no longer exists; it still never blocks.
- Excluded per design: convert work (convert-fit-parity), other endpoint paging, deploy repo-connection text.

## Implementation notes

- 2026-10-28: Remove the App-access probe instruction from `subroutines/phases/doctor.md` to apply design Q3's deleted-probe and no-App-access-claim contract to the loaded doctor procedure (review-B F1).

## Open limitation

Dry-run `result_info` is a fixed `{page: 1, total_pages: 1}` shape for every `requestCf` caller; no caller can dry-run a multi-page envelope, which is acceptable because dry-run exists to shape probes, not to replay paging.
