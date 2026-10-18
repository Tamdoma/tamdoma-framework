# Design: frozen-assignment

## Binding decisions, verbatim

### Hosting assignment
Verbatim from [hosting-assignment](../../../../chart/satellite-hosting-assignment/forks/hosting-assignment.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../../../../chart/satellite-hosting-assignment/slots/forks-merged.md), [forks-rebuttal-B](../../../../chart/satellite-hosting-assignment/slots/forks-rebuttal-B.md) R1-R2.

- Invariant: within one network every site has a distinct full Cloudflare account ID. Labels alone do not count. (A,B)
- Local leaf frozen-assignment: on a fresh ledger only, init (foundation-init) gives every site without one a sticky `per_site_overrides[].overrides.cf_hosting_label` from the config's own pool, distinct by account ID, in stable config order, written atomically before the hash. A pool too small halts with no write. init's fresh-ledger validation rejects duplicate account IDs and uncovered sites, so a direct init run enforces the same rule. Purchase and deploy read the frozen labels through the existing sticky path (`index.ts:31-52`). (A; B D3)
- Existing networks: the existing-ledger path (`init.ts:102-118`) is unchanged, keeps its hash checks and is not rebalanced. The picker keeps its round-robin behavior for them. Legacy collisions are reported, not halted. (B R1)
- Held: cross-network inventory, least-used balancing, reservations and decommission release wait on the operator's answer to one question: is allocation run from one machine, or by several team members at once? Also needed: the sheet export shape and the improvised scripts. Live Cloudflare listings are occupancy observations to reconcile with a reservation authority, not the authority itself. A proposal-only snapshot without reservations is advisory and makes no concurrent-balancing claim. Release follows real teardown evidence: Workers deletion releases, Pages archival does not (`admin-satellite-network-decommission/data/cf-pages-archive-contract.json:3-13`). (B D2, D4, D5, R2)
- Tokens: names only in config and any inventory. The existing `readSecret` and resolver path stays (`_shared/libraries/secret-env/index.ts:35-54`). (A,B)

Rejected: excluding the pool from the hash (lets account changes slip past plan, A,B). A blanket picker halt on reuse (breaks existing networks, B R1). A state-home reservation store before the authority answer (a second local authority a team answer would replace, A; B conceded). A local `~/Work` ledger scan as usage authority (one machine, A,B).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stage: the production init script, the purchase-approval resolver and the deploy picker run on temporary network roots built from the existing test fixtures. No outside service is called, so no recording is needed.
- Existing harness: `bun run test:satellite-network-plan` (`package.json:122`) with `.claude/skills/arch-plan-satellite-network/test/init.test.ts`, plus the deploy and purchase suites.

## Leaf architecture
Owned surfaces: `.claude/skills/arch-plan-satellite-network/scripts/init.ts`, `.claude/skills/arch-plan-satellite-network/SKILL.md` Route init, `.claude/skills/arch-plan-satellite-network/test/init.test.ts`, `.claude/workspaces/seo/satellite-network/runbook.md` pool section.

Literal interfaces: config fields `infrastructure.cf_hosting_pool[].{cf_hosting_label,account_id}` and `per_site_overrides[].overrides.cf_hosting_label`, the ledger `config_hash`.

States and their consumers: the frozen labels are read by purchase approval and the deploy picker. A fresh ledger is created only after the labels are written.

Exclusions: the picker's algorithm, existing networks, any account inventory or usage source, decommission, tokens.

Dependencies: none.

Open for the plan: the halt code names.
