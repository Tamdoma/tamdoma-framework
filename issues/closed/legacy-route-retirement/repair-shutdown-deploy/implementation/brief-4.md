# Brief U4: Deploy shutdown operation

## 1. Goal

Build the deploy-side shutdown operation plus preflight branch and entry dispatch. Implements plan D2, D3, D5, D6, D7, D8, steps 5 to 7. Covers C1, C2, C3, C4. Satellite and pitch logic stays untouched.

## 2. Numbered acceptance criteria

AC1. New `scripts/shutdown-core.ts` exports `runShutdownDeploy(handoffPath)` returning `ShutdownSiteReport`. Unknown `mode` halts `SHUTDOWN_UNKNOWN_MODE`. A handoff carrying both `mode` and `deploy_mode` halts `INVALID_HANDOFF`. Empty or malformed `routes` halts `INVALID_HANDOFF`.
AC2. Removal computes `treeHash` over `<site_root>/07-build/dist` with no exclusions before any copy and compares it to receipt `_deployed_dist_tree_hash`. A mismatch halts `SHUTDOWN_BASELINE_MISMATCH` with both hashes in context.
AC3. Edit runs on a `mkdtemp` work copy under the OS temp directory. Each listed route loses every anchor whose raw `href` exactly equals a listed client URL, replaced by inner visible text with inner tags stripped and no reformatting. A route with zero removals halts `INVALID_HANDOFF` naming the slug. The source tree is never written.
AC4. Upload writes a generated Workers config against the work copy with the receipt domain and runs the single deploy through the existing wrangler runner. Preflight resolves the account from receipt env names through the existing `resolveAccount`, checks the wrangler version, and runs `assertWhoami` unless `dry_run`. No quota, ledger, build, index, or audit writes happen.
AC5. Receipt rewrite preserves hosting, account, domain, and `live_url`, sets the new tree hash plus `link_removed`, `link_removed_at`, deployment id, timestamps, invocations, and liveness, and leaves `_deployed_build_record_hash` unchanged. Restore seeds the work copy from `restore_source_dist`, asserts hash equality with the snapshot tree, and writes `link_removed` false with null timestamp. Any `DeployHalt` writes `deploy_error.json` then rethrows.
AC6. `run-per-site.ts` routes handoffs with `inputs.mode` to the shutdown entry and all others to the existing satellite path. `deploy-core.ts` gains only a re-export of the shutdown entry. No satellite or pitch logic changes.
AC7. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` D1, D2, D3, D5, D6, D7, D8 plus Needed interfaces
- Landed `scripts/libraries/contracts.ts` shutdown types plus `scripts/libraries/halt-codes.ts`
- `scripts/libraries/wrangler-runner.ts` (`createWranglerRunner`, `assertWranglerVersion`), `scripts/libraries/env-resolver.ts` (`resolveAccount`), `scripts/libraries/paths.ts`, `scripts/libraries/atomic-write.ts`
- `subroutines/validation/preflight/index.ts` (`assertWhoami`, `runPreflight` shape), `subroutines/validation/liveness/index.ts` (`checkLiveness` signature)
- `scripts/deploy-core.ts` entry plus config write plus single deploy plus error file shape (reference only, no logic change)
- `scripts/run-per-site.ts`, `data/deploy-log.schema.json`, `data/deploy-error.schema.json`
- `../../_shared/libraries/tree-hash.ts`, `../../_shared/libraries/cf-workers-deploy` (`renderWorkersStaticAssetsConfig`)
- Skill folder `ponytail.md`
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites landed: U1 shutdown types with exact names `ShutdownRouteLink`, `ShutdownRoute`, `ShutdownHandoffInputs`, `ShutdownHandoff`, `ShutdownSiteReport`, halt codes `SHUTDOWN_UNKNOWN_MODE` and `SHUTDOWN_BASELINE_MISMATCH`, optional receipt fields.
Paths this unit owns (no other unit touches them):
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (new)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (append helper plus minimal `assertWhoami` caller update only)
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (re-export line only)
- `.claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts` (dispatch)
Shared test resource or consumed output: none. U6 and U7 consume the dispatch behavior.

Specs. Parse: read handoff JSON, require `$schema` handoff-v1, both discriminators present halts `INVALID_HANDOFF`, unknown or missing `mode` halts `SHUTDOWN_UNKNOWN_MODE` when `mode` is present and `INVALID_HANDOFF` when both are absent. Validate routes non-empty with slug, route_path, dist_file, live_url, and non-empty client_links with non-empty urls. Restore requires `restore_source_dist` naming an existing directory. Receipt must carry tree hash, domain, live_url, hosting and account fields, and `cf_worker_name`, else `INVALID_DEPLOY_LOG`. Anchor match is exact string equality on the raw `href` value for both quote styles. Liveness gets stub config `{network_id: "shutdown", infrastructure: {cf_hosting_pool: []}}` which dry run never reads. Retry is fixed `{retries: 5, initialBackoffSeconds: 2, maxBackoffSeconds: 60}`. Compatibility date is `2026-06-14`. Preflight helper signature is `runShutdownPreflight({account, wrangler, requiredWranglerVersion, dryRun})`. For `assertWhoami`: if its only caller is `runPreflight`, change it to take `(wrangler, account)` and update that caller; otherwise keep its signature and inline the whoami check in the helper. Record which path was taken. `run-per-site.ts` peeks at raw JSON `inputs.mode` and branches. `deploy-core.ts` adds only `export { runShutdownDeploy } from "./shutdown-core";`.

## 5. Do-not, reasons and exceptions

DN1. Do not change satellite or pitch logic in `deploy-core.ts`. Reason: C4 requires identical normal behavior. Exception: none.
DN2. Do not write ledger, deploy index, build record, anonymizer, or audit files. Reason: shutdown is receipt plus work copy plus error file only. Exception: none.
DN3. Do not add dependencies or new transport flags. Reason: reuse the existing runner and dry run branch. Exception: none.
DN4. Do not edit teardown files or fixtures. Reason: U5 and U3 own them. Exception: none.
DN5. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are behavior preservation and unit ownership. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Write shutdown-core parse, baseline, and work copy for AC1 and AC2.
S2. Write the surgical edit and restore seeding for AC3 and the D8 restore path.
S3. Write upload, receipt rewrite, and error file handling for AC4 and AC5.
S4. Add the preflight helper with the `assertWhoami` decision recorded, for AC4.
S5. Write run-per-site dispatch and the deploy-core re-export for AC6, then diff deploy-core to prove no logic change.
S6. Run the section 7 command for AC7 and paste output.
S7. Commit only the four owned paths with message `repair-shutdown-deploy u4: deploy shutdown operation`.

Advisory size: 4 files with one large new module, under 24 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. This is the only test command.

## 8. Done-when, evidence and report

Done when AC1 to AC7 hold. Evidence is the pasted section 7 output, the commit ID, the `assertWhoami` decision, and the deploy-core diff proof. No end-to-end artifact is owed by this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
