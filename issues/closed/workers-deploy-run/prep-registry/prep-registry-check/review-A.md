# Review A: prep-registry-check

- Base: `7190ac4b681c13d86036d33056f646adc3eabf22`
- Reviewed head: `e5b5843908e0c26b423e79f985f00c3282162e52`
- Verdict: **ready**

## Method

Read `brief.md`, `design.md`, `plan.md`, `implementation/report.md`, then `git diff origin/main...HEAD` (two commits: test `370c09eff`, fix `e5b584390`). Followed affected doc pointers: `SKILL.md` subroutine table (`validation/preflight` row), `subroutines/prep/resolve-deploy-target.md`, `subroutines/phases/bring-up.md`, `kit/quickref.md` — all name `.spec/shared/infrastructure/deploy-accounts.yaml`, matching `joinRegistryPath`; no documented behavior contradicts the new halt. Debate was off (`debate: "no"`); absent positions files expected.

## Findings

No Fix. No Nit.

Checks performed:

1. **Criterion 1** — `runPrep` reads the registry at `joinRegistryPath(project_config_path)` immediately after the join dispatch, before `detectAllNoindexDist`, `installReviewWrapper` and the `public/_headers` copy; every read variant (ENOENT, `YAMLException`, schema failure, unknown `account_label`) halts `INVALID_CONFIG`/`validation/preflight` with `registry_path` in context, reaching `writeFailure` through the existing catch. Tests assert the error file plus `deploy.yaml`/`wrangler.jsonc`/`public/_headers` absent, with `dist_root` wired so a base success would create `_headers` (proven red on base in `plan.md`).
2. **Criterion 2** — host compare `new URL(url).host` vs `${worker_name}.${workers_dev_subdomain}.workers.dev`, context `{workers_dev_url, observed_host, expected_host, registry_path}`; unparseable URL maps to `""` → typed halt, not a crash. Match case asserts a normal successful prep. Red on base shown.
3. **Criterion 3** — typed `readRegistry` is the single reader for `joinContextFor` (:1690), bring-up, go-live and review-off; the dead `readYaml`/`assertValidSchema` path is gone. Bring-up test asserts `phase: "validation/preflight"` and the replaced error file validates `deployErrorSchema`. Red on base shown (raw `Error` was thrown).
4. **Criterion 4** — `writeDone` removes `DEPLOY_ERROR_NAME` beside `logPath`, ENOENT-tolerant, other errors propagate; `writeDone`/`writeFailure` are mutually exclusive in every runner, so a fresh error file is never removed. Test seeds a real halt's error file then asserts absence after a green prep. Red on base shown.
5. **`resolveAccount` not used in prep** — no credential reads on the prep path, per design; join/emdash paths unaffected (join dispatch precedes the block; emdash goes through the same standalone tail).
6. **Two `readRegistry` copies kept** (D2) — matches the existing `readProjectConfig` duplication pattern; the access-gate copy's narrower typing is pre-existing shape, not a diff defect, and no criterion names the access-gate binary.
7. **Test rules** — `Test-Change` trailer present on the test commit; tests run the real `runPrep`/`runBringUp` boundary on temp fixtures, no mocks of the unit under test; `fixtureRegistry()` keeps one typed source so no copied required-field list (lesson honored).
8. **Report consistency** — commands, exit receipts and base/head match the recorded `run-check` lines and `akrogon verify` green receipt on `e5b584390`.

## Evidence

- `check deploy-core-full: 0` — 323 pass / 0 fail on head (`implementation/check-deploy-core-full-1792131797042-180724.log`)
- `check c1-prep-registry: 0`, `check c2-workers-dev-url: 0`, `check c3-bringup-registry: 0`, `check c4-stale-error-cleared: 0`
- `check typecheck-deploy-core: 0`
- `akrogon verify` green on `e5b5843908e0c26b423e79f985f00c3282162e52`
