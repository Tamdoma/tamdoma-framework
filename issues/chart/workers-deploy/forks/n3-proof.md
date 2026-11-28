# N3 proof: #787

## Question

1. Can the #787 leaf hand off before a real observation of a build-variable PATCH with `is_secret: true`? 1a no: hold it on needs row N3 for one probe-secret PATCH, its per-key DELETE and an absence GET (recommended); 1b hand off on documentation.

### Carries

- Take operation-proof rule (chart-issues SKILL.md `## Take`); signposts hard limit (no live mutating call without a grant on a throwaway target); needs row N3 pending.
- forks/build-variables.md Taken 2a (no read-back on declared names).

## Findings

- Existing observation (D rebuttal M24, checked by A 2026-11-21): Buffalo Exterminators live `bring_up` 2026-11-20T17:37:36Z (`.spec/workspaces/website/logs/development/dev-cf-workers-deploy/workers-bring-up.json`, `dry_run: false`, `first_build_status: success`, worker `buffalo-exterminators-website`) ran `setTriggerBuildEnvironment`: PATCH plus GET of `/builds/triggers/<uuid>/environment_variables` with `is_secret: false`, accepted. Limits: it does not observe `is_secret: true`, a multi-key body, or a preview trigger write.
- The property #787's outcome rests on and no recorded call observed: Cloudflare accepts `{NAME: {value, is_secret: true}}` on this endpoint (A, B rebuttal O7). D: documented and loud on failure (`BUILDS_TRIGGER_FAILED` before the first build), so optional for design correctness, not for the door's rule.
- Smallest sufficient call: one PATCH of a probe secret key (`AKROGON_PROBE_<date>`, throwaway value) on a trigger the operator names, response showing `is_secret: true`; per-key `DELETE .../environment_variables/AKROGON_PROBE_<date>`; GET showing the key absent and the trigger's other keys unchanged. Identity: the deploy account's `cf_api_token_env` and `cf_account_id_env` from `.spec/shared/infrastructure/deploy-accounts.yaml` in the consumer repo holding the target (names only), token with Workers CI Write.

## Taken

A's pick under full autopilot, 2026-11-21, not operator words: 1a. The #787 leaf is drafted and held; the #794 leaf hands off without it. Reason: the Take rule admits no waiver and a write needs the operator's grant (A,B). Rejected 1b. Standing dissent: D (documentation plus a loud failure suffice).

## Charting proofs

- 2026-11-25T21:50:19Z, A, free (no paid call). Grant: operator 2026-11-25, door t1xr, verbatim "n2 <- that account info is in .env in the variables. Get it through bun so you don't read directly." (report-owner-sweep/INTAKE.md). Target: A's pick, trigger `87226141-5bd5-405b-8bc3-bfbdcf40f6fe` "Deploy preview branches" on worker `offer-test-hub`, a test worker whose three keys (`AC13_PROBE_A`, `AC13_PROBE_B`, `BUN_VERSION`) are all plain, so a replace would have been restorable from the first GET. Identity: deploy account tamdoma-primary, `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` read by a bun process from `.env` (names only; no value printed). Command: scratch bun script (deleted after): GET, PATCH `{AKROGON_PROBE_20261125: {value: <random uuid>, is_secret: true}}`, GET, `DELETE .../environment_variables/AKROGON_PROBE_20261125`, GET. Result: every call 200 `success: true`; the PATCH response holds only the probe key, marked secret; the GET after it holds all four keys with the three plain keys' values unchanged (PATCH merges, it does not replace); after the DELETE the probe key is absent and the three keys are unchanged. Cleanup: probe key deleted (observed absent). Limits: one preview trigger; a single-key body; the secret's GET carries a `value` field, whether redacted was not checked.

- 2026-11-25, A, free. `bun run test:cf-workers-deploy` at main 8b090776f7: 629 pass, 0 fail, 11 files. Limits: pins today's SITE-only calls.
