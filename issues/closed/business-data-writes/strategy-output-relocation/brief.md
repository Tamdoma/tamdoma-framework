# Brief: strategy-output-relocation

## What
The journey-strategy distill stops writing its nine consumables to `.spec/shared/business/strategy/`. They go to `.spec/workspaces/<ws>/deliverables/audit/journey-strategy/<client_slug>/distilled/`, bound to the selected workspace and the run's `client_slug` before dispatch. Every reader follows them:
- the extension's contributed `strategy_path` inputs
- strategy discovery and precedence in `business-data-discovery.md`, while raw fact discovery keeps using `business_data_path` (A,B)

After this leaf, the strategy producer does not write into the business root.

## Why
Report #109 needs agents denied business writes outside info-gathering. That rule is owned by the dependent leaf `info-gathering-business-writes`. Distill runs after info-gathering and writes into the business root today, so that denial would break it.

## Done-criteria
1. Tests under `.claude/hooks/tests/` resolve the registered `journey-strategy-buildout` extension for two workspaces and two clients. They prove that the producer's `strategy_output_path` and every contributed `strategy_path` agree on one concrete path, and that an unresolved placeholder such as `<client_slug>` or `[client_slug]` is rejected. Run through `bun run hooks:selftest`. (A,B)
2. Tests cover strategy discovery reading all nine consumables, including `SOURCE.md` staleness, from the distilled path and never from `<business_data_path>/strategy/`. Run through `bun run hooks:selftest`. (A,B)
3. A test this leaf adds scans `.claude/` outside test fixtures and fails on any reference to `.spec/shared/business/strategy` or `<business_data_path>/strategy/`. It supplements criteria 1 and 2 and does not replace them. (A,B)
4. `bun run contracts:verify` passes.
