# Brief U3: Shutdown proof fixtures

## 1. Goal

Migrate the teardown fixture to the 0.4.0 proof shape and add a checked-in 0.3.0 fixture. Implements plan D10, steps 11 to 12. Covers C2 and C5 fixture needs plus the C6 re-run artifact. No script or test code is touched.

## 2. Numbered acceptance criteria

AC1. `test/fixtures/teardown-fixture` keeps network id `teardown-fixture-2026-q2` with sites renamed to `site-1`, `site-2`, `site-3`. Each site has `03-ia/sitemap.json`, `04-content/link-plan.json` at `schema_version` 0.1.0, matching `04-content/pages/*.md`, and `07-build/dist` with at least 3 routes carrying a mix of body and footer client links. No `public/` directory and no 0.2.0 plan remain.
AC2. Every site receipt at `09-deploy/deploy_log.json` in both fixtures carries the full required deploy log shape with `hosting_platform` workers, `cf_worker_name`, `domain`, `live_url`, placeholder env names `CF_TEST_ACCOUNT_ID` and `CF_TEST_API_TOKEN`, and `_deployed_dist_tree_hash` equal to the actual `treeHash` of its dist. Each site keeps `08-domain/purchase_log.json` with matching domain.
AC3. New `test/fixtures/shutdown-proof/network-0-3-0` holds a second network with ledger `_schema_version` 0.3.0, 2 sites, the same per-site proof shape with at least 3 routes each, plus `07-build/anonymizer-summary.json` and `07-build/anonymizer-report.json` with `output_dist_hash` equal to the dist hash.
AC4. Both ledgers carry their stated `_schema_version`, matching `network_id`, and `tear_down_state` none. Both network configs list their sites as `hosting_platform` workers with `cf_worker_name` and no `cf_pages_project`.
AC5. A read-only check over both fixtures confirms every link plan slug exists in its sitemap, every resolved dist file exists, every receipt hash matches its dist, and no file under either fixture mentions `CLIENT-LINK-SIGNATURE`, `client_payload_signature`, `link_bearing_urls`, or `public/index.html`. Paste the check output.
AC6. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` D10 plus Needed interfaces for route mapping and receipt fields
- `.claude/skills/admin-satellite-network-decommission/test/fixtures/teardown-fixture/network-config.json` plus `ledger.json` plus one site tree
- `.claude/skills/write-network-link-plan/examples/link-plan.example.partner_business.json`
- `.claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key/sitemap.json`
- `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json` required list for receipt shape
- `.claude/skills/_shared/libraries/tree-hash.ts` for the hash the receipts must carry
- Skill folder `ponytail.md` (generate mechanically, keep minimal)
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites that must land first: none. This unit builds from the plan alone.
Paths this unit owns (no other unit touches them):
- `.claude/skills/admin-satellite-network-decommission/test/fixtures/teardown-fixture/**`
- `.claude/skills/admin-satellite-network-decommission/test/fixtures/shutdown-proof/**` (new)
Shared test resource or consumed output: none. Later units consume the landed site ids `site-1`, `site-2`, `site-3`, all Workers-hosted.

Generation rules. Build one throwaway generator script under `/tmp` (never in the repo) that writes every file and computes every `treeHash` with the repo helper, then run it once and delete it. Sitemap pages use slugs `home`, `services`, `contact` with paths `/`, `/services`, `/contact` at minimum. Link plans use `client_url` `https://client.example/` with footer links on `home` and `contact` and a body link on `services`, distinct anchor text per page. Dist HTML per route is a small stable document with the client anchor in the planned position plus one dilutor anchor that must survive removal. Pages markdown mirrors slugs and anchors. Receipts use `_schema_version` 1.1.0, `_deployer_skill_version` 1.0.0, `_wrangler_version` 4.54.0, `_deploy_log_parser_version` 1.0.0, `dry_run` false, `cf_hosting_label` pool-a, `cf_account_id` acc-1, `cf_pages_project_name` null, `_deployment_id` set to `fixture-<site>` ids, `cf_pages_preview_url` null, `deploy_at_planned` null, fixed `deploy_at_actual` and `iso_timestamp` values, `quota_check` zeros with null warning, `liveness_check` one attempt 200 with title, empty `wrangler_invocations`. Keep existing `STATUS.html`, `drip-history.json`, and persona files untouched where they exist.

## 5. Do-not, reasons and exceptions

DN1. Do not edit scripts, tests, schemas, or package.json. Reason: other units own them. Exception: none.
DN2. Do not use the 0.2.0 mock plan or the `public/` layout anywhere. Reason: the plan retires both. Exception: none.
DN3. Do not invent producer fields or marker strings. Reason: the plan forbids both. Exception: none.
DN4. Do not leave the generator in the repo. Reason: fixtures are checked in, scaffolding is not. Exception: none.
DN5. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual files, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are unit ownership and fixture purity. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Write the `/tmp` generator for AC1 to AC4.
S2. Run it once, then delete it.
S3. Run a read-only check for AC5 and paste output.
S4. Run the section 7 command for AC6 and paste output.
S5. Commit only the two owned fixture trees with message `repair-shutdown-deploy u3: shutdown proof fixtures`.

Advisory size: about 70 generated files via one generator, under 24 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. This is the only test command.

## 8. Done-when, evidence and report

Done when AC1 to AC6 hold. Evidence is the AC5 check output, the section 7 output, the commit ID, and the landed site ids plus route counts per site. No end-to-end artifact is owed by this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
