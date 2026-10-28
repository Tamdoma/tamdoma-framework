# Report: setup-doctor-truth

## Changed files

- `.claude/skills/_shared/libraries/cf-transport/index.ts` — `CfEnvelope<T>` gains optional `result_info`; `requestCf` dry-run returns `result_info: {page: 1, total_pages: 1}` (D1).
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts` — `listZones` walks `result_info.total_pages` at `per_page=50`, validating `total_pages` is a positive integer on every page inside `mapTransport`; failures throw `CfTransportError` (`api_error`, `status: null`) carrying `JSON.stringify({page, result_info})` and operation `connectors/cf-zone-list?page=N` (D2).
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` — deleted `githubAppItems`, `GithubInstallations`, `GithubInstallationRepositories`, `cloudflareGithubAppSlug` (D3); `parseHandoff` resolves the handoff path argument and every binding-listed filesystem field through `resolveRepoPathField` and returns `{handoff, declared}` (D4); `writePrepHandoff`/`runSmokeHandoff`/`runProvisionHandoff` write declared field values verbatim while I/O targets the resolved paths (D5); `runGuardedSmoke` reads the resolved deploy handoff and spawns `bun <repo>/.../run-prep.ts|run-bring-up.ts <declared path>` with `cwd: repoRoot()` (D6).
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` — planned criterion tests (committed `4e6f7bf5d` before product code with `Test-Change` trailer).

Serial-solo run per plan D7: every wave holds one unit, no workers.

## Refreshes

- Implement-open: `origin/main` `df108cdb9`, already current; base `df108cdb9`, head `b595bec1a`.
- Implement-end: rebased onto `origin/main` `c59d575f5` (spam-list-markdown leaf, disjoint files); head moved `b595bec1a`+product → `4e6f7bf5d`+`e96955ca0`. `AKROGON_BASE: c59d575f5`.

## Proofs (rebased head `e96955ca0`, base `c59d575f5`)

| Criterion | Command | Result |
|---|---|---|
| 1–6 (all leaf criteria share the test file) | `akrogon run-check --name proof-setup-tests -- bun test ./.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` | `check proof-setup-tests: 0` — 28 pass / 0 fail, `implementation/check-proof-setup-tests-1793161625703-3613329.log` |
| cf-transport consumers | `akrogon run-check --name proof-cf-transport -- bun test ./.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts` | `check proof-cf-transport: 0` — 7 pass / 0 fail, `implementation/check-proof-cf-transport-1793161627563-3617434.log` |
| `checks.cheap` | `akrogon verify` (runs `checks.cheap` on a fresh checkout incl. `test:cf-workers-setup`) | `verify leaf e96955ca0e8faa24dc67ff3a539008fe027b14f7: green` |

Criterion mapping: C1 → `doctor pages every zone page for a 150-zone account`; C2 → `doctor requests one zones page when total_pages is one` + existing `doctor blocks when Cloudflare zone discovery returns no zones`; C3 → `doctor halts PROVIDER_ACCESS_FAILED on unusable zone pages`; C4 → `doctor emits no github_app_installation item and never calls user/installations`; C5 → `run-setup resolves /.spec/... handoff paths under TAMDOMA_TEST_SPEC_ROOT` + `run-setup smoke_handoff writes generated handoffs at resolved /.spec/... targets with declared contents`; C6 → `guarded_smoke spawns the deploy runner from the repo root with the declared handoff path` + `run-setup guarded_smoke resolves the deploy handoff and starts the repo-root runner`.

## Known limitations

- Dry-run `result_info` is a fixed `{page: 1, total_pages: 1}` envelope for every `requestCf` caller (plan Open limitation).
- Deploy's `resolveDeployPathField` refuses native absolute local paths, so a genuinely absolute (`/tmp/...`) value embedded in a generated handoff stays unloadable by deploy — same as before this leaf (unchanged HEAD behavior).
- `merge_checks` (`verify`) run at merge per the brief's named commands only; not run here.

## Unverified criteria

None.
