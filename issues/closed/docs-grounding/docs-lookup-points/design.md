# Design: docs-lookup-points

## Binding decisions, verbatim
### docs-grounding/forks/lookup-points.md · Taken
Operator 2026-09-18: "14a"
One shared trigger at three decision boundaries: dependency selection or upgrade, version-sensitive API use, unsupported or erroring pattern; query carries the real question and the version; evidence reused within a run; topic lists guide, never gate. Foreclosed: fixed per-skill topic list as gate.
### docs-grounding/forks/connector-contract.md · Taken (applies: never halt, in-context only)
Operator 2026-09-18: "13a - But make sure that the stops do not happen all the time. ..." and round 2 "2a then": evidence held in context for one run only; no cache files, no workspace writes.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: non-browser flow; the real invocation is one dev-build-astro run on a fixture with the preload visible in the harness transcript, artifact is that transcript's lookup metadata. Negative tests: malformed `docs:` entry rejected, network-blocked run completes. Agent-owned.
Resolved point: B required an executable batch documentation path within the worker's actual turn and read constraints. A proposes declarations plus boundary lookups without preload, with one bounded lookup turn allowed between read and write, since evidence cannot cross a fork without a workspace write, which the operator foreclosed.

## Leaf architecture
Owned surfaces: `.claude/hooks/infrastructure/skill-registry.ts` and `skill-registry.test.ts`, `_template/SKILL.md`, `_shared/subroutines/README.md`, `connectors/_principles.md` (trigger section only), `_shared/scripts/inject-context.ts` (docs declaration injection), `dev-assemble-batch/SKILL.md:40-55`, `dev-build-astro/SKILL.md`, `subroutines/phases/{environment-check,plugin-dependency-setup,component-build}.md`, `arch-create-analytics-config/SKILL.md` and `subroutines/api/fetch-docs.md`, `dev-cf-workers-deploy/SKILL.md` docs entry and boundary line.
Interfaces: `docs:` frontmatter list with `version_source`; `Invoke subroutine: connectors/context7` with `library`, `query`, `version`, `boundary`; the kit baseline constant by name from astro-baseline-migration.
Exclusions: the connector's own contract (docs-connector-contract); the baseline value itself (astro-baseline-migration).
Dependencies: blocked-by docs-connector-contract, astro-baseline-migration.
Credentials: none beyond the optional `CONTEXT7_API_KEY`.
