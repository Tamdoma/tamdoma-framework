# Brief: update-replay

## What
One committed command, `.claude/workflow/scripts/run-satellite-update-replay.ts`, proves the update loop end to end. It works on the disposable consumer and fixture network from live-replay's shared module. An offline run uses blueprint-route's offline Cloudflare seam. It runs a first build, two quarterly cycles through the real cadence, `satellite-network-v2`, the gate and deploy, and one discard. It judges that only the intended sites change. A live step then publishes and redeploys one site on a real, already-owned hostname, proves reconciliation against the real deployment, and records a Playwright trace of the changed page.

## Why
Component tests in each leaf prove single rules. They do not prove that a cadence idea flows through re-entry, plan, content, render, review, gate and redeploy at one HEAD, and that the peers stay untouched the whole way. D1's peer-preservation test, D3's two-quarter case, D2's old-pin case, D5's post-activation failure and D7's dilutor cases each need that path (slots/update-loop-merged.md, "Rebuttal disposition"). live-replay stops before approval, purchase and deploy (live-replay design.md, "Excluded here"), so no existing replay reaches the deploy path.

## Done-criteria
1. Setup:
   - The script creates the consumer with `createReplayConsumer` and seeds the fixture network with `seedFixtureNetwork` (live-replay), imported, not copied. `createReplayConsumer` refuses a dirty tree.
   - The offline config sets every site's domain to mode `existing`. The replay calls blueprint-route's `installOfflineCloudflare` once, with a zone per site, puts its `bin_dir` first on PATH, and adds its preload to the consumer's `BUN_OPTIONS` beside the fetch trap.
   - Every worker session launches through the batch-lane-trace shared launcher, with no `ANTHROPIC_API_KEY`.
   - The first build runs `satellite-network-v2` from entry to `live` for every site. Purchase adopts each zone through `adoptExistingZone`, and deploy publishes a snapshot per site and closes no cycle entry (blueprint-route).
   - At the end, `readTrapHits` is empty and `readOfflineCalls` shows no unmatched request. Either failing fails the run.
2. Gate authority. The operator launching the replay is the explicit authorization for its human gates in that run. The receipt records `gate_authorization: { kind: 'operator_launched_test_run', started_at, revision }`. Every gate is passed by the real `admin-satellite-approve` or `admin-satellite-reject` script. The replay never writes a checkpoint, gate result, envelope, purchase log or ledger entry itself.
3. (D1, Q40) Peer preservation:
   - Before each operation the replay records its intended set. For a cadence it is the cadence's processed sites. For a v2 run, reject or re-entered run it is `affectedSites` (plan-script) read before the operation, which after a cadence comes from the cycle that cadence committed. A set read before an operation that closes sites stays that operation's set.
   - Before and after each operation it records each site's tree hash excluding `09-maintenance/`, the file list and hashes under `09-maintenance/`, and the canonical ledger entry.
   - A cadence changes no site tree outside `09-maintenance/`. For its processed sites it may change only `drip_state` and `drip_last_run_ts` in the ledger entry, `drip-suggestions.json` and the drip history, and it appends one `update_cycles` entry.
   - For any other operation, a site outside its intended set is byte-identical outside `09-maintenance/`, its `09-maintenance/` is unchanged, and its ledger entry is unchanged.
   - A handed-off site (one fixture site is marked `handed_off` before cycle 1) gets no cycle entry and no write outside `09-maintenance/`.
   - Cycle 2's cadence runs with cycle 1 fully closed and passes these checks.
4. (Q41, D3, D7) Cycle 1 on site-1 runs from the admin cadence command to `live`. The replay seeds canned ideation files, which the cadence reads (run-drip-cadence.ts:432-435), so it emits:
   - one `new_article`,
   - one `refresh`,
   - one `internal_link` and one `outbound_authority` on the same page,
   - one `dilutor_refresh` whose `replace_url` sits in three page bodies,
   - one `dilutor_refresh` with the placeholder URL.
   The receipt shows:
   - the new page at the end of the sitemap,
   - one unit for the shared page,
   - one choice unit whose URL is in all three page bodies and in both plan files,
   - `SOURCE_MISSING` for the placeholder,
   - `/admin-satellite-approve` accepted,
   - a redeploy `live -> deploying -> live` through `versions upload` and `versions deploy`,
   - the cycle entry `deployed`.
5. (D3) Cycle 2 on site-1 and site-2 reuses the same positional idea ids under a new cycle id, and they are applied again. Before prep, the replay edits one source page body while keeping its slug, url_path and manifest entry. That idea is rejected `SOURCE_CHANGED`, and the page's other ideas still apply.
6. (Q43, D2) Renderer stability. Between cycles the replay:
   - copies site-2's inputs into a temp root and extends them with one appended page and one new image slot,
   - renders that copy with site-2's recorded version and keeps the dist hash,
   - freezes the running renderer version, bumps it, and changes one current template, the token generator and the image bootstrap,
   - renders the same copy again with the same recorded version.
   The two dist hashes are equal. Cycle 2's build records for site-1 and site-2 keep their recorded `renderer_version`.
7. (Q44, D6, Q42) At cycle 2's gate the replay rejects site-2 with `/admin-satellite-reject`:
   - site-2's tree, excluding `09-maintenance/`, equals its cycle-1 snapshot `tree_hash`, and `09-maintenance/` equals its pre-reject checkpoint. Its ledger entry is `live` and its cycle entry `discarded`.
   - The receipt says `reenter: review-prep`. The replay re-enters as the receipt says. site-1 is re-reviewed against site-2's restored captures, and the new envelope's `p2_coverage` names site-2's restored capture hash.
   - The re-entered gate is passed by `admin-satellite-approve --from-recorded-intent`. site-1 deploys and closes.
8. (D5) Offline reconciliation on the one installed seam. Each retry changes only the controls through `setOfflineControls`:
   - `kill_parent_after: 'versions deploy'` leaves the site `deploying` with `deploy_pending.json`. The rerun finds the tagged version active and completes with no second upload or deploy. `readOfflineWorkers` shows the same tagged version and deployment history before and after the rerun.
   - A liveness 503 after activation leaves the site pending, and a rerun with 200 completes it.
9. (G1, D5) Live step, once per revision, on a one-site network in the consumer:
   - Inputs: `--hosting-config <path>` and `--hosting-label <label>` name an existing `cf_hosting_pool[]` entry. The live config copies that entry, including its `account_id_env` and `api_token_env` names. `--hostname <zone>` is an active zone in that account with delegated name servers.
   - The hostname is the site's `preferred_name` with domain mode `existing`, set in the config before init. Purchase adopts it through `adoptExistingZone`, so the deploy preflight reads a real domain log (preflight/index.ts:32-38).
   - The replay publishes the site, runs one cycle, and redeploys it with the real `wrangler` 4.54.0 and no offline seam.
   - It forces a failure through the replay's kill shim after the real `versions deploy` returns. The rerun reads the real active version and completes without a second upload or deploy.
   - The Playwright spec loads the changed page at the live URL, asserts the refreshed text and saves a trace.
   - It then deletes the Worker, and the receipt records the deletion. A cleanup failure fails the run.
10. The run command and evidence location `.temp/satellite-update-replay/<revision>/` are committed before the run. The receipt names each criterion with its evidence file. Any failed check exits non-zero and names the criterion.
11. `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Needs
- A logged-in Claude Code subscription on the machine running the replay, as in live-replay. No Anthropic API key.
- For criterion 9 only, in the consumer's gitignored `.env`, the two variables named by the chosen `cf_hosting_pool[]` entry's `account_id_env` and `api_token_env`, for example `CF_PAGES_A_ACCOUNT_ID` and `CF_PAGES_A_API_TOKEN` (.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json:98-104). Deploy reads them through that entry (dev-cf-pages-deploy env-resolver.ts:5-8), and the runner passes them to wrangler as `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (wrangler-runner.ts:28-29). The hostname is not a secret.
