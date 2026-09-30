# Leaf review C: emdash-cms epic

Reviewed EPIC.md and every leaf under `slots/leaf-drafts/` against checks 1-6. Known items (L4 paid-plan check, emdash-build D1-D4) are not flagged. Line refs are to each leaf's brief.md or design.md.

## Epic-wide

F1. emdash-launch brief:28 and design:191, emdash-content-fixes design:104, emdash-offer-join criterion 2 and design:163 all read "deploy.yaml has `runtime: emdash`". L4 defines the field as `worker.runtime` (emdash-deploy-profile brief:4, criterion 1). Fix: every consumer reads `worker.runtime`.

F2. Cleanup deletes named as criteria: emdash-deploy-profile criteria 5 and 7, emdash-launch criterion 8, emdash-fleet-backup and emdash-health-run (OPERATIONS.md rows 32, 63 "PENDING A"; emdash-build OPERATIONS.md row 94 UNPROVEN). No fork Probe line records `wrangler delete`, `d1 delete`, `kv namespace delete`, `r2 bucket delete` or `DELETE /builds/triggers/{uuid}` with a list read-back. shapes.md "Preflight and validation" refuses a brief naming an external operation with no recorded proof. Fix: one probe cleanup with read-back recorded under forks/operations.md before handoff, or drop the deletes from the criteria and make cleanup an operator step.

## emdash-runtime

### emdash-deploy-profile (L4)
F3. Credentials omit `<LABEL>_EMDASH_FOOTER_LABEL` and `<LABEL>_EMDASH_BACKUP_BUCKET`, yet design:150 has `resolveEmdashAccount` halt when either is empty and design:173 templates both. Fix: list them in Credentials, or halt only on the values L4 itself uses.

F4. Criterion 8 `bun run hooks:typecheck` does not cover `.claude/skills/dev-cf-workers-deploy/**` (tsconfig.hooks.json:10-13 includes only `.claude/hooks` and `.claude/workflow`; `skills:typecheck`, package.json:96, lists files explicitly and omits this skill). Fix: name `bun run test:cf-workers-deploy` and add the new files to `skills:typecheck`.

F5. Design:191 says `runBringUp` gains `accessHeaders` "next to the existing injectable dependencies such as `commitExactFiles`". `runBringUp(handoffPath)` has no dependency parameter today (deploy-core.ts:1519); only go-live and review-deploy do (:1045-1066). Fix: state the new signature `runBringUp(handoffPath, {accessHeaders})` so L8 calls it correctly.

F6. deploy-runtime Taken 3a parts with no owner (check 3): the Astro `site` switch at go-live and "Rollback keeps D1 and R2 under an explicit recovery policy". Design:77 assigns only `EMDASH_SITE_URL`, evidence and branch previews to L4. emdash-launch design:211 lists Astro `site` as L4's, and emdash-kit design has no `site` set from `EMDASH_SITE_URL`. Fix: name the owner (L6 for `site`, L13 for the rollback policy) or exclude with a reason.

F7. No line accepts the needs L6 and L7 place on this leaf. emdash-kit design:250 needs prep under `worker.runtime: emdash` to skip `assertSitemapFinalizerPair` (deploy-core.ts:1166) and the `_headers` write (:1146), since the kit removes `@astrojs/sitemap` (emdash-kit design:174) and the middleware carries the headers. emdash-conversion design:349 needs the `loadAnalyticsHeaders` export (unexported at deploy-core.ts:1097). Design:176 says the profile "does not change" sitemap or headers. Fix: L4 criterion 2 adds "prep with `runtime: emdash` skips the finalizer pair and `_headers`", and L7 makes the one-line export itself as file overlap (as L5 does with cf-rest.ts).

### emdash-access-gate (L5)
F8. blocked-by is empty (state.yaml:6) but design:116 resolves the admin email through `--registry` via `emdash.admin_email_env`, a field only L4 adds to `deploy-accounts.schema.json` (L4 design:142). Fix: derive `<LABEL>_EMDASH_ADMIN_EMAIL` from the account label, or add blocked-by `emdash-deploy-profile`.

F9. Criterion 6 `hooks:typecheck` has the F4 coverage gap. Same fix.

Otherwise no disagreement on L5.

## emdash-build

### emdash-kit (L6)
F10. Design:242 "emdash-deploy-profile pins wrangler from `EMDASH_BASELINE`". L4 pins in its own `data/wrangler-emdash-version.txt` (L4 design:209, preflight check design:247) and says "L6's brief accepts" a devDependency equal to that file (L4 design:272). L6's brief has no such line, so there are two pin owners. Fix: L6 brief criterion 2 adds a test that `EMDASH_BASELINE.wrangler` equals `wrangler-emdash-version.txt`, and design:242 names L4's file.

F11. Design:250 needs are unaccepted by L4 (see F7). Fix: after L4 accepts, cite the L4 criterion here.

### emdash-conversion (L7)
F12. Design:349 needs L4 to accept the `loadAnalyticsHeaders` export. L4 has no such line and L7 already edits the file. Fix: own the export as file overlap (see F7).

Otherwise no disagreement. Named scripts, `SCRIPT_LANE_SKILLS` (contracts-verify.ts:259), `runVerificationGates` (skill-completion.ts:497), `metadata-boundary.json`, `skill-effort-pins.test.ts`, `.claude/docs/llm-context.md` and the verify scripts exist.

### emdash-launch (L8)
F13. Gate credentials across phases. extension.yaml (design:157-172) dispatches `emdash-gate-open`, `emdash-deploy-prep` (checkpoint), `emdash-deploy`, `emdash-setup-claim`, `emdash-import` and `emdash-gate-close` as separate phases, so brief:85 and criterion 4 persist `EMDASH_ACCESS_CLIENT_ID` and `EMDASH_ACCESS_CLIENT_SECRET` in the client `.env`. L5 brief:6 says the credentials are never written to disk and brief:14 has L8 "run the gated launch in the same process that opened the gate". L4 brief:15 and design:257 have L8's launch script call `runBringUp` in that process with `accessHeaders`, and say `run-bring-up.ts` never sets them, so a phase-dispatched bring-up's liveness check hits the Access redirect. Fix: one `launch-core.ts` process from gate-open through gate-close that calls L4's `runPrep` and `runBringUp(handoffPath, {accessHeaders})` in-process and holds `credentials` in memory, with the prep push confirmation inside it; drop the two `.env` names. If the phases must stay separate, L5 must explicitly accept disk persistence.

F14. Design:209 and :213 consume L5 as "create, read back, delete and list functions in cf-rest.ts". L5 promises `openGate`, `proveGate`, `closeGate`, `accessHeaders` and `emdashHeadersValue` in `scripts/libraries/access-gate.ts` (L5 design:150-157), halts with `ACCESS_GATE_ALREADY_OPEN`, and writes the record at `<dirname(project-config)>/access-gate.json`. Fix: name those functions, the record path and the halt in "Interfaces consumed".

F15. Criterion 6 and design:212 read `workers_dev: true` from deploy.yaml, "unset by default". The existing field is `workers_dev_post_go_live: keep_enabled|disable_after_config_sync` (project-deploy.schema.json:43), which L4 uses to render `workers_dev` (L4 design:166, 258). Fix: read `workers_dev_post_go_live`.

F16. Design:206 and extension.yaml pass `inputs: {runtime: emdash}` and say `runPrep` and `runBringUp` "accept `runtime: emdash` as a phase input". L4 defines `worker.runtime` in the deploy config only and no handoff input, and nothing in L8 writes it, since `launch-preflight` only checks it is absent (brief:28). Fix: `launch-preflight` writes `worker.runtime: emdash` into deploy.yaml next to `review.mode: off`, and the extension passes no `runtime` input.

F17. Criterion 3 second bullet and design:191 restate the sender check (`GET /zones?name=`, `GET /zones/{zone}/email/sending/subdomains`) that L4's `runEmdashPreflight` owns (L4 design:163, 245). Writer and checker share one rule. Fix: `runLaunchPreflight` calls `runEmdashPreflight` and keeps only the env-name, brand-file and deploy.yaml checks.

F18. Design:210 consumes "an exported EmDash preflight function" without a name. L4 exports `runEmdashPreflight(client, account, projectRoot)` (L4 design:216). Fix: name it.

### emdash-content-fixes (L9)
No disagreement beyond F1. `resolveSecret` and `redact` exist (secret-env/index.ts:38, 56); blueprint phases and subroutine files exist; L7 promises `page-entry-map.json`, `import-receipt.json` and the `IMPORTED_USE_UPDATE_MODE` halt at the named paths.

## emdash-landing

### emdash-offer-join (L10)
F19. Design:199 and criterion 3 call "emdash-kit's seed check" on the REST plan. The kit exports `checkSeed(seed, mode, registry)` over the seed-file shape (emdash-kit design:222), while the plan is the REST `{slug, label, fields}` shape (landing-hub S1: not the seed's `versions` shape). Fix: emdash-kit exports the pure option rule (for example `checkSelectOptions(fields)` in verify-emdash-seed.ts) and this leaf calls it per block type and field before the first `POST`; add the export to emdash-kit's brief.

F20. Criterion 11 and design:249 write "both slash forms" of off-site targets into the Worker table. The kit normalizes the trailing slash before lookup (emdash-kit brief:9, 49). Fix: one source per path.

F21. Design:255 says no ad traffic reaches the 404 window between route deploy and publish because it is "before the offer's go-live". The static offer is already public on the hub domain after the blueprint's `deployment-bringup` (landing-multi-offer 2a, offer-join-deploy criterion 9). Fix: state that `/<slug>` is public but unadvertised during the window, ads starting only after `deployment-go-live`.

Otherwise no disagreement: cited Probe lines, EmDash claims (preview token bound to `cid`, unpublish tag purge, 410 redirects, slug rule, CSRF header), blocked-by targets and Credentials hold.

## emdash-operations

### emdash-fleet-backup (L11)
F22. Criterion 5, Taken 1a ("email off") and ops S4 Rule for L11 require the drill Worker without `send_email`. Design:142 keeps `send_email` because L4's `renderEmdashWranglerConfig` always emits it (L4 brief:25-26, design:164). Fix: L4 takes an `email: boolean` render input, or the drill strips `send_email` after render and `assertEmdashDeployedConfig` accepts the drill binding list.

F23. Design:148 `OnCalendar=*-*-* 03:00:00` names no zone. Ops S7 Rule for L11/L12 requires the zone or a `UTC` suffix. Fix: `OnCalendar=*-*-* 03:00:00 UTC` plus the `list-timers` and `Result` read-back the rule names.

### emdash-health-run (L12)
F24. Design:159 `OnCalendar=hourly` has the F23 gap. Fix: `OnCalendar=hourly UTC`.

F25. Design:120 `latestBuild` calls `GET /builds/workers/{worker_tag}/builds`, but no owner records `worker_tag` (project-deploy.schema.json:52-58 stores trigger and connection UUIDs only; L4 adds no such field). Fix: L4 records `worker_tag` in `worker.emdash.resources` at bring-up, or L12 resolves it per run from `GET /workers/scripts` (deploy-runtime S5).

F26. Brief:60 needs the admin-scoped `EMDASH_TOKEN` that L8 creates at setup claim (L8 brief:83), but blocked-by omits `emdash-launch`. Criteria 3-6 are not provable inside blocked-by. Fix: add `emdash-launch` to blocked-by, or create the token in-leaf with `POST /_emdash/api/admin/api-tokens` (editor-access S6).

### emdash-upgrade-route (L13)
F27. Brief:52 has the F26 gap for the scheduled check. Same fix.

F28. Brief:53 keeps the freeze service token "in `.emdash-access.env` from L5", and design:114-137 runs freeze, scheduled-check, recovery-point, bump, push and rollback as separate `run-upgrade.ts <step>` processes. L5 brief:6 and :15 keep credentials in memory for the life of the opening process. Fix: freeze through rollback in one process holding `credentials`; drop `.emdash-access.env`; keep only `closeGate` (record-only) as the separate unfreeze step.

F29. Design:116 `pathFreezePlan(hosts, allow, bypass, adminEmail)` and `openGate(client, plan, projectRoot)` do not match L5 design:151-153: `pathFreezePlan(host, allowPaths, bypassPaths, adminEmail, projectConfig)` and `openGate(client, plan, recordPath)`. The omitted `projectConfig` raises `ACCESS_FREEZE_WORKERS_DEV_ENABLED`, which criterion 1 relies on. Fix: pass one canonical host, the parsed deploy config and an explicit record path.

Otherwise no disagreement on L11-L13: named deploy-core and EmDash functions and CLI flags exist, `time-travel restore` is never scripted, no leaf touches `issues/`.
