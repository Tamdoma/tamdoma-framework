# Brief: cadence-inputs

## What
The drip engine finds the network's config and ledger through `network-paths.ts` by network id. It derives site domains from the ledger, reads candidates with their source fields from the frozen research citations, and reads one ban policy list from the control config, where `[]` is valid. The page inventory stays derived, and missing expected published pages fail against the deployed snapshot. The config schema and runbook match. The approved-pool envelopes stay until cadence-ideation retires them (A,B).

## Why
The engine reads `network-config.json` under `--network-root` (`.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:773-774`), which no v2 step writes, so every live network halts `MISSING_INPUT` (B P4) (#188, #214). It wants copied domain lists that duplicate the ledger (`:790-792`) and rejects a valid empty ban list (`:544`, B P6). Its tests pass only because a fixture generator authors those inputs (`scripts/regenerate-fixture.ts:98-136`).

## Done-criteria
1. On the restored framework-produced snapshot (canonical control config, ledger, research outputs) after the real network-plan producer runs on it, plus labelled synthetic content and deployment artifacts, the engine dry run gets past config, ledger, domain, ban and page resolution. The approved-pool envelopes are the one labelled fixture exception until cadence-ideation retires them (B F1, F4).
2. The derived site domains equal the ledger's domains, including a site added since any old copied list.
3. A ban policy of `[]` passes. A missing ban policy fails by name.
4. A page present in the deployed snapshot's published set but missing from the current sitemap, manifest or body inventory fails by identity. A network with no due work passes with no suggestions (B F2).
5. A wrong-network config or ledger fails before any write, and a refused or dry run leaves every file unchanged.
6. A canonical config without the page-inventory fields, `banned_outbound_domains_path` or `site_domain_list_path` passes config validation and the cadence input boundary, and the runbook names the canonical files (B F3).
