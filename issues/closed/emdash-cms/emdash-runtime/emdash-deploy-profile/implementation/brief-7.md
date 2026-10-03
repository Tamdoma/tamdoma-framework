# Brief-7: deploy-core runtime branches

## 1. Goal

Branch prep, bring_up and go-live on worker runtime with the emdash flows. Plan D2 code side, D3, D9, D10.

## 2. Numbered acceptance criteria

1. Emdash prep asserts `src/worker.ts`, keeps the astro script check, skips noindex detect, finalizer pair, `_headers` write and review wrapper, renders no config, runs no build, stamps authority without finalizer version, preserves emdash resources, and writes evidence without wrangler path.
2. Static prep output is unchanged: runtime-absent and runtime-static render identical config to the committed baselines.
3. `runBringUp(handoffPath, deps = {})` accepts optional access headers, client factory and git functions. Static bring_up behavior is unchanged.
4. Emdash bring_up runs preflight, allocation with read-back plus persist before first render, render, local build, entry proof, size check, deploy with no `--config`, secrets, config push, trigger audit, one-PATCH vars plus read-back, build poll, EMAIL proof, header-bearing liveness plus setup check, and full evidence.
5. `checkLiveness` accepts optional headers, timeout and attempts without changing static defaults.
6. Emdash go-live follows snapshot, delete, render plus push plus poll, SITE_URL read-back with retry, redirect, readiness and evidence with `emdash_site_url`, skipping review-off. Static go-live is unchanged.
7. `requiredWranglerVersion(runtime)` reads the per-profile pin and both runner call sites pass project root plus runtime. Restore also triggers on the four added codes.

## 3. Read-first list

- Plan D2, D3, D9, D10, D12 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (runPrep l.1161, runBringUp l.1519, runGoLive l.1789, call sites l.1530 and l.1881)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (landed API)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (landed runner signature)
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `scripts/deploy-core.ts` only. Prerequisites: brief-1, brief-3, brief-4, brief-6 landed.

- `projectConfigFromPrep` branches on `handoff.inputs.runtime`: emdash derives names per D2, site URL from workers_dev_url, bun version from packageManager or running bun with mismatch halt, requires placement plus inbox, stamps authority without finalizer version, carries preserved resources.
- `BringUpDependencies = {accessHeaders?: Record<string,string>, createCfRestClient?, commitExactFiles?, pushProductionBranch?, verifyRemoteProductionCommit?}` with real defaults. Runtime comes from the project config, defaulting to static when absent.
- Emdash bring_up order and codes: `runEmdashPreflight`, then worker tag read (existing halt when missing), then d1 plus r2 plus kv creates via runner with `translateAllocationFailure` mapping, each id read back from the matching list call and persisted before render, rerun reuse of persisted ids when the read-back still lists them. Render via `renderEmdashWranglerConfig` with main set to the kit built entry `dist/server/entry.mjs`. Local build spawns parsed `build_command` (`bun run <script>` or `npm run <script>`) with cwd at root, failure `EMDASH_BUILD_FAILED`. Entry proof via checker with required bindings. Size via `parseDryRunGzipSize` on dry-run stdout, over cap `EMDASH_BUILD_FAILED`, tmp dir removed after. Deploy args exactly `["deploy"]`. Secrets via `secretPut` per name. Push via deps with message `chore(deploy): emdash worker config`. Trigger audit: exactly one trigger with deploy command `npx wrangler deploy` else `BUILDS_TRIGGER_FAILED`, delete the rest. Set `preflightEvidence.trigger_count` to the listed trigger count at audit time, before embedding preflight in bring-up evidence. Vars PATCH `{SITE, BUN_VERSION}` plus read-back of both. Trigger plus poll: non-success `EMDASH_BUILD_FAILED`. EMAIL binding proof via `workerSettings` with one 15s retry, else `EMDASH_ENTRY_PROOF_FAILED`. Liveness with headers, 120s timeout, 2 attempts, then setup page fetch with `assertNoSiteUrlRefusal`. Evidence per D9 with sitemap skipped reason `emdash_profile`.
- `checkLiveness(baseUrl, routes, phase, opts = {})`: headers merge into fetch init, timeoutMs default 30000, attempts default 5.
- Emdash go-live: same DNS preview, snapshot, delete, rollback, redirect and readiness code paths. Attach slot becomes render canonical plus commit plus push plus poll. SITE_URL read-back polls `workerSettings` up to 180s at 10s intervals. Results status `declared_in_wrangler_config`. Review-off skipped by the existing mode check, add no special case.
- `shouldRestoreAfter` adds the four codes. Bun version read: parse `packageManager` from project package.json, compare with `bun --version` spawn output.

## 5. Do-not, reasons and exceptions

- Do not edit libraries, tests, schemas or docs. Other units own them. A blocking library signature returns as mismatch. Exception: a revised brief from A.
- Do not change review_deploy or the `loadAnalyticsHeaders` export. L7 owns that export. Exception: none, only skip the call.
- Do not put access headers into evidence, logs or errors. They are memory-only by design. Exception: none.
- Do not change static code paths beyond the runner call arguments. Byte-identical static output is a criterion. Exception: none.
- Restated: libraries stay frozen because parallel units own them, headers stay out of records because they are secrets, static paths stay untouched because identical output is graded, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Wire pins plus runner call sites plus restore codes (AC7).
2. Branch prep plus project config builder (AC1, AC2).
3. Add liveness opts (AC5).
4. Add bring_up signature plus emdash path (AC3, AC4).
5. Add go-live emdash path (AC6).
6. Prove static parity with a /tmp script running static prep plus dry-run bring_up against baselines, and emdash prep on a temp tree asserting skips. Delete the script.
7. Run changed tests, commit only this chunk.

Advisory size: about 1 large file and under 24 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, the /tmp proof ran green, changed tests pass, and exactly `deploy-core.ts` is committed. Paste command results. Unit tests land in brief-8 and brief-9.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
