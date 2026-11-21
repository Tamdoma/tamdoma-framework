# Map merged: workers-deploy

A's merge of slots/map-A.md, map-B.md, map-D.md, 2026-11-21, framework main 32dda55826. Tags name the slots whose own map wrote the line.

## Split

- Two leaves, no blocked-by between them, no blocked-by on open work (A,B,D). Shared files (`deploy-core.ts`, `deploy-core.test.ts`) are not a consumed output (A,B,D).
  - L1 `deploy-log-facts` (#794, lock): deploy and setup scripts write the dispatch log through `writeLogFacts`; a failed action leaves no DONE log.
  - L2 `bring-up-build-variables` (#787): prep records build-variable names; bring_up sets them on the triggers before the first build.
- No recording family replays a dev-cf-workers-deploy prompt; no re-record owed; N1 gains no row (A,B,D). `context-delivery` transcripts mention the skill only as catalogue text (D).

## #794 lock

- M1. The lock holds on main; Buffalo's copy differs from main in exactly the lock hunks; `log-facts.ts` byte-identical (D). Mechanic adapts: `coverage: {kind: "complete"}` (A). All 8 `writeDone` sites and 4 action catches covered by the two helper edits; join and EmDash helpers run inside their caller's try (B,D).
- M2. `units: []` is right: no deploy or setup handoff carries `work.items` (B,D; Buffalo handoffs `a5a62a6c`, `6d044678`). A read-only Bun probe on main resolved the signed facts as DONE with a prep context and refused them with one unit id (B).
- M3. Tests today run with a null log-facts context, so they cannot prove Done-when 1 "with the dispatch context". Each script gets a test seeded through `openDeclaredOutputWindow`, copying `seedDeployDispatchContext` from `dev-cf-pages-deploy/test/deploy-core.test.ts` (A,B,D).
- M4. `writeLogFacts` throwing after a successful deploy: loud, needs a skill or unit mismatch no producer makes today; accept the throw, do not convert it to a halt (D); M3's seeded tests keep it from happening on current handoffs (A,B,D). Cost: a later unit-bearing producer needs a unit-outcome contract first (B).
- M5. Finding (non-blocking): `writeFailure` runs only for `DeployHalt`. Plain errors (`json-schema.ts` `assertValidSchema` from every `writeJsonAtomic`/`writeYamlAtomic`, `unchanged-output.ts` "command failed" from `buildAtCommit`, fs errors, `UnresolvedLogFacts`) and a killed process (20-minute build poll vs 10-minute agent shell) keep an earlier DONE log on a rerun, which completion reads as success (A,B,D). Narrow on blueprint paths (handoff id in the log path, pretool collision block) and easy on hand-made fixed paths (D). Fix: remove the log at `log_path` at the start of each exported action's try once the handoff resolved (`runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive`, setup `runSetup`), keeping the lock's `writeFailure` removal (A,B,D). A malformed handoff with no trusted path deletes nothing (B).
- M6. `runJoinGoLive` writes DONE then halts; the lock's removal covers it; moving `writeDone` below the halt is cleaner (A,B,D). B picks the move; A and D keep the lock's removal only.
- M7. Setup FAILED is read right: `completeDispatchResult` maps FAILED to `LOG_RESULT_FAILED`, gates skipped; `currentPhaseDoneLogPath` skips FAILED; pretool collision fires only on done or partial, so a retry is allowed; `HALT:` `toContain` tests still pass (B,D).
- M8. Finding (D Q1, A checked): after the lock a halted deploy leaves no log, and `skill-completion.ts` records it as `NO_LOG` "killed run: no log on disk", runs `recordSkippedUnknowns` and `clearKilledSkillRun`, and the halt code lives only in `workers-deploy-error.json`. The Buffalo proof handoff still told the agent "If the script halts, write a FAILED log as usual", the agent edit the lock removes for success. Setup under the same lock writes `result: FAILED`. Option: `writeFailure` writes a FAILED facts log (`HALT:` and `Phase:` lines plus the error-file path) after the error file instead of removing the log. Both Done-when lines still hold; deploy and setup match. D: operator's call, later seed. A: candidate dated correction under signpost 2a.
- M9. New readers the frontmatter switches on: pretool log-collision now blocks re-dispatch onto an accepted DONE log; `currentPhaseDoneLogPath` now counts the script's log (D). Intended; name them in the leaf's finding line.
- M10. Finding (D F9): `admin-satellite-network-decommission/scripts/teardown-core.ts` `writeFrameworkLog` writes a bare `DONE` log file to `outputs.log_path` (array-join form evaded the intake grep). The lock's Not in scope says teardown "writes no log file". `generate-persona.ts` is fine (JSON status log). D picks a separate seed.
- M11. `dev-cf-workers-setup/SKILL.md` step 8 still tells the agent to write the log (D Q2). The lock excludes SKILL.md wording.

## #787 build variables

- M12. Today: production trigger gets `{SITE}` (`is_secret: false`) every run; preview trigger gets nothing; first `triggerBuild` follows in the same run (A,B,D). EmDash sets SITE and BUN_VERSION with value read-back; `run-upgrade.ts` PATCHes BUN_VERSION alone, already assuming a merge (D).
- M13. Intake claim corrected: `runPrep` builds nothing; `emit-deploy-config.md` says prep does not build; only join prep builds (B,D). dev-build-astro on main has no `env.schema` (D); Korvat's reader was a prebuild script (B,D).
- M14. Cloudflare docs, read 2026-11-21 (A,B,D): `PATCH .../builds/triggers/{uuid}/environment_variables` "Add or replace build-time variables and secrets without changing unspecified keys"; body `{NAME: {value, is_secret}}`; names `^[A-Za-z_][A-Za-z0-9_]*$`, values up to 5000 chars; list returns secret values as null; per-key DELETE exists (D); GET needs Workers CI Read, PATCH Workers CI Write, user-scoped token (B,D). `setTriggerBuildVariables` types GET values as `string`, so a value-equality read-back halts on every secret (D).
- M15. Where variables live: trigger variables, names in deploy.yaml, values from process env (A,B,D). Rejected: repo-only tracked file (no secret path), relaxing `SITE_ENV_FOREIGN_KEY` (new acceptance path, kit text is a delivered prompt) (D).
- M16. Names: optional prep handoff input `build_env: [NAME...]` written by `projectConfigFromPrep` to `worker.build_env`, same pattern as `liveness_routes`; both closed schemas, `PrepHandoff`, `ProjectDeployConfig` updated together; optional, so `_schema_version` stays and existing deploy.yaml stays valid (A,B,D). Refuse `SITE` and names off the API pattern at schema level (A,D). Rejected: parsing Astro config (A,B,D), every .env key (A,B). Thread through setup's `writePrepHandoff` if setup-generated prep should accept it (B).
- M17. Repeat prep omitting `build_env`: prep rewrites `worker` from the handoff, so the list drops; the trigger keeps old values by merge; a re-created trigger fails its first build loudly (D). B asks which producer owns the list across a repeat prep.
- M18. Values: `readSecret(name)` from `_shared/libraries/secret-env` (process env, registers redaction); missing halts `MISSING_ENV` with the name, before any Cloudflare mutation or wrangler call (A,B,D). Values never in handoffs, evidence, deploy.yaml or wrangler.jsonc (B,D).
- M19. Secrecy: every declared name `is_secret: true`; SITE stays non-secret; read-back checks key presence for declared names (A,B,D). `CfRestClient` return type admits `value: null`; several fakes implement it (D).
- M20. Triggers: production gets SITE plus declared names; preview gets declared names, no SITE as today (A,D); B allows preview-only-safe names and would not send production-only secrets to the wildcard preview trigger.
- M21. Write semantics: re-send the full declared set on every bring-up; correct under merge or replace for declared keys; no GET-then-merge (GET loses secret bytes) (B,D). Undeclared hand-added keys rely on the documented merge (B,D).
- M22. EmDash: static path only in L2; EmDash keeps its own set (D). B: protect unrelated production keys across EmDash go-live (documented merge does).
- M23. Create-to-PATCH window: a push from another actor between trigger creation and PATCH builds without variables; the leaf promises readiness before its own first build only (B). Existing for SITE today.
- M24. Proof. D: no live call needed, design is independent of merge semantics; read-only GET optional. B: docs settle semantics; live comparison optional. A: the Take rule needs one real observation of each external operation the brief names; L2 names the PATCH with `is_secret: true` and a presence read-back of a null secret, which no recorded call has observed; smallest proof is one GET (free, Workers CI Read) plus one PATCH of a probe secret key and its per-key DELETE with absence read-back, on a trigger the operator names, under needs row N3.

## Open points for rebuttal

- O1. M5 start-of-action removal (all agree).
- O2. M8 FAILED log on halt as a dated correction, or record only.
- O3. M6 move `writeDone` in `runJoinGoLive` or keep the lock's removal only.
- O4. M10 teardown-core: record only (autopilot imports nothing new), a seed, or in L1.
- O5. M17 repeat prep: handoff is the only source (omitted means none), or prep carries the prior list.
- O6. M20 preview: same declared names on both triggers, or a per-name scope.
- O7. M24 whether L2 can hand off without N3.
