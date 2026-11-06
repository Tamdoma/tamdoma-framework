# Intake: deploy-account-binding

## Scope

#555 (network-deploy re-picks round-robin hosting accounts per site against the live ledger instead of the account each domain was bought on, so one stalled site halts every later site DOMAIN_NOT_READY).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#555
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#555

# network-deploy halts DOMAIN_NOT_READY on every later site while an earlier site is not live: the deploy re-picks round-robin accounts from the live ledger instead of the account each domain was bought on

Source: Tamdoma/tamdoma-framework#555
URL: https://github.com/Tamdoma/tamdoma-framework/issues/555

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On network ayang-pbn-2026-q4 (10 sites, 10 accounts in `infrastructure.cf_hosting_pool`, `cf_deploy_rotation_strategy` round_robin), all 10 domains were bought, each on its assigned account. Each site's `08-domain/purchase_log.json` records `cf_assigned_hosting_account_id` and `cf_assigned_hosting_account_label`.

`network-deploy` (`dev-cf-pages-deploy`, route per-network) then needed four runs. While site-1, and later site-2, had not gone live, every later site halted in preflight with `DOMAIN_NOT_READY: domain purchase log account differs from deploy account`. This happened to sites 2–10 in runs 1–3. In this network the stall came from a local DNS cache timeout (`LIVENESS_SETTLE_TIMEOUT`), but any halted or slow earlier site has the same effect. After the earlier sites reached `live`, the remaining sites deployed in order on the correct accounts. All 10 are live now.

## Location

- `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts` `pickHostingAccount`: round-robin counts only the `cf_hosting_label` values already on ledger sites, and gives an unlabeled site the least-used label.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:159` (`prepareRun`): calls `pickHostingAccount(config, ledger, site_id)` against the live ledger per site, then halts `DOMAIN_NOT_READY` at line 165 when the pick differs from `purchase.cf_assigned_hosting_account_id`.
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:94-112` (`assignedHostingAccounts`): the purchase lane runs the same picker over all sites in config order on a simulated ledger. Each pick is written into the simulation before the next site is picked.

Blueprint `satellite-network-v2`, phases per-site-domain-purchase and network-deploy. Framework release 8e87f3ad9b7ebaea7f81d44e797eda0889e08967.

## Reproduction

1. A network with N > 1 round-robin accounts, all sites `domain_ready`, with no `cf_hosting_label` on the ledger sites. The purchase lane does not write one.
2. Run network-deploy and let site-1 halt or stall before it reaches `live`. The site's label is written to the ledger only by then.
3. Every later site re-picks with site-1's label uncounted, so it gets a different account than its purchase log, and halts `DOMAIN_NOT_READY`.

Seen in 3 consecutive runs on one network.

## Expected behavior

The deploy lane deploys each site on the account its domain was bought on, whatever state earlier sites are in.

## Urgency

Medium. One stuck site blocks the whole network deploy, and the halt message points at the domain rather than the picker.

Workaround used, and it worked: fix the cause of the earlier site's stall, here by flushing the local DNS cache (`resolvectl flush-caches`) during the settle wait. Then rerun until each earlier site is `live` and labeled. Suggested fix: bind the deploy account from `08-domain/purchase_log.json` `cf_assigned_hosting_account_label`, or have the purchase lane write `cf_hosting_label`/`cf_account_id` to the ledger when it buys, so the picker's sticky branch applies.

## Suspected cause

Two lanes derive the same assignment from different inputs. The purchase lane simulates round-robin over every site in config order. The deploy lane re-runs round-robin per site against the real ledger, where labels exist only for sites already deployed. The two picks agree only when every earlier site has already been labeled.

Contributing condition: the purchase lane records the account in the purchase log but not on the ledger site. So `pickHostingAccount`'s sticky branch (`site.cf_hosting_label`) is empty at deploy time.

Whose view: both. The deploy worker diagnosed it from the runs, and the agent confirmed it in the code.

Files read: `pick-hosting-account/index.ts`, `deploy-core.ts` (around lines 150–170), `purchase-approval.ts` (around lines 94–112), the network ledger (labels present now, after deploy), the deploy log.

Not inspected: `init.ts:143`, which also calls the picker, and whether it writes labels on fresh networks.

Related reports: none found. Searched repo Tamdoma/tamdoma-framework, state all, limit 8, with the queries "pickHostingAccount", "pick-hosting-account round_robin", "DOMAIN_NOT_READY" and "cf_hosting_label purchase", plus the filing account's reports since 2026-11-03.

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
