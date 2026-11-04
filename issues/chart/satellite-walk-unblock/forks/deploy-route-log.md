# Network deploy route and log

## Question

Q1. How does a deploy_mode satellite-network handoff get admitted (#509), and how do script-written deploy logs satisfy the log-facts contract (#511)?

### Carries

- LESSONS 2026-09-12 routed subroutine manifest replaces the skill manifest; 2026-10-21 prove script logs through the dispatch context, not a null-context parse.
- deploy-core.ts:390,500,522,581 and run-network.ts:254,259 write plain text.

## Findings

See ../slots/map-merged.md Forks: deploy route + log.

## Taken

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: two independent leaves.
1. Route (#509): add subroutine phases/per-network with the satellite-network inputs from SKILL.md (network_config_path, ledger_path, network_root, dry_run, skip_liveness_check, deploy_at_planned) and deploy_mode [satellite-network], add route per-network to SKILL.md, point blueprint satellite-network-v2 phase network-deploy at route per-network. Per-site and per-pitch enums stay [satellite, pitch].
2. Log (#511): one log-facts writer beside the parser in .claude/hooks/infrastructure/log-facts.ts that renders frontmatter (skill, result, coverage, units). run-network.ts and every deploy-core.ts write to outputs.log_path use it. A handoff without work.items writes units: [] (no invented ids). Proof goes through the dispatch-context reader, not a null-context parse (LESSONS 2026-10-21).

Reason: a real receiver keeps the per-site contract out of network runs. One writer gives the log format one owner, so the next script-owned log cannot repeat #511.

Rejected: widening all nine subroutine enums (A,B,C reject), and SKILL.md as the single enum source for every skill (C: right end state, but it changes validation for every skill). A hand-written frontmatter string in run-network only, because deploy-core.ts:390,500,522,581 write the same plain text.

Standing dissent: none.
