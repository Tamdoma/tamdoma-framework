# Design: satellite-command-set

## Binding decisions, verbatim

From issues/chart/single-source-contracts/forks/satellite-command-set.md, `## Taken` (A's pick under full autopilot), final-shape P7 with check correction K6:

Delete `satelliteSkillNames` and `satelliteAliases`. The public set is every `admin-satellite-*` skill whose front matter says `user-invocable: true` (B,C,D; excludes the `admin-satellite-network-decommission` handoff worker). Delete the existence assertions that become tautological. Keep the front matter `name` equals folder assertion over the derived set (D). Keep one check that the operator header's commands (`render-network-header.ts` `operatorCommands`) and that public set's primary `satellite-*` aliases name the same commands, in both directions, judged on the rendered header rather than source text where the test can render it (B). Proof (4a): the current tree passes; a header missing `/satellite-republish` fails. The leaf retires the satellite-skill-enumeration-drift lesson.

Reason: signpost 2a (delete the copy; front matter is the source) and 4a (one good case, one broken case). Foreclosed: all 13 folders (E; the handoff worker fails the user-invocable and header checks); adding republish to the lists (drifts again).

Exclusions, recorded only: `admin-satellite-help` description and command list (C); `runbook.md` list. Deprecated aliases and `admin-pbn-network-teardown` are not required in the header (B).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: the registry entry has no user-invocable field (charting observation), so the test reads front matter itself as it does today. Retire clause: no hand list remains for a new skill to miss.

## Leaf architecture

- Owned: `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; one `learnings/LESSONS.md` line and `learnings/history/2026-09-13-satellite-skill-enumeration-drift.md`.
- Read, not edited: `.claude/skills/admin-satellite-*/SKILL.md` front matter; `render-network-header.ts` (`operatorCommands`); `getSkillRegistry()` for alias resolution.
- The header's `operatorCommands` is private; the test reads the rendered nav from the exported `renderNetworkHeader` (slot B called it with synthetic network state and found `/satellite-republish`). The list is not exported and source text is not searched (B,D).
- Open for the plan: which primary alias a skill advertises when it has several.
- `learnings/LESSONS.md` uses `merge=union`; the merge seat checks the removed line stays absent after rebase.
