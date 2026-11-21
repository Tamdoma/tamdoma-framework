# Map D: workers-deploy (#794, #787)

Slot D, 2026-11-21. Framework main at 32dda55826. All code claims come from files read today on main unless a tier says otherwise. Tiers: operator, practitioner (code or consumer state I read), better-than-training (public doc read today), model-knowledge.

## Verdict

- V1. #794 lands as locked. Buffalo's installed copy differs from main in exactly the lock's hunks, and `log-facts.ts` is byte-identical. No drift to adapt.
- V2. The lock's removal in `writeFailure` covers halts only. A rerun that crashes or is killed never reaches `writeFailure`, so the lock's own second case is half covered (F5). One line per action closes it.
- V3. The lock's "Not in scope" line is wrong about one file: `teardown-core.ts` does write a bare `DONE` log file (F9). Same defect, third skill.
- V4. #787 needs no live Cloudflare call to hand off. Cloudflare documents the PATCH as a merge, and a design that re-sends the declared set on every run does not depend on that (G4, G7).
- V5. Two leaves, no blocked-by between them, no blocked-by on open work, no re-record.

## Leaves

- L1 `deploy-log-facts` (#794): deploy and setup scripts write the dispatch log through `writeLogFacts`; a failed action leaves no DONE log. Deterministic.
- L2 `bring-up-build-variables` (#787): prep records build variable names; bring_up sets them on both triggers before the first build. Deterministic, fake client.
- Completion owner: #794 closes on L1, #787 closes on L2.

## #794 findings

### F1. The lock holds on main as written

- Evidence (practitioner, 2026-11-21): `diff` of Buffalo's `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` against main shows 10 changed lines: the `writeLogFacts` import, `writeDone`'s first two lines, and `rm(logPath, { force: true })` at the top of `writeFailure`. `setup-core.ts` differs only by `writeSetupLog` and its 6 call sites. `log-facts.ts` has no diff.
- Call sites on main, all covered by the two helper edits:
  - `writeDone`: `runJoinPrep`, `runJoinBringUp`, `runJoinGoLive`, `runPrep`, `runReviewDeploy`, `runEmdashBringUp`, `runBringUp`, and `writeGoLiveEvidence` inside `runGoLive` (8).
  - `writeFailure`: catches of `runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive` (two branches).
- Correction to the brief's list: `runEmdashBringUp`, `runJoinPrep`, `runJoinBringUp` and `runJoinGoLive` have no catch of their own. Each runs inside its caller's `try`, so its halts reach the caller's `writeFailure`. Verified per call: `runPrep` → `runJoinPrep`, `runBringUp` → `runJoinBringUp` and `runEmdashBringUp`, `runGoLive` → `runJoinGoLive`.
- The pages pattern matches: `dev-cf-pages-deploy/scripts/deploy-core.ts` passes a `resolveRepoPathField` path to `writeLogFacts` with the same fixed facts, as workers will.
- Pick: port the hunks as they are. Cost: about 20 changed lines plus tests.

### F2. `units: []` matches what the handoffs carry

- `contextFromHandoff` takes `unit_ids` from `handoff.work.items`. `checkContext` demands exactly those ids in `units`.
- Evidence (practitioner): the blueprint phases `deployment-prep`, `deployment-bringup`, `deployment-go-live` in `ecommerce-website.md` declare `skill`, `scope`, `route` and no units. Buffalo handoffs `a5a62a6c` (prep) and `6d044678` (review_deploy) have no `work` key. Top keys: `$schema, id, mode, skill, blueprint, phase, scope, route, outputs, objective, inputs`.
- `local_plans: []` can never fail: `checkContext` only checks ids that are listed.
- Pitfall: a future deploy handoff with `work.items` makes `writeLogFacts` throw after the deploy succeeded. Nothing produces one today. What removes it: F3's seeded test, one per route.

### F3. The tests as listed do not prove Done-when 1

- Done-when 1 says the log resolves "with the dispatch context". `writeLogFacts` gets that context from `logFactsContextForLogPath`, which reads hook state.
- Evidence (practitioner): the workers and setup test dirs contain no `hook-state`, `skill_dispatches` or `active_declared_output_windows`. So every test write runs with a null context and skips `checkContext`. The intake says the same ("fixtures run with a null log-facts context").
- Pick: add one seeded test per script, copying `seedDeployDispatchContext` from `dev-cf-pages-deploy/test/deploy-core.test.ts` (it calls `openDeclaredOutputWindow`). Assert `readLogFacts(logPath, contextFromHandoff(handoff, skill))` resolves for a prep handoff with `route: prep` and a setup doctor handoff. Cost: two tests.
- Rejected: rely on the Buffalo live prep proof. It covers one route on one site.

### F4. `writeLogFacts` can throw after a successful deploy

- `UnresolvedLogFacts` is not a `DeployHalt`. The action catch skips `writeFailure`, the process exits non-zero, and no error file is written. The evidence JSON and `deploy.yaml` (including `go_live.completed_at`) are already on disk.
- When it can throw with these fixed facts: only on a skill mismatch or a units mismatch (F2). A skill mismatch needs the log path to be the declared log of another skill's dispatch. `buildDeclaredOutputAuthority` puts only `outputs.log_path` in `exact_paths`.
- Library callers checked (practitioner): `dev-build-emdash/scripts/launch-core.ts` (`prep.log`, `bring-up.log` under its evidence dir), `end-offer.ts` (`prep.log`), setup's `runGuardedSmoke` (`workers-smoke-*.log`), `hooks/tests/csp-spine.test.ts`. Each writes its own sub-handoff with a log name that is not its dispatch's log, so the context is null and nothing is checked.
- Pick: accept the throw. It is loud and the lock already names it. Do not convert it to a halt.
- Pitfall: a later caller that points a sub-handoff's `log_path` at its own dispatch log gets a throw after the deploy. What removes it: nothing new; the throw names the skill mismatch.
- Detail: in the ported `writeDone` the stale `workers-deploy-error.json` is removed after `writeLogFacts`. If the write throws, an old error file stays. Harmless, the run did fail to record.

### F5. Non-halt failures still leave a stale DONE log on a rerun

- The lock's second case: "A failed rerun on the same log path would keep an earlier run's DONE log." The mechanic only runs for `DeployHalt` (`ReadinessHalt` and `OldUrlCheckHalt` extend it, so the `runGoLive` readiness branch is covered).
- Not covered, with evidence (practitioner):
  - Plain `Error` from `assertValidSchema` in `json-schema.ts`, thrown by every `writeJsonAtomic` and `writeYamlAtomic`.
  - Plain `Error` "command failed" from `unchanged-output.ts`, reached by `buildAtCommit` in `runJoinPrep`. A failed candidate build is a plain error.
  - `resolveProjectDeploySchemaFragment`, rethrown fs errors, `UnresolvedLogFacts`.
  - A killed process. `defaultBuildPollBudgetSeconds` is 20 minutes and an agent shell call is cut at 10.
- Effect: same handoff re-dispatched, earlier DONE log still there, completion reads DONE and passes unless the agent's reply carries a halt signal.
- How narrow: blueprint log paths carry the handoff id (`skillLogPath(skill, workspace, id)` in `handoff-resolver.ts`), and `pretool-skill.ts` blocks a re-dispatch onto an accepted DONE log. So it needs the same handoff, an earlier DONE whose completion was blocked, then a crash. Hand-made handoffs with fixed log names (Buffalo `lp-09-deployment-bringup.json`) hit it more easily.
- Options:
  - O1 as locked. Crash-on-rerun stays open.
  - O2 as locked, plus `rm(log_path, { force: true })` at the top of each exported action's `try` (`runPrep`, `runBringUp`, `runReviewDeploy`, `runGoLive`). Any exit except success then leaves no log. Cost: 4 lines, 1 test (rerun whose evidence fails schema leaves no log).
- Pick: O2, recorded as a dated correction. Reason: the lock's own case is only half delivered by its mechanic. The `writeFailure` removal stays as decided because it also covers F6.
- Rejected: a catch-all that writes an error file for every error. That is a new fallback and changes the error file's meaning.
- Honest limit: "halted" in Done-when 2 may mean `DeployHalt` only. Then O2 is extra and A can drop it.

### F6. Halts after `writeDone`

- Only `runJoinGoLive`: `writeDone`, then `halt("CUSTOM_DOMAIN_HTTP_FAILED")` when `confirmed && failing.length > 0`. Every other site calls `writeDone` as its last statement. `runGoLive` writes through `writeGoLiveEvidence` at its two return points.
- The lock's removal in `writeFailure` covers it. No change needed.
- Not picked: moving `writeDone` below the halt in `runJoinGoLive`. Cleaner, but the lock chose the removal and it also serves reruns.

### F7. Setup's FAILED log is read correctly

- `completeDispatchResult` in `skill-completion.ts`: `facts.outcome === 'FAILED'` gives `LOG_RESULT_FAILED`, gates are skipped, the verdict is blocked.
- `checkContradictions` allows `result: FAILED` with `coverage: complete`.
- `currentPhaseDoneLogPath` in `validate-phase-sequence.ts` skips FAILED logs.
- `pretool-skill.ts` log-collision only fires for `done` or `partial`, so a failed setup can be retried on the same log path.
- Setup tests that pin `HALT:` lines use `toContain` and keep passing, since the body keeps those lines.
- Pitfall: `writeSetupLog` runs inside the catch. If it throws, it replaces the original halt. Low risk with fixed facts.

### F8. New readers the frontmatter switches on

A bare log matched none of these. A facts log does. All are intended behavior, the leaf's finding line should name them:

- `pretool-skill.ts` log-collision: re-dispatching the same handoff after an accepted DONE is now blocked with the replay hint. Before, that held only when the agent had hand-written frontmatter. Operators rerun prep with a new handoff, as Buffalo did (three prep handoffs, three ids).
- `currentPhaseDoneLogPath`: the script's log now counts as the phase's done log. Before, the bare log failed to parse and was skipped.
- `validate-log-route.ts` guards agent writes under `.spec/workspaces/<ws>/logs/<category>/<skill>/`. Script writes bypass it. It still applies when the agent hand-writes a FAILED log after a halt (Q1).

### F9. A third bare-DONE log writer exists

- Lock, "Not in scope": `teardown-core.ts:957` and `generate-persona.ts:478` "write no log file".
- Evidence (practitioner): `admin-satellite-network-decommission/scripts/teardown-core.ts` `writeFrameworkLog` builds `["DONE", "Log: <archive>", "", "## Summary", ...]` and calls `writeTextAtomic(handoff.outputs.log_path, content)`. `runTeardown` calls it before the stdout print. The skill is `context: fork`, `argument-kind: handoff`. No frontmatter, so `parseLogFacts` throws "neither format", the same failure as #794.
- The intake's grep was for `DONE\n` writes. The array-join form evades it.
- `generate-persona.ts` is fine: its log file is JSON with a status, which `convertJsonLog` reads.
- Options: O1 add the one-call swap to L1. O2 a separate seed. O3 leave.
- Pick: O2, a seed through /seed-issue, and a dated correction on the lock's sentence. Reason: the lock names its files, teardown has its own tests and no proof here, and one leaf per checkable outcome. Cost of the later fix: one call site.

## #794 questions the brief did not ask

- Q1. After the lock, a halted deploy leaves no log, and `completeDispatchResult` reports `NO_LOG` with the text "killed run: no log on disk". A halted setup reports `LOG_RESULT_FAILED`. The Buffalo proof handoff `a5a62a6c` says "If the script halts, write a FAILED log as usual", so the halt path still depends on a hand-written log. #787's intake shows the same `NO_LOG`. Should `writeFailure` write a FAILED facts log (after the error file) instead of removing the log? It meets both Done-when lines and makes deploy and setup the same. It differs from the lock's "What ships" wording, so it is the operator's call, not this leaf's. My view: yes, later, as its own seed.
- Q2. `dev-cf-workers-setup/SKILL.md` step 8 still says "Write the execution log at `handoff.outputs.log_path`". The agent may overwrite the script's log. The lock excludes SKILL.md wording. Seed or leave?

## #787 findings

### G1. What main does today

- `runBringUp`: `setTriggerBuildEnvironment(productionTriggerUuid, "https://<canonical_host>")` runs on every run, outside the `??` that creates the trigger. Then the preview trigger is created. Then `triggerBuild`. Lines 3323 and 3348 match the intake, so Korvat's copy equals main here.
- `cf-rest.ts` `setTriggerBuildVariables`: PATCH `{ NAME: { value, is_secret: false } }`, then GET, returns the GET result. `setTriggerBuildEnvironment` sends `{ SITE }` and ignores the read-back.
- The preview trigger gets no variable call. Preview builds resolve `SITE` from the committed `.env.production` through `kit/pattern-site-url.cjs` (`process.env.SITE || CF_PAGES_URL || fileEnv.SITE`).
- EmDash: `assertEmdashTriggerVars` sets `SITE` and `BUN_VERSION` and halts `BUILDS_TRIGGER_FAILED` when a value does not read back. Called in `runEmdashBringUp` and `attachEmdashGoLiveConfig`. `dev-build-emdash/scripts/run-upgrade.ts` PATCHes `{ BUN_VERSION }` alone, so the framework already assumes a merge.
- Evidence tier: practitioner.

### G2. The intake's claim about prep is not true on main

- Intake: "`prep` proved this build closure beforehand (clean clone, empty environment)".
- Evidence (practitioner): `runPrep` spawns no build. `subroutines/prep/emit-deploy-config.md` step 1: "Prep does not build the site". Its closure proof is the finalizer pair and the `astro build` script check. Only `runJoinPrep` builds (`buildAtCommit`).
- So the clean-clone build was the Korvat worker's own step. The first Workers Build is the first real proof that the repo plus trigger variables can build.
- Consequence: an undeclared variable still fails at the first build with `BUILD_POLL_FAILED`. That is recoverable: trigger uuids are recorded by `persistBuildResource`, and a rerun re-sends variables and triggers again.
- Rejected: add a clean-clone build to create-mode prep. It adds minutes and new machinery to catch what the first cloud build already catches loudly.

### G3. The `env.schema` pattern is not in dev-build-astro on main

- Evidence (practitioner): no `env.schema`, `envField` or `astro:env` under `.claude/skills/dev-build-astro`. The kit config uses `loadEnv` only for `SITE`.
- So `env.schema` is Korvat's own code. Prep cannot rely on it, and Korvat's failing reader was a `prebuild` script, which a schema need not list.

### G4. What Cloudflare documents (better-than-training, read 2026-11-21)

- Set: `PATCH /accounts/{account_id}/builds/triggers/{trigger_uuid}/environment_variables`, titled "Set build variables". Description: "Add or replace build-time variables and secrets without changing unspecified keys." So it merges per key.
  Source: https://developers.cloudflare.com/api/resources/workers_builds/subresources/triggers/subresources/environment_variables/methods/upsert
- Body: map of name to `{ is_secret: boolean, value: string }`. Value limit 5000 characters. "Names must begin with a letter or underscore and contain only letters, numbers, and underscores." No default for `is_secret` is documented.
- List: "List build-time variables configured for a trigger. Secret values are not returned." A secret comes back as `{ created_on, is_secret: true, value: null }`.
  Source: .../environment_variables/methods/list
- Delete one: `DELETE .../environment_variables/{environment_variable_key}`.
- Permissions: list accepts `Workers CI Read`, set and delete need `Workers CI Write`. The Builds API needs a user-scoped token (https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/).
- "Build variables will not be accessible at runtime." Injected by default and overridable: `CI`, `WORKERS_CI`, `WORKERS_CI_BUILD_UUID`, `WORKERS_CI_COMMIT_SHA`, `WORKERS_CI_BRANCH` (https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).
- Not observed live. The merge is a doc statement, not a test result.
- Code gap this exposes: `setTriggerBuildVariables` returns `Record<string, { value: string }>`. For a secret the value is `null`, so a value-equality read-back like `assertEmdashTriggerVars` would halt on every secret.

### G5. Fork: where build variables live

- O1 trigger variables. Names in `deploy.yaml`, values from the process environment, set by bring_up (the reporter's shape).
- O2 repo only. Public values in a tracked file the build loads. No deploy change. This is Korvat's workaround and it already works without a framework edit.
- O3 relax `SITE_ENV_FOREIGN_KEY` in `site-url-check.js` to allow `PUBLIC_*` keys in `.env.production`.
- Pick: O1. Reasons: it is the only option that serves a secret build variable, which has no workaround today. It also gives the public case a sanctioned path, so the next ecommerce site does not stop for an operator decision. Cost: about 60 lines across `contracts.ts`, two schemas, `projectConfigFromPrep`, `runBringUp`, `cf-rest.ts`, SKILL.md inputs, plus tests.
- Rejected O2 as the whole answer: nothing to build, and secrets stay unsupported.
- Rejected O3: it edits a dev-build-astro gate and `kit/README.md`. The kit text is a delivered-prompt input (N1 corrections name the dev-build-astro kit line), so it risks a re-record. It also lets a misnamed secret into a committed file. Signpost 4a: no new acceptance path.
- What O1 invites later: the values live in two places outside the repo (operator `.env`, Cloudflare trigger). After a rotation someone must rerun bring_up. Local builds (`buildAtCommit` in join prep, the builder's own build) need the same names in the local environment, which the same `.env` gives.

### G6. Fork: where the names come from

- O1 optional prep input `build_env` (list of names), recorded as `worker.build_env`. Same pattern as `liveness_routes`: optional prep input, written by `projectConfigFromPrep`, absent means none.
- O2 prep derives names from Astro `env.schema`.
- O3 the builder writes them.
- Pick: O1. Reason: prep is the only project-config producer, and bring_up, review builds and reruns all read `deploy.yaml`. Cost: both schemas are closed (`worker.additionalProperties: false`, handoff `unevaluatedProperties: false`), so each needs the new key. The field is optional, so existing `deploy.yaml` files stay valid and `_schema_version` 4.0.0 can stay (signpost 6a: no migration).
- Rejected O2: G3. A second parser for `astro.config.mjs`, and it misses scripts that read `process.env` directly.
- Rejected O3: dev-build-astro has no such output. It would be a new producer for one consumer.
- Pitfall: prep rewrites `worker.*` from the handoff on every run. A prep rerun whose handoff omits `build_env` drops the list. Then bring_up sends `SITE` only and the old values stay on the trigger by merge. What removes it: nothing needed if G7 holds; a re-created trigger would miss them and the first build fails loudly.
- Names to refuse at schema level: `SITE` (bring_up owns it) and anything not matching `^[A-Za-z_][A-Za-z0-9_]*$` (G4).

### G7. Fork: write semantics and reruns

- Pick: bring_up sends its whole declared set on every run: `SITE` plus declared names on the production trigger, declared names on the preview trigger. It already does this for `SITE`. Its own keys are then correct whether the PATCH merges or replaces, and a re-created trigger gets the full set.
- This is the design that does not depend on PATCH semantics. Only operator-added, undeclared keys depend on the merge, and the doc states it (G4). The leaf should promise nothing about undeclared keys beyond citing the doc.
- Answer to "is there a rerun path that drops variables": none under the documented merge. Under a replace, today's `SITE`-only PATCH would drop everything else. Trigger re-creation (a lost `builds.production_trigger_uuid`) drops hand-added variables under either semantics; declared ones come back.
- Preview trigger: must receive the declared names, or every non-production branch build fails the same way. Keep `SITE` off it, as today.
- Rejected: a GET-then-merge in the framework. More calls, and it still races the dashboard.

### G8. Fork: values and secrecy

- Values: `readSecret(name)` from `_shared/libraries/secret-env` (process environment, registers the value for redaction). Missing value: `halt("MISSING_ENV", name, "validation/preflight", { env_var: name })`, the form `env-resolver.ts` already uses.
- Where: right after `readProjectConfig` and `resolveAccount` in `runBringUp`, before `wrangler deploy`. Then a missing value stops the run before any Cloudflare mutation.
- Secrecy options: O1 every declared name is sent `is_secret: true`. O2 a per-name flag in `deploy.yaml`. O3 all `is_secret: false` as today.
- Pick: O1. Reasons: the framework cannot know which names are secret, a wrong `false` shows a secret in the dashboard, the API list and build logs, and one mode needs no flag. The read-back check becomes "key is present in the GET result", which is all a secret allows. `SITE` stays non-secret with today's behavior.
- Rejected O2: two modes for a case nobody has asked for. Rejected O3: unsafe for the only case that needs the trigger path.
- Cost of O1: `setTriggerBuildVariables` needs a secret form and a return type that allows `value: null`. Several fakes implement `CfRestClient` (deploy tests, `emdash-profile.test.ts`, `access-gate.test.ts`, dev-build-emdash tests), so an interface change touches them.
- Pitfall: an operator cannot read a declared public value back in the dashboard. Accepted: the source of truth is the operator's `.env`.

### G9. Scope questions for A

- Q3. EmDash profile: should `runEmdashBringUp` and `attachEmdashGoLiveConfig` also send `worker.build_env`? #787 is the static path. My view: static only in L2, and say so in the brief, since EmDash has its own variable set and proofs.
- Q4. Should L2 add a SKILL.md sentence that public values may instead sit in a tracked file? My view: no, not asked.

### G10. Proofs for L2 and what needs N3

- All deterministic, through `deps.createCfRestClient` with a recording fake:
  - Prep with `build_env` writes `worker.build_env` and passes the schema. Prep without it writes a `deploy.yaml` byte-identical to today's.
  - Bring-up with names and values present: one PATCH on the production trigger holding `SITE` and every name, one on the preview trigger holding every name, both before `triggerBuild`.
  - A missing value halts `MISSING_ENV` naming the variable, with zero wrangler and zero Cloudflare calls recorded.
  - No value appears in the evidence JSON, the error file or the log.
  - A rerun with recorded trigger uuids sends the full set again.
  - A handoff naming `SITE` or an invalid name is refused by the schema.
- N3 is not needed to hand off L2. Under G7 no proof depends on merge-versus-replace.
- If the operator still wants a live check, a read-only GET on a real trigger confirms the response shape and `value: null` for secrets. It needs a user-scoped token with `Workers CI Read`. The credential names are per consumer: `cf_api_token_env` and `cf_account_id_env` of the account label in `.spec/shared/infrastructure/deploy-accounts.yaml` (`resolveAccount` in `env-resolver.ts`). The setup tests use `CF_WORKERS_API_TOKEN` and `CF_WORKERS_ACCOUNT_ID`.
- The reversible write on a throwaway trigger can be dropped from N3.
- N8 (Korvat repo) is not needed either: the cited lines match main.

## Dependencies

- D1. #787 and #794 share files (`deploy-core.ts`, `deploy-core.test.ts`), not a consumed output. L2's new `MISSING_ENV` halt goes through the existing catch. Two leaves, no blocked-by, either merge order. Edits sit far apart: `writeDone` and `writeFailure` near the top, `runBringUp` and `projectConfigFromPrep` elsewhere.
- D2. Open work (searched `issues/open/` and other charts, 2026-11-21): no leaf changes `writeLogFacts`, `parseLogFacts`, `checkContext`, `contextFromHandoff`, `logFactsContextForLogPath`, `cf-rest.ts`, or the deploy schemas.
  - `accepted-deliverable-close/deliverable-acceptance-close` (phase merge) reads `skill-completion.ts` and changes `posttool-core.ts`.
  - `kit-image-notes/leak-raw-comment-skip` reads a deploy test fixture as input.
  - Neither is a consumed-output dependency.
- D3. Earlier decisions L2 should not undo: chart `astro-config-site-loading` (handed 2026-10-27) records that bring-up sets `SITE` only on the production trigger. Chart `workers-deploy-run` records `deploy.yaml` as machine-written.

## Recording families

- L1 is script and test only. No model-facing input changes.
- L2 adds an optional input to `dev-cf-workers-deploy/SKILL.md` and `subroutines/prep/emit-deploy-config.md`, which changes that skill's delivered prompt. No recorded family replays a dev-cf-workers-deploy prompt. Evidence (practitioner, 2026-11-21): a grep of `.claude/hooks/tests/fixtures` for `build_command`, `deploy_action`, `liveness_routes` and `emit-deploy-config` hits one file, `csp-spine/scripts/live-worker-proof.ts`. That is a script that builds a prep handoff, not a recording, and an optional input leaves its handoff valid. The transcript fixtures mention the skill only as catalogue text (name and description), which L2 leaves alone.
- `data/recordings/wrangler-4.143.1` replays wrangler argv. Trigger variables go through REST, so it is untouched.
- No re-record owed by either leaf. N1 gains no row.

## Proof commands

- L1: `bun run test:cf-workers-deploy`, `bun run test:cf-workers-setup`, `bun run hooks:verify` (it runs `hooks/tests/csp-spine.test.ts`, which calls the real `runPrep`).
- L2: `bun run test:cf-workers-deploy`, `bun run hooks:verify` (contracts and manifest checks see the new SKILL.md input). Also the dev-build-emdash tests if the `CfRestClient` interface changes.
- Known noise: `deploy-core.test.ts` "capture enforces its settle bound..." went red under full-suite load in an earlier merge verify (`route-pass-reuse/first-paint-reuse/review-B.md`). Rerun it alone before treating it as a regression.
- No live or paid run for either leaf.

## Pitfalls over the lifetime

- P1. Completion treats a missing log as a killed run. With the lock, every deploy halt looks like that unless the agent hand-writes a FAILED log (Q1).
- P2. Script crashes are not halts. Any state the lock ties to `writeFailure` is skipped on a crash or kill (F5).
- P3. The grep that found bare writers missed the array-join form (F9). A later check for bare logs should look for writes to `outputs.log_path`, not for the `DONE\n` literal.
- P4. Trigger variables are state outside the repo. Rotation, trigger re-creation and dashboard edits can each drift from `deploy.yaml`. Re-sending the declared set on every bring-up (G7) is what keeps that state rebuildable.
- P5. Secret read-back returns `null`. Any future value-equality check on trigger variables must skip secrets (G4, G8).
- P6. `runBringUp` runs over a 20-minute build poll and the agent shell stops at 10. A killed bring-up leaves recorded trigger uuids and no error file. Existing behavior, and the reason F5's entry-time removal matters.
