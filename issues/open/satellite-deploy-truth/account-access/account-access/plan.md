# Plan: account-access

Replace `wrangler whoami --json` in deploy and shutdown preflight with the account-scoped Workers scripts list read, parse its envelope at the boundary, and refuse a shutdown receipt whose `cf_account_id` drifts from the resolved account.

Debate: off (`debate: "no"`); synthesized directly from brief and design.

## Decisions

- D1 — One shared reader. `listWorkerScripts(account, retry)` in `preflight/index.ts` issues `GET /accounts/<resolved_account_id>/workers/scripts` through `requestCloudflareWorkersApi` and returns `WorkerScriptRecord[]`. Both `runPreflight` (quota path) and `runShutdownPreflight` call it. This answers the design's open question: a shared helper both paths call, not shutdown reusing the quota helper's internals. Shutdown has no quota projection, so the reader returns the list and only the deploy path consumes it for math.
- D2 — Boundary envelope parse inside `listWorkerScripts`. On `response.ok === false`: existing mapping stays (`workersQuotaExhausted` → `CF_ACCOUNT_QUOTA_EXHAUSTED`, else `WRANGLER_PROJECT_FAILED` with redacted body and `{ status }`). On `ok === true`: `payload.success === true` and `Array.isArray(payload.result)` are required; anything else halts `WRANGLER_PROJECT_FAILED` with `{ status }` and a "malformed response" message. An empty `result` list is a valid pass. No new halt code: denial already maps to `WRANGLER_PROJECT_FAILED` today, and the schema/quickref enumeration is untouched.
- D3 — `assertProjectQuota` becomes pure quota math over a supplied `WorkerScriptRecord[]`; projection, thresholds and `CF_ACCOUNT_PROJECT_LIMIT_PROJECTED` semantics unchanged. `runPreflight` order: `assertWranglerVersion` → `listWorkerScripts` → `assertProjectQuota(scripts, run)`.
- D4 — `assertWhoami` is deleted. `runShutdownPreflight` gains `expectedAccountId: string` in its input (receipt `cf_account_id`) and `cfApiRetry` (retry config) and runs: receipt compare → `dryRun` early return → `assertWranglerVersion` → `listWorkerScripts`. Receipt drift halts `CF_ACCOUNT_FINGERPRINT_MISMATCH` (`expected_account_id` = resolved, `actual_account_id` = receipt). The compare sits before the `dryRun` return so a drifted receipt refuses even a dry run, and before `assertWranglerVersion` so it precedes every wrangler call.
- D5 — `shutdown-core.ts` passes `receipt.cf_account_id` and `SHUTDOWN_RETRY` into `runShutdownPreflight`; no other changes there.
- D6 — Docs: `preflight.md` and `shutdown.md` whoami lines rewritten to the scripts-list access read plus receipt binding. `quickref.md` needs no change (no new code). `package.json` `test:cf-pages-deploy` gains the new `shutdown-core.test.ts` file.
- D7 — Deletion of the obsolete `account fingerprint mismatch` test in `deploy-core.test.ts`: with whoami gone there is no second account source on the deploy path to mismatch. The fingerprint check now lives only at the shutdown receipt boundary.

## Read-first

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` — `assertWhoami` (L86), `assertProjectQuota` (L97), `runPreflight` (L127), `runShutdownPreflight` (L153)
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` — `resolveAccount` call and `runShutdownPreflight` call (~L167-172), `SHUTDOWN_RETRY` (L20)
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` — `requestCloudflareWorkersApi`, envelope shape `CloudflareWorkersApiResult`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts` — `resolveAccount` spreads `entry` (`account_id` retained on `ResolvedCloudflareAccount`)
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — existing codes
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`, `wrangler-shim.mjs`, `network-fixture.ts`, `offline-cloudflare/index.ts` — fixtures, shim argv surface, calls.jsonl
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `network-deploy.test.ts` — in-process deploy harness, spawned offline harness
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md`, `subroutines/phases/shutdown.md` — whoami docs
- `.claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/p1-whoami-json/` — failure this leaf removes
- `issues/chart/shared-contracts/slots/capture-run-report.md` — 2026-10-16 read-only proof: scripts list 200 on full token, 401 code 10000 on restricted

## Interfaces

- `listWorkerScripts(account: ResolvedCloudflareAccount, retry: { retries: number; initialBackoffSeconds: number; maxBackoffSeconds: number }): Promise<WorkerScriptRecord[]>` — new, in `preflight/index.ts`
- `assertProjectQuota(scripts: WorkerScriptRecord[], run: DeploymentRun): Promise<DeployLog["quota_check"]>` — signature change, math unchanged
- `runShutdownPreflight(input: { account; wrangler; requiredWranglerVersion: string; dryRun: boolean; expectedAccountId: string; cfApiRetry: {...} }): Promise<void>` — signature change
- Unchanged: `requestCloudflareWorkersApi`, `resolveAccount`, receipt fields, purchase comparison at `deploy-core.ts:159`

## Acceptance criteria and evidence

Each criterion's proof, what it observes, size and rerun trigger. All test commands run at `AKROGON_BASE` worktree root.

- **C1** — Non-dry deploy and shutdown preflight issue no `whoami` argv and pass on a valid envelope, including empty `result`.
  - Deploy path: `network-deploy.test.ts` "deploys every domain-ready affected site" gained `expect((await deployCalls(fixture, /^whoami/)).toHaveLength(0))`. Observation: the real spawned `run-network.ts`'s `calls.jsonl` wrangler argv; before = `whoami --json` line per site, after = none. Catches a restored whoami call. Size: minutes (spawned run). Rerun: preflight or stub argv surface changes.
  - Shutdown path: `shutdown-core.test.ts` "shutdown preflight passes on an empty scripts list without whoami". Observation: `wrangler_invocations` on the rewritten deploy log — `deploy` present, `whoami` absent — plus the fetch mock answering `{success:true,result:[]}`. Size: seconds. Rerun: preflight/shutdown-core changes.
- **C2** — Denied scripts list (401, code 10000) halts deploy and shutdown preflight before any wrangler write, with status and redacted body.
  - `deploy-core.test.ts` "denied scripts list halts deploy preflight before wrangler deploy" and `shutdown-core.test.ts` "denied scripts list halts shutdown preflight before wrangler deploy". Observation: `DeployHalt` code `WRANGLER_PROJECT_FAILED`, `deploy_error.json` `wrangler_invocations` empty (deploy) / no `deploy`/`delete` (shutdown), error context `{ status: 401 }` with body text carrying code 10000. Catches a denial mapped to empty list. Size: seconds. Rerun: envelope/denial handling changes.
- **C3** — Malformed 200 (no `success: true`, non-array `result`) halts, never read as empty account.
  - `deploy-core.test.ts` "malformed scripts envelope halts deploy preflight" and `shutdown-core.test.ts` same for shutdown. Observation: `DeployHalt` `WRANGLER_PROJECT_FAILED` on `{success:false,result:[...]}` at status 200, versus the green empty-list case. Catches `?? []` leniency. Size: seconds. Rerun: boundary parse changes.
- **C4** — Receipt `cf_account_id` ≠ resolved halts before scripts read and before any wrangler call.
  - `shutdown-core.test.ts` "receipt account drift halts before access read and wrangler". Observation: `DeployHalt` `CF_ACCOUNT_FINGERPRINT_MISMATCH`, `deploy_error.json` `wrangler_invocations` empty, scripts fetch never issued (fetch counter zero). Catches a dropped comparison. Size: seconds. Rerun: shutdown preflight input/order changes.
- **C5** — Quota math unchanged.
  - Existing `deploy-core.test.ts` "project quota projection halts before mutation" (`CF_ACCOUNT_PROJECT_LIMIT_PROJECTED` at 25 scripts) plus all `quota_check` assertions. Observation: unchanged expectations pass on the same scripts read. Size: seconds. Rerun: quota math changes.

## Units and waves

Debate off; one serial unit because all units share `preflight/index.ts`. Run is serial-solo: A implements.

- W1-U1 — `preflight/index.ts` (D1-D4), `shutdown-core.ts` call site (D5), `preflight.md` + `shutdown.md` (D6), `deploy-core.test.ts` (delete fingerprint test; add C2/C3 cases), `network-deploy.test.ts` (whoami-absent assertion), `shutdown-core.test.ts` + `site-fixture.ts` shutdown helper + `package.json` runner line (D6).
  - Owns: all listed paths. No dependencies. Sole unit.
  - Shared test resources simply do not exist beyond file ownership; every check runs in-process against fixture env vars (`CF_TEST_ACCOUNT_ID`, `CF_TEST_API_TOKEN`) seeded by the existing harnesses.

## Doc updates

- `subroutines/validation/preflight.md` — whoami lines become the account-scoped scripts list read; shutdown branch gains receipt binding.
- `subroutines/phases/shutdown.md` — step 4 "wrangler whoami" becomes scripts-list access read; guards unchanged.
- `package.json` — `test:cf-pages-deploy` gains `test/shutdown-core.test.ts`.
- `kit/quickref.md`, `deploy-error.schema.json`, `halt-codes.ts` — no change (no new halt code).
- `SKILL.md` — no change (preflight name/contract unchanged).

## Red-test record

`akrogon run-check` results at synthesis, `check <label>: <exit> <path>` from stderr:

- `check c1-shutdown-empty: 1` `implementation/check-c1-shutdown-empty-1792277729469-701320.log` — expected red: shutdown issues no scripts read (`scriptsFetchCount` 0 vs 1).
- `check c2-shutdown-denied: 1` `implementation/check-c2-shutdown-denied-1792277731628-701497.log` — expected red: shutdown resolved instead of halting.
- `check c3-shutdown-malformed: 1` `implementation/check-c3-shutdown-malformed-1792277731628-701499.log` — expected red: shutdown resolved instead of halting.
- `check c4-receipt-drift: 1` `implementation/check-c4-receipt-drift-1792277733522-701823.log` — expected red: both drift cases resolved instead of halting.
- `check c3-deploy-malformed: 1` `implementation/check-c3-deploy-malformed-1792277733560-701825.log` — expected red: `success:false` envelope with array `result` deploys (lenient `?? []` path).
- `check c1-deploy-network: 1` `implementation/check-c1-deploy-network-1792277742847-703196.log` — expected red: calls.jsonl holds 3 `whoami` argv lines (one per site).
- `check c2-deploy-denied: 0` `implementation/check-c2-deploy-denied-1792277739713-702655.log` — green today: `assertProjectQuota`'s non-ok branch already maps a 401 to `WRANGLER_PROJECT_FAILED` before any wrangler spawn; this case locks the behavior against the split.
- `check c5-quota: 0` `implementation/check-c5-quota-1792277739714-702657.log` — green baseline: quota projection unchanged, locks C5.

## Deliberate-break map

- Restore `assertWhoami` call → C1 red (whoami argv reappears).
- Map 401/denial to `[]` → C2 red (deploy proceeds to wrangler write).
- Accept `payload.result` without `success === true` → C3 red (malformed passes).
- Drop the receipt comparison → C4 red (drifted receipt deploys).
- Keep `?? []` on `result` → C3 red (non-array read as empty account).

## Implementation notes

- 2026-10-18 — `runShutdownPreflight`'s input drops `wrangler` (Interfaces section listed it): no code path consumed it after `assertWhoami` was deleted. Refines D4's signature without changing scope.
- 2026-10-18 — check.fix round: B's F1–F3 added proof cases on existing runners — missing-`success` and non-array-`result` envelopes on both preflights (C3), status/10000/redaction assertions on the thrown `DeployHalt` (C2), and a wrapper-level wrangler process log proving drift refusal precedes `--version` (C4). No product change was needed.

## Risks and limits

- R1 — Non-JSON 200 body: `requestCloudflareWorkersApi` throws (JSON.parse inside retry loop), surfaced as generic Error not `DeployHalt`. Pre-existing behavior, unchanged by this leaf; the malformed-envelope criteria cover parsed JSON only.
- R2 — `network-deploy.test.ts` whoami assertion depends on the offline stub still logging unmatched argv; pages-replay owns the fake's whoami branch and may remove the handler later. The calls.jsonl assertion is argv-level, not response-level, so it survives that removal.
- R3 — Restricted-token denial shape (401 + code 10000) is a synthetic contract fixture from the capture report's permission table, not a captured body.
