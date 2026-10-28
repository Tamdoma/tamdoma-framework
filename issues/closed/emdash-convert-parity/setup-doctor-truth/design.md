# Design: setup-doctor-truth

## Binding decisions, verbatim

### Convert fork (issues/chart/emdash-convert-parity/forks/convert.md, `## Taken`; A's autopilot pick, not operator words)

**Q2 2a.** Binding: `listZones` requests `page=N&per_page=50` from 1 through `result_info.total_pages`; `result_info.total_pages` is validated as a positive integer on every page; a missing or unusable value, or a failed later page, raises `CfTransportError` with the operation, page number and the received `result_info`; no partial list is ever returned; dry-run returns the same paginated envelope shape; other transport callers are unchanged. Rejected: per_page only, stop at target, partial results.

**Q3 3a.** Binding: delete `githubAppItems`, its two `gh api` probes and their types; the doctor emits no `github_app_installation` item and makes no App-access claim; the `cloudflare-github-app` doc anchor stays. Reason: P2 shows the probe can never pass for the identity setup uses; deploy's repo connection is the authority. Rejected: failure item (asks for an impossible repair, reverses the closed decision), `pass` with `probe-failed`. Cost: a missing install surfaces at deploy repo connection. B agrees.

**Q4 4a.** Binding: every declared filesystem path is resolved once at the setup boundary with `resolveRepoPathField`: the handoff argument, `registry_path`, `log_path`, `readiness_path`, env template and guidance paths, smoke and provision `project_root`, `project_config_path`, `prep_handoff_path`, `bring_up_handoff_path`, `deploy_handoff_path`; guarded smoke resolves its runner script against the repo root and runs it with `cwd` at the repo root; URL, hostname, `output_dir` and `repo_subdirectory` fields and `readJsonFile` stay unchanged. Rejected: `path.resolve`, stripping slashes, scratch copies, changing the shared reader.

**Q5 5a.** Two parallel leaves, `convert-fit-parity` (Q1) and `setup-doctor-truth` (Q2-Q4), no blocked-by. Reason: one file family for the setup fixes, one review, fewer sessions. Standing dissent B: prefers four leaves as a packaging choice.

Closed decision this leaf changes on evidence: `issues/closed/cf-workers-setup-friction/chart/forks/readiness-semantics.md` Taken, "App installation probe reports but does not block". The item now does not exist; it still never blocks.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1 (owned by convert-fit-parity).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 1-4 are proven at `buildReadiness` / `createCfSetupClient` in `dev-cf-workers-setup/test/setup-core.test.ts` with the existing mocked `fetch` and `ghApi` runner (the outside contract is the recorded real call P1, `readiness.yaml` proofs); criteria 1 and 3 fail before the change. Criteria 5 and 6 are proven by running the real `run-setup.ts` entry point as a subprocess from a subdirectory under the resolver's `TAMDOMA_TEST_SPEC_ROOT` binding, with temporary directories removed after. The existing test "doctor reports zero secret and blocked counts with repo_id and failing app probe" holds the closed expectation tied to the deleted probe; replace its app-probe part with criterion 4 and keep its zero-count assertions. No live call, no new machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/cf-transport/index.ts`: `CfEnvelope` may declare an optional `result_info`; `requestCf` behavior is unchanged for every other caller.
- `.claude/skills/dev-cf-workers-setup/scripts/libraries/cf-setup.ts` `listZones`: the page traversal and validation; dry-run returns one full envelope with `result_info` `{page: 1, total_pages: 1}`.
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts`: delete `githubAppItems` and drop it from `githubProbeItems`; delete `GithubInstallations` / `GithubInstallationRepositories` types and `cloudflareGithubAppSlug` if nothing else reads them; resolve path fields in `parseHandoff` (or one function it calls) so every later reader receives resolved paths; `runGuardedSmoke` spawns `resolveInRepo(<runner>)` with `cwd: repoRoot()`.
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`.

Consumers of the changed state:
- `zoneItems` uses `zones[0]` for the disposable hostname proposal; order stays the provider's page order.
- `mapTransport` in `cf-setup.ts` maps `CfTransportError` to the `PROVIDER_ACCESS_FAILED` setup halt that `runSetup` logs; the new missing-metadata failure is raised as a `CfTransportError` inside the mapped call so it reaches that halt with operation, page and detail. (A,B) Open for the plan: the status value to report for a 2xx page whose metadata is unusable (`CfTransportError.status` is nullable).
- `buildReadiness` callers in `runSetup` read `handoff.inputs.registry_path`, `handoff.inputs.smoke`, `handoff.inputs.provision`; they receive resolved paths after the boundary step.
- `writePrepHandoff`, `runSmokeHandoff` and `runProvisionHandoff` write generated handoffs whose contents may embed paths; Open for the plan: whether written handoff contents keep the declared `/.spec/...` form (preferred, so the deploy runner resolves them itself) while only I/O uses resolved paths.
- `dev-cf-workers-deploy` runners receive the deploy handoff path argument; they already resolve repo-root paths (closed leaf `deploy-path-reproduction`); passing the resolved absolute path is also accepted by `resolveRepoPathField`.
- `operator guidance` output lists non-pass items; with the app item gone it has nothing to list for the app.

Exclusions: convert work (convert-fit-parity); paging of any other Cloudflare endpoint; deploy's repo-connection error text.
