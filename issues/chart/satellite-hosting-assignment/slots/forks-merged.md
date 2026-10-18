# Merged map, satellite-hosting-assignment

## Facts
1. The improvised `~/.config/pbn` scripts are absent here. Their behavior is intake assertion only (A,B).
2. The picker counts labels in one ledger and permits reuse. Its ten-site test expects five sites per account. Distinct labels do not prove distinct account IDs (`pick-hosting-account/index.ts:38-60`, `test/.../pick-hosting-account.test.ts:52,74`) (A,B).
3. Purchase approval simulates the picker and deploy picks again, then compares with the receipt (`dev-cf-domain-purchase/libraries/purchase-approval.ts:87-112`, `dev-cf-pages-deploy/scripts/deploy-core.ts:150-163`). Assignment is lazy and repeated (B).
4. init and plan hash the full config (`init.ts:89-107,150-154`, `network-plan.ts:602-615`). The pool and assignments stay inside the hash (A,B).

## Systems view
5. The within-network rule has no sensor. It is checkable from the config alone: one distinct full account ID per site (A,B).
6. Cross-network least-used balancing needs a usage authority. A local scan or a state-home file covers one machine only. A team-wide authority does not exist in the framework (A,B).

## Proposed split (disagreement on L1 scope)
7. A: L1 local = freeze the mapping and enforce the invariant. A deterministic first substep of foundation-init assigns each site a sticky `per_site_overrides[].overrides.cf_hosting_label` from the config's own pool, distinct by full account ID, and halts with no partial write when the pool is too small. init validation rejects duplicate account IDs and uncovered sites before hashing. Purchase and deploy consume the frozen labels through the existing sticky path (`index.ts:31-52`, schema `satellite-network-config.schema.json:460-498,1146-1149`). Existing hashed networks are not rebalanced, only reported (`satellite-plan-fit/forks/replan.md:11-12`). (A, from B D1 and D3)
8. B: L1 = the full allocation lifecycle (inventory contract, locked reservation transaction, frozen assignment, purchase/deploy consumption, decommission release). (B D2-D5)
9. A's case for the narrow L1: it removes the harm (#279 urgency: sites in one network linked by a shared account) with no new store. Reservations, release and cross-network balancing depend on the authority's machine boundary, which B names as the main open fork and which is the operator's call. Building a state-home store before that answer risks a second local authority that a team-wide answer would replace. (A)
10. L2 held on operator answers: allocation authority scope (one machine or team), the sheet export shape, the missing scripts, external occupancy meaning. Then inventory, reservations and decommission release (B D2, D4, D5; P2-P4). Release must follow real teardown evidence: Workers deletion releases, Pages archival does not (`admin-satellite-network-decommission/data/cf-pages-archive-contract.json:3-13`) (B).
11. Tokens: names only in config and inventory. `readSecret` and the existing resolver path stay (`_shared/libraries/secret-env/index.ts:35-54`) (A,B).

## Proof for narrow L1
12. P1 producer-to-reader: assignment substep then init, then the real purchase-account resolver and deploy account preparation read identical bindings. Retry keeps the hash. Planted duplicate account ID under two labels halts (B P1). Too-small pool halts with no write (B).
