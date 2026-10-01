# Design: media-manifest-relocation

## Binding decisions, verbatim

From `issues/chart/business-write-grant/forks/owners.md`:

> Operator 2026-10-01: Q1 "1a -  where would those be moved?", then Q2/Q3 "2a | 3a |"
> - Q1 1a: generated artifacts leave the business root, so it holds only operator-owned facts and default deny has no producer exceptions. Foreclosed: named producer exceptions (1b), manual operator writes (1c).
> - Q2 2a: strategy to `.spec/workspaces/<ws>/deliverables/audit/journey-strategy/<client_slug>/distilled/`, media manifest to `.spec/workspaces/<ws>/deliverables/development/media/media-manifest.json`, team data to `.spec/workspaces/<ws>/deliverables/development/data/team-data.json`. Every reader in Findings moves with them. These become per-workspace.
> - Q3 3a: project setup may create a missing blank business template file, never modify an existing one.

This leaf owns the media manifest part of Q2. Strategy and team data are owned by `strategy-output-relocation` and `team-data-relocation`. Q3 is owned by `info-gathering-business-writes`.

From `issues/chart/business-write-grant/forks/grant.md` (the business write rule): excluded. It is owned by `info-gathering-business-writes`.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here it means:
- Hook tests prove the authorization change (declared subagent allowed, main session denied), which is a real enforcement path.
- The resolver test proves the path contract.
- No live model run is needed.

## Leaf architecture

Owned surfaces (inspected 2026-10-01 at main a5898e73b):
- `.claude/skills/_shared/schemas/media-manifest.md:17` (canonical path)
- `.claude/skills/_shared/subroutines/media/resolve-assets.md:141,231,245`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md:123`
- `.claude/workflow/skill-dependencies.yaml:165-177`: `producer_skill: null` today. Drop `shared_business_mode` if it only applies to business paths, after confirming its meaning in the resolver.
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md:180`
- The manifest producer's invocation and output declaration, so it runs as a declared artifact-writing subagent registered through `matchDeclaredOutputWindow` (`.claude/hooks/infrastructure/hook-state-tracking.ts:614`). (A,B)
- No main-session deliverable bypass is added (`validate-orchestrator-work.ts:193-206,237-239,315-324`). (A,B)

Exclusions:
- No hook write-rule change for the business root.
- No migration of existing consumer manifests. A consumer reruns the resolver.
- Photos stay operator-owned under the business root.

Dependencies: none.
