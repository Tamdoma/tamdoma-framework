# Plan: repair-shutdown-deploy

Direct synthesis. Debate is off. Source is brief.md plus design.md plus live code. No positions or rebuttals exist.

## Read-first

Open in this order before editing.

- `docs/reference-index.md` and `.claude/skills/AREA.md` for area entry points
- `.claude/skills/admin-satellite-network-decommission/SKILL.md` plus `kit/quickref.md`
- `.claude/skills/admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md` plus `subroutines/validation/post-deploy-live-verify.md` plus `subroutines/validation/post-deploy.md` plus `subroutines/phases/stage-1.md` plus `subroutines/phases/abort.md`
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` plus `scripts/contracts.ts` plus `test/run-fixtures.ts` plus `test/fixtures/peer-skill-mocks/deployer-mock.ts`
- `.claude/skills/dev-cf-pages-deploy/SKILL.md` plus `kit/quickref.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts` plus `scripts/deploy-core.ts` plus `scripts/libraries/contracts.ts` plus `scripts/libraries/halt-codes.ts` plus `scripts/libraries/paths.ts` plus `scripts/libraries/env-resolver.ts` plus `scripts/libraries/ledger.ts` plus `scripts/libraries/wrangler-runner.ts` plus `scripts/libraries/generate-schemas.ts`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` plus `subroutines/validation/liveness/index.ts` plus `subroutines/validation/post-deploy/index.ts`
- `.claude/skills/write-network-link-plan/link-plan.schema.json` plus `examples/link-plan.example.partner_business.json`
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` lines 72 to 96 for the 0.1.0 page-based plan shape
- `.claude/skills/_shared/libraries/tree-hash.ts` plus `.claude/skills/_shared/libraries/build-record.ts`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` plus `scripts/render-page.ts` for footer and body link rendering and slug to route mapping
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` plus `test/_helpers/network-fixture.ts` plus `test/offline-cloudflare/index.ts`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` plus `scripts/satellite-ledger.ts`
- `learnings/LESSONS.md` for prior failure modes
- `package.json` scripts plus `issues/config.yaml` checks

## Decisions

D1. One shutdown handoff contract lives in `dev-cf-pages-deploy` and is consumed by `teardown-core.ts`. Inputs are `mode` with values `link-removal-only` or `restore-link`, `site_id`, `site_root`, `deploy_log_path`, `dry_run`, `routes` as the normalized list from D4, plus `restore_source_dist` for restore only. Outputs are `log_path`. The old fields `public_path`, `client_payload_signature`, `link_bearing_urls`, and `simulate_live_verify_failure` are removed from the deploy handoff. Teardown keeps its own `simulate_live_verify_failure` input for the live verify step only. No `network_config_path` or `ledger_path` is sent. Shutdown resolves everything from the site receipt.

D2. `run-per-site.ts` dispatches on `inputs.mode` for shutdown and on `inputs.deploy_mode` for satellite and pitch. A handoff carrying both discriminators halts `INVALID_HANDOFF`. A shutdown `mode` with any other value halts new code `SHUTDOWN_UNKNOWN_MODE`. The satellite path is otherwise unchanged.

D3. Baseline check runs in the deploy shutdown operation before any copy or edit. It computes `treeHash` over `<site_root>/07-build/dist` with no exclusions and compares it to `_deployed_dist_tree_hash` from `deploy_log_path`. A mismatch halts new code `SHUTDOWN_BASELINE_MISMATCH` with both hashes in context. No ledger `phase_log` read and no build freshness check is used. The receipt is the source of truth.

D4. Teardown owns link plan parsing, route resolution, and verification input. A new teardown module reads `<site_root>/04-content/link-plan.json`, `<site_root>/03-ia/sitemap.json`, and the receipt `live_url`. It supports `schema_version` `0.1.0` plus the frozen 0.3.0 plan shape found during implementation. If the frozen shape equals 0.1.0, only 0.1.0 is accepted. Any other version halts existing code `LINK_PLAN_SCHEMA_UNSUPPORTED` with found version. Each link plan page slug must map through the sitemap to a `url_path` and to a dist HTML file. A slug missing from the sitemap or a resolved file missing from dist halts new teardown code `LINK_TARGET_UNRESOLVED` with the slug. The module emits one normalized route list used for both the deploy handoff and live verify. Deploy validates list shape and halts `INVALID_HANDOFF` on an empty or malformed list. Deploy treats a file missing from its work copy as `INVALID_HANDOFF` because teardown already proved existence on the source tree.

D5. Surgical edit runs in deploy on a work copy, never on the source tree. Deploy copies `<site_root>/07-build/dist` to a fresh directory under the OS temp directory, then edits only the listed route files there. For each listed route it removes every anchor whose raw `href` attribute equals the listed client URL with exact string match. It replaces `<a ...>inner</a>` with the inner visible text with inner tags stripped and no reformatting. Every other byte stays identical. It never writes to `01-persona`, `02-schema`, `03-ia`, `04-content`, `05-design-system`, `06-images`, or the original `07-build/dist`. It never runs a build and never writes build record, anonymizer summary or report, or audit files.

D6. Upload reuses the Workers pipeline. Deploy writes a generated Workers config with `assetsDirectory` pointing at the work copy and `customDomains` set to the receipt `domain`, then runs the single-call deploy through the existing wrangler runner. Shutdown preflight resolves the account from the receipt `cf_account_id_env` and `cf_api_token_env` plus `cf_hosting_label` and `cf_account_id`, then runs the existing wrangler version check and `assertWhoami`. `dry_run` true skips `assertWhoami` through the existing branch. No quota check runs because shutdown reuses an existing project. No ledger read or write runs. No new auth skip flag is added. No adapter returns an auth or quota result.

D7. Receipt update preserves hosting and account fields. Deploy rewrites `09-deploy/deploy_log.json` in place, keeping `cf_hosting_label`, `cf_account_id`, `cf_account_id_env`, `cf_api_token_env`, `hosting_platform`, `cf_pages_project_name`, `cf_worker_name`, `domain`, and `live_url`. It sets `_deployed_dist_tree_hash` to the work copy hash, `link_removed` to true with `link_removed_at` now for removal, `_deployment_id` to the new version id or null on dry run, `deploy_at_actual` and `iso_timestamp` to now, `wrangler_invocations` from the runner, and `liveness_check` from the existing liveness helper. It leaves `_deployed_build_record_hash` unchanged. It writes no ledger, deploy index, or phase log entry. `deploy-log.schema.json` gains optional `link_removed` and `link_removed_at` so the extended receipt validates.

D8. Restore uses the same entry with `mode` set to `restore-link`. Teardown abort passes `restore_source_dist` pointing at the snapshot site tree `snapshot/sites/<site_id>/07-build/dist`. Deploy seeds the work copy from that snapshot tree, uploads through D6, and writes the receipt with `link_removed` false and `link_removed_at` null. It asserts the work copy tree hash equals the snapshot tree hash before upload. Abort without `restore_link` never invokes deploy.

D9. Teardown live verify checks anchor absence per normalized route. For each route it navigates to the route `live_url` and evals absence of an anchor with the client `href`. Any found anchor halts `LIVE_VERIFY_FAILED`. Scope stays limited to listed routes. The existing browser core mock behavior is unchanged. The `simulate_live_verify_failure` teardown input still forces the mock to report present.

D10. Fixtures prove both contracts offline. The existing `teardown-fixture` is migrated in place to a 0.4.0 proof shape with 0.1.0 link plans, sitemaps, multi-route `07-build/dist` HTML with body and footer client links, real receipt shape, purchase logs, and ledger. A new checked-in fixture adds a 0.3.0 network with ledger `_schema_version` 0.3.0 and anonymizer build artifacts. Both use matching sitemap, content, and link plan slugs. The 0.2.0 signature-only mock plan is not used anywhere. The `public/index.html` single-file layout is removed from fixtures. The 0.3.0 fixture stays checked in so `remove-legacy-route` can re-run it.

D11. The whole-deploy mock is retired. `test/fixtures/peer-skill-mocks/deployer-mock.ts` is deleted. `test/run-fixtures.ts` no longer sets `TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT` and goes through the real `run-per-site.ts`. The registrar, Pages archive, Worker delete, and browser core mocks stay because they sit at the external call boundary. The case at `test/run-fixtures.ts:226` that expects the default entry to fail becomes a case where the default entry succeeds.

D12. Proof output goes under the OS temp directory. A new proof script runs stage 1 through the real teardown handoff and real deploy entry, asserts links gone and other bytes unchanged, enforces cooldown, runs stage 2 after the cooldown, reaches `archived`, covers abort restore, and covers negative cases for baseline mismatch, unknown mode, unsupported plan version, and early stage 2. It runs with `dry_run` true and placeholder `CF_TEST_ACCOUNT_ID` and `CF_TEST_API_TOKEN` values. It prints its temp output path and the implementation report records that path. A new `package.json` test script runs the proof.

## Needed interfaces

Shutdown handoff inputs.

```json
{
  "mode": "link-removal-only",
  "site_id": "site-a",
  "site_root": "/abs/network/sites/site-a",
  "deploy_log_path": "/abs/network/sites/site-a/09-deploy/deploy_log.json",
  "dry_run": true,
  "routes": [
    {
      "slug": "home",
      "route_path": "/",
      "dist_file": "index.html",
      "live_url": "https://site-a.example.test/",
      "client_links": [
        {"url": "https://client.example/", "anchor_text": "Client", "position": "footer"}
      ]
    }
  ]
}
```

Restore adds `restore_source_dist` with the absolute snapshot dist path and sets `mode` to `restore-link`.

Deploy shutdown output at `outputs.log_path`.

```json
{
  "site_id": "site-a",
  "link_removed": true,
  "link_removed_at": "2026-05-09T12:00:00.000Z",
  "deploy_log_path": "/abs/network/sites/site-a/09-deploy/deploy_log.json"
}
```

Route to file mapping is `/` to `index.html` and `/foo` to `foo/index.html` and `/foo/bar` to `foo/bar/index.html`.

Receipt additions are optional `link_removed` boolean and `link_removed_at` string or null. All prior required receipt fields stay required.

Halt codes added are deploy `SHUTDOWN_UNKNOWN_MODE` and `SHUTDOWN_BASELINE_MISMATCH` plus teardown `LINK_TARGET_UNRESOLVED`. Existing `LINK_PLAN_SCHEMA_UNSUPPORTED`, `LIVE_VERIFY_FAILED`, `COOLDOWN_NOT_ELAPSED`, `INVALID_HANDOFF`, and `CONNECTOR_FAILED` keep their meaning.

## Acceptance criteria

C1. Deploy accepts both shutdown modes through `run-per-site.ts` with the D1 fields. The old default-entry failure case now succeeds. Satellite and pitch behavior is unchanged.
C2. Removal compares dist hash to receipt hash and halts on mismatch. It resolves links and routes only from the real 0.1.0 plan plus the frozen 0.3.0 shape, with no marker and no new producer field. It removes client anchors on every affected route, keeps visible text and all other bytes, uploads, and records `link_removed`, `link_removed_at`, and the new tree hash while keeping hosting and account fields. Unsupported version and unresolved target each halt with their named code. Source and content folders are unchanged.
C3. Abort restore through the same entry returns every affected route to pre-removal bytes. Work copy hash equals snapshot dist hash.
C4. Shutdown runs no build, writes no build record or audit hash, writes no ledger or deploy index entry, and offers no path usable as an ordinary deploy or content update.
C5. Offline proof runs a 0.3.0 fixture and a 0.4.0 fixture through real teardown, real deploy entry, parser, baseline, removal, and receipt writing, with only upload, registrar, archive, Worker delete, and browser checks at the mocked boundary. Stage 2 runs after cooldown and the ledger reaches `archived`. Links are gone on every affected route and other content is unchanged. Cooldown is enforced. The 0.4.0 HTML matches sitemap and content with body and footer links across several routes. Dry run uses the existing skip with placeholder account values and no new flag. Negative cases halt as named. Output is under OS temp and the report records the path.
C6. Production auth code is unchanged. No adapter returns auth or quota results. The 0.3.0 fixture is checked in for later re-run.
C7. `bun run hooks:parity` and `bun run contracts:verify` pass.

## Ordered file and criterion checklist

1. `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`: add `SHUTDOWN_UNKNOWN_MODE` and `SHUTDOWN_BASELINE_MISMATCH`. Covers C1, C2, C5 negatives.
2. `dev-cf-pages-deploy/data/deploy-error.schema.json`: regenerate with `scripts/libraries/generate-schemas.ts` after step 1. Covers C1.
3. `dev-cf-pages-deploy/data/deploy-log.schema.json`: add optional `link_removed` and `link_removed_at`. Covers C2.
4. `dev-cf-pages-deploy/scripts/libraries/contracts.ts`: add shutdown handoff, normalized route, and extended log types. Covers C1.
5. `dev-cf-pages-deploy/scripts/shutdown-core.ts` (new): baseline, work copy, surgical edit, upload, receipt write, restore path. Covers C1, C2, C3, C4.
6. `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`: add shutdown preflight helper that resolves from receipt and skips quota and ledger. Covers C4, C5, C6.
7. `dev-cf-pages-deploy/scripts/deploy-core.ts` plus `scripts/run-per-site.ts`: add D2 dispatch guard only. Covers C1, C4.
8. `admin-satellite-network-decommission/scripts/contracts.ts`: add `LINK_TARGET_UNRESOLVED`. Covers C2.
9. `admin-satellite-network-decommission/scripts/link-resolution.ts` (new): D4 parsing and resolution from link plan plus sitemap plus receipt. Covers C2, C5.
10. `admin-satellite-network-decommission/scripts/teardown-core.ts`: use step 9, rebuild deploy and restore handoffs per D1 and D8, rewrite live verify per D9, remove 0.2.0 handling and `public_path` handling. Covers C1, C2, C3, C5.
11. `admin-satellite-network-decommission/test/fixtures/teardown-fixture`: migrate in place to D10 0.4.0 proof shape with several routes and body plus footer links. Delete `public/` layout. Covers C2, C5.
12. `admin-satellite-network-decommission/test/fixtures/shutdown-proof/network-0-3-0` (new): checked-in 0.3.0 fixture per D10. Covers C2, C5, C6.
13. `admin-satellite-network-decommission/test/fixtures/peer-skill-mocks/deployer-mock.ts`: delete. Covers C1, C5.
14. `admin-satellite-network-decommission/test/run-fixtures.ts`: remove deployer override, replace the default-entry failure case with success, update handoff shape, happy path, manifest, abort restore, and schema skew assertions to the new contract. Covers C1, C5.
15. `admin-satellite-network-decommission/test/shutdown-proof.ts` (new): D12 offline proof for both fixtures with negatives and OS temp output. Covers C1 through C6.
16. `package.json`: add `test:satellite-shutdown-proof` and include it in `framework:verify:core`. Covers C5.
17. Agent docs, one line each:
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`: document shutdown modes as script-entry only with pointer to the shutdown operation.
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md`: add shutdown handoff fields, receipt fields, and new halt codes.
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/shutdown.md` (new): describe baseline, work copy, edit, upload, and receipt steps.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md`: note the shutdown branch skips quota and ledger.
- `.claude/skills/admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md`: replace signature handling with normalized list handling and new inputs.
- `.claude/skills/admin-satellite-network-decommission/subroutines/validation/post-deploy-live-verify.md`: replace signature absence with per-route anchor absence.
- `.claude/skills/admin-satellite-network-decommission/subroutines/validation/post-deploy.md`: align required evidence with extended receipt fields.
- `.claude/skills/admin-satellite-network-decommission/kit/quickref.md`: update halt list with `LINK_TARGET_UNRESOLVED` and real deploy entry behavior.
18. Human docs: no human-facing doc is affected.

## Concrete verification

- Run `bun run hooks:parity && bun run contracts:verify` for C7.
- Run `bun .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` for updated suite including default-entry success.
- Run the new proof with placeholder env, for example `CF_TEST_ACCOUNT_ID=acc-1 CF_TEST_API_TOKEN=test-token bun .claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts`, then confirm it prints an OS temp path.
- In proof output confirm for each fixture and site: every listed route file has no anchor with a client href, visible anchor text remains, byte diff outside removed anchor tags is empty, receipt `_deployed_dist_tree_hash` equals work copy hash, receipt hosting and account fields equal pre-run values, `_deployed_build_record_hash` is unchanged, source and content trees are unchanged, ledger reaches `cooldown` after stage 1 and `archived` after stage 2, early stage 2 refuses, abort restores byte equality by hash.
- Run negative checks: tampered dist halts `SHUTDOWN_BASELINE_MISMATCH`, bad `mode` halts `SHUTDOWN_UNKNOWN_MODE`, link plan `9.9.9` halts `LINK_PLAN_SCHEMA_UNSUPPORTED`, link plan slug missing from sitemap or dist halts `LINK_TARGET_UNRESOLVED`.
- Run existing deploy tests for no regression: anonymize contract, renderer contract, redeploy reconcile, and network deploy suites.
- Grep that new shutdown code contains no `public_path`, `client_payload_signature`, or `link_bearing_urls` handling.
- Record the OS temp proof path in the implementation report.

## Open limitation

The proof is dry-run offline. It does not prove production Cloudflare upload, DNS propagation, or live browser absence. The first live shutdown stays an operator-supervised sacrificial run.

## Dependencies

None. This leaf needs no ordering. `remove-legacy-route` runs after it and re-runs the checked-in 0.3.0 fixture.

## Credentials

None. The design names no variable. The proof uses placeholder `CF_TEST_ACCOUNT_ID` and `CF_TEST_API_TOKEN` values only. No `.env` read is needed.

## Review notes

Brief and design agree. No conflict needed a design override. Teardown removal of `public_path` and signature fields plus deletion of the whole-deploy mock implements the shared contract both documents require. Shutdown upload uses the Workers pipeline for both ledger contracts. If either live frozen network is still Pages-hosted, that needs a separate Pages upload decision because the Pages connectors are retired.

## Implementation notes – check.fix round 1 (2026-09-28)

- Doc sweep missed in step 17: `admin-satellite-network-decommission/subroutines/phases/stage-1.md` step 11, the skill SKILL.md live-verify row, and the quickref `LIVE_VERIFY_FAILED` line kept payload-signature wording. Repaired to anchor-absence wording (review-A F1 plus same-class siblings). No decision change.
- `assertRoute` hardened to require non-empty `anchor_text` and footer/body `position` per the D1 contract type (review-A N1). No decision change.
- Deploy SKILL.md shutdown row reworded to "Never dispatched as an agent route" (review-B N1). No decision change.
- Deferred per reviewers with no code change: restore-trust hardening (A-N2, later leaf), deployer-override quickref note (A-N3, informational), production receipt check (B-N2, operator sacrificial run).
