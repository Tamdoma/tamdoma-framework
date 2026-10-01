# Design: strategy-output-relocation

## Binding decisions, verbatim

From `issues/chart/business-write-grant/forks/owners.md`:

> Operator 2026-10-01: Q1 "1a -  where would those be moved?", then Q2/Q3 "2a | 3a |"
> - Q1 1a: generated artifacts leave the business root, so it holds only operator-owned facts and default deny has no producer exceptions. Foreclosed: named producer exceptions (1b), manual operator writes (1c).
> - Q2 2a: strategy to `.spec/workspaces/<ws>/deliverables/audit/journey-strategy/<client_slug>/distilled/`, media manifest to `.spec/workspaces/<ws>/deliverables/development/media/media-manifest.json`, team data to `.spec/workspaces/<ws>/deliverables/development/data/team-data.json`. Every reader in Findings moves with them. These become per-workspace.
> - Q3 3a: project setup may create a missing blank business template file, never modify an existing one.

This leaf owns the strategy part of Q2. The media manifest and team data are owned by `media-manifest-relocation` and `team-data-relocation`. Q3 is owned by `info-gathering-business-writes`.

From `issues/chart/business-write-grant/forks/grant.md` (the business write rule): excluded. It is owned by `info-gathering-business-writes`.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here it means:
- The failure risk is a producer and its consumers resolving different paths, or a literal placeholder reaching a consumer.
- The cheapest proof is resolver and extension tests at the real registered extension, plus a discovery test.
- The reference scan only guards against reintroduced old paths. (A,B)
- No live model run is needed.

## Leaf architecture

Owned surfaces (inspected 2026-10-01 at main a5898e73b):
- Extension:
  - `.claude/extensions/journey-strategy-buildout/extension.yaml:3,17,21,24,27,30,33`
  - `extension.md:5,57,77`
- Skill:
  - `.claude/skills/test-audit-journey-strategy/SKILL.md:18-24,37,235`
  - `kit/quickref.md:41`
  - `subroutines/finalize/distill-business-strategy.md:19,21,43`
- Discovery:
  - `.claude/skills/_shared/business-data-discovery.md:11,31-39`, plus its consumers `arch-create-ia/SKILL.md:246`, `write-content/SKILL.md:305` and `design-create-design-system/SKILL.md:219`
  - Strategy discovery and precedence take the distilled path for the selected workspace and client. (A,B)
- Binding:
  - `.claude/hooks/infrastructure/handoff-resolver.ts:258-266` interpolates `[workspace]`, `[project_slug]`, `[project]` and `[skill]` only.
  - Phase inputs are copied unchanged (`:623`) and treated as resolved (`:766-773`).
  - This leaf owns binding `client_slug` in extension phase inputs, so the producer output and every contributed `strategy_path` resolve to the same concrete path before dispatch. (A,B)
  - The leaf picks the binding mechanism, for example a `[client_slug]` placeholder fed from the run's handoff, and an unresolved token fails closed.

Exclusions:
- No hook write-rule change.
- No migration of consumer files already at `.spec/shared/business/strategy/`. A consumer reruns distill after updating.
- Raw fact discovery stays on `business_data_path`.

Dependencies: none.
