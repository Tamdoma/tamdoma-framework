# Brief-6: emdash profile library

## 1. Goal

Create the renderers, checker, account resolve and preflight behind frozen consumer names. Plan D5, D6, D16.

## 2. Numbered acceptance criteria

1. Binding constants exported: `EMDASH_REQUIRED_BINDINGS` with DB, MEDIA, SESSION, IMAGES, EMAIL and `EMDASH_DRILL_BINDINGS` without EMAIL.
2. `renderEmdashWranglerConfig` emits name, main, compatibility date, d1, kv, r2, images and always-on send_email EMAIL, vars with EMDASH_SITE_URL, cron triggers, placement, nodejs_compat, enabled observability, workers_dev and routes, and halts `INVALID_CONFIG` on a missing resource id.
3. `renderEmdashDrillConfig` shares the binding builders, emits drill bindings with no send_email, empty crons and workers_dev true, and halts `INVALID_CONFIG` on a missing resource id.
4. `assertEmdashDeployedConfig(projectRoot, requiredBindings)` enforces receipt configPath resolving to `dist/server/wrangler.json`, existing main file, existing `src/worker.ts` and every listed binding, returning `EmdashEntryProof`, else `EMDASH_ENTRY_PROOF_FAILED`.
5. `resolveEmdashAccount(registry, config)` returns sender domain value plus worker secret env names with the registry default applied, else `EMDASH_SENDER_DOMAIN_INVALID` on empty sender.
6. `runEmdashPreflight(client, account, projectRoot)` with `account: ResolvedEmdashAccount` runs checks 1 to 6 per plan, returns `EmdashPreflightEvidence` with `d1_count` recorded and `trigger_count` omitted (deploy-core fills it at trigger audit where the tag is known), and maps paid, permission, sender, secret and version failures to their codes.
7. Pure helpers `toPermissionHalt`, `translateAllocationFailure`, `assertNoSiteUrlRefusal` and `parseDryRunGzipSize` are exported and unit-testable with no I/O.

## 3. Read-first list

- Plan D5, D6, D12, D16 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (landed types)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (landed method names)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`assertWranglerVersion` plus `parseWranglerVersion`)
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `scripts/libraries/emdash-profile.ts` (new) only. Prerequisites: brief-1, brief-3, brief-4 landed.

- `EmdashBinding = {kind: d1|r2|kv|images|send_email, name: string}`.
- `renderEmdashWranglerConfig(input)` input keys: name, main, compatibilityDate, d1Name, d1Id, mediaBucket, kvId, placement, siteUrl, crons, workersDev, routes. Output keys: name, main, compatibility_date, d1_databases, kv_namespaces, r2_buckets, images, send_email, vars, triggers, placement, compatibility_flags, observability, workers_dev, routes.
- `renderEmdashDrillConfig(input)` input keys: name, main, compatibilityDate, d1Name, d1Id, mediaBucket, kvId, siteUrl.
- Checker binding presence: d1 entries need non-empty id, kv need non-empty id, r2 need non-empty bucket name, images and send_email need the name present.
- `resolveEmdashAccount` reads the registry account matching `config.account_label`, resolves the sender env via `readSecret`, returns `{senderDomain, workerSecretEnvs}` with default `["EMDASH_OAUTH_GITHUB_CLIENT_ID","EMDASH_OAUTH_GITHUB_CLIENT_SECRET"]` when the registry list is absent. No other registry value is read.
- Preflight order: paid plans, one read per surface (scripts, d1, r2, kv, access apps, access tokens, email subdomains), sender enabled check via `zoneByName` plus subdomains, secret non-empty via `readSecret` on each name, wrangler version via `assertWranglerVersion` with the emdash pin file, then D1 count recording. The `account` param is `ResolvedEmdashAccount` (sender value plus secret names). Preflight omits `trigger_count` since resolving it needs the worker tag, which deploy-core reads after preflight.
- Paid match is literal per plan D6. `toPermissionHalt` converts a `DeployHalt` with status 401 or 403 in context or a 10000 code in the message into `EMDASH_TOKEN_PERMISSION_MISSING` naming the permission, else rethrows. `translateAllocationFailure` maps runner halt text with 10000 to permission missing for the named surface else `EMDASH_RESOURCE_CREATE_FAILED`. `assertNoSiteUrlRefusal` halts `EMDASH_ENTRY_PROOF_FAILED` when the body contains a siteUrl refusal marker. `parseDryRunGzipSize` extracts the gzip KiB figure and reports over or under the 10240 KiB cap.
- Sender match: an entry whose subdomain equals the sender domain with enabled true.

## 5. Do-not, reasons and exceptions

- Do not edit deploy-core, tests, schemas or docs. Other units own them. Exception: none, mismatch back instead.
- Do not rename exports or add a mode flag on the production renderer. Consumer leaves bind to these exact names. Exception: none.
- Do not read admin email, footer label or backup bucket values. This leaf never reads them. Exception: none.
- Do not catch and swallow transport errors outside `toPermissionHalt`. Unknown failures must surface. Exception: none.
- Restated: names stay frozen because downstream leaves bind to them, reads stay minimal because other values belong to consumers, errors stay loud because silent translation hides outages, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Write constants plus both renderers with shared builders (AC1, AC2, AC3).
2. Write the checker (AC4).
3. Write account resolve (AC5).
4. Write pure helpers (AC7).
5. Write preflight on top of helpers plus client (AC6).
6. Prove with a /tmp script: render both configs from sample input, run the checker against good plus bad temp trees, resolve an account from a temp registry, run preflight against a stub client. Delete the script.
7. Run changed tests, commit only this chunk.

Advisory size: about 1 file and under 16 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, the /tmp proof ran green, changed tests pass, and exactly the new library is committed. Paste command results. Unit tests land in brief-8.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
