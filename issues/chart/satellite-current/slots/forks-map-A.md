# Fork map A: satellite-current

Repo at origin/main edf36f806. Reading delegated to Explore (Haiku), cited lines spot-checked.

## Stock and flows
- Config and ledger: the control root holds `ledger.json` and `satellite-network-config.json` (`.claude/workspaces/seo/satellite-network/lib/network-paths.ts:12-18`). The engine requires `--network-root` and reads `network-config.json` there (`run-drip-cadence.ts:253-255`, intake :773). Nothing writes that file. Wrong inflow: the engine reads a stock no producer fills, while the real stock sits beside it.
- Pools: research already freezes pools (`arch-discover-providers/scripts/build-pools.ts`, low confidence on exact output). The engine wants separate approved-authority and approved-dilutor pool files. A second copy of an existing stock.
- Site domains: the ledger holds them. A second copy.
- Page inventory: each site's `03-ia/sitemap.json` and `04-content/dilutors.json` are written by network-plan (`arch-plan-satellite-network/scripts/network-plan.ts:1157`, `:1161`, low confidence). A copied inventory goes stale after every update.
- Banned domains: the engine asserts a nonempty list (`run-drip-cadence.ts:544`). The authority pool carries `banned_domains` (`:124`). An empty banned set is legitimate on a clean network, so the assertion has the wrong target.
- Ideas: `llmIdeate` reads canned output next to the network root, else hard-coded `liveDrafts` (`:582-592`). No model on the live path. The admin skill calls the engine over Bash and forbids Skill.
- Blueprint `satellite-network-v2.md` has no cadence or maintenance phase.

## Q-inputs
Leaning: (b) the engine derives every input from the existing stocks through `network-paths.ts` by network id: config and ledger from the control root, pools from the frozen research pools, domains from the ledger, inventory from each site's sitemap and dilutors, banned list from the authority pool. `--network-config-path` and `--ledger-path` (#214) become unnecessary because the network id names both. No provisioning step, so no second copy to go stale.
- (a) provisioning: two sources of truth, a step someone forgets.
- (c) flags only: the operator still hand-makes inputs.

## Q-ideation
Leaning: a real model producer before the engine. The admin cadence skill runs one model ideation step (new articles, refreshes, dilutor refreshes including the update-path dilutor fit from satellite-plan-fit) writing a declared ideas file, and the engine consumes it. The canned path stays for tests only. No stub.

## Q-sensor
Today's tests feed canned fixtures and a hand-made network. Target: one real cadence run on a network produced by the blueprint's own phases (replay consumer), not hand-made inputs.

## Pitfalls
- Comfort-first's local provisioning script survives updates. A framework engine that derives inputs must not break it: it should simply stop being needed.
- Machinery for a real cadence capture may not exist (B's earlier F6 on the update replay).
