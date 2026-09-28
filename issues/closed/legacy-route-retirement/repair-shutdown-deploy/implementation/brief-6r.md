# Brief U6r: Fixture suite on the real deploy entry (revised)

Revision of brief-6 after the U6 mismatch. The mismatch is accepted: landed U4 edits only a deleted work copy, so live dist assertions cannot hold. Landed U7 keeps the work copy on dry run with prefix `shutdown-<site_id>-` under the OS temp directory, so this revision asserts on the retained work copy. All other scope is unchanged from brief-6.

## 1. Goal

Move the decommission fixture suite onto the real deploy entry with new-contract assertions and delete the whole-deploy mock. Implements plan D11, steps 13 to 14. Covers C1 and C5 suite proof.

## 2. Numbered acceptance criteria

AC1. `run-fixtures.ts` never sets `TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT`. `deployer-mock.ts` is deleted and a repo grep for `deployer-mock` is clean.
AC2. The suite sets `CF_TEST_ACCOUNT_ID=acc-1` and `CF_TEST_API_TOKEN=test-token` at the top. Every stage 1 and abort-restore invocation passes `dry_run: true`.
AC3. All site references use `site-1`, `site-2`, `site-3` in helpers, handoff names, and file paths.
AC4. The replaced default-entry case asserts success on the retained work copy: cooldown ledger, receipt `link_removed` true, work copy anchors gone with text kept and tag-stripped equality to the live original, live dist bytes unchanged. Abort restore asserts the restored work copy hash equals the snapshot dist hash with receipt false and null timestamp. Handoff-shape, happy-path, manifest, mixed-platform, and schema-skew cases assert the new contract per section 4. Tiers are unchanged.
AC5. The full run-fixtures suite passes. Paste the tail output.
AC6. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` D11 plus C1 and C5
- Landed `scripts/teardown-core.ts` handoff builders, `dry_run` wiring, and kept file names
- Landed `scripts/link-resolution.ts` halt codes
- Landed `scripts/shutdown-core.ts` work copy retention: `shutdown-<site_id>-` prefix kept only when dry run
- Landed `test/shutdown-proof.ts` work copy glob and per-route assertion pattern to copy
- Migrated `test/fixtures/teardown-fixture` trees for site ids, dist layout, and receipt fields
- Current `test/run-fixtures.ts` in full
- Kept peer mocks for domain, archive, worker delete, and browser core
- Skill folder `ponytail.md`
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites landed: U1 to U5 plus U7 (mode dispatch, `dry_run` forwarded default false, handoff file names kept, fixtures `site-1` to `site-3` all Workers-hosted, receipts with `CF_TEST_*` names and worker names, work copy retained on dry run).
Paths this unit owns (no other unit touches them):
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts`
- `.claude/skills/admin-satellite-network-decommission/test/fixtures/peer-skill-mocks/deployer-mock.ts` (delete)
Shared test resource or consumed output: none.

Case specs. Top: add the CF_TEST env lines, delete the deployer override line, add `readdir` to the fs imports plus `treeHash` from `../../_shared/libraries/tree-hash`. `stage1` helper adds `dry_run: true`. Abort with restore passes `restore_link: true` plus `dry_run: true`. `removeDeployLogs` loops `site-1` to `site-3`. Delete `writeWorkerDeployCredentials` and its call. `mutateLinkPlanVersion` targets `site-1` and still expects `LINK_PLAN_SCHEMA_UNSUPPORTED`. New helper `withCaseTmp` creates a dir under the case root, swaps `process.env.TMPDIR` to it for one async function, and restores the prior value in a finally block. Default-entry case becomes `default stage 1 deployer entrypoint succeeds`: no override set, pre-record live `site-1` dist hash, run stage 1 inside `withCaseTmp`, assert ledger cooldown, receipt `link_removed` true with non-null timestamp, exactly one `shutdown-site-1-*` dir in the case tmp whose `index.html` has no `href="https://client.example/"` with tag-stripped text equal to the live original, and live dist hash unchanged. Happy path manifest asserts `network-config.json` and `sites/site-1/07-build/dist/index.html`. Shape smoke: after stage 1, mutate `site-3` to Pages (drop `hosting_platform`, add `cf_pages_project`), run stage 2, assert deploy handoff for `site-1` has `mode` link-removal-only with 3 routes plus `site_root` suffix plus no `public_path` key, domain handoff unchanged, archive handoff for `site-3`. Mixed platform: mutate `site-3` to Pages before stage 2, assert a workers report row for `site-2` with its configured worker name read from network config at runtime, an archive row for `site-3`, and the `site-2` delete handoff carrying the `CF_TEST_*` names. Abort restore runs inside `withCaseTmp`, asserts ledger aborted, latest `shutdown-site-1-*` work copy tree hash equals the snapshot `sites/site-1/07-build/dist` tree hash with the snapshot path read from the ledger archive path, restore handoff has `mode` restore-link with `restore_source_dist` containing `snapshot`, receipt `link_removed` false with null timestamp; drop `mode` field assertions. Abort no-restore asserts no `restore-link__site-1.json`. All other cases change only site ids mechanically.

## 5. Do-not, reasons and exceptions

DN1. Do not edit scripts, fixtures, package.json, or docs. Reason: other units own them. Exception: none.
DN2. Do not reintroduce mock, 0.2.0, or `public/` references. Reason: the plan retires all three. Exception: none.
DN3. Do not weaken assertions. Reason: replaced cases must keep their proof value. Exception: none.
DN4. Do not change kept peer mock contracts. Reason: they sit at the external boundary. Exception: none.
DN5. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are unit ownership and proof value. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Env, imports, helpers, site ids, and helper deletion for AC2 and AC3.
S2. `withCaseTmp` plus default-entry replacement for AC4.
S3. Shape, happy path, manifest, and abort cases for AC4.
S4. Mixed platform and remaining mechanical updates for AC4.
S5. Delete the mock, grep clean for AC1, run the full suite for AC5 and paste the tail.
S6. Run the section 7 command for AC6 and paste output, then commit the edit plus the delete with message `repair-shutdown-deploy u6: fixture suite on real deploy entry`.

Advisory size: 2 paths with one large rewrite, under 20 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. The S5 suite run is this unit's targeted verification with pasted output, not the full suite.

## 8. Done-when, evidence and report

Done when AC1 to AC6 hold. Evidence is the S5 suite tail, the section 7 output, and the commit ID. No end-to-end artifact beyond the suite is owed by this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
