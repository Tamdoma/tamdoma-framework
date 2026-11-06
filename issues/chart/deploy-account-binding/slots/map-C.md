# Territory map: deploy-account-binding (seat C, 2026-11-05)

## Stock, flows, loop (lock 1a)

- Stock: the recorded hosting account per site. Today it exists in three copies, filled at three different times: config `per_site_overrides` label (init, fresh networks only), `08-domain/purchase_log.json` account id (purchase), ledger `cf_hosting_label` + `cf_account_id` (only once a site is live).
- Flows in: `runInit` calls `hostingLedger.assign` and writes override labels plus pool entries into the config, but returns early when a ledger already exists, so older networks never get this copy. `assignedHostingAccounts` (purchase approval) simulates round robin over an in-memory ledger in site order and feeds the approval record and every purchase writer. Purchase writers record the bought account id in the purchase log. `transitionToLive` (post-deploy) copies label and id from the deploy log into the ledger.
- Flows out: `prepareRun` (deploy) reads none of the purchase copy to choose. It re-runs `pickHostingAccount` on the live ledger, then compares the pick to the purchase log and halts `DOMAIN_NOT_READY` on mismatch. `reconcilePendingSite` re-enters through the same `prepareRun`.
- Broken loop: the balancing loop should be "record once at purchase, read at deploy". Instead deploy re-derives, and the re-derivation only agrees with purchase after the post-deploy flow has filled the ledger for every earlier site. One stalled earlier site therefore breaks the count for all later sites, and each later halt leaves its own label unwritten, so the cascade reinforces until sites go live in order.

## Forks

### F1 Which record does deploy read?
- O1 `prepareRun` reads the purchase log first and deploys on its recorded account id. The deploy-side pick and compare are deleted.
- O2 The purchase lane also writes `cf_hosting_label`/`cf_account_id` to the ledger at buy time, so the picker's sticky branch fires.
- O3 Deploy keeps picking, but simulates all sites in order like purchase does.
- Pick O1. Reason: it deletes the second derivation (1a), and it is a reader fix, so an already bought network repairs on rerun (7a). O2 only helps future purchases, has several writers to change (renderer approval, legacy approval, legacy register, adoption), and still needs a repair route for bought networks. O3 keeps two derivations that must agree forever on site order and pool contents.
- Breaks or invites: deploy now trusts the purchase log for account choice, not only for domain and propagation. A hand-edited or stale log silently steers the deploy unless F3 and F4 checks stay. The picker halts deploy used to surface (`POOL_ACCOUNT_DRIFT`, `INVALID_HOSTING_LABEL`, `STICKY_REQUIRES_LABEL`) disappear from the deploy path and must be re-expressed or consciously dropped.

### F2 How does the recorded id find its pool entry (env names, token)?
- O1 Match the pool entry whose literal `account_id` equals the purchase id, run the existing `resolveAccount` on it, and keep the existing check that the env-resolved id equals the purchase id.
- O2 Match by `cf_assigned_hosting_account_label`.
- O3 Resolve every pool entry's env vars and match on the resolved id.
- Pick O1. Reason: the id is the only always-present key (purchase log schema requires it; the label is optional in the schema, the `TerminalPurchaseLog` type, and the adoption writer, and the preflight `DomainPurchaseLog` type does not carry it). Lock 3a note B also says identity, not a mutable label. O3 reads secrets for accounts this site does not use, so one missing env var on an unrelated account would halt every deploy.
- Breaks or invites: if two pool entries share one `account_id` under different labels, a first-match lookup picks one silently. If the config literal drifts from the env var value, the kept resolved-id check halts, which is a real failure signal and should stay (3a).

### F3 What halts when the bought account cannot serve the deploy?
- Cases: purchase id not in the pool, or the matched entry's env resolves to a different account id.
- Pick: `DOMAIN_NOT_READY` stays only for what `readDomainPurchaseLog` already means (log missing, propagation incomplete). The two new cases halt `POOL_ACCOUNT_DRIFT` (already an existing code from the picker) with both account ids in the halt context.
- Reason: the intake complaint includes the halt pointing at the domain when the picker was at fault. Reusing `DOMAIN_NOT_READY` for a pool problem repeats that. No new halt code is needed.
- Cost: the existing `wrongAccount` deploy test expects `DOMAIN_NOT_READY` for purchase account `acc-2` while the picker chose `acc-1`. Under F1 that input now deploys on `acc-2`, so the test flips from halt case to success case, and a new not-in-pool case carries the halt expectation.

### F4 Ledger already records a different account (live redeploy, reconcile)
- O1 Purchase log always wins, ledger copy ignored at deploy.
- O2 Ledger `cf_account_id` wins when present, purchase log only when the site is unlabeled.
- O3 If the ledger records an account id and it differs from the purchase id, halt `POOL_ACCOUNT_DRIFT`. Otherwise deploy reads the purchase log.
- Pick O3. Reason: in the normal flow both copies agree because `transitionToLive` wrote the ledger from the deploy that the purchase account served. Disagreement means something moved the account outside the recorded flow. Silently picking either copy could redeploy a live site onto an account that does not hold its zone, or undo a deliberate move. Halting keeps the real signal (3a) at the cost of one comparison against the ledger `prepareRun` already reads.
- Breaks or invites: a legitimate re-buy on a new account for an already live site now halts until an operator reconciles the records. That is the intended signal, but the handoff text should say so, or operators will read it as a regression.

### F5 Does the binding apply under the `sticky` rotation strategy?
- Today an unlabeled site under `sticky` halts `STICKY_REQUIRES_LABEL` at deploy. Purchase still assigns an account through `assignedHostingAccounts` before that, because the picker halts the same way during approval, so a bought sticky site normally already has a label or override.
- Pick: the purchase binding applies regardless of strategy. The strategy is an assignment-time rule for init and purchase. Once a domain is bought, the account is a recorded fact, not a rotation outcome.
- Breaks or invites: a network that relied on the deploy halt to catch missing labels loses that catch at deploy. The same catch still exists earlier, at purchase approval, so the loss is small.

### F6 What happens to `pickHostingAccount` itself?
- Pick: it stays. Only the deploy call is deleted. Purchase approval (`assignedHostingAccounts`), legacy purchase approval, legacy domain registration, and init's sibling-account scan (`siblingHeldAccounts`) still derive assignments, correctly, because they run before any purchase record exists.
- Cost: the comment above `assignedHostingAccounts` says deploy assigns labels as it walks. That sentence becomes false and must change with the code, or the next reader reintroduces the deploy pick to match it.
- Pitfall: the picker is currently also the first site-exists-in-ledger check in `prepareRun` (`INVALID_HANDOFF`). Deleting the call moves that failure to later `findLedgerSite` calls in preflight and post-deploy. Still a halt, later and with a different code path. The leaf should state whether that is accepted.

## Practitioner questions and pitfalls

- Q1 Proof route: the fix adds no external operation. Pool lookup is local config matching, and `resolveAccount` reads env vars only. Existing deploy tests already fake wrangler through a fixture bin dir, so the proof is a local test run, not a live Cloudflare call. A live deploy proof would need an operator grant (4a) and is not needed for this change.
- Q2 Needed test cases, from the fixtures already present: (a) purchase account is the second pool entry, ledger unlabeled, earlier sites not live, deploy proceeds on the bought account; (b) purchase id absent from the pool halts; (c) env-resolved id differs from the purchase id halts; (d) ledger-recorded id differs from the purchase id halts (F4). Case (a) is the flipped `wrongAccount` test in F3.
- Q3 Read order changes in `prepareRun`: the purchase log read moves before account resolution. A missing purchase log then halts before pool-entry and site-in-ledger checks that the picker used to run first. `readConfig` still halts on an empty pool before either. Acceptable, but it changes which halt a doubly broken site reports first.
- Q4 Is pool `account_id` unique across entries? Init upserts pool entries by label and checks assignment collisions per network, but I found no check that two declared entries cannot share one account id. F2's lookup needs that fact or an explicit ambiguity halt.
- Q5 Per-site deploy (`runPerSiteDeploy`) and network deploy share `prepareRun`, so one change covers both routes and the reconcile route. No second deploy entry point re-picks.

## Evidence (tier, file and function, read 2026-11-05)

- Operator: INTAKE.md observation, network ayang-pbn-2026-q4, four runs, sites 2 to 10 halted `DOMAIN_NOT_READY` while earlier sites were not live.
- Better-than-training (inspected code): `deploy-core.ts` `prepareRun` (pick, resolve, read purchase log, compare, halt) and `reconcilePendingSite` (re-enters `prepareRun`); `pick-hosting-account/index.ts` `pickHostingAccount` (sticky branch on ledger label then config override, round robin counts only ledger labels, drift and sticky halts); `env-resolver.ts` `resolveAccount` (resolved id comes from the entry's env var, not the literal field); `preflight/index.ts` `readDomainPurchaseLog` and its `DomainPurchaseLog` type (id present, label absent); `post-deploy/index.ts` `transitionToLive` (ledger label and id written only at live); `purchase-approval.ts` `assignedHostingAccounts` (simulated ledger, each pick written back before the next); `legacy-purchase-approval.ts` and `register-legacy-domain.ts` (both consume `assignedHostingAccounts`); `domain-purchase-core.ts` `TerminalPurchaseLog` and `buildAdoptionPurchaseLog` (id required, label optional), `purchase-log.schema.json` (same); `arch-plan-satellite-network/scripts/init.ts` `runInit` (existing ledger returns early; fresh path writes override labels via `hostingLedger.assign`) and `siblingHeldAccounts` (picker caller); `contracts.ts` `CfHostingPoolEntry`.
- Practitioner (inspected tests): `dev-cf-pages-deploy/test/deploy-core.test.ts` domain readiness test (`wrongAccount` case, F3) and `test/_helpers/site-fixture.ts` (two-entry pool, purchase log on the first entry, fake wrangler bin dir).

## Fog

- G1 I did not locate the code that writes the non-adoption terminal purchase log. Only `buildAdoptionPurchaseLog`, the schema, and subroutine prose surfaced. Whether every bought log in the field carries the label is unverified. The id is schema-required, which is enough for F2, but the writer inventory for O2 in F1 is incomplete.
- G2 Whether any supported flow moves a live site to a different account by editing the ledger or config without touching the purchase log. F4 assumes none; if one exists, O3 turns it into a halt.
- G3 `checkPurchaseApproval` re-derives `assignedHostingAccounts` to test approval staleness. That is the same derive-twice shape inside the purchase lane, held consistent today by the shared simulation. Whether pool or label edits between approval and purchase make it halt honest purchases is outside this map.
- G4 The purchase simulation order comes from `sitesNeedingPurchase` over affected sites, not plain config order. After F1 the deploy no longer cares, but assignment at purchase still depends on that order, and two partial purchase runs could in principle assign differently than one full run. Not examined.
