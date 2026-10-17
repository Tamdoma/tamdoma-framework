# Election home

## Question
Where does the operator's apply-or-decline election live: a handoff input, a declared output, or a widened write gate?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- Three options (A,B,C) [map-merged](../slots/map-merged.md)
- Overlap analytics-setup, business-write-grant (B,C)
- 2026-10-16 fork notes: [merged](../slots/forks-merged.md) Fork 1 F1-F5, D1-D3, rebuttals [B](../slots/forks-rebuttal-B.md) [C](../slots/forks-rebuttal-C.md). A forked skill cannot ask: Claude Code removes `AskUserQuestion` from subagents (code.claude.com/docs/en/sub-agents, read 2026-10-16), yet `check-credentials.md:224-232` calls it. Credentials present elect apply with no question (`:216-220`). The build reads the IDs before apply (`dev-build-astro/subroutines/analytics/apply-config.md:132-142`). All slots settle on a per-run election from the orchestrator and IDs via info-gathering.

## Taken
2026-10-17, operator: "1a | 2 - Why is the current set up wrong? Why is it too late?", then on the re-explained Q2: "2 - But what if we don't have the GTM yet or GA 4? In fact, maybe we should always do the GTM. So that's okay, let's do 2a."

1. 1a: the orchestrator asks apply or decline before each analytics apply run, and the answer is authority for that run only. It travels in that run's preflight handoff and is recorded in its branch artifact `analytics-apply-branch.json`. The business file loses `analytics_apply.decision`. An explicit decline wins even when credentials exist and makes no Google call. Apply with missing credentials stops before any change. A change of mind is a new election and a new preflight. This replaces today's automatic apply when credentials exist (`check-credentials.md:216-220`) and the forked `AskUserQuestion` (`:224-232`). Reason: a forked skill cannot ask (code.claude.com/docs/en/sub-agents, read 2026-10-16), and a stored yes would authorize later Google changes the operator never sees (A,B,C, C conceded in rebuttal). Foreclosed: 1b one stored election in the business file (C's first view).
2. 2a: info-gathering asks whether the client already uses Google Tag Manager or GA4 and, when it does, saves the public IDs through its existing business writer before the build. Preflight writes no business file. Reason: the build reads the IDs and halts without them (`dev-build-astro/subroutines/analytics/apply-config.md:132-142`) and runs before analytics apply, and only info-gathering and project-init may write business files (`business-write-gate.ts:244-262`); today no step asks, so the operator hand-wrote the file (#179). Foreclosed: 2b IDs supplied at the analytics step. The operator's follow-up (no GTM or GA4 yet, and possibly GTM on every site) is open in Fog.
