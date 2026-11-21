# Map A: workers-deploy

Slot A, written 2026-11-21 against framework main 32dda55826, before reading map-B.md or map-D.md.

## #794 (lock, forks/decision-794.md)

F1. The lock holds on main. `deploy-core.ts` `writeDone` writes bare `DONE\nLog: <path>`; `dev-cf-pages-deploy/scripts/deploy-core.ts` already calls `writeLogFacts(log_path, {skill, outcome: "DONE", coverage: {kind: "complete"}, units: [], inventory: [], local_plans: []}, body)`. Mechanic adapts: main's `LogFactsWrite.coverage` is `{kind: "complete"}`, not the bare word `complete` the lock text shows (signpost 2a). Tier: better-than-training, inspected code.

F2. Finding against the lock (non-blocking): every action catch calls `writeFailure` only for `error instanceof DeployHalt` (`runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive`). Plain `Error` throws exist on the action paths: `libraries/json-schema.ts` (schema validation), `libraries/unchanged-output.ts` (`command failed`), fetch network errors. On a rerun to the same `log_path` after an earlier DONE, such a throw reaches no `writeFailure`, so the earlier DONE log stays and completion reads a stale success. The lock's Done when ("A halted action leaves no DONE log at its log_path") is satisfied only for `DeployHalt`. Smallest fix in the lock's own spirit: remove the log at `log_path` when the action starts (before any work), instead of only inside `writeFailure`. That one step covers both lock cases (join go-live halt after `writeDone`, failed rerun) and every non-halt throw. Cost: none beyond one `rm(force)` per action.

F3. `runJoinGoLive` writes DONE and then halts `CUSTOM_DOMAIN_HTTP_FAILED`. Moving `writeDone` after the halt check removes the case at the source. With F2's start-of-action removal plus the lock's `writeFailure` removal, the order still matters: `writeFailure` runs in the catch after `writeDone`, so the lock's removal handles it. Record only; no change beyond the lock.

F4. `writeLogFacts` validates against `logFactsContextForLogPath` (hook state) and throws `UnresolvedLogFacts` before writing. A throw happens after the deploy succeeded (the lock names this risk for `local_plans`). `units: []` is right only if these handoffs carry no `work.items` unit ids; contracts.ts shows none. A done-criterion should run the writer with a real dispatch context (handoff with the dispatched skill), not a null context, since fixtures run null context today (the seed's suspected cause).

F5. Setup (`setup-core.ts` `runSetup`): the catch writes `DONE\nHALT:` for `SetupHalt` and `DeployHalt`. The lock writes `result: FAILED` through `writeLogFacts`. Plain errors leave no log (none written), so no stale DONE unless a prior run left one: same class as F2. Start-of-action removal fixes it too.

## #787 (no decision; ordinary forks)

F6. Today only the production trigger gets build variables: `runBringUp` calls `client.setTriggerBuildEnvironment(productionTriggerUuid, "https://<canonical_host>")`, which is `setTriggerBuildVariables(uuid, {SITE})`. The preview trigger gets none. `runEmdashBringUp` already writes two variables with read-back in `assertEmdashTriggerVars`. So the multi-variable write exists; only names and values are missing.

F7. Cloudflare API, "Set build variables" (`PATCH /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables`), https://developers.cloudflare.com/api/resources/workers_builds/subresources/triggers/subresources/environment_variables/methods/upsert/ read 2026-11-21: an upsert that leaves unspecified keys unchanged; body `{NAME: {value, is_secret}}`; secret values read back as null; deletion by null is documented only for the worker-level endpoint. Tier: better-than-training (primary docs). Consequence: a rerun does not drop variables an operator added by hand, by documented behavior, and a read-back can verify presence of secret variables but not their value. Not yet observed (needs row N3).

F8. Values: `_shared/libraries/secret-env` `readSecret(envVar)` reads `process.env`, registers the value for redaction, and callers halt `MISSING_ENV` with the name. Standing design puts every secret in the consumer repo's gitignored .env. So values come from process env through `readSecret`, no new reader. `site-url-check.js` `SITE_ENV_FOREIGN_KEY` keeps `.env.production` to SITE only; nothing here changes it.

F9. Names, fork Q1: where does the list of build-variable names come from?
- Q1a (A's pick): a prep handoff input `build_env: [NAME...]`, copied by prep into deploy.yaml `worker.build_env`, read by bring_up. The prep dispatcher already reads the site; prep validates names against the API's name rule (letter or underscore start, letters, digits, underscore) and refuses `SITE` (owned by the script). One writer, one reader, no config parsing.
- Q1b: prep parses Astro `env.schema` from `astro.config.*`. Rejected: needs executing or parsing the consumer's config; a second parser of Astro's contract.
- Q1c: bring_up reads every key in .env. Rejected: pushes unrelated secrets (Cloudflare token) into builds.

F10. Secret flag, fork Q2: send every listed variable with `is_secret: true` (A's pick). Builds still read them; public values just stay hidden in the dashboard; no per-name classification. Read-back checks key presence for listed names and value for SITE. Rejected: a per-name `secret` flag (adds a field and a choice per variable, buys only dashboard visibility).

F11. Scope, fork Q3: both production and preview triggers get SITE plus the listed variables in one call each (A's pick); a preview branch build of a Shopify site fails otherwise. Cost: one more PATCH per bring-up.

F12. Proof, fork Q4: the leaf names one external operation, the trigger env-var PATCH with `is_secret: true` and a GET read-back. Take requires one real observation with the leaf's identity: a reversible write on a throwaway trigger (create trigger or reuse a disposable one, PATCH one secret and one plain key, PATCH a second time with one key only, GET shows both keys with the secret null, cleanup deletes the throwaway trigger, absence read-back). That waits on N3 (credential name, account and grant). Charting continues; only #787's handoff waits.

F13. Split: #794 and #787 share files (`deploy-core.ts`) but no consumed output. Two leaves, no blocked-by. #794's leaf hands off now (local proofs only); #787's leaf is drafted and held on N3. A deploy-skill SKILL.md line telling the prep dispatcher to pass `build_env` is part of #787's leaf (it is the writer of the input).

F14. Recording families (N1): no recorded family replays dev-cf-workers-deploy prose; script-only changes plus one SKILL.md line owe no re-record. To confirm by grep in .claude/hooks/tests/fixtures.

F15. Open-leaf overlap: grep of issues/open for dev-cf-workers, log-facts and deploy-core finds only review files mentioning them; no open leaf edits these scripts.

## Pitfalls

- P1 stale DONE after a plain error (F2): removed by start-of-action log removal, with a done-criterion: rerun with a plain error after an earlier DONE leaves no log at log_path.
- P2 writer throws after deploy (F4): removed by a done-criterion that each action's success log parses with its real dispatch context.
- P3 secret leak in logs: values go through `readSecret` (redaction registered) and evidence records names only.
- P4 operator-added variables dropped on rerun: documented upsert (F7), observed by the N3 proof.
- P5 a name the API refuses fails mid bring-up after trigger creation: prep refuses bad names before any outside call.
