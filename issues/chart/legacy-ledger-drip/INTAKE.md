# Intake: legacy-ledger-drip

## Scope

Destination: the framework repo (registered `framework`). One chart for Tamdoma/tamdoma-framework#1090: a live satellite network on a 0.3.0 ledger gets a supported, repeatable way to receive quarterly content drips. Grouping is set after the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1090
- Operator: door message 2026-12-21

## Source: Tamdoma/tamdoma-framework#1090

# Live satellite networks on a 0.3.0 ledger can never receive a content drip: apply is refused and no upgrade path to 0.4.0 exists

Source: Tamdoma/tamdoma-framework#1090
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1090

Origin repo: withheld (client repository, public tracker)

Unverified intake.

## Observation

A ten-site satellite network, all sites `live`, is due its first quarterly content drip. Its ledger is `_schema_version` 0.3.0. The runbook limits such networks to the shutdown commands, and `run-drip-cadence.ts --apply` refuses them with `DRIP_APPLY_FROZEN_LEDGER`. Republish refuses them too. This was found by reading the code and docs; the command was not run.

A second live ten-site network from the same operator also has a 0.3.0 ledger.

## Location

Release `7b260ae60665bd52142c79d50e3c5ad03198cb43`:

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (around line 428)
- `.claude/skills/admin-satellite-republish/scripts/republish.ts:38`
- `.claude/workspaces/seo/satellite-network/runbook.md:117`
- `.claude/workspaces/seo/satellite-network/README.md` (Drip Cadence Contract) still says a 0.3.0 ledger gets the drip patch under `--apply`, which contradicts the code.

## Reproduction

1. Take a live network with a 0.3.0 ledger.
2. Run `/admin-satellite-publish-cadence`.

Expected from the code: the engine refuses at `--apply`.

## Expected behavior

A live 0.3.0 network has a supported, repeatable way to receive quarterly content that survives framework updates, such as a one-time upgrade to 0.4.0. Live URLs, designs, domains, hosting accounts and existing client links stay unchanged.

## Urgency

Quarterly content is owed on live client sites and the first drip is overdue. The only workaround is hand-editing and deploying outside the framework, every quarter.

## Suspected cause

0.4.0 added update cycles and no migration from 0.3.0 shipped. The drip now depends on things this network lacks: `00-network/citations.json` and deployed snapshots under `deployed/<site_id>/`. `.claude/skills/_shared/libraries/build-record.ts:37` also maps 0.3.0 to the `legacy-anonymizer` build contract instead of `renderer`, so changing the version alone would not be enough.

Whose view: agent.

Files read: the files listed above, plus `write-satellite-publish-cadence/scripts/proposal-context.ts`. All are installed copies in a consumer repository, not the destination source.

Not inspected: whether the current renderer can reproduce the existing designs of a legacy-built network.

Related reports: Tamdoma/tamdoma-framework#194 (status page on frozen networks), #302 (config schema change without a migration), #188 (earlier drip failure on a live network), all closed. Searched Tamdoma/tamdoma-framework, all states, limit 12, for "0.3.0 ledger", "frozen ledger", "drip", "ledger migration", "legacy network" and "cadence".

## Source: operator door message 2026-12-21

there's one issue that was pulled. Slot B consultant should be Pi GPT 6.3 Astra, high effort, full autopilot mode.

## Agent findings

- 2026-12-21, A at origin/main 6c2704d3f8: the premise holds. `run-drip-cadence.ts:427-431` refuses `--apply` on any non-0.4.0 ledger, `republish.ts:38-40` refuses 0.3.0, `build-record.ts:36-38` maps 0.3.0 to `legacy-anonymizer`. The refusal implements operator decision QA-A1 (2026-09-28, legacy-route-retirement): the two old networks are frozen, no new content. The legacy builder was deleted in commit 3c0a2ce8f6. `README.md:156` and `admin-satellite-publish-cadence/SKILL.md:43` contradict the code. Full map: slots/merged/map.md.
