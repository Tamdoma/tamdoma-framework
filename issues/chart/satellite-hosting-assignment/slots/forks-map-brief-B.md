# Slot B: blind fork map, satellite-hosting-assignment (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/satellite-hosting-assignment/INTAKE.md` (#279). No forks yet. Fog in CHART.md. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md`. Related: `issues/chart/satellite-plan-fit/`, `issues/chart/satellite-current/` if present. Repo at origin/main dc1c6286a.

The operator's improvised tooling is at `~/.config/pbn/{import,networks,assign}.ts`. You may read those `.ts` files. Never open, list values of, or grep `~/.config/pbn/cloudflare.env` or any `.env*` file.

Systems lens: the stock is accounts with their site counts. Inflows are new accounts (sheet import), outflows are released sites. The balancing loop is "no two sites in one network share an account" plus least-used first. What is its sensor today (scan of `~/Work` ledgers) and is it reliable across machines and concurrent networks? Is the target right (per network only, or also across networks, and non-PBN sites)?

Questions:
1. Where does the existing picker live (`dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:38,53`) and why can it not see other networks?
2. Ownership and location of the inventory: framework-owned file under `.spec/shared`, a state-home file (`~/.akrogon` style), or the existing user config dir? `.claude/` is overwritten by updates.
3. Ordering: how should assignment land before the config hash (`arch-plan-satellite-network/scripts/network-plan.ts:604,612`)? A route step before foundation-init, or excluding the pool from the hash?
4. Concurrency and release: is a lock plus reservation file enough, or is the scan of deploy ledgers the real source of truth? What happens on decommission (`admin-satellite-network-decommission`)?
5. Secrets: account tokens. Where do they live, and how does the framework read them without printing (cite the existing env and readiness pattern)?
6. Smallest leaf split, what is local now, what needs the operator (account sheet, tokens), and pitfalls.

Cite path:line for every claim. Read-only. Write to `issues/chart/satellite-hosting-assignment/slots/forks-map-B.md`. Do not edit any file. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
