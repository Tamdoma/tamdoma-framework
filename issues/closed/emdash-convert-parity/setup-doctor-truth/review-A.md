# Review A: setup-doctor-truth

Base `c59d575f5`, reviewed head `e96955ca0` (diff `c59d575f5..e96955ca0`, 4 files: cf-transport, cf-setup, setup-core, setup-core.test).

## Verification evidence

- `check proof-setup-tests: 0` — `implementation/check-proof-setup-tests-1793161625703-3613329.log`, 28 pass / 0 fail on `e96955ca0`, covers criteria 1–6.
- `check proof-cf-transport: 0` — `implementation/check-proof-cf-transport-1793161627563-3617434.log`, 7 pass / 0 fail.
- `akrogon verify` green on `e96955ca0` (`verify leaf e96955ca0…: green`), including `test:cf-workers-setup`.
- Planned red records in `plan.md` confirmed against `check-plan-red-setup-tests-4` log: each new criterion test fails on the pre-change head for the reason the criterion names; the C2 single-page case green at HEAD got a deliberate-break red on the record (`check-plan-red-c2-single-page`).

## Judgment vs plan and brief

- C1/C2/C3: `listZones` requests `account.id`, `per_page=50`, `page=N` through the latest `total_pages`; every page's `total_pages` is validated inside `mapTransport`, so a missing or unusable value and a failed later page both reach `PROVIDER_ACCESS_FAILED` carrying the operation and page in `phase` and `result_info`/provider body in the message. A partial list is unreachable because `halt` throws before return. Dry-run returns the paginated envelope shape via D1.
- C4: `githubAppItems`, both `gh api user/installations` probes, the two types and `cloudflareGithubAppSlug` are gone; `githubProbeItems` keeps owner/repo probes; `doc_anchor.cloudflare-github-app` still emits `pass` via `docAnchorItems`.
- C5/C6: `parseHandoff` resolves the handoff path argument and every binding-listed field once through `resolveRepoPathField`, returning `{handoff, declared}`. Setup I/O uses resolved paths; generated handoff contents and the spawned runner argument keep declared forms — required, since deploy's `resolveDeployPathField` refuses native absolute local paths (plan D5/D6, verified at deploy-core.ts:172). `runGuardedSmoke` reads the resolved deploy handoff and spawns `bun <repo>/.claude/.../run-(prep|bring-up).ts` with `cwd: repoRoot()`. Other fields, `readJsonFile`, URLs, `output_dir`, `repo_subdirectory` untouched per binding.
- `Test-Change:` trailer present on the test commit `4e6f7bf5d` and matches the diff (added criterion tests, `result_info` fixture extension, deleted app-probe expectations — each tied to a criterion or the locked deletion).

## Docs

No `AREA.md` in the diff. `dev-cf-workers-setup` SKILL.md and `secret-env-operator-setup.md` describe operator actions, not the removed readiness item or handoff path forms; nothing they claim is now wrong. One line: no documented behavior changed.

## Findings

None blocking. One stylistic nit below.

N1 (Nit): `zones.push(...response.result)` inside the `mapTransport` thunk mutates outer state to keep the metadata validation inside the mapped call — readable, no defect; promoting it would need a cleaner two-call split with no correctness gain.

## Verdict

ready
