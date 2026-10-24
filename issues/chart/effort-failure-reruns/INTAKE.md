# Intake: effort-failure-reruns

## Scope

Destination: a rerun clears a stale effort failure when two or more mismatch failures sit on different handoffs (#324). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#324
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#324

# Two or more effort mismatch failures on different handoffs block every rerun, so the phase can never close

Source: Tamdoma/tamdoma-framework#324
URL: https://github.com/Tamdoma/tamdoma-framework/issues/324

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

On a `satellite-network-v2` run (network `skinsation-aesthetics-2026-q4`, phase `content-writing`, skill `write-satellite-batch`), `.spec/workspaces/seo/orchestrator/.hook-state.json` held 9 `effort_failures` entries with `status: mismatch`. Each was on a different handoff (`content-handoffs/round-1/content-skinsation-aesthetics-2026-q4-r1-b4.json`, `-b6`, `-b7`, `-b11`, `-b13`, `-b17`, `-b19`, `-b20`, `-b33`).

- Each block message says `Re-run skill "write-satellite-batch" phase "content-writing" to clear.`
- A Skill rerun of any one of those 9 handoffs was refused with `effort-failure`. All 9 reruns were tried and all 9 were refused.
- `advance-phase.ts --from content-writing` refused on the same entries.
- No script or skill clears an `effort_failures` entry except a clean rerun (`clearMatchingEffortFailures` in `skill-completion.ts`), so the phase could not move.
- The operator removed the 9 entries from `.hook-state.json` by hand. One rerun (b4) then passed, and the phase closed with 226/226 units complete.

How the mismatches arose: the 9 forked workers were resumed with SendMessage, and the resumed turns ran at medium effort against a sonnet/high pin. That part was operator-caused. The deadlock below does not depend on it.

## Location

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` effort-failure rule (lines ~96-117) and `isEffortFailureRerun` (~126)
- `.claude/hooks/posttool/skill-completion.ts` `clearMatchingEffortFailures` (~828)
- Framework release 2b0ad8e45457ba5224cc7efc555d29a84f352805. The rule file matches `main` today.

## Reproduction

1. Have two or more `effort_failures` entries with `status: mismatch` for the same pinned skill and phase but different `handoff_path` values. Parallel bounded batches in one phase can produce this.
2. Re-run any one of those handoffs through Skill.
3. The rule computes `unmatched = entries.filter(f => !isEffortFailureRerun(invocation, f))`. Every other failure has a different handoff, so `unmatched` is non-empty and the spawn is blocked.

Frequency: every time two or more mismatch entries on different handoffs exist.

## Expected behavior

The rerun that the block message asks for can run, at least for a handoff named by one of the open failures, so the failures can be cleared one at a time.

## Urgency

High when it happens. The phase cannot close and no supported command recovers it. The only workaround found is a hand edit of `.hook-state.json`.

## Suspected cause

Agent view: the admission check requires the new spawn to match every open mismatch failure, while a rerun can only match the one failure whose handoff it carries. With two or more failures on different handoffs no spawn can satisfy it, and the only clear path is that blocked rerun.

Files read: `verification-gate-failure.ts`, `skill-completion.ts` (`clearMatchingEffortFailures`, `effortFailureRerunMatch`), `hook-state-tracking.ts` (`recordEffortFailure`/`clearEffortFailure`), `advance-phase.ts` (close refusals and `triageRefusals`).

Not inspected: whether a single-failure case with `handoff_path: null` behaves differently. A test showing a rerun admitted with two mismatches on different handoffs would disprove this.

Related reports: Tamdoma/tamdoma-framework#290 (closed, different blocker: `deferred_progressions` with no recovery path), #315 (open, resumed forks refused SubagentHandback). Searched Tamdoma/tamdoma-framework, all states, limit 8: "effort failure rerun", "effort-veto", "isEffortFailureRerun".
