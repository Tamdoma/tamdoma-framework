# 2026-09-13 republish-route: new satellite skill escapes blueprint test enumerations

## Case

`admin-satellite-republish` was added with alias `satellite-republish`. `test-satellite-network-blueprint.ts` keeps hardcoded `satelliteSkillNames`/`satelliteAliases` lists used by the `admin-satellite-skills` and `discoverability` checks; neither list was updated, so the checks stayed green while silently excluding the new skill from registry/frontmatter/discoverability coverage.

## Evidence

`satelliteSkillNames` (10 entries) and `satelliteAliases` (10 entries) at `test-satellite-network-blueprint.ts:71-95` omit `admin-satellite-republish`/`satellite-republish` through head `58a6d07c8`; `getSkillByName` resolves both, so the lists are the only gap.

## Learning

Adding a satellite admin skill means updating every hardcoded enumeration of the command set: runbook table, `admin-satellite-help` list, `render-network-header.ts` `operatorCommands`, the README intent vocabulary + `operator_intent_record` enum, and the blueprint test's `satelliteSkillNames`/`satelliteAliases`. A grep for the previous skill's name across `.claude/` finds all of them in one pass.

Applied 2026-11-18 by f5a4b1e1e5: the blueprint test derives satellite commands from skill front matter
