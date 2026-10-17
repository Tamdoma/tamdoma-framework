# Plan: prep-registry-check

Source of truth: `brief.md` + `design.md` in this folder (debate off; direct synthesis). All owned code is under `.claude/skills/dev-cf-workers-deploy/` in the worktree.

## Read-first

- `design.md` (this folder) — verbatim chart bindings and leaf architecture.
- `brief.md` (this folder) — four done-criteria.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runPrep` (:2036), `readYaml` (:253), `parseProjectConfigYaml` (:285), `readRegistry` (:866), `readProjectConfig` (:854), `expectedCustomDomainTarget` (:1222), `joinRegistryPath`/`specRootForConfig` (:1517-1520), `joinContextFor` (:1684), `writeDone` (:223), `writeFailure` (:228).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` — `resolveAccount` reads credential env vars; prep must not call it.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` — registry contract (`workers_dev_subdomain` required).
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` (:26-35) — sibling `readRegistry` shape kept in parallel.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `createFixture` (:832), `writeFixtureRegistry` (:742), `writePrepFixtureHandoff` (:760), `fixturePaths` (:682; registry derived at `<root>/.spec/shared/infrastructure/deploy-accounts.yaml`, same as `joinRegistryPath(project_config_path)`), error-file assertions at :2355/:2369.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; prefer typed fixture helpers over `as unknown` casts.

## Decisions

- **D1** `readRegistry` in `deploy-core.ts` becomes fully typed, replacing the `readYaml` wrapper: ENOENT and `YAMLException` halt `INVALID_CONFIG` `"validation/preflight"` with context `{registry_path}`; schema failure halts `INVALID_CONFIG` `"validation/preflight"` with `{registry_path, validation_errors}` (`validateForHalt` errors, same shape as `readProjectConfig`). Other errors propagate. `readYaml` is deleted (only caller). One edit types every `readRegistry` consumer: `joinContextFor`, bring-up, go-live, review-off.
- **D2** The two `readRegistry` copies (deploy-core and `run-access-gate.ts`) stay separate, mirroring the two `readProjectConfig` copies. Access-gate keeps its schema (`readSchema` loader, `PHASE` constant); deploy-core keeps `validateForHalt`/JSON import. No shared extraction — no caller or criterion needs it.
- **D3** In `runPrep`, immediately after the join dispatch `return runJoinPrep(...)` (before every read and write of the standalone path): `const registry = await readRegistry(joinRegistryPath(handoff.inputs.project_config_path))`; find the entry `accounts.find(a => a.label === handoff.inputs.account_label)` else halt `INVALID_CONFIG` "account_label not found in deploy registry" with `{account_label, registry_path}` (extends `resolveAccount`'s message/context with `registry_path`, per criterion 1); compare `new URL(handoff.inputs.workers_dev_url).host` to `${handoff.inputs.worker_name}.${entry.workers_dev_subdomain}.workers.dev`; mismatch or unparseable URL halts `INVALID_CONFIG` with `{workers_dev_url, observed_host, expected_host, registry_path}`. Prep never calls `resolveAccount` (no Cloudflare call, no credential reads).
- **D4** `writeDone` additionally `rm`s `DEPLOY_ERROR_NAME` beside `logPath`, ignoring ENOENT and propagating other errors. Covers prep, join, bring-up, review-deploy, review-off, go-live through their existing success paths.
- **D5** Doc check resolved: `subroutines/phases/bring-up.md` (:29-31), `subroutines/prep/resolve-deploy-target.md` (:58,:105-136), `SKILL.md` (:37,:84-115), and `kit/quickref.md` (:16) all name `.spec/shared/infrastructure/deploy-accounts.yaml`, matching `joinRegistryPath`. No doc difference, no doc change.
- **D6** Registry fixtures derive from one typed `DeployAccountsRegistry` object (`fixtureRegistry()`); broken variants are produced by `rm`, raw YAML text, rest-destructuring `workers_dev_subdomain` off `accounts[0]`, or label rename — never a copied required-field list (design standing rule + LESSONS.md as-unknown lesson).

## Acceptance criteria → proof map

| # | Criterion (brief) | Proof command | Observation proving it | Size / rerun |
|---|---|---|---|---|
| 1 | Prep on missing/invalid-YAML/missing-`workers_dev_subdomain`/missing-label registry halts `INVALID_CONFIG` naming the registry path, writes typed error file, leaves `deploy.yaml`, `wrangler.jsonc`, `public/_headers` untouched. Failing on base first. | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "deploy registry"` | `runPrep` rejects `DeployHalt` `{code: INVALID_CONFIG, context.registry_path: <abs path>}` (+`validation_errors` string for schema case), `logs/workers-deploy-error.json` has `error_code: INVALID_CONFIG` and matching `registry_path`, and `deploy.yaml`/`wrangler.jsonc`/`public/_headers` absent (fixture handoff carries `dist_root` so base success would create it). Catches: prep skipping the registry entirely (base), untyped ENOENT/YAML/schema throws. | minutes; rerun when `runPrep`/`readRegistry` change |
| 2 | `workers_dev_url` host ≠ `<worker.name>.<workers_dev_subdomain>.workers.dev` halts `INVALID_CONFIG` naming both hosts, registry and deploy.yaml unchanged; matching host succeeds. | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "workers_dev_url"` | First `runPrep` rejects `{code: INVALID_CONFIG, context.observed_host, context.expected_host, context.registry_path}` with `deploy.yaml` absent and registry bytes unchanged; second `runPrep` with matching URL resolves and writes `deploy.yaml`. Base red because no comparison exists; deliberate-break signal = skipping the comparison. | seconds; rerun when host-check or `projectConfigFromPrep` changes |
| 3 | Bring-up on schema-failed registry halts `INVALID_CONFIG` before any Cloudflare call and the typed error file replaces an older one in the same log folder. Failing on base first. | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "schema-broken registry"` | `runBringUp` rejects `DeployHalt` `{code: INVALID_CONFIG, phase: "validation/preflight", context.registry_path}` — `validation/preflight` precedes every connector phase, and the default fixture fetch throws on any call — and `workers-deploy-error.json` parses as `deployErrorSchema` with `error_code: INVALID_CONFIG`, not the pre-seeded sentinel. Catches: untyped `assertValidSchema` throw (base) bypassing `writeFailure`. | seconds; rerun when `readRegistry` or bring-up ordering changes |
| 4 | A successful prep removes a `workers-deploy-error.json` left beside its log by an earlier halt. Failing on base first. | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "clears the error file"` | After a halted prep (package.json removed) writes the error file, a restored successful prep leaves `existsSync(errorPath) === false` plus prep evidence written. Catches: stale error file surviving success (base, #177 misdiagnosis). | seconds; rerun when `writeDone` changes |

No criterion needs `merge_checks`; the brief names no whole-suite run. Proof commands use the existing `bun:test` runner on the real `runPrep`/`runBringUp` boundary over temporary fixtures — no new machinery (standing design confirmed).

### Base-revision red evidence

All four planned runs executed on base `7190ac4b6` and failed for the missing behavior:

- C1 (`check c1-prep-registry: 1`): all three tests failed identically — `runPrep` resolved instead of rejecting (`Expected promise that rejects / Received promise that resolved`); base prep never reads the registry.
- C2 (`check c2-workers-dev-url: 1`): mismatch `runPrep` resolved; no host comparison exists on base.
- C3 (`check c3-bringup-registry: 1`): `runBringUp` rejected with untyped `[Error: <path> schema validation failed: data/accounts/0 must have required property 'workers_dev_subdomain']` — the raw `assertValidSchema` throw, not `DeployHalt INVALID_CONFIG`.
- C4 (`check c4-stale-error-cleared: 1`): `existsSync(errorFilePath)` stayed `true` after a successful prep (`Expected: false / Received: true`).

## File/criterion checklist

One unit; serial-solo run (single wave of one, implement-issue A implements it directly, no workers).

**W1/U1** — all owned surfaces, all four criteria:
- Owns `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: typed `readRegistry` + drop `readYaml` (D1), prep registry read + label lookup + host check after join dispatch (D3), `writeDone` error-file cleanup (D4).
- Owns `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: `fixtureRegistry()` helper wired into `writeFixtureRegistry`, then four new tests added beside the existing prep-halt tests (~:2330) in one commit landing before product code:
  1. `"prep halts INVALID_CONFIG when the deploy registry is missing"` — `rm` registry; asserts halt `{code, context.registry_path}`, error file, `deploy.yaml`/`wrangler.jsonc`/`public/_headers` absent.
  2. `"prep halts INVALID_CONFIG when the deploy registry is not valid YAML"` — raw `"{["` write; same assertions.
  3. `"prep halts INVALID_CONFIG when the deploy registry entry is unusable"` — one test, two subcases: (a) account without `workers_dev_subdomain` asserts `context.validation_errors`; (b) no `label: "primary"` asserts `context.account_label`; both assert `registry_path`, error file, and absent outputs.
  4. `"prep halts INVALID_CONFIG when workers_dev_url does not match the registry account"` — mismatch halts with both hosts in context, `deploy.yaml` absent, registry bytes unchanged; then matching `workers_dev_url` resolves and writes `deploy.yaml`.
  5. `"bring_up halts INVALID_CONFIG on a schema-broken registry and replaces the error file"` — valid prep, sentinel `workers-deploy-error.json`, broken registry; asserts `DeployHalt` `{code, phase: "validation/preflight", context.registry_path}` and the replaced file validates as `deployErrorSchema` with `error_code: INVALID_CONFIG`.
  6. `"a successful prep clears the error file a halted run left"` — remove `package.json` → halt leaves error file; restore → success leaves no error file and a done log.
- Depends on nothing; shared test resources: none (per-test `mkdtemp` fixtures).
- Docs affected: none (D5).

## Blockers

None. `akrogon status prep-registry-check` reports no `Missing:` env lines; the design names no credentials (`inputs/produces/grants` all empty; fixture env vars set by `beforeEach`).

## Implementation notes

- 2026-10-16 check.fix: any test fixture that invokes `runPrep` must materialize a schema-valid `deploy-accounts.yaml` at `joinRegistryPath(project_config_path)` with an entry matching the handoff `account_label` and a `workers_dev_subdomain` whose `<worker.name>.<subdomain>.workers.dev` equals the handoff `workers_dev_url` host. Consequence of D1+D3; landed as the csp-spine fixture repair (F1).

## Notes

- Open limitation preserved: a deleted-`account_label`/`workers_dev_url` handoff input still fails at the handoff schema gate, not here — handoff validation stays the boundary owner.
- #176 doc alignment and the `output_dir` halt detail belong to leaf prep-docs; zone/custom-domain rules to no-zone-yet; the `_headers` writer itself to headers-single-writer — all out of scope here.
