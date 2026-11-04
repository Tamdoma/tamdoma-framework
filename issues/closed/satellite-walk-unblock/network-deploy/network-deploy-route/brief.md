# Brief: network-deploy-route

## What

Add the subroutine `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md`. Its frontmatter `inputs:` declares `deploy_mode` with the single value `satellite-network` plus the network inputs SKILL.md lists for that variant: `network_config_path`, `ledger_path`, `network_root`, optional `dry_run`, `skip_liveness_check` and `deploy_at_planned`. Its procedure runs `scripts/run-network.ts`. SKILL.md `routes:` gains `per-network: [phases/per-network]`, and blueprint `satellite-network-v2` phase `network-deploy` names `route: per-network`. The per-site and per-pitch subroutine enums stay `[satellite, pitch]`.

## Why

#509: the blueprint sends `deploy_mode: satellite-network` on route `default`, which resolves to `phases/per-site`. That subroutine's `inputs:` replaces the SKILL.md manifest (`subroutine-registry.ts:294-308`; LESSONS 2026-09-12) and allows only `[satellite, pitch]`, so pretool-skill blocks every network-deploy dispatch. `run-network.ts` already halts under stage `phases/per-network`, a subroutine that does not exist.

## Done-criteria

1. The handoff validator admits a `dev-cf-pages-deploy` handoff on route `per-network` with `deploy_mode: satellite-network` and the network inputs. Before the change, the blueprint's network-deploy handoff is refused with `expected one of [satellite, pitch], got satellite-network`.
2. A handoff on route `per-network` with `deploy_mode: satellite` is refused, and a per-site handoff on route `default` with `deploy_mode: satellite` is still admitted.
3. The `satellite-network-v2` `network-deploy` phase resolves its dispatch to the `phases/per-network` receiver through the existing phase-route resolution.
4. Every document in the skill that enumerates its routes or the satellite-network inputs names the new route and subroutine (agent-judged, with the grep used recorded in the report).
