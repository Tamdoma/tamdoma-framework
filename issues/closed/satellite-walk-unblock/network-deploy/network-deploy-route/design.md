# Design: network-deploy-route

## Binding decisions, verbatim

### Fork: deploy-route-log (issues/chart/satellite-walk-unblock/forks/deploy-route-log.md), Taken verbatim

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: two independent leaves.
1. Route (#509): add subroutine phases/per-network with the satellite-network inputs from SKILL.md (network_config_path, ledger_path, network_root, dry_run, skip_liveness_check, deploy_at_planned) and deploy_mode [satellite-network], add route per-network to SKILL.md, point blueprint satellite-network-v2 phase network-deploy at route per-network. Per-site and per-pitch enums stay [satellite, pitch].
2. Log (#511): one log-facts writer beside the parser in .claude/hooks/infrastructure/log-facts.ts that renders frontmatter (skill, result, coverage, units). run-network.ts and every deploy-core.ts write to outputs.log_path use it. A handoff without work.items writes units: [] (no invented ids). Proof goes through the dispatch-context reader, not a null-context parse (LESSONS 2026-10-21).

Reason: a real receiver keeps the per-site contract out of network runs. One writer gives the log format one owner, so the next script-owned log cannot repeat #511.

Rejected: widening all nine subroutine enums (A,B,C reject), and SKILL.md as the single enum source for every skill (C: right end state, but it changes validation for every skill). A hand-written frontmatter string in run-network only, because deploy-core.ts:390,500,522,581 write the same plain text.

Standing dissent: none.

### Fork: scope-split (issues/chart/satellite-walk-unblock/forks/scope-split.md), applicable part

Excluded from this leaf, with their owners: the other leaves of epic satellite-walk-unblock; #506-#508 (chart renderer-purchase-lane); #512 and #518 (chart site-identity); #510, #516 and hook-state size bounds (off route, CHART.md).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the smallest test at the real boundary, a bun test that runs the real script or function over a seeded fixture in a temporary directory. A bug-fix criterion shows its test failing on the base before passing. No model run, outside call, browser or live run is needed. The leaf builds no machinery. Tests that assert old behavior this leaf changes are false expectations, deleted or updated with their reason.

## Leaf architecture

- Owned: `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-network.md` (new), the `routes:` map in `.claude/skills/dev-cf-pages-deploy/SKILL.md`, and phase `network-deploy` in `.claude/workspaces/seo/blueprints/satellite-network-v2.md`.
- Consumers of the receiving manifest: `resolveReceivingManifest` and `resolveRouteEntries` in `.claude/hooks/infrastructure/subroutine-registry.ts`, `validate-handoff-schema.ts` (`activeVariantInputs`, `validateEnumInput`), and the phase-route lookup (`phaseRouteForSkill`). Open for the plan: read `phaseRouteForSkill` and confirm that a blueprint phase `route:` value selects the SKILL.md route of the same name.
- `scripts/run-network.ts` keeps its halt stage name `phases/per-network`, which now names a real subroutine.
- Checksums and registries: framework hook and skill registries may hash or list subroutines (`contracts:verify`, `skills:scan` in the cheap check). Open for the plan: which generated files need regeneration after adding a subroutine (LESSONS: regenerate after the final edit and after rebase).
- Exclusion: the log format of `run-network.ts` belongs to leaf deploy-log-facts.
