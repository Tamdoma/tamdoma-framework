# Final-shape check D: workers-deploy

Slot D, 2026-11-21, framework main 32dda55826. Evidence is from files read today. No pick fails outright. Six lines need a small wording fix so the implementer does not guess.

## Defects

- C1. lock-corrections 2a, body line `HALT: <code>: <message>`.
  - Defect: the code prints twice if built from `error.code` and `error.message`.
  - Evidence: `DeployHalt` constructor in `dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` calls `super(\`${code}: ${message}\`)`. Setup's catch in `setup-core.ts` `runSetup` already writes `HALT: ${error.message}`.
  - Fix: say the line is `HALT: ${error.message}`.

- C2. build-variables 2a, "reads each declared value with `readSecret`, halting `MISSING_ENV`".
  - Defect: `readSecret` returns `{ ok: false }` and does not halt. Its sibling `resolveSecret` throws `SecretHalt`, which is not a `DeployHalt`, so the action catch would skip `writeFailure`: no error file, no FAILED log.
  - Evidence: `_shared/libraries/secret-env/index.ts` `readSecret`, `resolveSecret`. The right form is in `libraries/env-resolver.ts` `resolveAccount`.
  - Fix: name that form: `readSecret(name)`, then `halt("MISSING_ENV", name, "validation/preflight", { env_var: name })`.

- C3. build-variables 2a with 3a, EmDash go-live.
  - Defect: 3a sends declared names at both `assertEmdashTriggerVars` call sites, but 2a names a read point only in `runBringUp`. If go-live reads the values where it sends them, a missing value halts after mutations.
  - Evidence: in `runGoLive`, `client.deleteDnsRecord` runs between `resolveAccount` and `attachEmdashGoLiveConfig`. Inside `attachEmdashGoLiveConfig`, the `wrangler.jsonc` write, `commitExactFiles` and `pushProductionBranch` run before `assertEmdashTriggerVars`.
  - Fix: add that `runGoLive` on the EmDash profile reads the declared values right after its `resolveAccount`, with the same halt, and passes them down.

- C4. build-variables 1a, "schemas refuse `SITE`".
  - Defect: `BUN_VERSION` is also owned, and 3a puts declared names in the same PATCH object. A declared `BUN_VERSION` either gets overwritten silently or goes out as a secret, and then the read-back halts because GET shows a secret as `null`.
  - Evidence: `assertEmdashTriggerVars` in `deploy-core.ts` (`expected = { SITE, BUN_VERSION }`, `readBack[key]?.value !== value`). `dev-build-emdash/scripts/run-upgrade.ts` also PATCHes `BUN_VERSION`.
  - Fix: the schemas refuse `SITE` and `BUN_VERSION`.

- C5. build-variables 3a, "preview trigger the declared names in one PATCH".
  - Defect: with no declared names this reads as a PATCH with an empty body. Main makes no variable call on the preview trigger today, and an empty PATCH is unobserved.
  - Evidence: `runBringUp` (no call after the preview `createBuildTrigger`), `cf-rest.ts` `setTriggerBuildVariables` (would send `{}`).
  - Fix: add "no declared names: no preview call, and the production PATCH stays `{SITE}`". A site without `build_env` then makes the same calls as today.

- C6. build-variables 1a and 2a, join mode.
  - Defect: a join prep handoff passes the same prep schema, so it may carry `build_env`, and nothing reads it. A's 3a reason says a declaration is never silently ignored.
  - Evidence: `runJoinPrep` uses `project_config_path` and `buildAtCommit` only, and never calls `projectConfigFromPrep`. `runBringUp` returns `runJoinBringUp` before `resolveAccount`, so 2a's read point is never reached on a join.
  - Fix: one line in the leaf: join mode does not use `build_env`, and its local build reads the process environment.

## None

- lock-corrections 1a: none. Each of the five actions resolves its handoff before its `try`. The join actions are called from outside only by the deploy tests.
- lock-corrections 3a: none.
- n3-proof 1a: none.

## Checked and holding

- The schema keywords work: `libraries/json-schema.ts` uses Ajv 2020, so `pattern` and `not` are enforced.
- One schema file serves every reader of `deploy.yaml`: `run-access-gate.ts`, `dev-build-emdash/scripts/launch-core.ts` and `admin-emdash-fleet/scripts/libraries/fleet.ts` all load `data/project-deploy.schema.json`.
- "Values never reach error files or logs" holds for the new FAILED log too: `_shared/libraries/cf-transport/index.ts` redacts every error body with the registry that `readSecret` fills.
- A FAILED log at a library caller's path harms nothing: `launch-core.ts` and `end-offer.ts` only name `prep.log` and `bring-up.log`, they never read them.
- One limit to record, not a defect: `redact` has no minimum length. A short declared value such as `1` or `true` is replaced everywhere in recorded wrangler output and halt text. Parsing is safe because callers read `rawStdout`.
