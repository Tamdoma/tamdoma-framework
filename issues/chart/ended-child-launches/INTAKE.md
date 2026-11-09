# Intake: ended-child-launches

## Scope

Phase close accepts a harness-ended forked child whose launched tasks no longer exist (#567).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#567
- Operator: door pane t3k 2026-11-08T12:22Z (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#567

# After #466, a harness-ended background child that left a background Bash open still blocks phase close: recheck-completion refuses "transcript has open launches"

Source: Tamdoma/tamdoma-framework#567
URL: https://github.com/Tamdoma/tamdoma-framework/issues/567

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Observation

Network `annarbor-medspa-2026-q4`, framework release `f06a7fc77bd7268074731bf8ca93b2744e58c48c`, blueprint `satellite-network-v2`, phase `network-research` (skill `arch-discover-providers`, handoff `.spec/orchestrator/handoffs/2026-11-06T13-00-00Z__network-research.json`).

The forked worker `a329f2a20d13a519f` finished the work, wrote a `result: DONE` / `coverage: complete` log, and delivered its SubagentHandback. All checks passed (`build-pools.ts --check` OK 19 files, `dilutor-fit.ts --check` OK 215 pages, `topic-facts.ts --check` OK 140 pages). The phase did not advance.

One background child, `a468db39aee7d2889`, was ended by the harness. Its last transcript entry is a `<synthetic>` assistant message with `stop_reason: stop_sequence` and the text "Autocompact is thrashing: the context refilled to the limit within 3 turns of the previous compact, 3 times in a row. ...". Before that it had launched a Bash background task (`toolu_01Vrxq7466EM97HVcsjnouXh`, shell `bk84gw3ul`). Its `agent_lifecycle` entry has a `start` event and no `stop`.

Hook state (`.spec/workspaces/seo/orchestrator/.hook-state.json`): the `skill_dispatches` record for the handoff carries `suspended_stop.conditions: [{kind: "child-not-terminal", id: "a468db39aee7d2889"}]`.

Commands and results:
- `bun .claude/hooks/scripts/recheck-completion.ts --step network-research` → `recheck-completion: unresolved: child a468db39aee7d2889 transcript has open launches: Bash background task toolu_01Vrxq7466EM97HVcsjnouXh`
- `TaskStop a468db39aee7d2889` → `No task found with ID: a468db39aee7d2889`
- `TaskStop bk84gw3ul` → `No task found with ID: bk84gw3ul`

## Location

Phase close for forked skills with background children: `.claude/hooks/scripts/recheck-completion.ts` (`proveAbsentChildTerminal`, around line 300-330).

## Reproduction

A forked skill launches a background Agent child. The child starts a background Bash, and then the harness ends the child on autocompact thrashing before that Bash is collected. The worker finishes and hands back. Seen once.

## Expected behavior

A child the harness has ended, whose launched tasks no longer exist, should count as terminal so the worker's completion can close the phase. Failing that, there should be a checked operator command to retire the record.

## Urgency

Blocks the phase entirely: the blueprint cannot leave `network-research`, and no sanctioned command clears the record. The only workaround is hand-editing `.hook-state.json`.

## Suspected cause

`proveAbsentChildTerminal` checks `inspection.launches.length > 0` and refuses before it evaluates the terminal entry. So a child that ends on a harness-ended reply (the shape accepted after #466) is still refused whenever its transcript holds an uncollected background launch. The #466 fix appears to cover harness-ended children only when they had no open launches.
View: agent.
Files read: `.claude/hooks/scripts/recheck-completion.ts` lines 290-340 and 455-475 (consumer copy at commit b19af2dbb72d, a vendored framework snapshot rather than the destination source), the child transcript tail, and the hook-state `skill_dispatches` and `agent_lifecycle` entries.
Not inspected: `inspectWorkerTranscript` launch collection in `.claude/hooks/infrastructure/hook-state-tracking.ts`. It would disprove this if launches are meant to be dropped for harness-ended transcripts.
Related reports: Tamdoma/tamdoma-framework#466 (same harness-ended child pattern, closed; this case adds an open background Bash launch), #514 (shells kept "running" on a closed record), #303 (background Bash blocking recheck). Searched Tamdoma/tamdoma-framework, state all: author @me created in the last 2 days (limit 30), "child-not-terminal" (limit 10), "open launches recheck" (limit 10).

## Source: operator door pane t3k 2026-11-08T12:22Z

Check the new pulled issues. Use slot b (codex) consultant, consolidate all of them, find systemic problems together, and then chart it out. Full autopilot mode (signposts autopilot, too). w-framework herdr tab is the watcher so nudge it when you're done. Do all the charts.

## Agent findings

Shared opening map with A/B attribution: issues/chart/ended-child-launches/slots/map-merged.md (section ended-child-launches, and Systemic classes).
