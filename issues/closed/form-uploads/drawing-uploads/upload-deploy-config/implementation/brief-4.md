# Worker brief 4 — bucket/lifecycle ensure + go-live upload probe + halt codes (U4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/upload-deploy-config-u4` (all edits and commits there). Wave-2 unit of leaf `upload-deploy-config`. Wave-1 landed on your HEAD: `uploadKitSettings`, `uploadRatelimits`, `assertStaticUploadReviewOffConfig`, the upload render overlay (U1), and `libraries/r2-lifecycle.ts` with `ensureR2Rule` (U2).

## 1. Goal

Bring-up creates the R2 bucket and lifecycle rule before the first `wrangler deploy` when the site has uploads; go-live probes a real upload+download before DNS mutation and again after attach; two new halt codes. Plan decisions D4, D6, D7. Done-criteria DC3, DC4; the join test covers DC6.

## 2. Acceptance criteria

1. `runBringUp` on an upload site, `/r2/buckets` listing empty → spawns `wrangler r2 bucket create <bucket>` then `wrangler r2 bucket lifecycle add <bucket> expire-30d --expire-days 30 --force`, both before `wrangler deploy` in invocation order.
2. When the bucket exists and the lifecycle list already shows the rule (`name: expire-30d`, `enabled: Yes`, `prefix: (all prefixes)`, `action: Expire objects after 30 days`), no create/add spawns; deploy still runs.
3. Re-list still lacking the rule after add → `DeployHalt` `UPLOAD_BUCKET_SETUP_FAILED`; `wrangler deploy` never spawned.
4. Dry-run bring-up records both invocations in `wrangler_invocations` and does not halt — on dry-run `listR2Buckets` returns `[]`, so create fires unconditionally and lifecycle add runs without parsing (runner's dry stdout `"{}"` → absent → add → re-list `"{}"` → still absent → halt? NO: check `ensureR2Rule` — it halts on re-list miss. If the dry-run test needs no-halt, `runBringUp` must skip `ensureR2Rule`'s re-list assert under dryRun or call it in a dry-safe way. Read `ensureR2Rule` and the `wrangler` runner's dry-run path first; the test asserts invocations recorded AND no halt — match that.)
5. `runGoLive`, upload site, confirmed non-dry-run: before the first `deleteDnsRecord`, POST `https://<workers_dev_url>/_uploads` (Origin: that origin, `X-File-Name: tamdoma-upload-probe.dxf` URL-encoded, `CF-Connecting-IP: 127.0.0.1`, small `application/dxf` body — extension from `uploadKitSettings.types` key `dxf`), require 2xx + JSON `url` under `downloadPrefix` on same origin; GET the `url`, require 200 + headers `content-disposition: attachment`, `x-content-type-options: nosniff`, `x-robots-tag: noindex`, `cache-control: private, no-store`. After `verifyServedCsp` passes, repeat both against `https://<canonical_host>`.
6. Any probe miss → `DeployHalt` `UPLOAD_PROBE_FAILED` before any DNS mutation (POST failure and GET-header failure variants).
7. Probe placement after `turnReviewModeOff` (which covers review-on's rebuild+widget probe) and before the DNS-delete loop; the review-never path hits it identically.
8. New codes registered in `HALT_CODES` (`scripts/libraries/halt-codes.ts`) and `data/deploy-error.schema.json` enum.

## 3. Read-first list

- `scripts/deploy-core.ts` — `runBringUp` (`~:2705-2830`), `runGoLive` (`~:3180-3470` post-U1: `turnReviewModeOff` call `:3374`, DNS-delete loop just before `:3308` write, `customDomainResults` block `:3308-3335`, `verifyServedCsp` ~`:3345`), `projectHasUploads`, `uploadKitSettings`/`uploadRatelimits` (just added by U1 — grep them), the `client`/`account` construction in `runBringUp`.
- `scripts/libraries/r2-lifecycle.ts` — `ensureR2Rule(runner, kind, bucket, addTail, parse, expected, failureCode)` signature (read the file — `kind` is `"lock"|"lifecycle"`, `expected` is `{name, prefix, days}`; the bucket-wide rule lists `prefix: "(all prefixes)"`).
- `scripts/libraries/wrangler-runner.ts` — `createWranglerRunner`, `WranglerRunner.text`.
- `scripts/libraries/cf-rest.ts` — `listR2Buckets` (`:318`) and `CfRestClient` construction in `runBringUp`.
- `scripts/libraries/halt-codes.ts` + `data/deploy-error.schema.json` — enum appends.
- `kit/upload-settings.json` — `retentionDays: 30`, `types`, `maxFileBytes`.
- `test/deploy-core.test.ts` — `installUploadBringUpStubs` (`~:8970`, takes `lifecycleLists: string[]` FIFO answers and `r2BucketNames`), `lifecycleRuleText`, `installUploadProbeFetch`/`seededUploadGoLiveClient` (`:9021-9078`), your eight tests at `:9208-9410`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own:

1. `scripts/libraries/halt-codes.ts`: append `"UPLOAD_BUCKET_SETUP_FAILED"`, `"UPLOAD_PROBE_FAILED"` to `HALT_CODES`.
2. `data/deploy-error.schema.json`: add both to the `code` enum.
3. `scripts/deploy-core.ts`:
   - `runBringUp`: after the existing `assertUploadKitWorkingBytes`/`HeadBytes` calls (~`:2815`) and before the first `wrangler deploy`, when `projectHasUploads(config)` and the runtime isn't emdash: `client.listR2Buckets()` presence check → `wrangler.text(["r2","bucket","create", bucketName], phase, "UPLOAD_BUCKET_SETUP_FAILED")` if absent → `ensureR2Rule(wrangler, "lifecycle", bucketName, [`expire-${retentionDays}d`, "--expire-days", String(retentionDays), "--force"], parseLifecycleRules, { name: `expire-${retentionDays}d`, prefix: "(all prefixes)", days: retentionDays }, "UPLOAD_BUCKET_SETUP_FAILED")`. The `client` construction may need to move above the first deploy — move the existing construction, never create a second client. Check where `client` is created in `runBringUp` today; if it's created after the first deploy, hoist it.
   - Dry-run semantics: the test `dry-run bring_up records the bucket and lifecycle invocations and does not halt` expects create + add recorded and NO halt even though the dry runner answers `"{}"`. Look at how `WranglerRunner`/`createWranglerRunner` behaves under `dryRun` — if it skips execution entirely, `ensureR2Rule`'s list-parse sees `"{}"` → empty → add → re-list `"{}"` → halt. Resolve by reading `wrangler-runner.ts` dry handling first; the intended fix per plan is that dry-run records invocations without the re-list assert (the runner likely short-circuits halts or returns a canned success — verify and use whatever it provides; if the runner records-and-fakes-success, `ensureR2Rule` may need a dry check — minimal change preferred, e.g. `runBringUp` calls it only guarded by `!dryRun` won't record the add... the test REQUIRES the add be recorded. Prefer: if `dryRun`, skip the post-add assert by splitting — cleanest is `ensureR2Rule` gets no change and `runBringUp` wraps the call in the dry branch that still invokes list+add but skips the halt. Read the runner before deciding; the smallest correct shape wins.)
   - `probeUpload` internal async fn in `runGoLive` (or module-level taking args): POST then GET per AC5. Use global `fetch` (tests stub `globalThis.fetch` — do NOT add a dependency seam). On any miss `halt("UPLOAD_PROBE_FAILED", message, "connectors/upload-probe", { url, status_code, ... })` — pick a phase consistent with the file (`"phases/go-live"` or similar; the test asserts only `code`).
   - Call site: inside `runGoLive` after `turnReviewModeOff` resolves and before the `plannedDeletedRecords`/delete loop, `if (!dryRun && projectHasUploads(config)) await probeUpload(config.worker.workers_dev_url)`. After `verifyServedCsp` and before `writeGoLiveEvidence`, `await probeUpload(\`https://${config.worker.canonical_host}\`)` under the same guard.
   - DNS-mutation-free on failure: ensure the probe runs before `client.deleteDnsRecord` is reached (it already sits before the loop if placed correctly).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — the eight tests are locked; a red you cannot satisfy with product code is a mismatch return.
- Do NOT change U1's render or U2's library semantics — consume them. `ensureR2Rule` may only gain what's necessary for the dry-run test and only if it doesn't alter fleet behavior (fleet test `u2-fleet` must stay green — it already ran).
- Do NOT add a probe dependency seam or config — global `fetch` only.
- Do NOT probe on dry-run or unconfirmed paths — the early return at the unconfirmed branch already covers; keep `!dryRun` explicit.
- Do NOT touch docs — that's U6's lane in this same wave.
- Mismatch instead of scope change; exceptions only through a revised brief from A.

Restated: tests locked, other units' files locked, no new seams, return mismatches.

## 6. Ordered steps

1. Read `wrangler-runner.ts` dry-run handling + `r2-lifecycle.ts` + your eight tests. Resolve the dry-run `ensureR2Rule` question first — it decides the shape of everything.
2. `halt-codes.ts` + `deploy-error.schema.json` enum appends.
3. `runBringUp` bucket/lifecycle block (AC1-4).
4. `probeUpload` + both `runGoLive` call sites (AC5-7).
5. Run §7; all eight red tests green, plus regression suite stays green.

Size: ~4 files, under ~45 turns.

## 7. Commands

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'

akrogon run-check --name "u4-upload" -- bun test --timeout=120000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "upload deploy config"
akrogon run-check --name "u4-regression" -- bun test --timeout=120000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern "bring_up|go_live|review-off|review render|scope"
akrogon run-check --name "u4-fleet" -- bun test --timeout=120000 ./.claude/skills/admin-emdash-fleet/test/setup.test.ts
akrogon run-check --name "u4-typecheck" -- bun run hooks:typecheck
```

Cite every `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when: the full `upload deploy config` block passes (15 tests), the regression/fleet suites stay green, typecheck clean, commits on the worktree HEAD with IDs returned. Cite check lines.

Fill these four lines verbatim:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
