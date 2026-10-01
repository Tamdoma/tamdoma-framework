# Design: team-data-relocation

## Binding decisions, verbatim

From `issues/chart/business-write-grant/forks/owners.md`:

> Operator 2026-10-01: Q1 "1a -  where would those be moved?", then Q2/Q3 "2a | 3a |"
> - Q1 1a: generated artifacts leave the business root, so it holds only operator-owned facts and default deny has no producer exceptions. Foreclosed: named producer exceptions (1b), manual operator writes (1c).
> - Q2 2a: strategy to `.spec/workspaces/<ws>/deliverables/audit/journey-strategy/<client_slug>/distilled/`, media manifest to `.spec/workspaces/<ws>/deliverables/development/media/media-manifest.json`, team data to `.spec/workspaces/<ws>/deliverables/development/data/team-data.json`. Every reader in Findings moves with them. These become per-workspace.
> - Q3 3a: project setup may create a missing blank business template file, never modify an existing one.

This leaf owns the team data part of Q2. Strategy and the media manifest are owned by `strategy-output-relocation` and `media-manifest-relocation`. Q3 is owned by `info-gathering-business-writes`.

From `issues/chart/business-write-grant/forks/grant.md` (the business write rule): excluded. It is owned by `info-gathering-business-writes`.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here it means:
- Hook tests prove the writer authorization change.
- The resolver test proves the path.
- No live model run is needed.

## Leaf architecture

Owned surfaces (inspected 2026-10-01 at main a5898e73b):
- `.claude/skills/_shared/schemas/team-data.md:15`
- `.claude/skills/_shared/subroutines/prep/parse-team-csv.md:32-41`
- `.claude/workflow/skill-dependencies.yaml:266-274`: `producer_skill: null` today. Drop `shared_business_mode` if it only applies to business paths, after confirming its meaning in the resolver.
- `.claude/skills/dev-build-astro/SKILL.md:70,254,400` (`team_data_path` and `phases/team-data-integration`)
- `.claude/hooks/tests/handoff-resolver.test.ts:155-158`
- The parser's invocation and output declaration, so it runs as a declared artifact-writing subagent registered through `matchDeclaredOutputWindow` (`.claude/hooks/infrastructure/hook-state-tracking.ts:614`). (A,B)
- No main-session deliverable bypass is added. (A,B)

Exclusions:
- No hook write-rule change for the business root.
- No migration of existing consumer team data. A consumer reruns the parser.
- The team CSV and team fact files stay operator-owned in the business root.

Dependencies: none.
