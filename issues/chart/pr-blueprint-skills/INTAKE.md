# Intake: pr-blueprint-skills

## Scope

The data-led PR campaign blueprint names `skill: blepsis` on eight phases, and the framework skill registry resolves none of them (#1042).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1042
- Operator: door message 2026-12-13 (switch-on)

## Source: Tamdoma/tamdoma-framework#1042

# Data-led PR blueprint phases do not resolve through the blueprint-walk skill registry

Source: Tamdoma/tamdoma-framework#1042
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1042

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The blueprint declares eight phases with skill blepsis. Review of blueprint-walk-rows at d899eb18dae9cb7297017f7870a968224c5d6a4b returned resolves: false for all eight. Its proposed test seeded only the two manual phases and asserted the missing skill. The operator door removed that test, data folder, lane entry and K3 mention from this leaf on 2026-12-08, deferring the contract gap to separate intake.

## Location

.claude/workspaces/seo/blueprints/data-led-pr-campaign.md; .claude/hooks/infrastructure/skill-registry.ts; .claude/hooks/tests/blueprint-walk/driver.ts walkSkillPhase.

## Reproduction

Parse the actual blueprint phase list and call getSkillByName on each non-manual phase. Kept offline probe: issues/open/lean-tests/test-trim/blueprint-walk-rows/implementation/check-review-B-pr-hook-1796695008047-2469572.log. All eight blepsis phases were unresolved. No live campaign run was made.

## Expected behavior

The intended fast PR walk can exercise each phase through a supported contract, including its declared refusal and approval boundaries.

## Urgency

The PR blueprint currently has no essentials row in the merge lane. Workaround for this leaf: omit that unsupported row rather than present its manual checkpoint subset as a complete walk.

## Suspected cause

Agent view: the walker resolves phase.skill through the registry and returns before validation/completion when no skill is found. The blueprint Skill Gap Analysis assigns the PR-domain contracts to sibling work. Files read: the three Location files and the removed row at the reviewed head. Not inspected: later sibling implementation or live CLI campaign behavior.

Related reports: none covering found. Searched Tamdoma/tamdoma-framework, all states: filing account reports created since 2026-12-06 (limit 40), blueprint walk (limit 12), blueprint-walk in:title (limit 15), and blepsis contract in:title (limit 5).

## Source: operator door message 2026-12-13 (switch-on)

/chart-issues 9 new issues pulled. Get them, consolidate them, and chart them out. Slot b consultant: pi gpt 6.3 astra high effort.

Full autopilot mode.

When you're done, start akrogon next

## Agent findings

