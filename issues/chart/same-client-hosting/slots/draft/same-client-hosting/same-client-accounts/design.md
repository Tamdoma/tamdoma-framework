# Design: same-client-accounts

## Binding decisions, verbatim

### Client identity (issues/chart/same-client-hosting/forks/client-identity.md, A's pick under autopilot, 2026-11-02)

1a. The client is the consumer repo: the `<owner>/<repo>/` prefix of `network_key`, compared exactly. The same-network exclusion in `assign` becomes the same-repo exclusion. Reason: no schema change, every existing fresh row already carries it, and one rule replaces the current one. Rejected: 1b a normalized `client.primary_site` host column (new column and migration, existing rows unknown until backfilled, legacy rows still unknown). Cost accepted: a client split across two repos is not detected, and a repo rename hides its old rows (the sibling-config read covers same-repo siblings after a rename). Pitfall removed: the prefix, including its trailing `/`, comes from `networkKeyForOrigin` output and is compared with `substr(network_key, 1, length(?)) = ?`, never `LIKE`, never re-parsed.

### Pre-ledger siblings (forks/pre-ledger-siblings.md, A's pick under autopilot, 2026-11-02)

1a. Init reads every other network config in the same repo, resolves each site's account through its own `cf_hosting_pool` exactly as deploy does, skips sites its `ledger.json` marks `archived` or `aborted`, and passes those account ids with their network ids into `assign` as excluded accounts, alongside the ledger prefix rule. Reason: it covers every pre-ledger and renamed-repo sibling with no data migration and no new command, from the files the siblings deploy from. The ledger prefix rule stays as the atomic guard for a sibling initialized elsewhere and not yet pulled. Rejected: 1b a `cli.ts record` backfill command plus a halt; 1c a one-time manual D1 backfill. Pitfall removed: excluded ids travel as one JSON-array parameter read with `json_each(?)`, so the bound-parameter count per statement stays constant. Accounts are compared by `account_id` after label resolution, never by label (learnings/history/2026-10-18-frozen-hosting-label-resolution.md).

### Collision halt (forks/collision-halt.md, A's pick under autopilot, 2026-11-02)

1a. Both cases halt `INIT_HOSTING_CLIENT_COLLISION` with no rows written, naming the new network, each sibling network and the accounts it holds, and for a pin the site and label. No override flag. Rejected: 1b warn and continue; 1c an override flag. Pitfall removed: the SQL batch is the only guard (pinned and unpinned values both exclude same-repo rows and the excluded ids); the halt text is built from the same excluded set and the same-repo rows when the batch fails, so no second check can drift from it.

Excluded here (chart Off route): re-initializing a released network key, legacy `legacy/<label>` rows, repairing live networks that already share accounts, treating an unpinned `cf_hosting_pool` as a choice, usage-count accuracy.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md: every done-criterion is proven offline at the real boundary the repo already tests, `runInit` with an injected `memoryHostingLedger` (bun:sqlite, the same SQL text the D1 executor sends) and a temporary repo tree holding sibling network folders; no live D1 call is part of the leaf's proof. Each new behavior shows one deliberate break turning its test red (for example restoring `network_key = ?`). Any existing expectation that a same-repo network may reuse an account another same-repo network holds unreleased is false after this change and is deleted with that reason; `live.test.ts` is not run by the leaf.

## Leaf architecture

- Owned surfaces: `.claude/skills/_shared/libraries/hosting-ledger/index.ts` (`assign`, `HostingLedger` interface, `AssignSite`/new excluded-account type), `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (fresh-path hosting assignment), their tests under `hosting-ledger/` and `arch-plan-satellite-network/test/`, and the runbook sentence on init's assignment in `.claude/workspaces/seo/satellite-network/runbook.md`.
- Interface: `assign(networkKey, sites, excluded)` where `excluded` is a list of `{ account_id, network_id }` from sibling configs; `candidateValue` and `pinnedValue` both require `account_id NOT IN (SELECT value FROM json_each(?))` and no unreleased row whose `network_key` has the same `<owner>/<repo>/` prefix. The prefix is `networkKey` minus its last segment plus `/`.
- Consumers of the changed state: `init.ts` fresh path is the only production caller (`grep '\.assign('`); `run-delete-worker.ts` `release` is unchanged and keeps freeing accounts; `cli.ts list` is unchanged. Open for the plan: whether sibling discovery reuses `networkConfigPath`/`networkLedgerPath` from `workspaces/seo/satellite-network/lib/network-paths.ts` with the repo's root, and which existing config parser reads sibling configs without the current network's hash checks.
- The current `INIT_HOSTING_POOL_EXHAUSTED` path stays for a ledger with too few enabled accounts and no sibling holding any; when a sibling holds an account the new network could otherwise use, the halt is `INIT_HOSTING_CLIENT_COLLISION`.
- The update path (an existing `ledger.json`) is unchanged: it never assigns.
