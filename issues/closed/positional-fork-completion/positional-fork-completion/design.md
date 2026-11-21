# Design: positional-fork-completion

## Binding decisions, verbatim

### positional-completion (#738), from issues/chart/completion-log-stops/forks/positional-completion.md

A's pick under full autopilot, 2026-11-19, not operator words: **1a 2a**.

Reason: the log demand has no producer for positional skills (validate-log-route forbids it), so the fix sits in the hook rule that creates the false block (signpost 3a); no skill text changes, no re-record.
Rejected: 1b (14 skill edits plus a looser log-route guard; A's map pick, withdrawn on C's evidence), 1c (new gate, no one-right-answer source), inline conversion (fixes 1 of 14), 2b (outside the outcome).
Cost: a positional fork killed with no failure signal passes (B, low confidence).
Standing dissent: C prefers 2b.
Binding avoidance mechanisms: the positional pass sits after every failure class and checks effort explicitly; fixtures prove HALT (via terminalEvidence), failed status, skill failure and EFFORT_UNVERIFIED still block a positional run, and a handoff skill with no log still ends NO_LOG.

### split, from issues/chart/completion-log-stops/forks/split.md

Binding avoidance mechanism: both skill-completion.ts leaves name the shared lines and carry a fixture for the other's case.

### Signposts: 3a, 5a, 6a (issues/chart/completion-log-stops/forks/signposts.md)

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: deterministic hook change proven by synthetic completions through `completeDispatch` (pattern: `.claude/hooks/tests/completion-result-notice.test.ts`) and the SubagentStop path (`.claude/hooks/tests/subagent-stop-completion.test.ts`); each new case is red before the change; no model stage, no recording, no paid call.

## Leaf architecture

- Owned: `.claude/hooks/posttool/skill-completion.ts` (the result chain at the NO_LOG arm, the passed result's `log` field, the notice formatter for a null log), `.claude/hooks/posttool/posttool-taskstop-skill.ts` (the TaskStop completion's failure signal), `.claude/workflow/orchestrator/invoke-contract.md` Step 6 sentence "its log carries frontmatter facts" for positional skills (invoke-contract.md:118), completion tests. (A,C)
- Shared lines: leaf halt-outranks-residue reorders the residue and HALT arms of the same result chain (skill-completion.ts:415-423 on main). No blocked-by. The positional HALT case is proven here (criterion 2) and in halt-outranks-residue (its criterion 4); the second to merge rebases and keeps both leaves' fixtures green. (A,B,C)
- First plan step: name which completion path printed #738's notice and whether a positional fork holds a dispatch record (pretool-skill.ts:181-193 judges a recordless pinned run's effort before completion; subagentstop-skill.ts:100-101 returns when no dispatch binds; with no record `effortEligible` is true, skill-completion.ts:396). The effort clause of criterion 2 applies only where a record exists. (A,B)
- State the change alters: `completion === null` at the EFFORT_UNVERIFIED arm is reached only when `logPath` is set today; the positional pass checks effort explicitly. `CompletionResult` passed shape carries `log: string`; only formatCompletionNotice reads it (skill-completion.ts:179, 181) (B,C), so `log` becomes nullable there.
- Killed fork, settled: `skillFailure` is set only by the Skill tool-failure hook (posttool-failure-skill.ts:96), which exits when no dispatch exists (:73-75); a TaskStop-killed fork completes with `terminalEvidence: 'stopped by TaskStop'` and no skillFailure (posttool-taskstop-skill.ts:164-180). Criterion 5 makes that stop block; Open for the plan: pass a skill failure from posttool-taskstop-skill.ts or equivalent. A fork that ends with no tool failure and no TaskStop still passes; that cost stands. (A,B,C)
- Open for the plan: empty `$ARGUMENTS` gives window key `""` (posttool-skill.ts:109); confirm completion handles it, no change unless a criterion fails.
- Exclusions: no SKILL.md frontmatter change (admin-activate-partner `output-type` stays, fork 2a); no change to validate-log-route.ts; no phase progression for a positional pass (processVerifiedSkillCompletion still needs a log).
