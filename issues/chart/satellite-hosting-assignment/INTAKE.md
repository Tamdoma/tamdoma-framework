# Intake: satellite-hosting-assignment

## Scope
Each satellite site in a network gets a Cloudflare account from a framework-owned inventory before the network config is hashed, with no improvised local assignment.

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): new chart for #279, separate from satellite-plan-fit because it needs real account inventory and must not hold up the plan-fit fixes (B, agreed by A in rebuttal R9).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#279
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#279
# Satellite network: improvised local Cloudflare account assignment needs a framework-native design

Source: Tamdoma/tamdoma-framework#279
URL: https://github.com/Tamdoma/tamdoma-framework/issues/279

Unverified intake.

## Observation
The satellite-network-v2 blueprint has no built-in way to pick Cloudflare hosting accounts per site or to enforce the operator rule "within one network, no two sites share an account". To run a new network, the operator improvised a local system outside the framework:

- `~/.config/pbn/cloudflare.env` (mode 600) holds every account as `CF_<KEY>_ACCOUNT_ID`, `CF_<KEY>_API_TOKEN` and `CF_<KEY>_EXISTING_SITES`, where `<KEY>` is the first 8 characters of the account ID.
- `~/.config/pbn/import.ts` builds that file from a CSV export of the team's accounts sheet. It counts each account's non-PBN websites and never prints secrets.
- `~/.config/pbn/networks.ts` scans every PBN under `~/Work` (deploy ledgers and assigned pools) to see which accounts are already in use.
- `~/.config/pbn/assign.ts <network_id>`, run from the client repo root, picks one distinct account per site (least-used first), writes `infrastructure.cf_hosting_pool` into the network config and symlinks the repo's `.env.local` to the shared env file. It refuses if `ledger.json` exists or a pool is already set.

There is an ordering constraint. assign.ts has to run after the config is written and before foundation-init, because init hashes the whole config. Adding the pool later makes network-plan halt with `CONFIG_HASH_MISMATCH`.

Operator note: this part was improvised. In reality it will likely need to be tweaked or upgraded to be sustainable and compatible with the framework and the blueprint in the long run.

## Location
satellite-network-v2 blueprint, between config authoring and `foundation-init` (`arch-plan-satellite-network` route `init`). Config field `infrastructure.cf_hosting_pool`. Tooling lives outside the repo in `~/.config/pbn/`, because anything under `.claude/` is overwritten by framework updates.

## Reproduction
1. Start a new network with satellite-network-v2.
2. Try to assign a distinct Cloudflare account to every site, accounting for accounts already used by other networks on the same machine.
3. The framework offers no step, script or check for this. The pool must be hand-written into the config before foundation-init.

Frequency: every new network.

## Expected behavior
Not provided.

## Urgency
Each new network risks two sites sharing a Cloudflare account, which links them together. Workaround: the local `~/.config/pbn/` scripts above, which can't be seen from the framework and are run by hand at a fixed point in the workflow.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #279 (A,B): a hosting picker exists (`dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:38`) and balances only its own ledger's assignments (`:53`). The gap is a cross-network inventory, concurrent reservations and release. Adding the pool after init trips CONFIG_HASH_MISMATCH (`arch-plan-satellite-network/scripts/network-plan.ts:604`, `:612`).
