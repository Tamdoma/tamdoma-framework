# Siblings the ledger cannot see

## Question

Q1: A same-client network initialized before its rows reached the ledger (the reported Clifton network) is invisible to any ledger rule. How does init still avoid its accounts?

### Carries

- forks/client-identity.md Taken: client = consumer repo prefix.
- INTAKE.md #525 Reproduction step 1 and "Not inspected: whether the ledger has a sanctioned way to backfill rows for a non-legacy network".
- map-merged section 7 Fork Q3: B, C backfill rows; D importSheet counts non-satellite rows.
- learnings/LESSONS.md 2026-10-18 (frozen hosting label resolution): compare accounts after resolving labels through the real consumer, not labels.

## Findings

- better-than-training · `git log` of hosting-ledger/index.ts: the ledger landed 2026-10-19, the day Clifton was initialized; every network initialized before it has no rows.
- better-than-training · `hosting-ledger/cli.ts` line 4: "assign is intentionally not a command; foundation-init owns allocation." No backfill path exists; adding one means a new command plus an operator step per old network, and the operator cannot list which networks lack rows without reading their configs anyway.
- better-than-training · `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`: every network of the repo keeps `satellite-network-config.json` and `ledger.json` under `.spec/workspaces/seo/satellite-network/<network_id>/`; `init.ts` resolves a site's account as `per_site_overrides[].overrides.cf_hosting_label` → `infrastructure.cf_hosting_pool[]` entry → `account_id`, the same chain deploy reads.
- better-than-training · `lib/site-state.ts`: `archived` and `aborted` are terminal teardown states; a site in them no longer holds its account.
- better-than-training · `admin-satellite-network-decommission/scripts/run-delete-worker.ts` releases ledger rows on decommission, so released rows already free accounts.
- Pitfall: D1 statements have a bound-parameter limit (hosting-inventory proofs limits, `paramCounts`). Removed by passing the excluded account ids as one JSON-array parameter read with `json_each(?)`, so the count per statement is constant. Proof 2026-11-03 (operator ran `bun --env-file=.env issues/chart/same-client-hosting/slots/probe-d1-select.ts` in the door pane, framework b151525b7e, identity TAMDOMA_LEDGER_CF_ACCOUNT_ID + TAMDOMA_LEDGER_D1_TOKEN, read-only): D1 accepted the `substr` prefix comparison (15 rows, 3 metro-pain-centers networks) and `json_each(?)` (3 rows); exclusion query 10 candidates of 19 enabled. No cleanup (SELECT only). Limits: reads only, one-element array. The earlier 401 (2026-11-02 23:50Z-23:56Z) did not recur; tokens/verify reported the token active. Live evidence of #525: account 09678b90974125f196fd1f0b45629a8b holds unreleased site-5 of both metro-pain-ardsley-ny-2026-q4 and metro-pain-clifton-2-2026-q4.

## Taken

A's pick (autopilot) 2026-11-02: 1a. Init reads every other network config in the same repo, resolves each site's account through its own `cf_hosting_pool` exactly as deploy does, skips sites its `ledger.json` marks `archived` or `aborted`, and passes those account ids with their network ids into `assign` as excluded accounts, alongside the ledger prefix rule. Reason: it covers every pre-ledger and renamed-repo sibling with no data migration and no new command, from the files the siblings deploy from. The ledger prefix rule stays as the atomic guard for a sibling initialized elsewhere and not yet pulled. Rejected: 1b a `cli.ts record` backfill command plus a halt when a sibling lacks rows (new command, operator step per old network, still reads sibling configs); 1c a one-time manual D1 backfill (misses networks nobody lists, not repeatable). Off route: usage counts for other clients still undercount pre-ledger networks (balance only, not separation).
