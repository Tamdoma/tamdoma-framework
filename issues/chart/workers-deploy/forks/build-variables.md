# Build variables: #787

## Question

1. Where do the build-variable names come from, and what happens on a repeat prep that omits them? 1a optional prep input `build_env` written to `worker.build_env`, omitted means none (recommended); 1b prep keeps the prior list on omission.
2. How are values sent and checked? 2a `readSecret` per name, `MISSING_ENV` before any Cloudflare call, every declared name `is_secret: true`, no read-back check (recommended); 2b also read back `is_secret: true` and `value: null`.
3. Which triggers get them? 3a production SITE plus declared names, preview declared names only, EmDash production through the same PATCH (recommended); 3b per-name preview opt-in.

### Carries

- No decision section in #787; the "Suggested fix" is the reporter's idea (ordinary fork).
- Signposts 4a (fix the producer; no new check where something already catches the failure), 6a (no consumer edit, no migration).
- Map: slots/map-merged.md M12-M23, map-rebuttal-B.md, map-rebuttal-D.md.

## Findings

- Today (A F6, B F5, D G1): `runBringUp` calls `setTriggerBuildEnvironment(productionTriggerUuid, "https://<canonical_host>")` on every run, which is `setTriggerBuildVariables(uuid, {SITE})` (`cf-rest.ts`, PATCH then GET, `is_secret: false`, GET typed `{value: string}`); the preview trigger gets nothing; `triggerBuild` follows in the same run. EmDash `assertEmdashTriggerVars` sets SITE and BUN_VERSION with value read-back in `runEmdashBringUp` and `attachEmdashGoLiveConfig`; `dev-build-emdash/scripts/run-upgrade.ts` PATCHes BUN_VERSION alone.
- Cloudflare docs, better-than-training, read 2026-11-21 (A,B,D): "Set build variables" https://developers.cloudflare.com/api/resources/workers_builds/subresources/triggers/subresources/environment_variables/methods/upsert/ "Add or replace build-time variables and secrets without changing unspecified keys"; body `{NAME: {value, is_secret}}`; names begin with a letter or underscore and hold only letters, digits and underscores; values up to 5000 characters. "List build variables" (…/methods/list/): secret values not returned (null). Per-key DELETE exists. GET needs Workers CI Read, PATCH Workers CI Write, user-scoped token.
- Intake claim corrected (B F4, D G2): `runPrep` builds nothing; `subroutines/prep/emit-deploy-config.md` says prep does not build; only join prep builds (`buildAtCommit`). dev-build-astro on main has no `env.schema` (D G3).
- Values: `_shared/libraries/secret-env/index.ts` `readSecret` reads process env and registers redaction; `env-resolver.ts` `resolveAccount` halts `MISSING_ENV` with the name (A,B,D). `site-url-check.js` `SITE_ENV_FOREIGN_KEY` stays (D G5).
- Names: `projectConfigFromPrep` rebuilds `worker` from the handoff; `liveness_routes` is the optional-input precedent; `data/project-deploy.schema.json` closes `worker`; `data/deploy-handoff.schema.json` must name the new key explicitly (B rebuttal M16). Setup's `writePrepHandoff` is a second prep-handoff producer that the blueprint path does not use (Buffalo handoff `a5a62a6c` is `mode: blueprint`) (D rebuttal M16).
- Preview trigger runs the same `build_command` on `branch_includes: ["*"]` (D rebuttal O6).
- Create-to-PATCH window: a push by another actor between trigger creation and the PATCH builds without variables; existing for SITE (B F5).

## Taken

A's picks under full autopilot, 2026-11-21, not operator words:

- 1a. Optional prep handoff input `build_env` (list of names), written by `projectConfigFromPrep` to `deploy.yaml` `worker.build_env`; absent means none; both schemas, `PrepHandoff` and `ProjectDeployConfig` carry it; schemas refuse `SITE` and names off `^[A-Za-z_][A-Za-z0-9_]*$`; `_schema_version` stays 4.0.0 (optional field, signpost 6a). The prep dispatcher learns the input from the deploy skill's prep inputs (SKILL.md and `emit-deploy-config.md`): the names the site's build reads besides SITE. Reason: one producer per field, same pattern as `liveness_routes` (A,D). Rejected 1b: makes deploy.yaml an input to its own producer and needs a separate clear value (D). Standing dissent: B (keep the prior list on omission). Setup's `writePrepHandoff` is not threaded (D); recorded only.
- 2a. `runBringUp` reads each declared value with `readSecret` right after the account resolves, halting `MISSING_ENV` with the name before any Cloudflare mutation or wrangler call; values never reach handoffs, evidence, error files, logs, deploy.yaml or wrangler.jsonc. Each declared name goes `is_secret: true`; SITE stays `is_secret: false`. No read-back check on declared names; the GET result type admits `value: null`. Reason: the first build already fails loudly on a missing variable (`BUILD_POLL_FAILED`), so a read-back adds a check something else catches (signpost 4a), and it removes the leaf's dependence on how GET shows a secret (D). Rejected 2b. Standing dissent: B (read back `is_secret: true` and `value: null`).
- 3a. Every bring-up sends the full declared set: production trigger SITE plus declared names in one PATCH; preview trigger the declared names in one PATCH, no SITE as today; EmDash sends the declared names on its production trigger in the same PATCH as SITE and BUN_VERSION (`assertEmdashTriggerVars`, both call sites), its read-back still checking SITE and BUN_VERSION only. Reason: re-sending the declared set keeps trigger state rebuildable under merge or replace (B,D), and `worker.build_env` means the same thing on both profiles, so an EmDash declaration is never silently ignored (B's concern) without adding a refusal. Rejected 3b: a second list for a case no seed reports (D). Standing dissent: B (per-name preview opt-in), D (static only).
- Limits recorded: the leaf promises readiness before its own first build, not for a push between trigger creation and the PATCH (B); removing a name from the list does not delete it from the trigger under the documented upsert (B); any branch build can read the declared values (D).

Correction 2026-11-21, A (slots/final-check-B.md, slots/final-check-D.md; mechanisms made exact, no pick changed):

- Pick 1a: the schemas refuse `SITE` and `BUN_VERSION` (both framework-owned; `assertEmdashTriggerVars` checks BUN_VERSION's visible value) (B, D C4). Join mode does not use `build_env`: `runJoinPrep` never calls `projectConfigFromPrep` and `runJoinBringUp` returns before the read point; its local `buildAtCommit` reads the process environment (D C6).
- Pick 2a: the read form is `readSecret(name)` then `halt("MISSING_ENV", name, "validation/preflight", { env_var: name })`, as `env-resolver.ts` `resolveAccount` does; `resolveSecret` is not used because its `SecretHalt` is not a `DeployHalt` (D C2). `runGoLive` on the EmDash profile reads the declared values right after its `resolveAccount`, with the same halt, before `deleteDnsRecord` and the `attachEmdashGoLiveConfig` writes, and passes them to the shared setter (B, D C3).
- Pick 3a: with no declared names there is no preview call and the production PATCH stays `{SITE}`, so a site without `build_env` makes the same calls as today (B, D C5).
- Limit recorded: `redact` has no minimum length, so a short declared value (`1`, `true`) is replaced everywhere in recorded wrangler output and halt text; parsing is safe because callers read `rawStdout` (D).
